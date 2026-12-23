import mongoose from 'mongoose';

let mongoMemoryServer = null;

const connectDB = async () => {
  const connString = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/labour_management';

  // 1. Try connecting to the specified MONGODB_URI or default local instance
  try {
    const conn = await mongoose.connect(connString, {
      autoIndex: true,
      serverSelectionTimeoutMS: 2000
    });
    console.log(`[Database] MongoDB Connected successfully: ${conn.connection.host}`);
    return conn;
  } catch (initialError) {
    if (process.env.MONGODB_URI && process.env.NODE_ENV === 'production') {
      console.error(`[Database Error] Production connection failed: ${initialError.message}`);
      process.exit(1);
    }

    const redactedConnString = connString.replace(
      /(mongodb(?:\+srv)?:\/\/[^:/?#]+:)(.+)(@[^/?#]+)/,
      '$1***$3'
    );
    console.warn(`[Database] Standard MongoDB connection to ${redactedConnString} failed (${initialError.message}).`);
    console.log('[Database] Initializing embedded In-Memory MongoDB Server for development...');

    try {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      mongoMemoryServer = await MongoMemoryServer.create({
        instance: { dbName: 'labour_management' }
      });
      const memoryUri = mongoMemoryServer.getUri();
      const conn = await mongoose.connect(memoryUri, { autoIndex: true });
      console.log(`[Database] Embedded In-Memory MongoDB connected successfully at: ${memoryUri}`);
      return conn;
    } catch (memError) {
      console.error(`[Database Error] In-Memory MongoDB fallback failed: ${memError.message}`);
      throw memError;
    }
  }
};

export const disconnectDB = async () => {
  await mongoose.disconnect();
  if (mongoMemoryServer) {
    await mongoMemoryServer.stop();
  }
};

export default connectDB;
