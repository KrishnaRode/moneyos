import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  getCurrentProfile,
  hashPassword,
  verifyPassword,
  generateRecoveryCodes,
  hashRecoveryCodes,
  resetAttempts,
} from "@/lib/auth";
import { checkPassword } from "@/lib/password-strength";

export async function POST(req: NextRequest) {
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const body = await req.json();
  const oldPassword = body.oldPassword || "";
  const newPassword = body.newPassword || "";
  const regenerateRecovery = !!body.regenerateRecovery;

  const ok = await verifyPassword(oldPassword, profile.passwordHash);
  if (!ok) return NextResponse.json({ error: "Current password is incorrect" }, { status: 401 });

  const check = checkPassword(newPassword, { name: profile.name });
  if (!check.ok) {
    return NextResponse.json(
      { error: "New password is too weak", details: check.errors, score: check.score },
      { status: 400 }
    );
  }
  if (await verifyPassword(newPassword, profile.passwordHash)) {
    return NextResponse.json({ error: "New password must differ from the old one" }, { status: 400 });
  }

  const passwordHash = await hashPassword(newPassword);
  let newCodes: string[] | undefined;
  let recoveryCodeHashes: string | undefined;

  if (regenerateRecovery) {
    newCodes = generateRecoveryCodes(10);
    const hashes = await hashRecoveryCodes(newCodes);
    recoveryCodeHashes = JSON.stringify(hashes);
  }

  await prisma.userProfile.update({
    where: { id: profile.id },
    data: {
      passwordHash,
      passwordChangedAt: new Date(),
      ...(recoveryCodeHashes ? { recoveryCodeHashes } : {}),
    },
  });
  await resetAttempts(profile.id);

  return NextResponse.json({ ok: true, ...(newCodes ? { recoveryCodes: newCodes } : {}) });
}
