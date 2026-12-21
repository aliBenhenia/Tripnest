const crypto = require('crypto');
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const read = (...names) => names.map((n) => (process.env[n] || '').trim()).find(Boolean) || '';

const mongoUri = read('MONGO_URI', 'MONGODB_URI') || 'mongodb://localhost:27017/tripnest';

// Without secrets of their own, the tokens use one derived from the database address,
// which holds the database password: as secret, and the same on every server instance.
const derived = (label) => crypto.createHmac('sha256', mongoUri).update(label).digest('hex');

module.exports = {
  hosted: !!process.env.VERCEL,
  port: Number(read('PORT')) || 3001,
  mongoUri,
  redisUrl: read('REDIS_URL'),
  corsOrigin: read('CORS_ORIGIN') || 'http://localhost:3000',
  jwtSecret: read('JWT_SECRET') || derived('tripnest access token'),
  jwtRefreshSecret: read('JWT_REFRESH_SECRET') || derived('tripnest refresh token'),
  jwtExpiresIn: read('JWT_EXPIRES_IN') || '7d',
};
