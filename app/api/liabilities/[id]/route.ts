import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";

export const PATCH = withProfile(async (profile, req: NextRequest, { params }: { params: { id: string } }) => {
  const existing = await prisma.liability.findFirst({ where: { id: params.id, profileId: profile.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const b = await req.json();
  const data: any = {};
  for (const k of ["name", "type", "lender", "notes"]) if (b[k] !== undefined) data[k] = b[k];
  for (const k of ["principal", "outstanding", "interestRate", "emiAmount"])
    if (b[k] !== undefined) data[k] = parseFloat(b[k]);
  if (b.tenureMonths !== undefined) data.tenureMonths = parseInt(b.tenureMonths);
  if (b.startDate !== undefined) data.startDate = b.startDate ? new Date(b.startDate) : null;
  if (b.endDate !== undefined) data.endDate = b.endDate ? new Date(b.endDate) : null;
  return NextResponse.json(await prisma.liability.update({ where: { id: params.id }, data }));
});

export const DELETE = withProfile(async (profile, _: NextRequest, { params }: { params: { id: string } }) => {
  const r = await prisma.liability.deleteMany({ where: { id: params.id, profileId: profile.id } });
  if (r.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
});
