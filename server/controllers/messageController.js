import Message from '../models/Message.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getProjectMembership } from '../services/projectService.js';
import { USER_FIELDS, assertTeammate, emitToUser, getMyProjects, toApiMessage } from '../services/messageService.js';

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

// The newest messages of a chat, oldest first. Older ones are loaded with ?before=<message id>
const loadHistory = async (filter, query) => {
  const limit = Math.min(Number.parseInt(query.limit, 10) || DEFAULT_LIMIT, MAX_LIMIT);
  const find = { ...filter };
  if (query.before) find._id = { $lt: query.before };

  const docs = await Message.find(find)
    .sort({ _id: -1 })
    .limit(limit + 1) // one extra tells us if there are older messages
    .populate('senderId', USER_FIELDS);

  return {
    messages: docs.slice(0, limit).reverse().map(toApiMessage),
    hasMore: docs.length > limit,
  };
};

const lastMessageOf = async (filter) => {
  const doc = await Message.findOne(filter).sort({ _id: -1 }).populate('senderId', USER_FIELDS);
  if (!doc) return null;
  return {
    text: doc.message,
    timestamp: doc.timestamp,
    senderId: doc.senderId?._id,
    senderName: doc.senderId?.username,
  };
};

// GET /api/messages/conversations
// Every project chat and every teammate, newest conversation first
export const getConversations = asyncHandler(async (req, res) => {
  const myId = req.user._id;
  const projects = await getMyProjects(myId);

  const people = new Map();
  projects.forEach((project) =>
    project.members.forEach((member) => {
      const id = String(member.user._id);
      if (id !== String(myId) && !people.has(id)) people.set(id, member.user);
    })
  );

  // One small query per chat is fine for the size of a team project
  const [groups, direct] = await Promise.all([
    Promise.all(
      projects.map(async (project) => ({
        type: 'group',
        id: String(project._id),
        title: project.projectName,
        memberCount: project.members.length,
        lastMessage: await lastMessageOf({ projectId: project._id }),
      }))
    ),
    Promise.all(
      [...people.values()].map(async (user) => ({
        type: 'direct',
        id: String(user._id),
        title: user.username,
        uid: user.uid,
        lastMessage: await lastMessageOf({
          $or: [
            { senderId: myId, receiverId: user._id },
            { senderId: user._id, receiverId: myId },
          ],
        }),
      }))
    ),
  ]);

  const conversations = [...groups, ...direct].sort((a, b) => {
    if (a.lastMessage && b.lastMessage) return new Date(b.lastMessage.timestamp) - new Date(a.lastMessage.timestamp);
    if (a.lastMessage) return -1;
    if (b.lastMessage) return 1;
    return a.title.localeCompare(b.title);
  });

  res.json({ success: true, conversations });
});

// ----- One to one -----

// GET /api/messages/direct/:userId
export const getDirectMessages = asyncHandler(async (req, res) => {
  const myId = req.user._id;
  const otherId = req.params.userId;
  await assertTeammate(myId, otherId);

  const history = await loadHistory(
    {
      $or: [
        { senderId: myId, receiverId: otherId },
        { senderId: otherId, receiverId: myId },
      ],
    },
    req.query
  );
  res.json({ success: true, ...history });
});

// POST /api/messages/direct/:userId   { text }
export const sendDirectMessage = asyncHandler(async (req, res) => {
  const myId = req.user._id;
  const otherId = req.params.userId;
  await assertTeammate(myId, otherId);

  const doc = await Message.create({
    senderId: myId, // always from the verified token
    receiverId: otherId,
    message: req.body.text,
  });
  await doc.populate('senderId', USER_FIELDS);
  const message = toApiMessage(doc);

  // Live delivery: to the other person, and to the sender's other open tabs.
  // Each side names the chat by the OTHER person.
  const io = req.app.get('io');
  emitToUser(io, otherId, 'message:new', { conversation: `direct:${myId}`, message });
  emitToUser(io, myId, 'message:new', { conversation: `direct:${otherId}`, message });

  res.status(201).json({ success: true, message });
});

// ----- Project group chat -----

// GET /api/messages/project/:projectId
export const getProjectMessages = asyncHandler(async (req, res) => {
  const { project } = await getProjectMembership(req.params.projectId, req.user._id);
  const history = await loadHistory({ projectId: project._id }, req.query);
  res.json({ success: true, ...history });
});

// POST /api/messages/project/:projectId   { text }
export const sendProjectMessage = asyncHandler(async (req, res) => {
  const { project } = await getProjectMembership(req.params.projectId, req.user._id);

  const doc = await Message.create({
    senderId: req.user._id,
    projectId: project._id,
    message: req.body.text,
  });
  await doc.populate('senderId', USER_FIELDS);
  const message = toApiMessage(doc);

  // Live delivery to everyone who is a member RIGHT NOW (so removed people stop receiving)
  const io = req.app.get('io');
  project.members.forEach((member) =>
    emitToUser(io, member.user, 'message:new', { conversation: `project:${project._id}`, message })
  );

  res.status(201).json({ success: true, message });
});
