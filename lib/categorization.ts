// Deterministic categorization with optional AI enrichment.

import { mockCategorize } from "./mock-ai";

const KEYWORD_RULES: { keys: string[]; category: string; type: "expense" | "income" | "investment" }[] = [
  { keys: ["salary", "payroll", "wages"], category: "Salary", type: "income" },
  { keys: ["dividend"], category: "Dividend", type: "income" },
  { keys: ["interest credit", "savings interest", "fd interest"], category: "Interest", type: "income" },
  { keys: ["freelance", "upwork", "fiverr"], category: "Freelance", type: "income" },
  { keys: ["refund"], category: "Other Income", type: "income" },

  { keys: ["swiggy", "zomato", "ubereats", "restaurant", "cafe", "domino", "pizza", "kfc", "starbucks", "burger"], category: "Food", type: "expense" },
  { keys: ["bigbasket", "blinkit", "dmart", "grofers", "reliance fresh", "supermarket", "grocer"], category: "Groceries", type: "expense" },
  { keys: ["rent"], category: "Rent", type: "expense" },
  { keys: ["uber", "ola", "irctc", "indigo", "spicejet", "makemytrip", "goibibo", "petrol", "fuel"], category: "Travel", type: "expense" },
  { keys: ["amazon", "flipkart", "myntra", "ajio", "decathlon", "nike"], category: "Shopping", type: "expense" },
  { keys: ["pharmacy", "apollo", "1mg", "hospital", "clinic", "doctor", "practo"], category: "Medical", type: "expense" },
  { keys: ["udemy", "coursera", "byjus", "tuition"], category: "Education", type: "expense" },
  { keys: ["electricity", "water bill", "gas bill", "airtel", "jio", "vi ", "bsnl", "tata power", "mahanagar"], category: "Utilities", type: "expense" },
  { keys: ["netflix", "spotify", "youtube", "prime video", "hotstar", "bookmyshow"], category: "Entertainment", type: "expense" },
  { keys: ["emi", "home loan", "personal loan", "auto loan", "vehicle loan"], category: "EMI", type: "expense" },
  { keys: ["insurance", "hdfc life", "lic ", "star health", "policy"], category: "Insurance", type: "expense" },
  { keys: ["icloud", "google one", "chatgpt", "notion", "github", "openai"], category: "Subscriptions", type: "expense" },
  { keys: ["tax", "tds", "gst"], category: "Taxes", type: "expense" },

  { keys: ["sip", "mirae", "parag parikh", "axis mutual", "icici prudential", "mutual fund"], category: "SIP", type: "investment" },
  { keys: ["zerodha", "upstox", "groww", "stock"], category: "Stock", type: "investment" },
  { keys: ["fd ", "fixed deposit", "rd "], category: "FD", type: "investment" },
  { keys: ["gold", "sovereign gold"], category: "Gold", type: "investment" },
  { keys: ["crypto", "wazirx", "coindcx", "binance"], category: "Crypto", type: "investment" },
];

export function ruleBasedCategorize(description: string, amountSign: "debit" | "credit") {
  const d = description.toLowerCase();
  for (const r of KEYWORD_RULES) {
    if (r.keys.some((k) => d.includes(k))) {
      return { category: r.category, type: r.type, confidence: 0.92, source: "rule" as const };
    }
  }
  // Fallback to soft heuristics
  return {
    category: mockCategorize(description, amountSign),
    type: amountSign === "credit" ? ("income" as const) : ("expense" as const),
    confidence: 0.4,
    source: "fallback" as const,
  };
}
