import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";

export const PATCH = withProfile(async (profile, req: NextRequest, { params }: { params: { id: string } }) => {
  const existing = await prisma.account.findFirst({ where: { id: params.id, profileId: profile.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const b = await req.json();
  const data: any = {};
  for (const k of ["name", "type", "institution", "notes", "currency"]) if (b[k] !== undefined) data[k] = b[k];
  if (b.openingBalance !== undefined) data.openingBalance = parseFloat(b.openingBalance);
  if (b.currentBalance !== undefined) data.currentBalance = parseFloat(b.currentBalance);
  if (b.active !== undefined) data.active = !!b.active;
  return NextResponse.json(await prisma.account.update({ where: { id: params.id }, data }));
});

export const DELETE = withProfile(async (profile, _: NextRequest, { params }: { params: { id: string } }) => {
  const r = await prisma.account.deleteMany({ where: { id: params.id, profileId: profile.id } });
  if (r.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
});
