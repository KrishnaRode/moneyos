import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";

export const GET = withProfile(async (profile) =>
  NextResponse.json(
    await prisma.account.findMany({ where: { profileId: profile.id }, orderBy: { createdAt: "asc" } })
  )
);

export const POST = withProfile(async (profile, req: NextRequest) => {
  const b = await req.json();
  return NextResponse.json(
    await prisma.account.create({
      data: {
        profileId: profile.id,
        name: b.name,
        type: b.type || "bank",
        institution: b.institution || null,
        openingBalance: parseFloat(b.openingBalance || 0),
        currentBalance: parseFloat(b.currentBalance ?? b.openingBalance ?? 0),
        currency: b.currency || profile.currency,
        notes: b.notes || null,
        active: b.active ?? true,
      },
    })
  );
});
