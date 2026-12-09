import mongoose from 'mongoose';

// A change the assistant PROPOSED. Nothing happens until the user confirms it.
const actionSchema = new mongoose.Schema({
  type: { type: String, enum: ['create_todo', 'update_task'], required: true },
  payload: { type: mongoose.Schema.Types.Mixed, required: true },
  summary: { type: String, required: true }, // written by the server, shown on the confirm card
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled', 'failed', 'expired'],
    default: 'pending',
  },
  result: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, default: '' },
  cards: { type: [mongoose.Schema.Types.Mixed], default: [] }, // data cards built from real database results
  actions: { type: [actionSchema], default: [] },
  createdAt: { type: Date, default: Date.now },
});

// One conversation per user
const conversationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    messages: { type: [messageSchema], default: [] },
  },
  { timestamps: true }
);

export const MAX_STORED_MESSAGES = 100;

const AIConversation = mongoose.model('AIConversation', conversationSchema);
export default AIConversation;
