const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const env = require('./config/env');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const planner = require('./routes/planner');
const stops = require('./routes/stops');
const saves = require('./routes/saves');
const places = require('./routes/places');
const errHandler = require('./middleware/errHandler');
const catchAsync = require('./utils/catchAsync');
const { protect } = require('./middleware/authMiddleware');
const { sendAvatar } = require('./middleware/uploadMiddleware');
const { redisClient, getCache, setCache } = require('./utils/cache');

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

// AI agents: Tripnest's public travel data as MCP tools (read-only, no account needed).
// Mounted before the site's CORS rule because any MCP client, anywhere, may call it.
app.use('/api/mcp', require('./routes/mcp'));

app.use(cors({ origin: env.corsOrigin.split(',') }));
app.use(express.json({ limit: '200kb' }));

// Answers belong to one person: nothing in between may keep a copy.
app.use((req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});

app.get('/api/health', async (req, res) => {
  try {
    await connectDB();
    await mongoose.connection.db.admin().ping();
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    console.error('Health check:', err.name);
    res.status(503).json({ status: 'error', database: 'unreachable' });
  }
});

// Public travel data. It works even when the database is away (the database only keeps copies).
app.use('/api/places', (req, res, next) => {
  connectDB().catch(() => {});
  next();
}, places);

// AI trip planner: plans from one sentence with Tripnest's own data. No account or database needed.
app.use('/api/agent', require('./routes/agent'));

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error('Database unreachable:', err.name);
    res.status(503).json({ message: 'The database is not reachable right now. Please try again in a moment.' });
  }
});

app.get('/uploads/:name', catchAsync(sendAvatar));

// Redis cache (optional): only GET, and per user.
const cached = (name, ttl) => async (req, res, next) => {
  if (req.method !== 'GET' || !redisClient) return next();
  const key = `${name}:${req.user.id}:${req.originalUrl}`;
  const hit = await getCache(key);
  if (hit) return res.json(hit);
  const send = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode < 400) setCache(key, body, ttl);
    return send(body);
  };
  next();
};

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/planner', protect, cached('planner', 300), planner);
app.use('/api/stops', protect, cached('stops', 600), stops);
app.use('/api/saves', protect, cached('saves', 300), saves);

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` });
});
app.use(errHandler);

// On Vercel the app is only exported; everywhere else it listens itself.
if (!env.hosted) {
  app.listen(env.port, () => console.log(`Server running at http://localhost:${env.port}`));
  connectDB().then(() => console.log('MongoDB connected'), (err) => console.error('MongoDB connection failed:', err.message));
}

module.exports = app;
