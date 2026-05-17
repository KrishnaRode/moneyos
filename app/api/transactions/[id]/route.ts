import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";

export const PATCH = withProfile(async (profile, req: NextRequest, { params }: { params: { id: string } }) => {
  const existing = await prisma.transaction.findFirst({ where: { id: params.id, profileId: profile.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json();
  const data: any = {};
  if (body.type !== undefined) data.type = body.type;
  if (body.amount !== undefined) data.amount = Math.abs(parseFloat(body.amount));
  if (body.date !== undefined) data.date = new Date(body.date);
  if (body.category !== undefined) data.category = body.category;
  if (body.merchant !== undefined) data.merchant = body.merchant;
  if (body.notes !== undefined) data.notes = body.notes;
  if (body.accountId !== undefined) data.accountId = body.accountId;
  if (body.paymentMethod !== undefined) data.paymentMethod = body.paymentMethod;
  if (body.isRecurring !== undefined) data.isRecurring = !!body.isRecurring;
  return NextResponse.json(await prisma.transaction.update({ where: { id: params.id }, data }));
});

export const DELETE = withProfile(async (profile, _: NextRequest, { params }: { params: { id: string } }) => {
  const r = await prisma.transaction.deleteMany({ where: { id: params.id, profileId: profile.id } });
  if (r.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
});
