import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  hashPassword,
  tryConsumeRecoveryCode,
  generateRecoveryCodes,
  hashRecoveryCodes,
  createSession,
  resetAttempts,
  delay,
} from "@/lib/auth";
import { checkPassword } from "@/lib/password-strength";

// Two-step flow:
// 1. POST with profileId + recoveryCode  → verifies the code is valid
//    (consumed only if also resetting password in same request).
// 2. POST with profileId + recoveryCode + newPassword → resets password,
//    consumes the code, signs the user in.

export async function POST(req: NextRequest) {
  const body = await req.json();
  const profileId = body.profileId as string | undefined;
  const recoveryCode = (body.recoveryCode as string) || "";
  const newPassword = body.newPassword as string | undefined;

  if (!profileId || !recoveryCode) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const profile = await prisma.userProfile.findUnique({ where: { id: profileId } });
  if (!profile) {
    await delay(400);
    return NextResponse.json({ error: "Invalid recovery code" }, { status: 401 });
  }

  // Step 1: validation only. We don't consume the code yet.
  if (!newPassword) {
    // bcrypt compare each hash. This is intentionally slow; rate-limited by lockout state.
    const hashes: string[] = profile.recoveryCodeHashes ? JSON.parse(profile.recoveryCodeHashes) : [];
    const bcrypt = await import("bcryptjs");
    const normalized = recoveryCode.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
    let valid = false;
    for (const h of hashes) {
      if (await bcrypt.compare(normalized, h)) {
        valid = true;
        break;
      }
    }
    if (!valid) {
      await delay(400);
      return NextResponse.json({ error: "Invalid recovery code" }, { status: 401 });
    }
    return NextResponse.json({ ok: true, validated: true });
  }

  // Step 2: consume + reset.
  const check = checkPassword(newPassword, { name: profile.name });
  if (!check.ok) {
    return NextResponse.json(
      { error: "Password too weak", details: check.errors, score: check.score },
      { status: 400 }
    );
  }

  const consumed = await tryConsumeRecoveryCode(profile, recoveryCode);
  if (!consumed) {
    await delay(400);
    return NextResponse.json({ error: "Invalid or already-used recovery code" }, { status: 401 });
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.userProfile.update({
    where: { id: profile.id },
    data: { passwordHash, passwordChangedAt: new Date() },
  });
  await resetAttempts(profile.id);
  await createSession(profile.id);

  // Optionally hand back regenerated codes if user is out of recovery codes.
  const remaining: string[] = profile.recoveryCodeHashes
    ? JSON.parse(profile.recoveryCodeHashes)
    : [];
  let regeneratedCodes: string[] | undefined;
  if (remaining.length <= 1) {
    regeneratedCodes = generateRecoveryCodes(10);
    const hashes = await hashRecoveryCodes(regeneratedCodes);
    await prisma.userProfile.update({
      where: { id: profile.id },
      data: { recoveryCodeHashes: JSON.stringify(hashes) },
    });
  }

  return NextResponse.json({
    ok: true,
    profileId: profile.id,
    ...(regeneratedCodes ? { regeneratedCodes } : {}),
  });
}
