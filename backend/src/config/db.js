const mongoose = require('mongoose');
const { mongoUri } = require('./env');

// Values from a request can never be read as query operators ({ "$ne": null }).
mongoose.set('sanitizeFilter', true);

let connecting = null;

/** Connects once per server instance; a failed attempt is retried by the next request. */
const connectDB = () => {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  connecting ??= mongoose
    .connect(mongoUri, {
      dbName: /^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]+)/.exec(mongoUri)?.[1] || 'tripnest',
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 5,
    })
    .finally(() => { connecting = null; });
  return connecting;
};

module.exports = connectDB;
