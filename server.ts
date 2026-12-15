import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type Request } from 'express';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral HMAC key if ADMIN_SESSION_SECRET is not provided in environment
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

interface ClaimedPasscodeRecord {
  saltHex: string;
  hashHex: string;
}

let claimedPasscode: ClaimedPasscodeRecord | null = null;

// Simple in-memory rate limiting for passcode attempts
const attemptMap = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 10;
const WINDOW_MS = 5 * 60 * 1000;

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

function isRateLimited(clientKey: string): boolean {
  const now = Date.now();
  const entry = attemptMap.get(clientKey);
  if (!entry || now > entry.resetAt) {
    attemptMap.set(clientKey, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_ATTEMPTS;
}

function clearRateLimit(clientKey: string): void {
  attemptMap.delete(clientKey);
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function hashPasscodeScrypt(passcode: string, saltHex: string): string {
  return crypto.scryptSync(passcode, saltHex, 64).toString('hex');
}

function verifyPasscodeAgainstEnv(input: string, envPasscode: string): boolean {
  const digestA = crypto.createHash('sha256').update(input, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(envPasscode, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function verifyPasscodeAgainstClaimed(input: string, record: ClaimedPasscodeRecord): boolean {
  const derivedHex = hashPasscodeScrypt(input, record.saltHex);
  const bufA = Buffer.from(derivedHex, 'hex');
  const bufB = Buffer.from(record.hashHex, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function issueAdminToken(): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const nonce = crypto.randomBytes(16).toString('hex');
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', exp: expiresAt, jti: nonce }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

function verifyAdminToken(authHeader: string | undefined): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { role?: string; exp?: number };
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  // Check whether an admin passcode is configured via env or first-run claim
  app.get('/api/admin/status', (_req, res) => {
    const envSet = Boolean(getEnvPasscode());
    const configured = envSet || Boolean(claimedPasscode);
    res.json({
      configured,
      source: envSet ? 'env' : claimedPasscode ? 'claimed' : 'none',
    });
  });

  // First-run setup route: atomically hashes & claims initial passcode when ADMIN_PASSCODE is unset
  app.post('/api/admin/bootstrap', (req, res) => {
    if (getEnvPasscode() || claimedPasscode) {
      res.status(409).json({
        error: 'Kata laluan admin telah ditetapkan.',
      });
      return;
    }

    const raw = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (raw.length < 4 || raw.length > 64) {
      res.status(400).json({
        error: 'Kata laluan mesti mengandungi 4 hingga 64 aksara.',
      });
      return;
    }

    const saltHex = crypto.randomBytes(16).toString('hex');
    const hashHex = hashPasscodeScrypt(raw, saltHex);
    claimedPasscode = { saltHex, hashHex };

    const session = issueAdminToken();
    res.json(session);
  });

  // Server-side verification route for Admin Dashboard passcode
  app.post('/api/admin/verify', (req, res) => {
    const clientKey = getClientKey(req);
    if (isRateLimited(clientKey)) {
      res.status(429).json({
        error: 'Terlalu banyak cubaan. Sila tunggu beberapa minit.',
      });
      return;
    }

    const raw = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!raw || raw.length > 64) {
      res.status(400).json({ error: 'Sila masukkan kata laluan yang sah.' });
      return;
    }

    const envPasscode = getEnvPasscode();
    let valid = false;
    if (envPasscode) {
      valid = verifyPasscodeAgainstEnv(raw, envPasscode);
    } else if (claimedPasscode) {
      valid = verifyPasscodeAgainstClaimed(raw, claimedPasscode);
    } else {
      res.status(400).json({
        error: 'Kata laluan admin belum ditetapkan.',
      });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Kata laluan admin tidak sah.' });
      return;
    }

    clearRateLimit(clientKey);
    const session = issueAdminToken();
    res.json(session);
  });

  // Validate active Bearer token
  app.get('/api/admin/session', (req, res) => {
    if (!verifyAdminToken(req.headers.authorization)) {
      res.status(401).json({ valid: false });
      return;
    }
    res.json({ valid: true });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Not Found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Duitku server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
