import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";

// Per-profile JSON backup. Password hash and recovery hashes are EXCLUDED — the export
// is meant to be portable but should not leak credentials in plaintext.

export const GET = withProfile(async (profile) => {
  const scope = { profileId: profile.id };
  const [accounts, transactions, assets, liabilities, investments, subscriptions, bills, budgets, goals, loans, importBatches] =
    await Promise.all([
      prisma.account.findMany({ where: scope }),
      prisma.transaction.findMany({ where: scope }),
      prisma.asset.findMany({ where: scope }),
      prisma.liability.findMany({ where: scope }),
      prisma.investment.findMany({ where: scope }),
      prisma.subscription.findMany({ where: scope }),
      prisma.bill.findMany({ where: scope }),
      prisma.budget.findMany({ where: scope }),
      prisma.financialGoal.findMany({ where: scope }),
      prisma.loan.findMany({ where: scope }),
      prisma.importBatch.findMany({ where: scope }),
    ]);

  const { passwordHash, recoveryCodeHashes, ...safeProfile } = profile as any;

  const payload = {
    exportedAt: new Date().toISOString(),
    schemaVersion: 2,
    note: "Credentials (passwordHash, recoveryCodeHashes) excluded for safety.",
    profile: safeProfile,
    accounts,
    transactions,
    assets,
    liabilities,
    investments,
    subscriptions,
    bills,
    budgets,
    goals,
    loans,
    importBatches,
  };
  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="moneyos-${profile.name.replace(/\s+/g, "-")}-${new Date().toISOString().split("T")[0]}.json"`,
    },
  });
});
