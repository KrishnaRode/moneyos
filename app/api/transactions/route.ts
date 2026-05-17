import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";

export const GET = withProfile(async (profile, req: NextRequest) => {
  const url = new URL(req.url);
  const type = url.searchParams.get("type");
  const category = url.searchParams.get("category");
  const accountId = url.searchParams.get("accountId");
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const search = url.searchParams.get("search");
  const limit = parseInt(url.searchParams.get("limit") || "1000");

  const where: any = { profileId: profile.id };
  if (type) where.type = type;
  if (category) where.category = category;
  if (accountId) where.accountId = accountId;
  if (from || to) {
    where.date = {};
    if (from) where.date.gte = new Date(from);
    if (to) where.date.lte = new Date(to);
  }
  if (search) {
    where.OR = [
      { merchant: { contains: search } },
      { notes: { contains: search } },
      { category: { contains: search } },
    ];
  }

  return NextResponse.json(
    await prisma.transaction.findMany({
      where,
      orderBy: { date: "desc" },
      take: limit,
      include: { account: true },
    })
  );
});

export const POST = withProfile(async (profile, req: NextRequest) => {
  const body = await req.json();
  return NextResponse.json(
    await prisma.transaction.create({
      data: {
        profileId: profile.id,
        type: body.type,
        amount: Math.abs(parseFloat(body.amount)),
        currency: body.currency || profile.currency,
        date: new Date(body.date),
        category: body.category || null,
        subcategory: body.subcategory || null,
        accountId: body.accountId || null,
        paymentMethod: body.paymentMethod || null,
        merchant: body.merchant || null,
        notes: body.notes || null,
        tags: Array.isArray(body.tags) ? JSON.stringify(body.tags) : body.tags || null,
        isRecurring: !!body.isRecurring,
        dueDate: body.dueDate ? new Date(body.dueDate) : null,
        interestRate: body.interestRate ? parseFloat(body.interestRate) : null,
        tenureMonths: body.tenureMonths ? parseInt(body.tenureMonths) : null,
        referenceNo: body.referenceNo || null,
      },
    })
  );
});

export const DELETE = withProfile(async (profile, req: NextRequest) => {
  const body = await req.json();
  const ids: string[] = body.ids || [];
  if (ids.length === 0) return NextResponse.json({ deleted: 0 });
  const r = await prisma.transaction.deleteMany({ where: { id: { in: ids }, profileId: profile.id } });
  return NextResponse.json({ deleted: r.count });
});
