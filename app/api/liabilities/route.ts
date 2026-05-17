import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";

export const GET = withProfile(async (profile) =>
  NextResponse.json(
    await prisma.liability.findMany({ where: { profileId: profile.id }, orderBy: { outstanding: "desc" } })
  )
);

export const POST = withProfile(async (profile, req: NextRequest) => {
  const b = await req.json();
  return NextResponse.json(
    await prisma.liability.create({
      data: {
        profileId: profile.id,
        name: b.name,
        type: b.type || "other",
        principal: parseFloat(b.principal || 0),
        outstanding: parseFloat(b.outstanding ?? b.principal ?? 0),
        interestRate: b.interestRate != null ? parseFloat(b.interestRate) : null,
        tenureMonths: b.tenureMonths ? parseInt(b.tenureMonths) : null,
        emiAmount: b.emiAmount ? parseFloat(b.emiAmount) : null,
        startDate: b.startDate ? new Date(b.startDate) : null,
        endDate: b.endDate ? new Date(b.endDate) : null,
        lender: b.lender || null,
        notes: b.notes || null,
      },
    })
  );
});
