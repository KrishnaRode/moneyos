import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  verifyPassword,
  createSession,
  registerFailedAttempt,
  resetAttempts,
  evaluateLockout,
  delay,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const profileId = body.profileId as string | undefined;
  const password = (body.password as string) || "";

  if (!profileId || !password) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const profile = await prisma.userProfile.findUnique({ where: { id: profileId } });
  if (!profile) {
    // Constant-time-ish delay to avoid easy profile enumeration timing.
    await delay(400);
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  const lock = evaluateLockout(profile);
  if (lock.locked) {
    return NextResponse.json(
      {
        error: "This profile is locked due to repeated failed attempts.",
        unlocksAt: lock.unlocksAt,
        locked: true,
      },
      { status: 423 }
    );
  }

  const ok = await verifyPassword(password, profile.passwordHash);
  if (!ok) {
    const state = await registerFailedAttempt(profile.id);
    await delay(400); // slow probes
    return NextResponse.json(
      {
        error: "Invalid credentials",
        attemptsLeft: state.attemptsLeft,
        locked: state.locked,
        unlocksAt: state.unlocksAt,
      },
      { status: 401 }
    );
  }

  await resetAttempts(profile.id);
  await createSession(profile.id);

  return NextResponse.json({
    profileId: profile.id,
    name: profile.name,
    onboarded: profile.onboarded,
  });
}
