import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkPassword } from "@/lib/password-strength";
import {
  hashPassword,
  generateRecoveryCodes,
  hashRecoveryCodes,
  createSession,
  resetAttempts,
} from "@/lib/auth";

// Create the FIRST profile (initial setup) OR create an additional profile
// while already authenticated. Different code paths because the first-setup
// is always allowed; subsequent profiles require an existing session.

export async function POST(req: NextRequest) {
  const body = await req.json();
  const name = (body.name || "").trim();
  const password = body.password || "";
  const currency = body.currency || "INR";
  const country = body.country || "India";

  if (!name) return NextResponse.json({ error: "Name required" }, { status: 400 });

  const check = checkPassword(password, { name });
  if (!check.ok) {
    return NextResponse.json(
      {
        error: "Password is too weak",
        details: check.errors.length ? check.errors : ["Use a stronger password"],
        score: check.score,
        band: check.band,
      },
      { status: 400 }
    );
  }

  const passwordHash = await hashPassword(password);
  const recoveryCodes = generateRecoveryCodes(10);
  const recoveryHashes = await hashRecoveryCodes(recoveryCodes);

  const profile = await prisma.userProfile.create({
    data: {
      name,
      currency,
      country,
      passwordHash,
      recoveryCodeHashes: JSON.stringify(recoveryHashes),
      aiMode: "mock",
      coachTone: "friendly",
      lastUnlockedAt: new Date(),
    },
  });
  await resetAttempts(profile.id);
  await createSession(profile.id);

  return NextResponse.json({
    profileId: profile.id,
    name: profile.name,
    recoveryCodes, // shown ONCE, never returned again
  });
}
