import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";
import { aiSuggestions } from "@/lib/ai";
import { computeCoreMetrics, topCategories, topMerchants } from "@/lib/finance-metrics";
import { safeJSON } from "@/lib/utils";

export const GET = withProfile(async (profile) => {
  const scope = { profileId: profile.id };
  const [transactions, assets, liabilities, subscriptions, bills] = await Promise.all([
    prisma.transaction.findMany({ where: scope, orderBy: { date: "desc" }, take: 800 }),
    prisma.asset.findMany({ where: scope }),
    prisma.liability.findMany({ where: scope }),
    prisma.subscription.findMany({ where: scope }),
    prisma.bill.findMany({ where: scope }),
  ]);
  const metrics = computeCoreMetrics({
    transactions,
    assets,
    liabilities,
    subscriptions,
    bills,
    monthlyIncomeHint: profile.monthlyIncome,
  });
  const text = await aiSuggestions({
    profile: {
      name: profile.name,
      currency: profile.currency,
      coachTone: profile.coachTone || "friendly",
      goals: safeJSON<string[]>(profile.goals, []),
    },
    metrics,
    topCategories: topCategories(transactions, "expense", 5),
    topMerchants: topMerchants(transactions, 5),
    recurringMonthly: metrics.recurringMonthly,
  });
  return NextResponse.json({ text });
});
