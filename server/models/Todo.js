import mongoose from 'mongoose';

const todoSchema = new mongoose.Schema(
  {
    // Every todo belongs to exactly one user
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [120, 'Title must be at most 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description must be at most 1000 characters'],
      default: '',
    },
    priority: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['pending', 'completed'],
      default: 'pending',
    },
    // Stored as the calendar day (midnight UTC), for example 2026-11-29
    dueDate: { type: Date, default: null },
    // Used later by the weekly productivity chart
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Makes "show my tasks" queries fast
todoSchema.index({ userId: 1, status: 1, dueDate: 1 });

// Keep completedAt in step with status
todoSchema.pre('save', function () {
  if (this.isModified('status')) {
    this.completedAt = this.status === 'completed' ? new Date() : null;
  }
});

const Todo = mongoose.model('Todo', todoSchema);
export default Todo;
