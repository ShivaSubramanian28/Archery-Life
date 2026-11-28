import bcrypt from 'bcryptjs';
import { config } from '../config.js';
import { User } from '../models/index.js';
import { ensureStats } from './progress.js';

/**
 * Creates an account, or (with resetPassword) sets a new password on an existing one.
 * Passwords set here skip the sign-up strength rules: the server owner chooses them.
 */
export async function upsertAccount(emailIn: string, password: string, displayName?: string, opts: { resetPassword?: boolean } = {}) {
  const email = emailIn.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) throw new Error(`"${emailIn}" is not an email address`);
  if (!password) throw new Error(`No password given for ${email}`);
  const existing = await User.findOne({ email });
  if (existing) {
    if (!opts.resetPassword) return 'exists' as const;
    existing.passwordHash = await bcrypt.hash(password, 12);
    existing.tokenVersion = (existing.tokenVersion ?? 0) + 1;
    await existing.save();
    return 'reset' as const;
  }
  const name = displayName?.trim() || email.split('@')[0].replace(/^./, (c) => c.toUpperCase());
  const user = await User.create({
    email, passwordHash: await bcrypt.hash(password, 12), displayName: name, timezone: config.defaultTimezone,
    role: config.adminEmails.includes(email) ? 'admin' : 'user',
  });
  await ensureStats(user._id);
  return 'created' as const;
}

/**
 * SEED_ACCOUNTS="anju@example.com:pass:Anju, ravi@example.com:pass:Ravi" creates missing accounts at start-up
 * (useful on hosts without a shell). Existing accounts are never changed.
 */
export async function seedAccountsFromEnv(spec = process.env.SEED_ACCOUNTS ?? '') {
  for (const item of spec.split(',').map((s) => s.trim()).filter(Boolean)) {
    const parts = item.split(':');
    const email = parts[0];
    const name = parts.length > 2 ? parts[parts.length - 1] : undefined;
    const password = parts.slice(1, parts.length > 2 ? -1 : undefined).join(':');
    try {
      const r = await upsertAccount(email, password, name);
      if (r === 'created') console.log(`[accounts] created ${email.trim().toLowerCase()}`);
    } catch (e) {
      console.error('[accounts] SEED_ACCOUNTS entry skipped:', (e as Error).message);
    }
  }
}
