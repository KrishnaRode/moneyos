// Deterministic finance calculations. LLM is NEVER used for these numbers.
import type { Transaction, Asset, Liability, Investment, Subscription, Bill } from "@prisma/client";
import { monthKey, startOfMonth, endOfMonth, addMonths } from "./utils";

export interface MetricsInput {
  transactions: Transaction[];
  assets: Asset[];
  liabilities: Liability[];
  investments?: Investment[];
  subscriptions?: Subscription[];
  bills?: Bill[];
  monthlyIncomeHint?: number | null;
}

export interface CoreMetrics {
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  monthlyIncome: number;
  monthlyExpense: number;
  monthlySavings: number;
  savingsRate: number;
  burnRate: number;
  debtToIncome: number;
  emergencyFundMonths: number;
  liquidAssets: number;
  recurringMonthly: number;
  avgMonthlyExpense3m: number;
  avgMonthlyIncome3m: number;
}

const LIQUID_ASSET_TYPES = new Set(["bank", "cash", "fd_rd", "mutual_fund", "stock", "wallet"]);

export function computeCoreMetrics(input: MetricsInput): CoreMetrics {
  const { transactions, assets, liabilities, subscriptions = [], monthlyIncomeHint } = input;
  const now = new Date();
  const mStart = startOfMonth(now);
  const mEnd = endOfMonth(now);

  let monthlyIncome = 0;
  let monthlyExpense = 0;
  const last3m: Record<string, { income: number; expense: number }> = {};

  for (const t of transactions) {
    const d = new Date(t.date);
    const key = monthKey(d);
    if (!last3m[key]) last3m[key] = { income: 0, expense: 0 };
    if (t.type === "income") last3m[key].income += t.amount;
    else if (t.type === "expense") last3m[key].expense += t.amount;

    if (d >= mStart && d <= mEnd) {
      if (t.type === "income") monthlyIncome += t.amount;
      else if (t.type === "expense") monthlyExpense += t.amount;
    }
  }

  const months = Object.keys(last3m).sort().slice(-3);
  const avgMonthlyExpense3m =
    months.length === 0 ? 0 : months.reduce((s, k) => s + last3m[k].expense, 0) / months.length;
  const avgMonthlyIncome3m =
    months.length === 0 ? 0 : months.reduce((s, k) => s + last3m[k].income, 0) / months.length;

  if (monthlyIncome === 0 && monthlyIncomeHint) monthlyIncome = monthlyIncomeHint;

  const totalAssets = assets.reduce((s, a) => s + a.value, 0);
  const totalLiabilities = liabilities.reduce((s, l) => s + l.outstanding, 0);
  const netWorth = totalAssets - totalLiabilities;

  const monthlySavings = monthlyIncome - monthlyExpense;
  const savingsRate = monthlyIncome > 0 ? (monthlySavings / monthlyIncome) * 100 : 0;
  const burnRate = monthlyExpense;

  const emiSum = liabilities.reduce((s, l) => s + (l.emiAmount || 0), 0);
  const debtToIncome = monthlyIncome > 0 ? (emiSum / monthlyIncome) * 100 : 0;

  const liquidAssets = assets
    .filter((a) => LIQUID_ASSET_TYPES.has(a.type))
    .reduce((s, a) => s + a.value, 0);
  const baseline = avgMonthlyExpense3m || monthlyExpense || 1;
  const emergencyFundMonths = baseline > 0 ? liquidAssets / baseline : 0;

  const recurringMonthly = subscriptions
    .filter((s) => s.active)
    .reduce((s, sub) => {
      switch (sub.cycle) {
        case "monthly":
          return s + sub.amount;
        case "yearly":
          return s + sub.amount / 12;
        case "weekly":
          return s + sub.amount * 4.33;
        case "quarterly":
          return s + sub.amount / 3;
        default:
          return s + sub.amount;
      }
    }, 0);

  return {
    totalAssets,
    totalLiabilities,
    netWorth,
    monthlyIncome,
    monthlyExpense,
    monthlySavings,
    savingsRate,
    burnRate,
    debtToIncome,
    emergencyFundMonths,
    liquidAssets,
    recurringMonthly,
    avgMonthlyExpense3m,
    avgMonthlyIncome3m,
  };
}

export interface CategoryStat {
  category: string;
  total: number;
  count: number;
  percent: number;
}

export function topCategories(transactions: Transaction[], type: "expense" | "income" = "expense", limit = 8): CategoryStat[] {
  const map = new Map<string, { total: number; count: number }>();
  let grand = 0;
  for (const t of transactions) {
    if (t.type !== type) continue;
    const cat = t.category || "Uncategorized";
    const cur = map.get(cat) || { total: 0, count: 0 };
    cur.total += t.amount;
    cur.count++;
    map.set(cat, cur);
    grand += t.amount;
  }
  return Array.from(map.entries())
    .map(([category, v]) => ({
      category,
      total: v.total,
      count: v.count,
      percent: grand > 0 ? (v.total / grand) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, limit);
}

export interface MerchantStat {
  merchant: string;
  total: number;
  count: number;
}

export function topMerchants(transactions: Transaction[], limit = 10): MerchantStat[] {
  const map = new Map<string, { total: number; count: number }>();
  for (const t of transactions) {
    if (t.type !== "expense") continue;
    const m = (t.merchant || "Unknown").trim();
    const cur = map.get(m) || { total: 0, count: 0 };
    cur.total += t.amount;
    cur.count++;
    map.set(m, cur);
  }
  return Array.from(map.entries())
    .map(([merchant, v]) => ({ merchant, total: v.total, count: v.count }))
    .sort((a, b) => b.total - a.total)
    .slice(0, limit);
}

export interface MonthlySeriesPoint {
  month: string;
  income: number;
  expense: number;
  savings: number;
  savingsRate: number;
}

export function monthlySeries(transactions: Transaction[], months = 6): MonthlySeriesPoint[] {
  const now = new Date();
  const buckets: Record<string, MonthlySeriesPoint> = {};
  for (let i = months - 1; i >= 0; i--) {
    const d = addMonths(now, -i);
    const key = monthKey(d);
    buckets[key] = {
      month: d.toLocaleString("en-IN", { month: "short", year: "2-digit" }),
      income: 0,
      expense: 0,
      savings: 0,
      savingsRate: 0,
    };
  }
  for (const t of transactions) {
    const key = monthKey(new Date(t.date));
    if (!buckets[key]) continue;
    if (t.type === "income") buckets[key].income += t.amount;
    else if (t.type === "expense") buckets[key].expense += t.amount;
  }
  return Object.values(buckets).map((b) => ({
    ...b,
    savings: b.income - b.expense,
    savingsRate: b.income > 0 ? ((b.income - b.expense) / b.income) * 100 : 0,
  }));
}

export interface HealthScore {
  score: number;
  band: "excellent" | "good" | "fair" | "poor" | "critical";
  factors: { label: string; weight: number; contribution: number; detail: string }[];
}

// 0-100 with explanation.
export function financialHealthScore(metrics: CoreMetrics, transactions: Transaction[]): HealthScore {
  const factors: { label: string; weight: number; contribution: number; detail: string }[] = [];

  // Savings rate: 25%
  let sr = metrics.savingsRate;
  let srScore = 0;
  if (sr >= 30) srScore = 100;
  else if (sr >= 20) srScore = 85;
  else if (sr >= 10) srScore = 65;
  else if (sr >= 0) srScore = 40;
  else srScore = 10;
  factors.push({
    label: "Savings rate",
    weight: 25,
    contribution: (srScore / 100) * 25,
    detail: `${sr.toFixed(1)}% of income saved this month`,
  });

  // DTI: 20% (lower is better)
  let dti = metrics.debtToIncome;
  let dtiScore = 0;
  if (dti <= 15) dtiScore = 100;
  else if (dti <= 30) dtiScore = 80;
  else if (dti <= 40) dtiScore = 55;
  else if (dti <= 50) dtiScore = 30;
  else dtiScore = 10;
  factors.push({
    label: "Debt-to-income",
    weight: 20,
    contribution: (dtiScore / 100) * 20,
    detail: `EMIs are ${dti.toFixed(1)}% of monthly income`,
  });

  // Emergency fund: 20%
  let ef = metrics.emergencyFundMonths;
  let efScore = 0;
  if (ef >= 6) efScore = 100;
  else if (ef >= 3) efScore = 75;
  else if (ef >= 1) efScore = 45;
  else efScore = 15;
  factors.push({
    label: "Emergency fund",
    weight: 20,
    contribution: (efScore / 100) * 20,
    detail: `${ef.toFixed(1)} months of expenses in liquid assets`,
  });

  // Expense stability: 10%
  const series = monthlySeries(transactions, 3);
  const exps = series.map((s) => s.expense).filter((x) => x > 0);
  let variability = 0;
  if (exps.length >= 2) {
    const avg = exps.reduce((s, n) => s + n, 0) / exps.length;
    const stdev = Math.sqrt(exps.reduce((s, n) => s + (n - avg) ** 2, 0) / exps.length);
    variability = avg > 0 ? (stdev / avg) * 100 : 0;
  }
  let stabilityScore = 0;
  if (variability <= 15) stabilityScore = 100;
  else if (variability <= 25) stabilityScore = 70;
  else if (variability <= 40) stabilityScore = 45;
  else stabilityScore = 20;
  factors.push({
    label: "Expense stability",
    weight: 10,
    contribution: (stabilityScore / 100) * 10,
    detail: `Month-on-month variability ${variability.toFixed(0)}%`,
  });

  // Net worth direction: 10% (positive net worth + positive savings = good)
  let nwScore = 0;
  if (metrics.netWorth > 0 && metrics.monthlySavings > 0) nwScore = 100;
  else if (metrics.netWorth > 0) nwScore = 60;
  else if (metrics.monthlySavings > 0) nwScore = 50;
  else nwScore = 15;
  factors.push({
    label: "Net worth trend",
    weight: 10,
    contribution: (nwScore / 100) * 10,
    detail: metrics.netWorth >= 0 ? "Positive net worth" : "Negative net worth — liabilities exceed assets",
  });

  // Recurring burden: 10%
  const recPct = metrics.monthlyIncome > 0 ? (metrics.recurringMonthly / metrics.monthlyIncome) * 100 : 0;
  let recScore = 0;
  if (recPct <= 5) recScore = 100;
  else if (recPct <= 10) recScore = 75;
  else if (recPct <= 20) recScore = 50;
  else recScore = 20;
  factors.push({
    label: "Recurring burden",
    weight: 10,
    contribution: (recScore / 100) * 10,
    detail: `Subscriptions are ${recPct.toFixed(1)}% of income`,
  });

  // Investment consistency: 5%
  const invTx = transactions.filter((t) => t.type === "investment");
  const invMonths = new Set(invTx.map((t) => monthKey(new Date(t.date))));
  let invScore = 0;
  if (invMonths.size >= 3) invScore = 100;
  else if (invMonths.size === 2) invScore = 65;
  else if (invMonths.size === 1) invScore = 35;
  else invScore = 0;
  factors.push({
    label: "Investment consistency",
    weight: 5,
    contribution: (invScore / 100) * 5,
    detail: `Invested in ${invMonths.size} of last 3 months`,
  });

  const score = Math.round(factors.reduce((s, f) => s + f.contribution, 0));

  let band: HealthScore["band"];
  if (score >= 80) band = "excellent";
  else if (score >= 65) band = "good";
  else if (score >= 50) band = "fair";
  else if (score >= 35) band = "poor";
  else band = "critical";

  return { score, band, factors };
}

export interface RiskAlert {
  id: string;
  severity: "low" | "medium" | "high";
  title: string;
  detail: string;
}

export function riskAlerts(metrics: CoreMetrics, transactions: Transaction[], liabilities: Liability[]): RiskAlert[] {
  const alerts: RiskAlert[] = [];

  if (metrics.savingsRate < 0) {
    alerts.push({
      id: "negative-savings",
      severity: "high",
      title: "You're spending more than you earn",
      detail: `Monthly expenses exceed income by ${Math.abs(metrics.monthlySavings).toFixed(0)}.`,
    });
  } else if (metrics.savingsRate < 10) {
    alerts.push({
      id: "low-savings",
      severity: "medium",
      title: "Savings rate is low",
      detail: `Aim for at least 20%. Currently saving ${metrics.savingsRate.toFixed(1)}%.`,
    });
  }

  if (metrics.debtToIncome > 40) {
    alerts.push({
      id: "high-dti",
      severity: "high",
      title: "Debt burden is high",
      detail: `EMIs consume ${metrics.debtToIncome.toFixed(1)}% of income. Banks consider >40% risky.`,
    });
  }

  if (metrics.emergencyFundMonths < 1) {
    alerts.push({
      id: "no-emergency",
      severity: "high",
      title: "Almost no emergency fund",
      detail: `Liquid assets cover only ${metrics.emergencyFundMonths.toFixed(1)} months of expenses.`,
    });
  } else if (metrics.emergencyFundMonths < 3) {
    alerts.push({
      id: "thin-emergency",
      severity: "medium",
      title: "Thin emergency cushion",
      detail: `Only ${metrics.emergencyFundMonths.toFixed(1)} months of runway. Target 3-6.`,
    });
  }

  const ccDebt = liabilities.find((l) => l.type === "credit_card" && l.outstanding > 0);
  if (ccDebt && (ccDebt.interestRate || 0) > 25) {
    alerts.push({
      id: "cc-debt",
      severity: "high",
      title: "Credit card debt",
      detail: `${ccDebt.name} outstanding ${ccDebt.outstanding.toFixed(0)} at ${ccDebt.interestRate}% APR. Prioritize this.`,
    });
  }

  // Subscription leakage check
  const recPct = metrics.monthlyIncome > 0 ? (metrics.recurringMonthly / metrics.monthlyIncome) * 100 : 0;
  if (recPct > 15) {
    alerts.push({
      id: "subscription-leak",
      severity: "medium",
      title: "Subscriptions are eating your income",
      detail: `Recurring charges are ${recPct.toFixed(1)}% of income. Audit your subscriptions.`,
    });
  }

  return alerts;
}

export interface CategoryBudgetStatus {
  category: string;
  budget: number;
  spent: number;
  percent: number;
  status: "ok" | "warning" | "over";
}

export function categoryBudgetStatus(
  budgets: { category: string; amount: number }[],
  transactions: Transaction[]
): CategoryBudgetStatus[] {
  const now = new Date();
  const mStart = startOfMonth(now);
  const mEnd = endOfMonth(now);
  return budgets.map((b) => {
    const spent = transactions
      .filter((t) => t.type === "expense" && t.category === b.category)
      .filter((t) => new Date(t.date) >= mStart && new Date(t.date) <= mEnd)
      .reduce((s, t) => s + t.amount, 0);
    const percent = b.amount > 0 ? (spent / b.amount) * 100 : 0;
    let status: CategoryBudgetStatus["status"] = "ok";
    if (percent >= 100) status = "over";
    else if (percent >= 80) status = "warning";
    return { category: b.category, budget: b.amount, spent, percent, status };
  });
}

export function expenseHeatmap(transactions: Transaction[]): { date: string; total: number }[] {
  const map = new Map<string, number>();
  for (const t of transactions) {
    if (t.type !== "expense") continue;
    const key = new Date(t.date).toISOString().split("T")[0];
    map.set(key, (map.get(key) || 0) + t.amount);
  }
  return Array.from(map.entries())
    .map(([date, total]) => ({ date, total }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function fixedVsVariable(transactions: Transaction[]): { fixed: number; variable: number } {
  let fixed = 0;
  let variable = 0;
  const fixedCats = new Set(["Rent", "EMI", "Insurance", "Subscriptions", "Utilities"]);
  for (const t of transactions) {
    if (t.type !== "expense") continue;
    if (t.isRecurring || fixedCats.has(t.category || "")) fixed += t.amount;
    else variable += t.amount;
  }
  return { fixed, variable };
}

export function debtWaterfall(liabilities: Liability[]) {
  return liabilities
    .map((l) => ({
      name: l.name,
      outstanding: l.outstanding,
      rate: l.interestRate || 0,
      emi: l.emiAmount || 0,
      type: l.type,
    }))
    .sort((a, b) => b.outstanding - a.outstanding);
}

// Avalanche method: pay highest interest first
export function suggestedRepaymentPriority(liabilities: Liability[]) {
  return [...liabilities]
    .filter((l) => l.outstanding > 0)
    .sort((a, b) => (b.interestRate || 0) - (a.interestRate || 0))
    .map((l, idx) => ({
      rank: idx + 1,
      name: l.name,
      outstanding: l.outstanding,
      rate: l.interestRate || 0,
      reason:
        idx === 0
          ? "Highest interest — avalanche method makes this top priority"
          : `Pay after clearing ${liabilities[0].name}`,
    }));
}
