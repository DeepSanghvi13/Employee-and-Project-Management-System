import mongoose from 'mongoose';

/**
 * Connect to MongoDB using MONGO_URI from environment variables.
 * Exits the process on connection failure so startup issues fail fast.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI is not defined in environment variables.');
  }

  // Force IPv4 so "localhost" works reliably alongside Windows MongoDB default bindIp (127.0.0.1)
  const conn = await mongoose.connect(mongoUri, { family: 4 });
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};

export default connectDB;
