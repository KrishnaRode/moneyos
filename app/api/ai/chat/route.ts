import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";
import { aiCoach } from "@/lib/ai";
import {
  computeCoreMetrics,
  financialHealthScore,
  topCategories,
  topMerchants,
} from "@/lib/finance-metrics";
import { safeJSON } from "@/lib/utils";

async function buildCoachContext(profileId: string, profile: any) {
  const scope = { profileId };
  const [transactions, assets, liabilities, subscriptions, bills] = await Promise.all([
    prisma.transaction.findMany({ where: scope, orderBy: { date: "desc" }, take: 1000 }),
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
  const health = financialHealthScore(metrics, transactions);
  return {
    profile: {
      name: profile.name,
      currency: profile.currency,
      coachTone: profile.coachTone || "friendly",
      goals: safeJSON<string[]>(profile.goals, []),
    },
    metrics,
    health,
    topCategories: topCategories(transactions, "expense", 8),
    topMerchants: topMerchants(transactions, 6),
    recurringMonthly: metrics.recurringMonthly,
    subscriptions: subscriptions.map((s) => ({ name: s.name, amount: s.amount, cycle: s.cycle })),
    upcomingBills: bills
      .filter((b) => !b.paid)
      .slice(0, 6)
      .map((b) => ({ name: b.name, amount: b.amount, dueDate: b.dueDate.toISOString() })),
  };
}

export const POST = withProfile(async (profile, req: NextRequest) => {
  const body = await req.json();
  const question = (body.question || "").trim();
  const sessionId = body.sessionId as string | undefined;
  if (!question) return NextResponse.json({ error: "Empty question" }, { status: 400 });

  const ctx = await buildCoachContext(profile.id, profile);
  const tone = profile.coachTone || "friendly";

  let session = sessionId
    ? await prisma.chatSession.findFirst({ where: { id: sessionId, profileId: profile.id } })
    : null;
  if (!session) {
    session = await prisma.chatSession.create({
      data: { profileId: profile.id, title: question.slice(0, 80) },
    });
  }

  await prisma.chatMessage.create({
    data: { sessionId: session.id, role: "user", content: question },
  });

  const { answer, source, model } = await aiCoach(question, { ...ctx, question }, tone);

  await prisma.chatMessage.create({
    data: { sessionId: session.id, role: "assistant", content: answer, meta: JSON.stringify({ source, model }) },
  });
  await prisma.chatSession.update({ where: { id: session.id }, data: { updatedAt: new Date() } });

  return NextResponse.json({ sessionId: session.id, answer, source, model });
});
