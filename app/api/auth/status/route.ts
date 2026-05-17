import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentProfile, evaluateLockout } from "@/lib/auth";

export async function GET() {
  const profiles = await prisma.userProfile.findMany({
    select: { id: true, name: true, currency: true, failedAttempts: true, lockedUntil: true, lastUnlockedAt: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  const current = await getCurrentProfile();

  const profileSummaries = profiles.map((p) => {
    const lock = evaluateLockout({ failedAttempts: p.failedAttempts, lockedUntil: p.lockedUntil });
    return {
      id: p.id,
      name: p.name,
      currency: p.currency,
      locked: lock.locked,
      unlocksAt: lock.unlocksAt,
      lastUnlockedAt: p.lastUnlockedAt,
      createdAt: p.createdAt,
    };
  });

  return NextResponse.json({
    needsSetup: profiles.length === 0,
    profileCount: profiles.length,
    profiles: profileSummaries,
    authenticated: !!current,
    currentProfile: current
      ? { id: current.id, name: current.name, currency: current.currency, onboarded: current.onboarded }
      : null,
  });
}
