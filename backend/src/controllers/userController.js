const userService = require('../services/userService');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const { saveAvatar } = require('../middleware/uploadMiddleware');

exports.getProfile = catchAsync(async (req, res) => {
  const totalTrips = await userService.countTrips(req.user.id);
  res.status(200).json({ status: 'success', data: { user: { ...req.user.toJSON(), totalTrips } } });
});

exports.updateProfile = catchAsync(async (req, res) => {
  const changes = {};
  for (const field of ['username', 'bio']) {
    if (typeof req.body?.[field] === 'string') changes[field] = req.body[field].trim();
  }
  const user = await userService.updateUser(req.user.id, changes);
  if (req.file) {
    user.avatar = await saveAvatar(req.user.id, req.file);
    await user.save();
  }
  res.status(200).json({ status: 'success', data: { user } });
});

exports.updatePassword = catchAsync(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || !currentPassword || !newPassword) {
    throw new AppError('Please provide current and new password', 400);
  }
  await userService.updatePassword(req.user.id, currentPassword, newPassword);
  res.status(200).json({ status: 'success', message: 'Password updated successfully' });
});

exports.deleteAccount = catchAsync(async (req, res) => {
  await userService.deleteUser(req.user.id, String(req.body?.password || ''));
  res.status(204).end();
});
