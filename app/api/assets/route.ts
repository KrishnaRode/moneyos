import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";

export const GET = withProfile(async (profile) =>
  NextResponse.json(await prisma.asset.findMany({ where: { profileId: profile.id }, orderBy: { value: "desc" } }))
);

export const POST = withProfile(async (profile, req: NextRequest) => {
  const b = await req.json();
  return NextResponse.json(
    await prisma.asset.create({
      data: {
        profileId: profile.id,
        name: b.name,
        type: b.type || "other",
        value: parseFloat(b.value || 0),
        currency: b.currency || profile.currency,
        acquiredOn: b.acquiredOn ? new Date(b.acquiredOn) : null,
        notes: b.notes || null,
      },
    })
  );
});
