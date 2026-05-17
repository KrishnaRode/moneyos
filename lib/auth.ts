// Local authentication: bcrypt + HMAC-signed cookies + recovery codes + progressive lockout.
//
// Threat model this protects against:
//   - Casual snooping by someone with brief access to the laptop while you're logged in.
//   - Accidental data mixing when multiple people share the same install.
//   - Session theft via XSS (httpOnly cookie).
//   - Brute force at the API surface (progressive delays + lockout).
//
// What it does NOT protect against:
//   - Someone copying prisma/dev.db off the laptop. The SQLite file is plain bytes.
//     For at-rest protection, enable macOS FileVault / Windows BitLocker / LUKS.

import { cookies } from "next/headers";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "./db";
import type { UserProfile } from "@prisma/client";

const SESSION_COOKIE = "moneyos_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours sliding window
const BCRYPT_ROUNDS = 12;

let warnedAboutMissingSecret = false;

function getSecret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "SESSION_SECRET env var is missing or too short (needs >=32 chars). " +
        "Generate one with: openssl rand -hex 48"
      );
    }
    // Dev only — print a loud warning on first use so it can't pass silently.
    if (!warnedAboutMissingSecret) {
      warnedAboutMissingSecret = true;
      // eslint-disable-next-line no-console
      console.warn(
        "\n\x1b[33m⚠  SESSION_SECRET is missing or too short.\x1b[0m\n" +
        "   Using an insecure dev fallback — sessions are forgeable in this state.\n" +
        "   Fix: add this line to .env (generate fresh with `openssl rand -hex 48`):\n" +
        "        SESSION_SECRET=\"<96-hex-chars>\"\n"
      );
    }
    return "insecure-dev-fallback-do-not-use-in-prod-7f2c6d8b1a9e4f5b3c7d2e6a8b1f4c9d";
  }
  return s;
}

// ---- Password hashing ----

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  if (!hash) return false;
  try {
    return await bcrypt.compare(plain, hash);
  } catch {
    return false;
  }
}

// ---- Recovery codes ----

export function generateRecoveryCodes(count = 10): string[] {
  const codes: string[] = [];
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I/L for legibility
  for (let i = 0; i < count; i++) {
    const bytes = crypto.randomBytes(12);
    let s = "";
    for (let j = 0; j < 12; j++) s += alphabet[bytes[j] % alphabet.length];
    codes.push(`${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}`);
  }
  return codes;
}

export async function hashRecoveryCodes(codes: string[]): Promise<string[]> {
  return Promise.all(codes.map((c) => bcrypt.hash(normalizeRecoveryCode(c), 10)));
}

export function normalizeRecoveryCode(input: string): string {
  return input.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
}

export async function tryConsumeRecoveryCode(
  profile: { id: string; recoveryCodeHashes: string | null },
  input: string
): Promise<boolean> {
  const code = normalizeRecoveryCode(input);
  if (code.length !== 12) return false;
  const hashes: string[] = profile.recoveryCodeHashes ? JSON.parse(profile.recoveryCodeHashes) : [];
  for (let i = 0; i < hashes.length; i++) {
    if (await bcrypt.compare(code, hashes[i])) {
      // Mark this code as used by removing it.
      const remaining = hashes.filter((_, idx) => idx !== i);
      await prisma.userProfile.update({
        where: { id: profile.id },
        data: { recoveryCodeHashes: JSON.stringify(remaining) },
      });
      return true;
    }
  }
  return false;
}

// ---- Sessions (signed cookie, stateless) ----

interface SessionPayload {
  profileId: string;
  iat: number; // issued-at unix seconds
  exp: number; // expiry unix seconds
}

function b64url(buf: Buffer | string): string {
  return Buffer.from(buf as any)
    .toString("base64")
    .replace(/=+$/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}
function b64urlDecode(s: string): Buffer {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Buffer.from(s, "base64");
}

function sign(payload: SessionPayload): string {
  const body = b64url(JSON.stringify(payload));
  const sig = b64url(crypto.createHmac("sha256", getSecret()).update(body).digest());
  return `${body}.${sig}`;
}

function verify(token: string): SessionPayload | null {
  const dot = token.indexOf(".");
  if (dot < 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = b64url(crypto.createHmac("sha256", getSecret()).update(body).digest());
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const payload = JSON.parse(b64urlDecode(body).toString("utf-8")) as SessionPayload;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function createSession(profileId: string): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  const token = sign({ profileId, iat: now, exp: now + SESSION_TTL_SECONDS });
  cookies().set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  cookies().set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function readSession(): Promise<SessionPayload | null> {
  const c = cookies().get(SESSION_COOKIE);
  if (!c) return null;
  return verify(c.value);
}

export async function getCurrentProfile(): Promise<UserProfile | null> {
  const sess = await readSession();
  if (!sess) return null;
  const profile = await prisma.userProfile.findUnique({ where: { id: sess.profileId } });
  if (!profile) return null;
  // Enforce idle auto-lock.
  if (profile.lastUnlockedAt && profile.idleTimeoutMin > 0) {
    const idleMin = (Date.now() - new Date(profile.lastUnlockedAt).getTime()) / 60000;
    if (idleMin > profile.idleTimeoutMin) {
      await destroySession();
      return null;
    }
  }
  // Sliding session refresh + activity bump.
  await prisma.userProfile.update({
    where: { id: profile.id },
    data: { lastUnlockedAt: new Date() },
  });
  return profile;
}

export async function requireProfile(): Promise<UserProfile> {
  const p = await getCurrentProfile();
  if (!p) throw new AuthError("UNAUTHORIZED");
  return p;
}

export class AuthError extends Error {
  constructor(public code: "UNAUTHORIZED" | "LOCKED" | "INVALID") {
    super(code);
  }
}

// ---- Brute-force lockout ----

const LOCKOUT_TIERS: { attempts: number; minutes: number }[] = [
  { attempts: 5, minutes: 5 },
  { attempts: 10, minutes: 30 },
  { attempts: 15, minutes: 240 },
];

export interface LockoutState {
  locked: boolean;
  unlocksAt?: Date;
  attemptsLeft?: number;
}

export function evaluateLockout(profile: { failedAttempts: number; lockedUntil: Date | null }): LockoutState {
  if (profile.lockedUntil && new Date(profile.lockedUntil) > new Date()) {
    return { locked: true, unlocksAt: profile.lockedUntil };
  }
  const nextTier = LOCKOUT_TIERS.find((t) => t.attempts > profile.failedAttempts);
  return { locked: false, attemptsLeft: nextTier ? nextTier.attempts - profile.failedAttempts : 0 };
}

export async function registerFailedAttempt(profileId: string): Promise<LockoutState> {
  const profile = await prisma.userProfile.update({
    where: { id: profileId },
    data: { failedAttempts: { increment: 1 } },
  });
  const tier = [...LOCKOUT_TIERS].reverse().find((t) => profile.failedAttempts >= t.attempts);
  if (tier) {
    const unlocksAt = new Date(Date.now() + tier.minutes * 60_000);
    await prisma.userProfile.update({
      where: { id: profileId },
      data: { lockedUntil: unlocksAt },
    });
    return { locked: true, unlocksAt };
  }
  return evaluateLockout(profile);
}

export async function resetAttempts(profileId: string): Promise<void> {
  await prisma.userProfile.update({
    where: { id: profileId },
    data: { failedAttempts: 0, lockedUntil: null, lastUnlockedAt: new Date() },
  });
}

// ---- Constant-time delay helper to slow brute-force probes ----
export async function delay(ms: number) {
  await new Promise((r) => setTimeout(r, ms));
}
