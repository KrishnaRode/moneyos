import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";

export const PATCH = withProfile(async (profile, req: NextRequest, { params }: { params: { id: string } }) => {
  const existing = await prisma.bill.findFirst({ where: { id: params.id, profileId: profile.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const b = await req.json();
  const data: any = {};
  for (const k of ["name", "category", "cycle", "notes"]) if (b[k] !== undefined) data[k] = b[k];
  if (b.amount !== undefined) data.amount = parseFloat(b.amount);
  if (b.dueDate !== undefined) data.dueDate = new Date(b.dueDate);
  if (b.paid !== undefined) data.paid = !!b.paid;
  if (b.recurring !== undefined) data.recurring = !!b.recurring;
  return NextResponse.json(await prisma.bill.update({ where: { id: params.id }, data }));
});

export const DELETE = withProfile(async (profile, _: NextRequest, { params }: { params: { id: string } }) => {
  const r = await prisma.bill.deleteMany({ where: { id: params.id, profileId: profile.id } });
  if (r.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
});
