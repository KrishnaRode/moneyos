import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";

export const GET = withProfile(async (profile) =>
  NextResponse.json(
    await prisma.subscription.findMany({ where: { profileId: profile.id }, orderBy: { nextRenewal: "asc" } })
  )
);

export const POST = withProfile(async (profile, req: NextRequest) => {
  const b = await req.json();
  return NextResponse.json(
    await prisma.subscription.create({
      data: {
        profileId: profile.id,
        name: b.name,
        amount: parseFloat(b.amount || 0),
        currency: b.currency || profile.currency,
        cycle: b.cycle || "monthly",
        nextRenewal: new Date(b.nextRenewal),
        category: b.category || null,
        active: b.active ?? true,
        notes: b.notes || null,
      },
    })
  );
});
