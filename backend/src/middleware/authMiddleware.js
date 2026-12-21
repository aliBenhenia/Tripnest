const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const User = require('../models/User');
const catchAsync = require('../utils/catchAsync');

exports.protect = catchAsync(async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new AppError('You are not logged in. Please log in to get access.', 401);

  let id;
  try {
    ({ id } = jwt.verify(token, env.jwtSecret));
  } catch (error) {
    throw new AppError(error.name === 'TokenExpiredError'
      ? 'Your session has expired. Please log in again.'
      : 'Invalid token. Please log in again.', 401);
  }
  req.user = await User.findById(id);
  if (!req.user) throw new AppError('The user belonging to this token no longer exists.', 401);
  next();
});

/** At most maxRequests per address in the window (counted per server instance). */
exports.rateLimiter = (maxRequests, windowMs) => {
  const visits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (visits.size > 5000) {
      for (const [ip, times] of visits) if (times.at(-1) < now - windowMs) visits.delete(ip);
    }
    const recent = (visits.get(req.ip) || []).filter((time) => time > now - windowMs);
    if (recent.length >= maxRequests) {
      return next(new AppError('Too many requests, please try again later.', 429));
    }
    recent.push(now);
    visits.set(req.ip, recent);
    next();
  };
};
