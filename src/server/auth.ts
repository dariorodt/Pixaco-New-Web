import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { claimAdminPasswordHash, getAdminPasswordHash } from './db.ts';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_FALLBACK_SECRET;
}

export function getEnvAdminPasscode(): string {
  return process.env.ADMIN_PASSCODE?.trim() || '';
}

export function hashPasscode(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPasscodeHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hexHash, 'hex');
  if (derivedBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, storedBuf);
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export async function getAuthBootstrapStatus(): Promise<{
  configuredViaEnv: boolean;
  needsSetup: boolean;
}> {
  if (getEnvAdminPasscode().length > 0) {
    return { configuredViaEnv: true, needsSetup: false };
  }
  const hasDbHash = (await getAdminPasswordHash()) !== null;
  return {
    configuredViaEnv: false,
    needsSetup: !hasDbHash,
  };
}

export async function verifyAdminCredentials(passcode: string): Promise<boolean> {
  const envPasscode = getEnvAdminPasscode();
  if (envPasscode.length > 0) {
    return timingSafeStringEqual(passcode, envPasscode);
  }
  const dbHash = await getAdminPasswordHash();
  if (!dbHash) return false;
  return verifyPasscodeHash(passcode, dbHash);
}

export async function setupInitialAdminPasscode(passcode: string): Promise<{
  ok: boolean;
  reason?: 'already_configured' | 'invalid_length';
}> {
  if (
    getEnvAdminPasscode().length > 0 ||
    (await getAdminPasswordHash()) !== null
  ) {
    return { ok: false, reason: 'already_configured' };
  }
  if (passcode.length < 8 || passcode.length > 128) {
    return { ok: false, reason: 'invalid_length' };
  }
  const hashed = hashPasscode(passcode);
  const claimed = await claimAdminPasswordHash(hashed);
  if (!claimed) {
    return { ok: false, reason: 'already_configured' };
  }
  return { ok: true };
}

export function signAdminToken(): { token: string; expiresAt: string } {
  const now = Date.now();
  const exp = now + TOKEN_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ sub: 'pixaco-admin', iat: now, exp }),
    'utf8'
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return {
    token: `${payload}.${signature}`,
    expiresAt: new Date(exp).toISOString(),
  };
}

export function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, providedSig] = parts;
  if (!payload || !providedSig) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');

  const bufA = Buffer.from(providedSig, 'utf8');
  const bufB = Buffer.from(expectedSig, 'utf8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return false;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    if (decoded.sub !== 'pixaco-admin' || typeof decoded.exp !== 'number') {
      return false;
    }
    return Date.now() < decoded.exp;
  } catch {
    return false;
  }
}

export function requireAdminAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesión administrativa requerida.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Token inválido o expirado. Inicie sesión nuevamente.' });
    return;
  }

  next();
}
