// Deterministic forecasting. LLM may explain output but never produces the numbers.
import type { Transaction, Asset, Liability, Subscription, Bill } from "@prisma/client";
import { addMonths, monthKey } from "./utils";

export interface ForecastPoint {
  month: string;
  projected: number;
  type: "history" | "forecast";
}

export interface ExpenseForecast {
  nextMonth: number;
  trend: "rising" | "falling" | "stable";
  trendPercent: number;
  series: ForecastPoint[];
  method: string;
}

function linearRegression(values: number[]): { slope: number; intercept: number } {
  const n = values.length;
  if (n < 2) return { slope: 0, intercept: values[0] || 0 };
  const xs = values.map((_, i) => i);
  const meanX = xs.reduce((s, x) => s + x, 0) / n;
  const meanY = values.reduce((s, y) => s + y, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - meanX) * (values[i] - meanY);
    den += (xs[i] - meanX) ** 2;
  }
  const slope = den === 0 ? 0 : num / den;
  const intercept = meanY - slope * meanX;
  return { slope, intercept };
}

function monthlyTotals(transactions: Transaction[], type: "expense" | "income"): { key: string; value: number }[] {
  const map = new Map<string, number>();
  for (const t of transactions) {
    if (t.type !== type) continue;
    const k = monthKey(new Date(t.date));
    map.set(k, (map.get(k) || 0) + t.amount);
  }
  return Array.from(map.entries())
    .map(([key, value]) => ({ key, value }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

export function forecastExpense(transactions: Transaction[], horizonMonths = 3): ExpenseForecast {
  const monthly = monthlyTotals(transactions, "expense");
  const values = monthly.map((m) => m.value);
  if (values.length === 0) {
    return {
      nextMonth: 0,
      trend: "stable",
      trendPercent: 0,
      series: [],
      method: "no-data",
    };
  }
  const { slope, intercept } = linearRegression(values);
  const lastIdx = values.length - 1;
  const projectedNext = Math.max(0, slope * (lastIdx + 1) + intercept);
  const lastValue = values[lastIdx];
  const trendPercent = lastValue > 0 ? ((projectedNext - lastValue) / lastValue) * 100 : 0;
  const trend = Math.abs(trendPercent) < 3 ? "stable" : trendPercent > 0 ? "rising" : "falling";

  const series: ForecastPoint[] = monthly.map((m) => ({
    month: m.key,
    projected: m.value,
    type: "history",
  }));
  const lastDate = monthly[monthly.length - 1]
    ? new Date(monthly[monthly.length - 1].key + "-01")
    : new Date();
  for (let i = 1; i <= horizonMonths; i++) {
    const projected = Math.max(0, slope * (lastIdx + i) + intercept);
    const d = addMonths(lastDate, i);
    series.push({
      month: monthKey(d),
      projected,
      type: "forecast",
    });
  }

  return {
    nextMonth: projectedNext,
    trend,
    trendPercent,
    series,
    method: "linear-regression-monthly",
  };
}

export function forecastSavings(transactions: Transaction[], monthlyIncomeHint?: number | null): {
  nextMonth: number;
  projection12m: number;
} {
  const expense = forecastExpense(transactions, 1);
  const income = monthlyTotals(transactions, "income");
  let avgIncome = 0;
  if (income.length > 0) {
    avgIncome = income.reduce((s, m) => s + m.value, 0) / income.length;
  }
  if (avgIncome === 0 && monthlyIncomeHint) avgIncome = monthlyIncomeHint;
  const nextSavings = avgIncome - expense.nextMonth;
  const projection12m = nextSavings * 12;
  return { nextMonth: nextSavings, projection12m };
}

export interface CashShortageRisk {
  risk: "low" | "medium" | "high";
  detail: string;
  shortfallMonth?: string;
  estimatedShortfall?: number;
}

export function cashShortageRisk(
  liquidAssets: number,
  transactions: Transaction[],
  upcomingBills: Bill[],
  monthlyIncome: number
): CashShortageRisk {
  const expense = forecastExpense(transactions, 3);
  const upcomingTotal = upcomingBills
    .filter((b) => !b.paid)
    .reduce((s, b) => s + b.amount, 0);
  let balance = liquidAssets;
  let shortfallMonth: string | undefined;
  let estimatedShortfall = 0;
  for (let i = 0; i < 3; i++) {
    balance += monthlyIncome;
    balance -= expense.series[expense.series.length - 3 + i]?.projected || expense.nextMonth;
    if (i === 0) balance -= upcomingTotal;
    if (balance < 0 && !shortfallMonth) {
      const d = addMonths(new Date(), i + 1);
      shortfallMonth = monthKey(d);
      estimatedShortfall = Math.abs(balance);
    }
  }
  if (shortfallMonth) {
    return {
      risk: "high",
      detail: `Projected cash shortage of ~${estimatedShortfall.toFixed(0)} around ${shortfallMonth}`,
      shortfallMonth,
      estimatedShortfall,
    };
  }
  if (balance < monthlyIncome) {
    return {
      risk: "medium",
      detail: "Cash will dip below 1 month of income within 3 months",
    };
  }
  return { risk: "low", detail: "Cash position is healthy over the next 3 months" };
}

export interface DebtPayoff {
  name: string;
  outstanding: number;
  rate: number;
  emi: number;
  monthsToPayoff: number;
  totalInterest: number;
}

export function debtPayoffTimeline(liabilities: Liability[]): DebtPayoff[] {
  return liabilities
    .filter((l) => l.outstanding > 0)
    .map((l) => {
      const rate = (l.interestRate || 0) / 12 / 100;
      const emi = l.emiAmount || 0;
      let outstanding = l.outstanding;
      let months = 0;
      let totalInterest = 0;
      if (emi <= 0) {
        return {
          name: l.name,
          outstanding: l.outstanding,
          rate: l.interestRate || 0,
          emi: 0,
          monthsToPayoff: Infinity,
          totalInterest: 0,
        };
      }
      while (outstanding > 0 && months < 600) {
        const interest = outstanding * rate;
        const principal = emi - interest;
        if (principal <= 0) {
          months = Infinity;
          break;
        }
        outstanding -= principal;
        totalInterest += interest;
        months++;
      }
      return {
        name: l.name,
        outstanding: l.outstanding,
        rate: l.interestRate || 0,
        emi,
        monthsToPayoff: months,
        totalInterest,
      };
    });
}

export interface NetWorthProjection {
  series: { month: string; netWorth: number }[];
  endValue: number;
}

export function projectNetWorth(
  currentNetWorth: number,
  monthlySavings: number,
  monthlyInvestmentGrowthPct: number,
  months: number
): NetWorthProjection {
  const series: { month: string; netWorth: number }[] = [];
  let nw = currentNetWorth;
  const r = monthlyInvestmentGrowthPct / 100;
  for (let i = 1; i <= months; i++) {
    nw = nw * (1 + r) + monthlySavings;
    series.push({
      month: monthKey(addMonths(new Date(), i)),
      netWorth: nw,
    });
  }
  return { series, endValue: nw };
}

export function recurringLeakageProjection(subscriptions: Subscription[], months = 12): number {
  const monthly = subscriptions
    .filter((s) => s.active)
    .reduce((s, sub) => {
      if (sub.cycle === "monthly") return s + sub.amount;
      if (sub.cycle === "yearly") return s + sub.amount / 12;
      if (sub.cycle === "weekly") return s + sub.amount * 4.33;
      if (sub.cycle === "quarterly") return s + sub.amount / 3;
      return s + sub.amount;
    }, 0);
  return monthly * months;
}

export function emergencyFundRunway(liquidAssets: number, monthlyExpense: number) {
  if (monthlyExpense <= 0) return { months: 0, daysExtra: 0 };
  const months = liquidAssets / monthlyExpense;
  const whole = Math.floor(months);
  const daysExtra = Math.round((months - whole) * 30);
  return { months, whole, daysExtra };
}
