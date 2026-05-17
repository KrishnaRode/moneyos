import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";
import { ruleBasedCategorize } from "@/lib/categorization";
import { detectDuplicates, type NormalizedTxn } from "@/lib/import-parser";

interface ImportPayload {
  filename: string;
  source: "csv" | "xlsx" | "bank_statement";
  rows: NormalizedTxn[];
  accountId?: string;
  skipDuplicates?: boolean;
}

export const POST = withProfile(async (profile, req: NextRequest) => {
  const body = (await req.json()) as ImportPayload;
  if (!body.rows || body.rows.length === 0) {
    return NextResponse.json({ error: "No rows to import" }, { status: 400 });
  }
  const sinceDate = new Date();
  sinceDate.setMonth(sinceDate.getMonth() - 6);
  const existing = await prisma.transaction.findMany({
    where: { profileId: profile.id, date: { gte: sinceDate } },
    select: { date: true, amount: true, merchant: true, notes: true },
  });
  const incoming: NormalizedTxn[] = body.rows.map((r: any) => ({ ...r, date: new Date(r.date) }));
  const dupIdx = detectDuplicates(incoming, existing);

  const batch = await prisma.importBatch.create({
    data: {
      profileId: profile.id,
      filename: body.filename || "upload",
      source: body.source || "csv",
      rowCount: incoming.length,
      status: "pending",
    },
  });

  let imported = 0;
  let skipped = 0;
  const toCreate: any[] = [];

  for (let i = 0; i < incoming.length; i++) {
    const row = incoming[i];
    if (dupIdx.has(i) && body.skipDuplicates !== false) {
      skipped++;
      await prisma.importRow.create({
        data: { importBatchId: batch.id, rawData: JSON.stringify(row.raw), status: "duplicate" },
      });
      continue;
    }
    const direction = row.amount >= 0 ? "credit" : "debit";
    const cat = row.category || ruleBasedCategorize(row.description, direction).category;
    const type = direction === "credit" ? "income" : "expense";
    toCreate.push({
      profileId: profile.id,
      type,
      amount: Math.abs(row.amount),
      currency: profile.currency,
      date: row.date,
      category: cat,
      accountId: body.accountId || null,
      merchant: row.merchant || row.description.slice(0, 60),
      notes: row.description,
      importBatchId: batch.id,
    });
    imported++;
  }
  if (toCreate.length > 0) await prisma.transaction.createMany({ data: toCreate });

  await prisma.importBatch.update({
    where: { id: batch.id },
    data: { status: "success", summary: JSON.stringify({ imported, skipped, total: incoming.length }) },
  });

  return NextResponse.json({ batchId: batch.id, imported, skipped, total: incoming.length });
});

export const GET = withProfile(async (profile) =>
  NextResponse.json(
    await prisma.importBatch.findMany({
      where: { profileId: profile.id },
      orderBy: { importedAt: "desc" },
      take: 20,
    })
  )
);
