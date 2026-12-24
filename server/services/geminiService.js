import { GoogleGenAI } from '@google/genai';
import ApiError from '../utils/ApiError.js';

// The Gemini key only ever lives here on the server (in server/.env).
export const getModelName = () => process.env.GEMINI_MODEL || 'gemini-2.5-flash';

// Optional: a second model to try when the first one is overloaded or unavailable
const getFallbackModel = () => process.env.GEMINI_FALLBACK_MODEL || '';

export const isConfigured = () => {
  const key = process.env.GEMINI_API_KEY || '';
  return key.length > 0 && !key.includes('your_gemini_api_key');
};

let client = null;
let clientKey = null;

const getClient = () => {
  if (!isConfigured()) {
    throw new ApiError(503, 'The AI assistant is not set up yet. Add GEMINI_API_KEY to server/.env and restart the server.');
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!client || clientKey !== apiKey) {
    client = new GoogleGenAI({
      apiKey,
      // GEMINI_BASE_URL is optional (a proxy, or a test double). Normally it is not set.
      ...(process.env.GEMINI_BASE_URL ? { httpOptions: { baseUrl: process.env.GEMINI_BASE_URL } } : {}),
    });
    clientKey = apiKey;
  }
  return client;
};

// ----- Busy / unavailable handling -----
// Google answers 503 "UNAVAILABLE" when a model is overloaded. It usually passes within seconds,
// so we try again a few times before giving up.
const MAX_ATTEMPTS = 3;
const retryDelay = () => Number.parseInt(process.env.GEMINI_RETRY_DELAY_MS, 10) || 1000; // 1s, then 2s
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const statusOf = (error) => error?.status ?? error?.code;
const messageOf = (error) => String(error?.message || '').slice(0, 300);
const throwIfAborted = (signal) => {
  if (signal?.aborted) throw signal.reason || new Error('The request was cancelled');
};

const sleepWithSignal = (ms, signal) =>
  new Promise((resolve, reject) => {
    throwIfAborted(signal);
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, ms);
    const abort = () => {
      clearTimeout(timer);
      reject(signal.reason || new Error('The request was cancelled'));
    };
    signal?.addEventListener('abort', abort, { once: true });
  });

// Temporary problems on Google's side (or a dropped connection)
const isBusy = (error) =>
  [500, 503, 504].includes(statusOf(error)) ||
  (statusOf(error) === undefined && /fetch failed|ECONN|ETIMEDOUT|network/i.test(messageOf(error)));

// When it makes sense to ask the fallback model instead
const canTryAnotherModel = (error) => isBusy(error) || [429, 404].includes(statusOf(error));

// Turns Google's errors into messages a person can act on
const translateError = (error) => {
  if (error instanceof ApiError) return error;

  const status = statusOf(error);
  const message = messageOf(error);

  if (status === 429) {
    return new ApiError(429, 'The AI service is busy or the free limit is used up for now. Please try again in a minute.');
  }
  if (isBusy(error)) {
    return new ApiError(
      503,
      "Google's AI service is overloaded or temporarily unavailable right now. Please try again in a minute. If it keeps happening, choose another model in GEMINI_MODEL."
    );
  }
  if (status === 400 && /api key/i.test(message)) {
    return new ApiError(502, 'Google rejected the API key. Check GEMINI_API_KEY in server/.env.');
  }
  if (status === 401 || status === 403) {
    return new ApiError(502, 'Google rejected the API key, or this key cannot use the model. Check GEMINI_API_KEY in server/.env.');
  }
  if (status === 404) {
    return new ApiError(502, `The model "${getModelName()}" was not found. Set GEMINI_MODEL in server/.env to a current model name.`);
  }
  return new ApiError(502, 'The AI service could not answer right now. Please try again.');
};

// One request to one model
const askModel = async (model, { systemInstruction, contents, functionDeclarations }) => {
  const response = await getClient().models.generateContent({
    model,
    contents,
    config: {
      systemInstruction,
      tools: [{ functionDeclarations }],
      temperature: 0.3,
    },
  });

  const functionCalls = response.functionCalls ?? [];
  return {
    text: functionCalls.length > 0 ? '' : response.text ?? '',
    functionCalls,
    // Kept exactly as Gemini sent it, so it can be sent back in the next round
    modelContent: response.candidates?.[0]?.content,
  };
};

const askModelStream = async (model, { systemInstruction, contents, functionDeclarations, signal }, onText) => {
  const stream = await getClient().models.generateContentStream({
    model,
    contents,
    config: {
      systemInstruction,
      tools: [{ functionDeclarations }],
      temperature: 0.3,
      automaticContinuation: false,
      automaticFunctionCalling: { disable: true },
      abortSignal: signal,
    },
  });

  let text = '';
  let functionCalls = [];
  let modelContent = null;

  for await (const chunk of stream) {
    throwIfAborted(signal);
    const candidate = chunk.candidates?.[0];
    const parts = candidate?.content?.parts || [];
    const chunkText = parts
      .filter((part) => typeof part.text === 'string' && part.thought !== true)
      .map((part) => part.text)
      .join('');
    const chunkCalls = chunk.functionCalls || [];

    if (chunkText) {
      text += chunkText;
      onText(chunkText);
    }

    if (chunkCalls.length > 0) {
      functionCalls = chunkCalls;
      modelContent = candidate.content;
    }
  }

  return { text, functionCalls, modelContent };
};

// One call to Gemini. Returns the text, or the tool calls it wants to make.
// A busy model is retried; if it stays busy, the optional fallback model is tried.
export const generate = async (params) => {
  const models = [...new Set([getModelName(), getFallbackModel()].filter(Boolean))];
  let firstError = null;

  for (let m = 0; m < models.length; m += 1) {
    const model = models[m];
    let lastError = null;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
      try {
        return await askModel(model, params);
      } catch (error) {
        if (error instanceof ApiError) throw error; // for example "not set up"
        lastError = error;

        if (isBusy(error) && attempt < MAX_ATTEMPTS) {
          console.warn(`Gemini ${model}: ${statusOf(error) ?? 'connection problem'}. Trying again (${attempt}/${MAX_ATTEMPTS - 1})...`);
          await sleep(retryDelay() * 2 ** (attempt - 1));
          continue;
        }
        break;
      }
    }

    console.error(`Gemini ${model} failed:`, statusOf(lastError), messageOf(lastError));
    if (!firstError) firstError = lastError;
    if (!canTryAnotherModel(lastError) || m === models.length - 1) break;
    console.warn(`Trying the fallback model ${models[m + 1]}...`);
  }

  // The message is about the main model, because that is the one the user chose
  throw translateError(firstError);
};

// Stream a model turn. A failed stream is retried only before any text is sent,
// otherwise a retry could duplicate text already shown to the user.
export const generateStream = async (params, onText) => {
  const models = [...new Set([getModelName(), getFallbackModel()].filter(Boolean))];
  let firstError = null;
  let textWasSent = false;

  for (let m = 0; m < models.length; m += 1) {
    const model = models[m];
    let lastError = null;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
      try {
        return await askModelStream(model, params, (text) => {
          textWasSent = true;
          onText(text);
        });
      } catch (error) {
        if (error instanceof ApiError) throw error;
        if (params.signal?.aborted) throw params.signal.reason || error;
        lastError = error;

        if (textWasSent) throw translateError(error);
        if (isBusy(error) && attempt < MAX_ATTEMPTS) {
          console.warn(`Gemini ${model}: ${statusOf(error) ?? 'connection problem'}. Retrying before streaming starts (${attempt}/${MAX_ATTEMPTS - 1})...`);
          await sleepWithSignal(retryDelay() * 2 ** (attempt - 1), params.signal);
          continue;
        }
        break;
      }
    }

    console.error(`Gemini ${model} failed:`, statusOf(lastError), messageOf(lastError));
    if (!firstError) firstError = lastError;
    if (!canTryAnotherModel(lastError) || m === models.length - 1) break;
    console.warn(`Trying the fallback model ${models[m + 1]}...`);
  }

  throw translateError(firstError);
};

