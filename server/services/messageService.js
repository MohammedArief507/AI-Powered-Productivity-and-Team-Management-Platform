import Project from '../models/Project.js';
import ApiError from '../utils/ApiError.js';

export const USER_FIELDS = 'username uid';

// All projects the user belongs to, with member names filled in
export const getMyProjects = (userId) =>
  Project.find({ 'members.user': userId }).populate('members.user', USER_FIELDS);

// You can only message people who share at least one project with you
export const assertTeammate = async (myId, otherId) => {
  if (String(myId) === String(otherId)) {
    throw new ApiError(400, 'You cannot message yourself');
  }
  const projects = await Project.find({ 'members.user': myId }).select('members');
  const shared = projects.some((p) => p.members.some((m) => String(m.user) === String(otherId)));

  // Same answer for "no such user" and "not on your team"
  if (!shared) throw new ApiError(404, 'Person not found');
};

// The shape the browser receives. (The database field is called "message",
// the browser uses "text".) The message must have its sender filled in.
export const toApiMessage = (doc) => ({
  _id: doc._id,
  text: doc.message,
  timestamp: doc.timestamp,
  sender: { _id: doc.senderId._id, username: doc.senderId.username, uid: doc.senderId.uid },
  receiverId: doc.receiverId,
  projectId: doc.projectId,
});

// Sends a live event to one person (every tab they have open is in their own room)
export const emitToUser = (io, userId, event, payload) => {
  if (io) io.to(`user:${userId}`).emit(event, payload);
};
