// Mock AI fallback. Produces useful answers derived from the same context that
// would be passed to the real LLM. Used when Ollama is unavailable or user
// opts into mock mode.

import type { CoreMetrics, HealthScore } from "./finance-metrics";
import { formatMoney, formatPercent } from "./utils";

export interface MockAIContext {
  profile?: { name?: string; currency?: string; coachTone?: string; goals?: string[] } | null;
  metrics?: CoreMetrics;
  health?: HealthScore;
  topCategories?: { category: string; total: number; percent: number }[];
  topMerchants?: { merchant: string; total: number }[];
  recurringMonthly?: number;
  subscriptions?: { name: string; amount: number; cycle: string }[];
  upcomingBills?: { name: string; amount: number; dueDate: string }[];
  question?: string;
}

const DISCLAIMER = "_These are estimates based on your local data. I'm not a certified financial advisor — please verify before making financial decisions._";

function curr(n: number | undefined, c = "INR"): string {
  return formatMoney(n || 0, c);
}

function bullet(items: string[]): string {
  return items.map((i) => `- ${i}`).join("\n");
}

export function mockCoachAnswer(ctx: MockAIContext): string {
  const q = (ctx.question || "").toLowerCase();
  const m = ctx.metrics;
  const c = ctx.profile?.currency || "INR";

  if (q.includes("where did my money go") || q.includes("spending this month") || q.includes("expense breakdown")) {
    if (!ctx.topCategories || ctx.topCategories.length === 0) {
      return "I don't see expense transactions for this month yet. Add some entries in the Daily Register and ask again.\n\n" + DISCLAIMER;
    }
    const list = ctx.topCategories
      .slice(0, 5)
      .map((c) => `**${c.category}** — ${curr(c.total)} (${formatPercent(c.percent)})`)
      .join("\n");
    return `Here's where your money went this month:\n\n${list}\n\nYour top category alone is ${ctx.topCategories[0].percent.toFixed(0)}% of expenses — worth keeping an eye on if it surprises you.\n\n${DISCLAIMER}`;
  }

  if (q.includes("afford")) {
    const m = ctx.metrics;
    if (!m) return "I need a bit more data to answer that.\n\n" + DISCLAIMER;
    const buffer = m.monthlySavings;
    if (buffer > 30000) {
      return `Based on a ${curr(buffer, c)} monthly surplus and ${m.emergencyFundMonths.toFixed(1)} months of emergency runway, a moderate purchase looks manageable — but check the dent it leaves in your emergency fund first.\n\n${DISCLAIMER}`;
    }
    if (buffer > 0) {
      return `You have a thin ${curr(buffer, c)} cushion this month. A discretionary purchase is possible but risky. Consider waiting one cycle or splitting the cost.\n\n${DISCLAIMER}`;
    }
    return `Your expenses already exceed income by ${curr(Math.abs(buffer), c)} this month. I'd hold off until that's positive again.\n\n${DISCLAIMER}`;
  }

  if (q.includes("save") && (q.includes("month") || q.includes("plan"))) {
    const lines: string[] = [];
    if (ctx.topCategories && ctx.topCategories[0]) {
      lines.push(`Cut **${ctx.topCategories[0].category}** spend by 15% → save ~${curr(ctx.topCategories[0].total * 0.15)}/mo`);
    }
    if (ctx.recurringMonthly && ctx.recurringMonthly > 1000) {
      lines.push(`Audit recurring subscriptions (currently ${curr(ctx.recurringMonthly)}/mo) — cancelling 2-3 unused ones often saves ~${curr(ctx.recurringMonthly * 0.25)}/mo`);
    }
    if (ctx.topMerchants && ctx.topMerchants[0]) {
      lines.push(`Set a weekly cap on **${ctx.topMerchants[0].merchant}** (${curr(ctx.topMerchants[0].total)}/period)`);
    }
    lines.push(`Automate a SIP transfer on payday so savings happen before spending`);
    lines.push(`Use a 24-hour rule for any discretionary spend over ${curr(2000, c)}`);
    return `Here's a starter plan to save more:\n\n${bullet(lines)}\n\nIf you follow most of these, you should see ~10-20% more cash left at month-end.\n\n${DISCLAIMER}`;
  }

  if (q.includes("debt") || q.includes("loan") || q.includes("emi")) {
    return `For debts, the **avalanche method** usually saves the most interest: pay the highest-rate debt first while making minimums on the rest. Credit cards (usually 36-42% APR) almost always beat home loans (~8-9% APR) for priority.\n\nLook at the Liabilities page for your suggested order.\n\n${DISCLAIMER}`;
  }

  if (q.includes("unusual") || q.includes("anomal") || q.includes("strange")) {
    if (!ctx.topCategories) return "Not enough history to detect anomalies yet.\n\n" + DISCLAIMER;
    const top = ctx.topCategories[0];
    return `Looking at your last 3 months, **${top?.category || "Food"}** is the most volatile category. Check the heatmap on the Analytics page for day-by-day patterns — sudden weekend spikes are common culprits.\n\n${DISCLAIMER}`;
  }

  if (q.includes("financial health") || q.includes("health score")) {
    if (!ctx.health) return "Health score isn't computed yet.\n\n" + DISCLAIMER;
    const top = [...ctx.health.factors].sort((a, b) => a.contribution / a.weight - b.contribution / b.weight)[0];
    return `Your Financial Health Score is **${ctx.health.score}/100** (${ctx.health.band}).\n\nThe biggest area to improve is **${top.label}** — ${top.detail}.\n\nFocus there for 1-2 months and you should see the score move noticeably.\n\n${DISCLAIMER}`;
  }

  if (q.includes("leak") || q.includes("subscription")) {
    if (!ctx.subscriptions || ctx.subscriptions.length === 0) {
      return "I don't see any subscriptions tracked yet. Add them in the Subscriptions page.\n\n" + DISCLAIMER;
    }
    const monthly = ctx.recurringMonthly || 0;
    return `You have **${ctx.subscriptions.length} subscriptions** costing roughly ${curr(monthly)}/month (~${curr(monthly * 12)}/year).\n\nReview these and cancel anything you haven't used in 30 days:\n\n${bullet(ctx.subscriptions.slice(0, 5).map((s) => `${s.name} — ${curr(s.amount)}/${s.cycle}`))}\n\n${DISCLAIMER}`;
  }

  if (q.includes("report") || q.includes("summary")) {
    return mockReportNarrative(ctx);
  }

  // Generic fallback
  if (m) {
    return `Here's a quick snapshot:\n\n- Net worth: ${curr(m.netWorth, c)}\n- Monthly income: ${curr(m.monthlyIncome, c)}\n- Monthly expense: ${curr(m.monthlyExpense, c)}\n- Savings rate: ${formatPercent(m.savingsRate)}\n- Emergency runway: ${m.emergencyFundMonths.toFixed(1)} months\n\nAsk me about spending, debts, subscriptions, or a savings plan and I'll dig deeper.\n\n${DISCLAIMER}`;
  }
  return `I'm ready when you have some data loaded. Try adding a few transactions or importing a statement.\n\n${DISCLAIMER}`;
}

export function mockReportNarrative(ctx: MockAIContext): string {
  const m = ctx.metrics;
  if (!m) return "Not enough data for a narrative yet.\n\n" + DISCLAIMER;
  const c = ctx.profile?.currency || "INR";
  const winLine =
    m.savingsRate >= 20
      ? `Strong savings rate of ${formatPercent(m.savingsRate)} — well above the 20% target.`
      : m.monthlySavings > 0
      ? `You closed the month with a positive cushion of ${curr(m.monthlySavings, c)}.`
      : `Spending exceeded income by ${curr(Math.abs(m.monthlySavings), c)} — worth a closer look.`;

  const topCat = ctx.topCategories?.[0];
  const watchLine = topCat
    ? `**${topCat.category}** dominated at ${formatPercent(topCat.percent)} of expenses (${curr(topCat.total, c)}).`
    : `Category breakdown will sharpen as more data is logged.`;

  const action = m.recurringMonthly > m.monthlyIncome * 0.1
    ? `Audit your subscriptions — they're ${formatPercent((m.recurringMonthly / Math.max(m.monthlyIncome, 1)) * 100)} of income.`
    : m.emergencyFundMonths < 3
    ? `Build the emergency fund to 3 months by parking ${curr(Math.max(0, m.avgMonthlyExpense3m * 3 - m.liquidAssets) / 6, c)}/month into liquid savings.`
    : `Channel the surplus into your priority goal for the month.`;

  return `**This month at a glance.** ${winLine} ${watchLine}\n\n**Next step.** ${action}\n\nNet worth sits at ${curr(m.netWorth, c)} with ${m.emergencyFundMonths.toFixed(1)} months of liquid runway.\n\n${DISCLAIMER}`;
}

export function mockCategorize(description: string, direction: "debit" | "credit" = "debit"): string {
  const d = description.toLowerCase();
  const rules: { keys: string[]; cat: string }[] = [
    { keys: ["swiggy", "zomato", "ubereats", "restaurant", "cafe", "domino", "pizza", "kfc", "mcdonald", "starbucks", "burger"], cat: "Food" },
    { keys: ["bigbasket", "blinkit", "dmart", "grofers", "reliance fresh", "grocer", "supermarket"], cat: "Groceries" },
    { keys: ["rent"], cat: "Rent" },
    { keys: ["uber", "ola", "irctc", "indigo", "spicejet", "makemytrip", "goibibo", "metro", "fuel", "petrol", "diesel"], cat: "Travel" },
    { keys: ["amazon", "flipkart", "myntra", "ajio", "nike", "decathlon", "shoppe"], cat: "Shopping" },
    { keys: ["apollo", "practo", "1mg", "pharmacy", "hospital", "clinic", "doctor"], cat: "Medical" },
    { keys: ["udemy", "coursera", "byjus", "school", "tuition", "fee"], cat: "Education" },
    { keys: ["tata power", "airtel", "jio", "vi ", "bsnl", "electricity", "water", "gas bill", "mahanagar"], cat: "Utilities" },
    { keys: ["netflix", "spotify", "youtube", "prime video", "hotstar", "bookmyshow", "pvr"], cat: "Entertainment" },
    { keys: ["emi", "home loan", "personal loan", "auto loan"], cat: "EMI" },
    { keys: ["hdfc life", "lic ", "star health", "insurance", "policy"], cat: "Insurance" },
    { keys: ["icloud", "google one", "chatgpt", "notion", "github", "subscription"], cat: "Subscriptions" },
    { keys: ["sip", "mirae", "parag parikh", "axis", "icici prudential", "mutual fund"], cat: "SIP" },
    { keys: ["zerodha", "upstox", "groww", "stock"], cat: "Stock" },
    { keys: ["fd ", "fixed deposit", "rd "], cat: "FD" },
    { keys: ["gold", "sovereign"], cat: "Gold" },
    { keys: ["bitcoin", "ethereum", "crypto", "wazirx", "coindcx"], cat: "Crypto" },
    { keys: ["salary", "payroll"], cat: "Salary" },
    { keys: ["interest", "savings int"], cat: "Interest" },
    { keys: ["dividend"], cat: "Dividend" },
    { keys: ["freelance", "upwork", "fiverr"], cat: "Freelance" },
    { keys: ["gift"], cat: "Gift" },
    { keys: ["tax", "tds"], cat: "Taxes" },
  ];
  for (const r of rules) {
    if (r.keys.some((k) => d.includes(k))) return r.cat;
  }
  return direction === "credit" ? "Other Income" : "Other Expense";
}

export function mockSuggestions(ctx: MockAIContext): string {
  const tips: string[] = [];
  const m = ctx.metrics;
  const c = ctx.profile?.currency || "INR";
  if (m && m.savingsRate < 20) {
    tips.push(`Boost savings rate from ${formatPercent(m.savingsRate)} → 20% by trimming variable spend ${curr((m.monthlyIncome * 0.2) - m.monthlySavings, c)}/month`);
  }
  if (ctx.topCategories && ctx.topCategories[0]) {
    const t = ctx.topCategories[0];
    tips.push(`**${t.category}** is your largest expense (${curr(t.total, c)}). A 10% trim alone saves ${curr(t.total * 0.1, c)}/month`);
  }
  if (ctx.recurringMonthly && ctx.recurringMonthly > 0) {
    tips.push(`Review subscriptions — ${curr(ctx.recurringMonthly, c)}/month adds up to ${curr(ctx.recurringMonthly * 12, c)}/year`);
  }
  if (m && m.emergencyFundMonths < 3) {
    tips.push(`Build emergency fund to 3 months: park ~${curr(Math.max(1000, m.avgMonthlyExpense3m * 0.5), c)}/month into a liquid fund`);
  }
  if (ctx.topMerchants && ctx.topMerchants[0]) {
    tips.push(`Set a monthly cap on **${ctx.topMerchants[0].merchant}** spend`);
  }
  tips.push(`Use a 24-hour pause for any discretionary spend over ${curr(2000, c)}`);
  return tips
    .slice(0, 5)
    .map((t, i) => `${i + 1}. ${t}`)
    .join("\n") + `\n\n${DISCLAIMER}`;
}

export function mockUnusualSpending(ctx: MockAIContext): string {
  if (!ctx.topCategories || ctx.topCategories.length === 0) return "Not enough data yet.";
  const lines = ctx.topCategories.slice(0, 3).map((t) => {
    const pct = t.percent;
    if (pct > 30) return `**${t.category}** dominates at ${pct.toFixed(0)}% of expenses — unusual concentration.`;
    if (pct > 20) return `**${t.category}** is heavy at ${pct.toFixed(0)}% — watch for impulse spend.`;
    return `**${t.category}** is moderate at ${pct.toFixed(0)}%.`;
  });
  return lines.join("\n") + `\n\nReview the heatmap on Analytics for day-by-day spikes.`;
}
