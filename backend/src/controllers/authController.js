const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

const text = (value) => (typeof value === 'string' ? value : '');

/** New access and refresh tokens; the refresh token is remembered so it works only once. */
const issueTokens = async (user) => {
  const accessToken = jwt.sign({ id: user.id }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
  const refreshToken = jwt.sign({ id: user.id, jti: crypto.randomUUID() }, env.jwtRefreshSecret, { expiresIn: '30d' });
  await User.updateOne({ _id: user.id }, { refreshToken });
  return { accessToken, refreshToken };
};

exports.register = catchAsync(async (req, res) => {
  const username = text(req.body.username).trim();
  const email = text(req.body.email).trim().toLowerCase();
  const password = text(req.body.password);

  if (await User.exists({ email })) throw new AppError('This email is already registered. Please log in instead.', 409);
  if (await User.exists({ username })) throw new AppError('This username is already taken.', 409);

  const user = await User.create({ username, email, password });
  const tokens = await issueTokens(user);
  res.status(201).json({ status: 'success', data: { user, ...tokens } });
});

exports.login = catchAsync(async (req, res) => {
  const email = text(req.body.email).trim().toLowerCase();
  const password = text(req.body.password);
  if (!email || !password) throw new AppError('Please provide email and password', 400);

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw new AppError('Incorrect email or password', 401);

  const tokens = await issueTokens(user);
  res.status(200).json({ status: 'success', data: { user, ...tokens } });
});

exports.refreshToken = catchAsync(async (req, res) => {
  const refreshToken = text(req.body.refreshToken);
  if (!refreshToken) throw new AppError('Please provide refresh token', 400);

  let id;
  try {
    ({ id } = jwt.verify(refreshToken, env.jwtRefreshSecret));
  } catch {
    throw new AppError('Invalid refresh token', 401);
  }
  const user = await User.findOne({ _id: id, refreshToken });
  if (!user) throw new AppError('Invalid refresh token', 401);
  res.status(200).json({ status: 'success', data: await issueTokens(user) });
});

exports.logout = catchAsync(async (req, res) => {
  await User.updateOne({ _id: req.user.id }, { $unset: { refreshToken: 1 } });
  res.status(200).json({ status: 'success', message: 'Logged out successfully' });
});

exports.getCurrentUser = (req, res) => {
  res.status(200).json({ status: 'success', data: { user: req.user } });
};
