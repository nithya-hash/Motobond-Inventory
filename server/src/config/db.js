const mongoose = require('mongoose');

/**
 * Connects to MongoDB using the MONGODB_URI env variable.
 * Exits the process on failure so the server never starts in a
 * broken state.
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      // useNewUrlParser and useUnifiedTopology are defaults in
      // Mongoose 8, kept here for explicit clarity.
    });

    console.log(`✅  MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌  MongoDB connection failed: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
