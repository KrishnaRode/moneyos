import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile, scopeOf } from "@/lib/api-auth";
import { verifyPassword, destroySession } from "@/lib/auth";

// Wipes ALL data for the CURRENT profile but keeps the profile + password intact.
// Requires re-entering the password for the active profile.

export const POST = withProfile(async (profile, req: NextRequest) => {
  const body = await req.json().catch(() => ({}));
  const password = body.password || "";
  const ok = await verifyPassword(password, profile.passwordHash);
  if (!ok) return NextResponse.json({ error: "Password incorrect" }, { status: 401 });

  const scope = scopeOf(profile);
  // Cascade via FK relations does NOT apply here since we're not deleting the
  // profile. Delete in dependency order.
  await prisma.chatMessage.deleteMany({ where: { session: { profileId: profile.id } } });
  await prisma.chatSession.deleteMany({ where: scope });
  await prisma.importRow.deleteMany({ where: { importBatch: { profileId: profile.id } } });
  await prisma.transaction.deleteMany({ where: scope });
  await prisma.importBatch.deleteMany({ where: scope });
  await prisma.asset.deleteMany({ where: scope });
  await prisma.liability.deleteMany({ where: scope });
  await prisma.investment.deleteMany({ where: scope });
  await prisma.subscription.deleteMany({ where: scope });
  await prisma.bill.deleteMany({ where: scope });
  await prisma.loan.deleteMany({ where: scope });
  await prisma.budget.deleteMany({ where: scope });
  await prisma.financialGoal.deleteMany({ where: scope });
  await prisma.account.deleteMany({ where: scope });
  return NextResponse.json({ ok: true });
});
