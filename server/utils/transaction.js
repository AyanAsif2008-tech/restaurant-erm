import mongoose from 'mongoose';

/** Runs `work(session)` so that all of its writes succeed together or not at all. */
export async function inTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => { result = await work(session); });
    return result;
  } finally {
    await session.endSession();
  }
}
