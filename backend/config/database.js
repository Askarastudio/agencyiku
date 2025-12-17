const mongoose = require('mongoose');
const { createIndexes } = require('./indexes');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log(`MongoDB Connected: ${conn.connection.host}`);

    // Create database indexes for optimal performance
    if (process.env.NODE_ENV !== 'test') {
      setTimeout(async () => {
        try {
          await createIndexes();
        } catch (error) {
          console.error('Error creating indexes:', error);
        }
      }, 2000); // Delay to ensure models are loaded
    }

  } catch (error) {
    console.error('Database connection error:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;