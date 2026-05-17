// Pre-built report definitions for the Reports page.
import type { Transaction, Asset, Liability, Investment, Subscription } from "@prisma/client";
import { formatDate, formatMoney, formatPercent, startOfMonth, endOfMonth } from "./utils";
import {
  computeCoreMetrics,
  financialHealthScore,
  topCategories,
  topMerchants,
  monthlySeries,
} from "./finance-metrics";
import type { ReportData, ReportSection } from "./report-export";

export interface ReportSource {
  profile: { name?: string; currency?: string } | null;
  transactions: Transaction[];
  assets: Asset[];
  liabilities: Liability[];
  investments: Investment[];
  subscriptions: Subscription[];
}

function moneyFmt(v: number, c: string) {
  return formatMoney(v, c);
}

export function buildMonthlyReport(src: ReportSource): ReportData {
  const c = src.profile?.currency || "INR";
  const now = new Date();
  const mStart = startOfMonth(now);
  const mEnd = endOfMonth(now);
  const monthTx = src.transactions.filter((t) => {
    const d = new Date(t.date);
    return d >= mStart && d <= mEnd;
  });
  const metrics = computeCoreMetrics({
    transactions: src.transactions,
    assets: src.assets,
    liabilities: src.liabilities,
    investments: src.investments,
    subscriptions: src.subscriptions,
  });
  const health = financialHealthScore(metrics, src.transactions);
  const cats = topCategories(monthTx, "expense", 12);
  const merchants = topMerchants(monthTx, 10);
  const series = monthlySeries(src.transactions, 6);

  const sections: ReportSection[] = [
    {
      title: "Summary",
      type: "kv",
      kv: [
        { label: "Period", value: formatDate(mStart, "long") + " — " + formatDate(mEnd, "long") },
        { label: "Income", value: moneyFmt(metrics.monthlyIncome, c) },
        { label: "Expense", value: moneyFmt(metrics.monthlyExpense, c) },
        { label: "Savings", value: moneyFmt(metrics.monthlySavings, c) },
        { label: "Savings rate", value: formatPercent(metrics.savingsRate) },
        { label: "Net worth", value: moneyFmt(metrics.netWorth, c) },
        { label: "Debt-to-income", value: formatPercent(metrics.debtToIncome) },
        { label: "Emergency fund (months)", value: metrics.emergencyFundMonths.toFixed(1) },
      ],
    },
    {
      title: "Top expense categories",
      type: "table",
      columns: ["Category", "Spent", "% of expenses", "Transactions"],
      rows: cats.map((c2) => [c2.category, moneyFmt(c2.total, c), formatPercent(c2.percent), c2.count]),
    },
    {
      title: "Top merchants",
      type: "table",
      columns: ["Merchant", "Spent", "Count"],
      rows: merchants.map((m) => [m.merchant, moneyFmt(m.total, c), m.count]),
    },
    {
      title: "Cashflow trend (last 6 months)",
      type: "table",
      columns: ["Month", "Income", "Expense", "Savings", "Savings rate"],
      rows: series.map((s) => [s.month, moneyFmt(s.income, c), moneyFmt(s.expense, c), moneyFmt(s.savings, c), formatPercent(s.savingsRate)]),
    },
    {
      title: "All transactions this month",
      type: "table",
      columns: ["Date", "Type", "Category", "Merchant", "Amount", "Notes"],
      rows: monthTx.map((t) => [
        formatDate(t.date),
        t.type,
        t.category || "",
        t.merchant || "",
        (t.type === "expense" ? "-" : "+") + moneyFmt(t.amount, c),
        t.notes || "",
      ]),
    },
  ];

  return {
    title: `Monthly Finance Report — ${mStart.toLocaleString("en-IN", { month: "long", year: "numeric" })}`,
    generatedAt: new Date(),
    profile: src.profile || undefined,
    metrics,
    health,
    sections,
  };
}

export function buildYearlyReport(src: ReportSource): ReportData {
  const c = src.profile?.currency || "INR";
  const year = new Date().getFullYear();
  const yStart = new Date(year, 0, 1);
  const yEnd = new Date(year, 11, 31, 23, 59, 59);
  const yearTx = src.transactions.filter((t) => {
    const d = new Date(t.date);
    return d >= yStart && d <= yEnd;
  });
  const income = yearTx.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = yearTx.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const invested = yearTx.filter((t) => t.type === "investment").reduce((s, t) => s + t.amount, 0);

  const sections: ReportSection[] = [
    {
      title: "Year overview",
      type: "kv",
      kv: [
        { label: "Year", value: String(year) },
        { label: "Total income", value: moneyFmt(income, c) },
        { label: "Total expenses", value: moneyFmt(expense, c) },
        { label: "Total invested", value: moneyFmt(invested, c) },
        { label: "Net saved", value: moneyFmt(income - expense, c) },
        { label: "Transactions", value: String(yearTx.length) },
      ],
    },
    {
      title: "Monthly breakdown",
      type: "table",
      columns: ["Month", "Income", "Expense", "Savings"],
      rows: monthlySeries(yearTx, 12).map((s) => [s.month, moneyFmt(s.income, c), moneyFmt(s.expense, c), moneyFmt(s.savings, c)]),
    },
    {
      title: "Category totals",
      type: "table",
      columns: ["Category", "Total", "% of expenses"],
      rows: topCategories(yearTx, "expense", 20).map((c2) => [c2.category, moneyFmt(c2.total, c), formatPercent(c2.percent)]),
    },
  ];

  return {
    title: `Yearly Finance Report — ${year}`,
    generatedAt: new Date(),
    profile: src.profile || undefined,
    sections,
  };
}

export function buildTransactionReport(src: ReportSource): ReportData {
  const c = src.profile?.currency || "INR";
  return {
    title: "Transaction Report",
    generatedAt: new Date(),
    profile: src.profile || undefined,
    sections: [
      {
        title: "Transactions",
        type: "table",
        columns: ["Date", "Type", "Category", "Merchant", "Account", "Amount", "Notes"],
        rows: src.transactions.map((t) => [
          formatDate(t.date),
          t.type,
          t.category || "",
          t.merchant || "",
          (t as any).account?.name || "",
          (t.type === "expense" ? "-" : "+") + moneyFmt(t.amount, c),
          t.notes || "",
        ]),
      },
    ],
  };
}

export function buildAssetReport(src: ReportSource): ReportData {
  const c = src.profile?.currency || "INR";
  const total = src.assets.reduce((s, a) => s + a.value, 0);
  return {
    title: "Assets Report",
    generatedAt: new Date(),
    profile: src.profile || undefined,
    sections: [
      {
        title: "All assets",
        type: "table",
        columns: ["Asset", "Type", "Value", "% of total"],
        rows: src.assets.map((a) => [
          a.name,
          a.type,
          moneyFmt(a.value, c),
          formatPercent((a.value / Math.max(total, 1)) * 100),
        ]),
      },
      {
        title: "Summary",
        type: "kv",
        kv: [
          { label: "Total asset value", value: moneyFmt(total, c) },
          { label: "Asset count", value: String(src.assets.length) },
        ],
      },
    ],
  };
}

export function buildLiabilityReport(src: ReportSource): ReportData {
  const c = src.profile?.currency || "INR";
  const total = src.liabilities.reduce((s, l) => s + l.outstanding, 0);
  return {
    title: "Liabilities Report",
    generatedAt: new Date(),
    profile: src.profile || undefined,
    sections: [
      {
        title: "All liabilities",
        type: "table",
        columns: ["Name", "Type", "Outstanding", "Rate", "EMI", "Lender"],
        rows: src.liabilities.map((l) => [
          l.name,
          l.type,
          moneyFmt(l.outstanding, c),
          l.interestRate ? formatPercent(l.interestRate) : "",
          l.emiAmount ? moneyFmt(l.emiAmount, c) : "",
          l.lender || "",
        ]),
      },
      {
        title: "Summary",
        type: "kv",
        kv: [
          { label: "Total outstanding", value: moneyFmt(total, c) },
          { label: "Monthly EMI", value: moneyFmt(src.liabilities.reduce((s, l) => s + (l.emiAmount || 0), 0), c) },
        ],
      },
    ],
  };
}

export function buildInvestmentReport(src: ReportSource): ReportData {
  const c = src.profile?.currency || "INR";
  const invested = src.investments.reduce((s, i) => s + i.invested, 0);
  const current = src.investments.reduce((s, i) => s + i.currentValue, 0);
  return {
    title: "Investment Report",
    generatedAt: new Date(),
    profile: src.profile || undefined,
    sections: [
      {
        title: "Investments",
        type: "table",
        columns: ["Name", "Type", "Invested", "Current Value", "Gain", "Gain %"],
        rows: src.investments.map((i) => {
          const gain = i.currentValue - i.invested;
          const gp = i.invested > 0 ? (gain / i.invested) * 100 : 0;
          return [
            i.name,
            i.type,
            moneyFmt(i.invested, c),
            moneyFmt(i.currentValue, c),
            moneyFmt(gain, c),
            formatPercent(gp),
          ];
        }),
      },
      {
        title: "Summary",
        type: "kv",
        kv: [
          { label: "Total invested", value: moneyFmt(invested, c) },
          { label: "Current value", value: moneyFmt(current, c) },
          { label: "Total gain", value: moneyFmt(current - invested, c) },
          { label: "Gain %", value: formatPercent(invested > 0 ? ((current - invested) / invested) * 100 : 0) },
        ],
      },
    ],
  };
}

export function buildSubscriptionReport(src: ReportSource): ReportData {
  const c = src.profile?.currency || "INR";
  let monthlySum = 0;
  for (const s of src.subscriptions) {
    if (!s.active) continue;
    if (s.cycle === "monthly") monthlySum += s.amount;
    else if (s.cycle === "yearly") monthlySum += s.amount / 12;
    else if (s.cycle === "quarterly") monthlySum += s.amount / 3;
    else if (s.cycle === "weekly") monthlySum += s.amount * 4.33;
  }
  return {
    title: "Subscription Leakage Report",
    generatedAt: new Date(),
    profile: src.profile || undefined,
    sections: [
      {
        title: "Active subscriptions",
        type: "table",
        columns: ["Name", "Amount", "Cycle", "Next renewal", "Category"],
        rows: src.subscriptions
          .filter((s) => s.active)
          .map((s) => [s.name, moneyFmt(s.amount, c), s.cycle, formatDate(s.nextRenewal), s.category || ""]),
      },
      {
        title: "Cost projection",
        type: "kv",
        kv: [
          { label: "Monthly equivalent", value: moneyFmt(monthlySum, c) },
          { label: "Annual leakage", value: moneyFmt(monthlySum * 12, c) },
          { label: "5-year cost", value: moneyFmt(monthlySum * 60, c) },
        ],
      },
    ],
  };
}

export function buildHealthReport(src: ReportSource): ReportData {
  const metrics = computeCoreMetrics({
    transactions: src.transactions,
    assets: src.assets,
    liabilities: src.liabilities,
    investments: src.investments,
    subscriptions: src.subscriptions,
  });
  const health = financialHealthScore(metrics, src.transactions);
  return {
    title: "Financial Health Report",
    generatedAt: new Date(),
    profile: src.profile || undefined,
    metrics,
    health,
    sections: [
      {
        title: "Contributing factors",
        type: "table",
        columns: ["Factor", "Weight", "Score", "Detail"],
        rows: health.factors.map((f) => [
          f.label,
          `${f.weight}%`,
          f.contribution.toFixed(1),
          f.detail,
        ]),
      },
    ],
  };
}
