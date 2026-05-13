const mongoose = require('mongoose');
const logger = require('../utils/logger');

/**
 * connectDB — Establishes the Mongoose connection to MongoDB Atlas.
 *
 * Reads MONGODB_URI from the environment. If the connection fails the
 * process exits with code 1 so the container / PM2 restarts cleanly
 * instead of running with no database.
 *
 * @returns {Promise<void>}
 */
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    logger.info('MongoDB connected', { uri: process.env.MONGODB_URI?.split('@').pop() });
  } catch (err) {
    logger.error('MongoDB connection failed', { error: err.message });
    process.exit(1);
  }
};

module.exports = connectDB;
