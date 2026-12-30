import mongoose from 'mongoose';
import { env } from './env.js';

let connecting = null;

/** Connects once and reuses the connection (important on serverless hosting). */
export function connectDb() {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  connecting ??= mongoose
    .connect(env.mongoUri, { maxPoolSize: 10, serverSelectionTimeoutMS: 10000 })
    .catch((error) => { connecting = null; throw error; });
  return connecting;
}
