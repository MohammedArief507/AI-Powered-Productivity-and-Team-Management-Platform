import mongoose from 'mongoose';

// A chat message is EITHER one-to-one (receiverId is set)
// OR a project group message (projectId is set), never both.
const messageSchema = new mongoose.Schema({
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
  message: {
    type: String,
    required: [true, 'Message cannot be empty'],
    trim: true,
    maxlength: [2000, 'Message must be at most 2000 characters'],
  },
  timestamp: { type: Date, default: Date.now },
});

messageSchema.pre('validate', function () {
  if (Boolean(this.receiverId) === Boolean(this.projectId)) {
    this.invalidate('receiverId', 'A message needs either a receiver or a project, not both');
  }
});

// Fast history for a project chat and for a pair of people
messageSchema.index({ projectId: 1, _id: -1 });
messageSchema.index({ senderId: 1, receiverId: 1, _id: -1 });

messageSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const Message = mongoose.model('Message', messageSchema);
export default Message;
