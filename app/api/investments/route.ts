import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";

export const GET = withProfile(async (profile) =>
  NextResponse.json(
    await prisma.investment.findMany({ where: { profileId: profile.id }, orderBy: { currentValue: "desc" } })
  )
);

export const POST = withProfile(async (profile, req: NextRequest) => {
  const b = await req.json();
  return NextResponse.json(
    await prisma.investment.create({
      data: {
        profileId: profile.id,
        name: b.name,
        type: b.type || "other",
        invested: parseFloat(b.invested || 0),
        currentValue: parseFloat(b.currentValue ?? b.invested ?? 0),
        units: b.units ? parseFloat(b.units) : null,
        startDate: b.startDate ? new Date(b.startDate) : null,
        risk: b.risk || null,
        notes: b.notes || null,
      },
    })
  );
});
