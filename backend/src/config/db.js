const mongoose = require('mongoose');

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
    console.log('MongoDB connected');
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
