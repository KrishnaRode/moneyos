import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";

export const PATCH = withProfile(async (profile, req: NextRequest, { params }: { params: { id: string } }) => {
  const existing = await prisma.subscription.findFirst({ where: { id: params.id, profileId: profile.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const b = await req.json();
  const data: any = {};
  for (const k of ["name", "cycle", "category", "notes", "currency"]) if (b[k] !== undefined) data[k] = b[k];
  if (b.amount !== undefined) data.amount = parseFloat(b.amount);
  if (b.nextRenewal !== undefined) data.nextRenewal = new Date(b.nextRenewal);
  if (b.active !== undefined) data.active = !!b.active;
  return NextResponse.json(await prisma.subscription.update({ where: { id: params.id }, data }));
});

export const DELETE = withProfile(async (profile, _: NextRequest, { params }: { params: { id: string } }) => {
  const r = await prisma.subscription.deleteMany({ where: { id: params.id, profileId: profile.id } });
  if (r.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
});
