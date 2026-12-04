const fs = require('fs');
const mongoose = require('mongoose');
const os = require('os');
const path = require('path');

let memoryServer;

async function connectDB() {
  const useEmbeddedMongo = process.env.USE_EMBEDDED_MONGO === 'true'
    || process.env.USE_IN_MEMORY_DB === 'true';

  if (!useEmbeddedMongo) {
    try {
      await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 4000 });
      console.log(`MongoDB connected (${mongoose.connection.name})`);
      return;
    } catch (error) {
      if (process.env.NODE_ENV === 'production') throw error;
      console.warn(`MongoDB unavailable (${error.message}); starting persistent local MongoDB for development.`);
    }
  }

  const serverRoot = path.resolve(__dirname, '..');
  const defaultDataRoot = process.env.LOCALAPPDATA || path.join(os.homedir(), '.local', 'share');
  const defaultDbPath = path.join(defaultDataRoot, 'PropFinder', 'mongodb');
  const dbPath = path.resolve(serverRoot, process.env.MONGO_DATA_DIR || defaultDbPath);
  fs.mkdirSync(dbPath, { recursive: true });
  const { MongoMemoryServer } = require('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create({
    instance: {
      dbName: process.env.MONGO_DB_NAME || 'realestate',
      dbPath,
      storageEngine: 'wiredTiger'
    }
  });
  await mongoose.connect(memoryServer.getUri(process.env.MONGO_DB_NAME || 'realestate'));
  console.log(`Persistent local MongoDB connected (${mongoose.connection.name})`);
  console.log(`MongoDB data files: ${dbPath}`);
}

async function disconnectDB() {
  if (memoryServer) {
    let shutdownError;
    if (mongoose.connection?.db) {
      try {
        await mongoose.connection.db.admin().command({ shutdown: 1, force: true, timeoutSecs: 1 });
      } catch (error) {
        const expectedShutdown = error?.code === 'ECONNRESET' || error?.message === 'read ECONNRESET';
        if (!expectedShutdown) {
          shutdownError = error;
        }
      }
    }

    await mongoose.disconnect();
    await memoryServer.stop({ doCleanup: false });
    memoryServer = null;
    if (shutdownError) throw shutdownError;
    return;
  }

  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
