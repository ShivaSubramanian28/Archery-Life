/**
 * Create an account, or reset its password if it already exists.
 *   npm run add-user -- <email> <password> [display name]
 * Works whether or not the app is running. Uses MONGODB_URI when set (e.g. Atlas).
 */
import mongoose from 'mongoose';
import { config } from '../config.js';
import { connectDb, disconnectDb } from '../db.js';
import { upsertAccount } from '../services/accounts.js';

const [email, password, ...nameParts] = process.argv.slice(2);
if (!email || !password) {
  console.error('Usage: npm run add-user -- <email> <password> [display name]');
  process.exit(1);
}

async function connect() {
  if (config.mongoUri) return connectDb();
  try {
    // the app is running: use its embedded database
    await mongoose.connect('mongodb://127.0.0.1:27027/archeryverse', { dbName: 'archeryverse', serverSelectionTimeoutMS: 1500 });
  } catch {
    await mongoose.disconnect().catch(() => {});
    await connectDb();
  }
}

try {
  await connect();
  const r = await upsertAccount(email, password, nameParts.join(' '), { resetPassword: true });
  console.log(r === 'created' ? `Created ${email.toLowerCase()}.` : `Password reset for ${email.toLowerCase()} (signed out of other devices).`);
} catch (e) {
  console.error((e as Error).message);
  process.exitCode = 1;
} finally {
  await disconnectDb();
}
