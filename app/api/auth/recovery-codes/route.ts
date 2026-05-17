import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  getCurrentProfile,
  verifyPassword,
  generateRecoveryCodes,
  hashRecoveryCodes,
} from "@/lib/auth";

// View remaining count + regenerate. Regeneration requires re-entering password.

export async function GET() {
  const p = await getCurrentProfile();
  if (!p) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const hashes: string[] = p.recoveryCodeHashes ? JSON.parse(p.recoveryCodeHashes) : [];
  return NextResponse.json({ remaining: hashes.length });
}

export async function POST(req: NextRequest) {
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const body = await req.json();
  const password = body.password || "";
  const ok = await verifyPassword(password, profile.passwordHash);
  if (!ok) return NextResponse.json({ error: "Password incorrect" }, { status: 401 });

  const codes = generateRecoveryCodes(10);
  const hashes = await hashRecoveryCodes(codes);
  await prisma.userProfile.update({
    where: { id: profile.id },
    data: { recoveryCodeHashes: JSON.stringify(hashes) },
  });
  return NextResponse.json({ recoveryCodes: codes });
}
