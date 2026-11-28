import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_ROOT = path.resolve(here, '..');
export const DATA_DIR = path.join(SERVER_ROOT, '.data');

const env = process.env;
const isProd = env.NODE_ENV === 'production';

if (isProd && (!env.JWT_SECRET || env.JWT_SECRET.startsWith('change-me'))) {
  throw new Error('JWT_SECRET must be set to a strong secret in production');
}

/** tests ignore local access restrictions in server/.env */
const isTestEnv = env.NODE_ENV === 'test' || !!env.VITEST;

export const config = {
  isProd,
  isTest: env.NODE_ENV === 'test' || !!env.VITEST,
  port: Number(env.PORT ?? 4000),
  /** set when served over HTTPS (behind TLS): enables HSTS and upgrade-insecure-requests. Leave off for plain-HTTP LAN use. */
  httpsOnly: env.HTTPS_ONLY === 'true',
  mongoUri: env.MONGODB_URI || '',
  jwtSecret: env.JWT_SECRET || 'dev-insecure-secret',
  jwtExpiresIn: env.JWT_EXPIRES_IN || '7d',
  /** Number of reverse proxies in front of the app (1 = Render/ngrok; 2 = Vercel rewrite → Render). */
  trustProxy: env.TRUST_PROXY ? Math.max(0, Number(env.TRUST_PROXY) || 0) : 1,
  /** false = no self sign-up; accounts are created with `npm run add-user`. */
  registrationOpen: isTestEnv || env.REGISTRATION_OPEN !== 'false',
  /** If set, only these emails can log in (comma separated). Empty = everyone. */
  loginAllowlist: (isTestEnv ? '' : env.LOGIN_ALLOWLIST || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
  /** timezone for accounts created by the owner (streak day boundary; users can change it) */
  defaultTimezone: env.DEFAULT_TIMEZONE || 'Asia/Kolkata',
  clientOrigin: (env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()),
  ai: {
    provider: (env.AI_PROVIDER || 'local') as 'anthropic' | 'local',
    model: env.AI_MODEL || 'claude-opus-5-5',
    hasKey: !!env.ANTHROPIC_API_KEY,
  },
  sync: {
    enabled: (env.SYNC_ENABLED ?? 'true') === 'true',
    cron: env.SYNC_CRON || '15 3 * * *',
  },
  vapid: {
    publicKey: env.VAPID_PUBLIC_KEY || '',
    privateKey: env.VAPID_PRIVATE_KEY || '',
    subject: env.VAPID_SUBJECT || 'mailto:admin@example.com',
  },
  adminEmails: (env.ADMIN_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
};
