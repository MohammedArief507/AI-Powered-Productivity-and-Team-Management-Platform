import AIConversation, { MAX_STORED_MESSAGES } from '../models/AIConversation.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getModelName, isConfigured } from '../services/geminiService.js';
import { runAssistant } from '../services/aiService.js';
import { applyAction } from '../services/aiActions.js';
import { ToolError } from '../services/aiTools.js';

const ACTION_LIFETIME = 30 * 60 * 1000; // a proposal can be confirmed for 30 minutes

// Every user has one conversation. It is created the first time it is needed.
const loadConversation = async (userId) => {
  let conversation = await AIConversation.findOne({ userId });
  if (!conversation) {
    try {
      conversation = await AIConversation.create({ userId, messages: [] });
    } catch (error) {
      if (error.code !== 11000) throw error; // someone created it a moment ago
      conversation = await AIConversation.findOne({ userId });
    }
  }
  return conversation;
};

const findAction = (conversation, actionId) => {
  for (const message of [...conversation.messages].reverse()) {
    const action = message.actions.id(actionId);
    if (action) return action;
  }
  return null;
};

const addAssistantMessage = (conversation, content) => {
  conversation.messages.push({ role: 'assistant', content });
  return conversation.messages[conversation.messages.length - 1];
};

const saveChat = async (conversation, text, answer) => {
  conversation.messages.push(
    { role: 'user', content: text },
    { role: 'assistant', content: answer.text, cards: answer.cards, actions: answer.actions }
  );
  if (conversation.messages.length > MAX_STORED_MESSAGES) {
    conversation.messages.splice(0, conversation.messages.length - MAX_STORED_MESSAGES);
  }
  await conversation.save();

  const [userMessage, assistantMessage] = conversation.messages.slice(-2);
  return { userMessage, message: assistantMessage };
};

// GET /api/ai/status   (never reveals the key)
export const getStatus = asyncHandler(async (req, res) => {
  res.json({ success: true, configured: isConfigured(), model: getModelName() });
});

// GET /api/ai/conversation
export const getConversation = asyncHandler(async (req, res) => {
  const conversation = await loadConversation(req.user._id);
  res.json({ success: true, messages: conversation.messages });
});

// DELETE /api/ai/conversation
export const clearConversation = asyncHandler(async (req, res) => {
  const conversation = await loadConversation(req.user._id);
  conversation.messages = [];
  await conversation.save();
  res.json({ success: true, message: 'Conversation cleared' });
});

// POST /api/ai/chat   { message, today, tzOffset }
export const chat = asyncHandler(async (req, res) => {
  const { message, today, tzOffset } = req.body;

  const conversation = await loadConversation(req.user._id);

  // If Gemini fails, this throws and nothing is saved
  const answer = await runAssistant({
    user: req.user,
    previousMessages: conversation.messages,
    text: message,
    today: today || new Date().toISOString().slice(0, 10),
    tzOffset: Number.parseInt(tzOffset ?? 0, 10) || 0,
  });

  const saved = await saveChat(conversation, message, answer);
  res.json({ success: true, ...saved });
});

// POST /api/ai/chat/stream   { message, today, tzOffset }
export const chatStream = asyncHandler(async (req, res) => {
  const { message, today, tzOffset } = req.body;
  const conversation = await loadConversation(req.user._id);
  const abortController = new AbortController();
  let disconnected = false;

  const sendEvent = (event, data) => {
    if (res.destroyed || res.writableEnded) return false;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    return true;
  };
  const handleClose = () => {
    if (!res.writableEnded) {
      disconnected = true;
      abortController.abort(new Error('Client disconnected'));
    }
  };
  const timeoutMs = Number.parseInt(process.env.AI_STREAM_TIMEOUT_MS, 10) || 120000;
  const timeout = setTimeout(
    () => abortController.abort(new ApiError(504, 'The assistant took too long to respond. Please try again.')),
    timeoutMs
  );

  res.status(200).set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  res.on('close', handleClose);

  try {
    const answer = await runAssistant({
      user: req.user,
      previousMessages: conversation.messages,
      text: message,
      today: today || new Date().toISOString().slice(0, 10),
      tzOffset: Number.parseInt(tzOffset ?? 0, 10) || 0,
      signal: abortController.signal,
      onText: (text) => sendEvent('token', { text }),
    });

    if (abortController.signal.aborted) throw abortController.signal.reason;
    const saved = await saveChat(conversation, message, answer);
    sendEvent('complete', { success: true, ...saved });
  } catch (error) {
    if (disconnected || res.destroyed) return;
    if (!(error instanceof ApiError)) console.error('AI streaming request failed:', error);
    sendEvent('error', {
      status: error.statusCode || 500,
      message: error instanceof ApiError ? error.message : 'The assistant could not complete the response. Please try again.',
    });
  } finally {
    clearTimeout(timeout);
    res.removeListener('close', handleClose);
    if (!res.writableEnded) res.end();
  }
});

// POST /api/ai/actions/:actionId/confirm
export const confirmAction = asyncHandler(async (req, res) => {
  const conversation = await loadConversation(req.user._id); // only the user's OWN conversation is searched
  const action = findAction(conversation, req.params.actionId);

  if (!action) throw new ApiError(404, 'That request was not found');
  if (action.status !== 'pending') throw new ApiError(409, `This request was already ${action.status}.`);

  if (Date.now() - action.createdAt.getTime() > ACTION_LIFETIME) {
    action.status = 'expired';
    await conversation.save();
    throw new ApiError(409, 'This request expired. Please ask me again.');
  }

  let reply;
  try {
    action.result = await applyAction(action, req.user);
    action.status = 'confirmed';
    reply = `Done. ${action.result}`;
  } catch (error) {
    if (!(error instanceof ToolError)) throw error;
    action.status = 'failed';
    action.result = error.message;
    reply = `I could not do that. ${error.message}`;
  }

  const message = addAssistantMessage(conversation, reply);
  await conversation.save();
  res.json({ success: true, action, message });
});

// POST /api/ai/actions/:actionId/cancel
export const cancelAction = asyncHandler(async (req, res) => {
  const conversation = await loadConversation(req.user._id);
  const action = findAction(conversation, req.params.actionId);

  if (!action) throw new ApiError(404, 'That request was not found');
  if (action.status !== 'pending') throw new ApiError(409, `This request was already ${action.status}.`);

  action.status = 'cancelled';
  const message = addAssistantMessage(conversation, 'Okay, no changes were made.');
  await conversation.save();
  res.json({ success: true, action, message });
});
