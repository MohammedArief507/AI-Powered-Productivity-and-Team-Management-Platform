import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import generateToken from '../utils/generateToken.js';

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  // Take ONLY the fields we allow (prevents users from setting other fields)
  const { username, email, password } = req.body;

  const exists = await User.findOne({ email });
  if (exists) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({ username, email, password });

  res.status(201).json({
    success: true,
    token: generateToken(user._id),
    user,
  });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // .select('+password') because the password is hidden by default
  const user = await User.findOne({ email }).select('+password');

  // Same message for both cases so attackers can't tell which was wrong
  if (!user || !(await user.matchPassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  res.json({
    success: true,
    token: generateToken(user._id),
    user,
  });
});

// GET /api/auth/me   (protected)
export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});