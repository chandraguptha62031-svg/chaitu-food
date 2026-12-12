const mongoose = require('mongoose');

let memoryServer = null;

async function connectDB() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/chaitu_foods';
  const allowMemory = process.env.ALLOW_MEMORY_DB === 'true';

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 3000,
    });
    console.log(`MongoDB connected: ${mongoose.connection.host}`);
    return { mode: 'external', uri: mongoUri };
  } catch (err) {
    if (!allowMemory) {
      console.error('MongoDB connection failed:', err.message);
      throw err;
    }

    console.warn(`Primary MongoDB unavailable (${err.message}). Starting embedded MongoDB Memory Server for development...`);
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbName: 'chaitu_foods',
      },
    });
    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    console.log(`Embedded MongoDB connected: ${memUri}`);
    return { mode: 'memory', uri: memUri };
  }
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
  }
}

module.exports = { connectDB, disconnectDB };
