import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import generateToken from '../utils/generateToken.js';

// PUT /api/users/me/profile   { username, fullName, bio, phone }
// Only these four fields can be changed here. Email, User ID and password cannot.
export const updateProfile = asyncHandler(async (req, res) => {
  const { username, fullName, bio, phone } = req.body;
  const user = req.user; // always the logged-in user, never an id from the request

  if (username !== undefined) user.username = username;
  if (fullName !== undefined) user.profile.fullName = fullName;
  if (bio !== undefined) user.profile.bio = bio;
  if (phone !== undefined) user.profile.phone = phone;

  await user.save();
  res.json({ success: true, user });
});

// PUT /api/users/me/preferences   { theme?, dashboardDesign? }
export const updatePreferences = asyncHandler(async (req, res) => {
  const user = req.user;
  if (req.body.theme !== undefined) {
    user.preferences.theme = req.body.theme;
    user.preferences.themeSet = true;
  }
  if (req.body.dashboardDesign !== undefined) {
    user.preferences.dashboardDesign = req.body.dashboardDesign;
    user.preferences.dashboardDesignSet = true;
  }

  await user.save();
  res.json({ success: true, user });
});

// PUT /api/users/me/password   { currentPassword, newPassword }
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  // The password is hidden by default, so ask for it
  const user = await User.findById(req.user._id).select('+password');

  // 400, not 401: a wrong password here must not look like an expired login
  if (!(await user.matchPassword(currentPassword))) {
    throw new ApiError(400, 'Current password is incorrect');
  }
  if (currentPassword === newPassword) {
    throw new ApiError(400, 'The new password must be different from the current one');
  }

  user.password = newPassword; // hashed automatically when saved
  user.passwordChangedAt = new Date(); // logs out every other device
  await user.save();

  // This device gets a fresh token so the user stays logged in here
  res.json({
    success: true,
    message: 'Password changed',
    token: generateToken(user._id),
    user,
  });
});
