import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import generateUid from '../utils/generateUid.js';

const userSchema = new mongoose.Schema(
  {
    uid: {
      type: String,
      unique: true,
      default: generateUid,
    },
    username: {
      type: String,
      required: [true, 'Username is required'],
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username must be at most 30 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // never returned in queries unless we ask for it
    },
    profile: {
      fullName: { type: String, trim: true, default: '' },
      bio: { type: String, trim: true, maxlength: 200, default: '' },
      phone: { type: String, trim: true, default: '' },
    },
    preferences: {
      theme: { type: String, enum: ['light', 'dark'], default: 'light' },
    },
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

// Hash the password automatically before saving (only if it changed)
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Compare a typed password with the stored hash
userSchema.methods.matchPassword = function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

// Make sure the password never appears in JSON responses
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

const User = mongoose.model('User', userSchema);
export default User;