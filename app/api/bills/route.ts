import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";

export const GET = withProfile(async (profile) =>
  NextResponse.json(await prisma.bill.findMany({ where: { profileId: profile.id }, orderBy: { dueDate: "asc" } }))
);

export const POST = withProfile(async (profile, req: NextRequest) => {
  const b = await req.json();
  return NextResponse.json(
    await prisma.bill.create({
      data: {
        profileId: profile.id,
        name: b.name,
        amount: parseFloat(b.amount || 0),
        dueDate: new Date(b.dueDate),
        category: b.category || null,
        recurring: b.recurring ?? true,
        cycle: b.cycle || "monthly",
        paid: !!b.paid,
        notes: b.notes || null,
      },
    })
  );
});
