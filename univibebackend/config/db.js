// config/db.js
const mongoose = require('mongoose');
require('dotenv').config();

const RETRY_DELAY_MS = 5000;

// Keeps the server (and /health) alive on failure and retries instead of exiting.
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected...');
  } catch (err) {
    console.error(`MongoDB Connection Error: ${err.message}. Retrying in ${RETRY_DELAY_MS / 1000}s...`);
    setTimeout(connectDB, RETRY_DELAY_MS);
  }
};

module.exports = connectDB;
