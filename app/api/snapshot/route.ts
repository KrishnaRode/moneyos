import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";
import {
  computeCoreMetrics,
  financialHealthScore,
  riskAlerts,
  topCategories,
  topMerchants,
  monthlySeries,
  categoryBudgetStatus,
  fixedVsVariable,
  expenseHeatmap,
  debtWaterfall,
  suggestedRepaymentPriority,
} from "@/lib/finance-metrics";
import {
  forecastExpense,
  forecastSavings,
  cashShortageRisk,
  recurringLeakageProjection,
  projectNetWorth,
} from "@/lib/forecasting";

export const GET = withProfile(async (profile) => {
  const scope = { profileId: profile.id };
  const [transactions, accounts, assets, liabilities, investments, subscriptions, bills, budgets, goals, loans] =
    await Promise.all([
      prisma.transaction.findMany({ where: scope, orderBy: { date: "desc" }, take: 2000, include: { account: true } }),
      prisma.account.findMany({ where: scope }),
      prisma.asset.findMany({ where: scope }),
      prisma.liability.findMany({ where: scope }),
      prisma.investment.findMany({ where: scope }),
      prisma.subscription.findMany({ where: scope }),
      prisma.bill.findMany({ where: scope }),
      prisma.budget.findMany({ where: scope }),
      prisma.financialGoal.findMany({ where: scope }),
      prisma.loan.findMany({ where: scope }),
    ]);

  const metrics = computeCoreMetrics({
    transactions,
    assets,
    liabilities,
    investments,
    subscriptions,
    bills,
    monthlyIncomeHint: profile.monthlyIncome,
  });
  const health = financialHealthScore(metrics, transactions);
  const alerts = riskAlerts(metrics, transactions, liabilities);

  return NextResponse.json({
    profile,
    counts: {
      transactions: transactions.length,
      accounts: accounts.length,
      assets: assets.length,
      liabilities: liabilities.length,
      investments: investments.length,
      subscriptions: subscriptions.length,
      bills: bills.length,
      goals: goals.length,
      loans: loans.length,
    },
    metrics,
    health,
    alerts,
    topExpenseCategories: topCategories(transactions, "expense", 8),
    topIncomeCategories: topCategories(transactions, "income", 5),
    topMerchants: topMerchants(transactions, 10),
    monthlySeries: monthlySeries(transactions, 6),
    budgets: categoryBudgetStatus(budgets, transactions),
    fixedVsVariable: fixedVsVariable(transactions),
    heatmap: expenseHeatmap(transactions),
    expenseForecast: forecastExpense(transactions, 3),
    savingsForecast: forecastSavings(transactions, profile.monthlyIncome),
    cashRisk: cashShortageRisk(metrics.liquidAssets, transactions, bills, metrics.monthlyIncome),
    netWorthProjection: projectNetWorth(metrics.netWorth, metrics.monthlySavings, 0.6, 24),
    leakageProjection: recurringLeakageProjection(subscriptions, 12),
    debtWaterfall: debtWaterfall(liabilities),
    repayPriority: suggestedRepaymentPriority(liabilities),
    accounts,
    assets,
    liabilities,
    investments,
    subscriptions,
    bills,
    goals,
    loans,
    recentTransactions: transactions.slice(0, 12),
  });
});
