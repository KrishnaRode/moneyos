import { PrismaClient } from "@prisma/client";

// Schema-level seed only — creates default categories. User profiles and demo
// finance data are created via the in-app setup flow + the "Load demo data"
// button on the dashboard. We can't seed a profile here because we'd need a
// password.

const prisma = new PrismaClient();

const INCOME_CATS = [
  { name: "Salary", icon: "Briefcase", color: "#10b981" },
  { name: "Business", icon: "Building2", color: "#22c55e" },
  { name: "Freelance", icon: "Laptop", color: "#14b8a6" },
  { name: "Interest", icon: "Percent", color: "#06b6d4" },
  { name: "Dividend", icon: "TrendingUp", color: "#0ea5e9" },
  { name: "Gift", icon: "Gift", color: "#a855f7" },
  { name: "Other Income", icon: "Plus", color: "#64748b" },
];

const EXPENSE_CATS = [
  { name: "Food", icon: "UtensilsCrossed", color: "#f97316" },
  { name: "Groceries", icon: "ShoppingBasket", color: "#ef4444" },
  { name: "Rent", icon: "Home", color: "#ec4899" },
  { name: "Travel", icon: "Plane", color: "#a855f7" },
  { name: "Shopping", icon: "ShoppingBag", color: "#f43f5e" },
  { name: "Medical", icon: "Stethoscope", color: "#06b6d4" },
  { name: "Education", icon: "GraduationCap", color: "#3b82f6" },
  { name: "Utilities", icon: "Zap", color: "#facc15" },
  { name: "Entertainment", icon: "Film", color: "#d946ef" },
  { name: "EMI", icon: "Banknote", color: "#dc2626" },
  { name: "Insurance", icon: "ShieldCheck", color: "#14b8a6" },
  { name: "Subscriptions", icon: "Repeat", color: "#8b5cf6" },
  { name: "Family", icon: "Users", color: "#f59e0b" },
  { name: "Business", icon: "Building2", color: "#64748b" },
  { name: "Taxes", icon: "Landmark", color: "#475569" },
  { name: "Other Expense", icon: "MoreHorizontal", color: "#94a3b8" },
];

const INVEST_CATS = [
  { name: "SIP", icon: "Repeat", color: "#22c55e" },
  { name: "Mutual Fund", icon: "PieChart", color: "#10b981" },
  { name: "Stock", icon: "LineChart", color: "#0ea5e9" },
  { name: "FD", icon: "Lock", color: "#6366f1" },
  { name: "Gold", icon: "Coins", color: "#f59e0b" },
  { name: "Crypto", icon: "Bitcoin", color: "#a855f7" },
  { name: "Property", icon: "Home", color: "#ec4899" },
  { name: "Other Investment", icon: "Plus", color: "#64748b" },
];

async function main() {
  console.log("Seeding categories...");
  for (const c of INCOME_CATS) {
    await prisma.category.upsert({ where: { name: c.name }, update: {}, create: { ...c, group: "income" } });
  }
  for (const c of EXPENSE_CATS) {
    await prisma.category.upsert({ where: { name: c.name }, update: {}, create: { ...c, group: "expense" } });
  }
  for (const c of INVEST_CATS) {
    await prisma.category.upsert({ where: { name: c.name }, update: {}, create: { ...c, group: "investment" } });
  }

  await prisma.appSetting.upsert({ where: { key: "currency" }, update: { value: "INR" }, create: { key: "currency", value: "INR" } });
  await prisma.appSetting.upsert({ where: { key: "ollama_model" }, update: { value: "qwen2.5:7b" }, create: { key: "ollama_model", value: "qwen2.5:7b" } });
  console.log("Categories seeded. Set up your first profile in the app at /setup.");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
