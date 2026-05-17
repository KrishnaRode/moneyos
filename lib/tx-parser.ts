// Natural-language transaction parser.
//
// "swiggy 420 yesterday with card"
//   → { type: "expense", amount: 420, merchant: "Swiggy", category: "Food",
//       date: <yesterday>, paymentMethod: "card" }
//
// "salary 120000"          → income, 120000, category "Salary"
// "sip 15000 mirae asset"  → investment, 15000, "Mirae Asset", "SIP"
// "rent 28000 monday"      → expense, 28000, "Rent", category "Rent", last Monday
//
// Anything not understood becomes the merchant/description. Users can always
// click any parsed chip to override, or expand "More details" for full control.

import { ruleBasedCategorize } from "./categorization";

export type TxType = "expense" | "income" | "investment" | "transfer";

export interface ParsedEntry {
  type: TxType;
  amount: number;
  category?: string;
  merchant?: string;
  date: Date;
  paymentMethod?: string;
  tags: string[];
  notes?: string;
  // For UI: which substrings were "consumed" by the parser. Helpful for
  // showing the user what we recognized vs. what fell through to merchant.
  matched: {
    amount?: string;
    date?: string;
    paymentMethod?: string;
    type?: string;
    tags?: string[];
  };
}

const DAY_NAMES = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const DAY_SHORT = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

function todayAt(hour = 12) {
  const d = new Date();
  d.setHours(hour, 0, 0, 0);
  return d;
}

function parseDateToken(text: string): { date: Date; matched: string } | null {
  const lower = text.toLowerCase();

  // Relative keywords
  const kw: { phrase: string; offset: number }[] = [
    { phrase: "day before yesterday", offset: -2 },
    { phrase: "yesterday", offset: -1 },
    { phrase: "today", offset: 0 },
    { phrase: "tomorrow", offset: 1 },
  ];
  for (const k of kw) {
    if (lower.includes(k.phrase)) {
      const d = todayAt();
      d.setDate(d.getDate() + k.offset);
      return { date: d, matched: k.phrase };
    }
  }

  // "N days ago"
  const ago = lower.match(/(\d+)\s+days?\s+ago/);
  if (ago) {
    const d = todayAt();
    d.setDate(d.getDate() - parseInt(ago[1]));
    return { date: d, matched: ago[0] };
  }

  // "last <weekday>" / "<weekday>"
  for (let i = 0; i < 7; i++) {
    const re = new RegExp(`\\b(last\\s+)?(${DAY_NAMES[i]}|${DAY_SHORT[i]})\\b`, "i");
    const m = lower.match(re);
    if (m) {
      const today = todayAt();
      let diff = (today.getDay() - i + 7) % 7;
      if (diff === 0) diff = 7; // "monday" on a Monday → last Monday, not today
      const d = todayAt();
      d.setDate(d.getDate() - diff);
      return { date: d, matched: m[0] };
    }
  }

  // Explicit DD/MM or DD/MM/YYYY
  const slash = lower.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (slash) {
    const day = parseInt(slash[1]);
    const month = parseInt(slash[2]);
    let year = slash[3] ? parseInt(slash[3]) : new Date().getFullYear();
    if (year < 100) year += 2000;
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      return { date: new Date(year, month - 1, day, 12), matched: slash[0] };
    }
  }

  return null;
}

function parseAmount(text: string): { amount: number; matched: string } | null {
  // Match numbers with optional currency prefix and commas
  // Examples: 420  ₹420  $420.50  1,200  1,20,000
  const m = text.match(/(?:[₹$€£¥]\s*)?([+-]?\d{1,3}(?:[,\d]*\d)?(?:\.\d+)?)/);
  if (!m) return null;
  const num = parseFloat(m[1].replace(/,/g, ""));
  if (isNaN(num) || num === 0) return null;
  return { amount: Math.abs(num), matched: m[0] };
}

function parsePaymentMethod(text: string): { method: string; matched: string } | null {
  const tests: [RegExp, string][] = [
    [/\b(credit\s+card|debit\s+card|card)\b/i, "card"],
    [/\b(upi|gpay|google\s+pay|phonepe|phone\s+pe|paytm\s+upi)\b/i, "upi"],
    [/\bcash\b/i, "cash"],
    [/\b(netbanking|net\s+banking|bank\s+transfer|neft|imps|rtgs)\b/i, "netbanking"],
    [/\b(wallet|paytm|amazon\s+pay)\b/i, "wallet"],
  ];
  for (const [re, method] of tests) {
    const m = text.match(re);
    if (m) return { method, matched: m[0] };
  }
  return null;
}

function parseType(text: string): { type: TxType; matched?: string } {
  const lower = text.toLowerCase().trim();
  if (lower.startsWith("+")) return { type: "income", matched: "+" };
  if (/\b(income|salary|freelance|dividend|interest credit|received|got\s+\d)/i.test(lower)) {
    return { type: "income", matched: lower.match(/\b(income|salary|freelance|dividend|interest credit|received|got)/i)?.[0] };
  }
  if (/\b(sip|invest(ed|ment)?|mutual\s+fund|stock\s+buy|fd|recurring\s+deposit)\b/i.test(lower)) {
    return { type: "investment", matched: lower.match(/\b(sip|invest(ed|ment)?|mutual fund|stock buy|fd|recurring deposit)\b/i)?.[0] };
  }
  if (/\btransfer(red)?\b/i.test(lower)) {
    return { type: "transfer", matched: "transfer" };
  }
  return { type: "expense" };
}

function parseTags(text: string): { tags: string[]; matched: string[] } {
  const matches = Array.from(text.matchAll(/#([A-Za-z0-9_-]+)/g));
  return { tags: matches.map((m) => m[1]), matched: matches.map((m) => m[0]) };
}

function stripMatched(text: string, matched: string[]): string {
  let result = text;
  for (const m of matched) {
    if (!m) continue;
    result = result.replace(new RegExp(m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), " ");
  }
  // Strip leading "+" / "-" indicators and connector words
  result = result.replace(/^[\s+-]+|[\s+-]+$/g, "");
  result = result.replace(/\b(at|on|with|to|from|by|for|in)\b/gi, " ");
  result = result.replace(/\s+/g, " ").trim();
  return result;
}

function titleCase(s: string): string {
  return s
    .split(/\s+/)
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w))
    .join(" ");
}

export function parseTransactionEntry(input: string): ParsedEntry | null {
  const text = input.trim();
  if (!text) return null;

  const amountResult = parseAmount(text);
  if (!amountResult) return null; // can't save without an amount

  const dateResult = parseDateToken(text);
  const payResult = parsePaymentMethod(text);
  const typeResult = parseType(text);
  const tagsResult = parseTags(text);

  const matchedStrings = [
    amountResult.matched,
    dateResult?.matched,
    payResult?.matched,
    typeResult.matched,
    ...tagsResult.matched,
  ].filter((m): m is string => !!m);

  const remainder = stripMatched(text, matchedStrings);
  const merchant = remainder ? titleCase(remainder) : undefined;

  // Auto-categorize from merchant text
  const direction = typeResult.type === "income" ? "credit" : "debit";
  let category: string | undefined;
  if (merchant) {
    const cat = ruleBasedCategorize(merchant, direction);
    if (cat.confidence >= 0.5) category = cat.category;
  }
  // If the type was explicit (e.g. "salary 120000"), set category from type
  if (!category && typeResult.matched) {
    const t = typeResult.matched.toLowerCase();
    if (t.includes("salary")) category = "Salary";
    else if (t.includes("freelance")) category = "Freelance";
    else if (t.includes("dividend")) category = "Dividend";
    else if (t.includes("interest")) category = "Interest";
    else if (t.includes("sip")) category = "SIP";
    else if (t.includes("mutual fund")) category = "Mutual Fund";
    else if (t.includes("fd") || t.includes("recurring deposit")) category = "FD";
    else if (t.includes("stock")) category = "Stock";
  }

  return {
    type: typeResult.type,
    amount: amountResult.amount,
    category,
    merchant,
    date: dateResult?.date || todayAt(),
    paymentMethod: payResult?.method,
    tags: tagsResult.tags,
    matched: {
      amount: amountResult.matched,
      date: dateResult?.matched,
      paymentMethod: payResult?.matched,
      type: typeResult.matched,
      tags: tagsResult.matched,
    },
  };
}

// Format a Date relative to today for chip display: "Today", "Yesterday", "Mon 12 May"
export function formatRelativeDate(date: Date): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diff === 0) return "Today";
  if (diff === -1) return "Yesterday";
  if (diff === 1) return "Tomorrow";
  if (diff > -7 && diff < 0) return d.toLocaleDateString("en-IN", { weekday: "long" });
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
