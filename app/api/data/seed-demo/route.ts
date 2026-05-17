import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withProfile } from "@/lib/api-auth";

// Loads ~3 months of realistic demo data INTO the current profile, so the
// dashboard looks populated without forcing the user to import a real bank
// statement just to evaluate the app.

function daysAgo(n: number) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
}
function daysFromNow(n: number) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d;
}

export const POST = withProfile(async (profile) => {
  // Idempotency: refuse if the profile already has data.
  const existingTx = await prisma.transaction.count({ where: { profileId: profile.id } });
  if (existingTx > 0) {
    return NextResponse.json({ error: "Profile already has data — wipe first via Settings → Reset" }, { status: 400 });
  }

  const pid = profile.id;
  const accounts = await Promise.all([
    prisma.account.create({ data: { profileId: pid, name: "HDFC Savings", type: "bank", institution: "HDFC Bank", openingBalance: 250000, currentBalance: 285340, currency: profile.currency } }),
    prisma.account.create({ data: { profileId: pid, name: "ICICI Salary", type: "bank", institution: "ICICI Bank", openingBalance: 80000, currentBalance: 92500, currency: profile.currency } }),
    prisma.account.create({ data: { profileId: pid, name: "Cash Wallet", type: "cash", openingBalance: 5000, currentBalance: 3200, currency: profile.currency } }),
    prisma.account.create({ data: { profileId: pid, name: "HDFC Credit Card", type: "credit_card", institution: "HDFC Bank", openingBalance: 0, currentBalance: -42800, currency: profile.currency } }),
    prisma.account.create({ data: { profileId: pid, name: "Zerodha", type: "investment", institution: "Zerodha", openingBalance: 0, currentBalance: 415000, currency: profile.currency } }),
  ]);
  const [hdfc, icici, cash, cc] = accounts;

  const merchants: Record<string, string[]> = {
    Food: ["Swiggy", "Zomato", "Cafe Coffee Day", "Local Restaurant", "Domino's"],
    Groceries: ["BigBasket", "Blinkit", "DMart", "Reliance Fresh"],
    Travel: ["Uber", "Ola", "IRCTC", "MakeMyTrip", "IndiGo"],
    Shopping: ["Amazon", "Flipkart", "Myntra", "Nike"],
    Medical: ["Apollo Pharmacy", "Practo", "1mg"],
    Entertainment: ["Netflix", "BookMyShow", "Spotify"],
    Utilities: ["Tata Power", "Airtel", "Jio"],
    Subscriptions: ["Netflix", "Spotify", "iCloud", "ChatGPT Plus"],
  };
  const expDist = [
    { cat: "Food", weight: 14, avg: 350, var: 250 },
    { cat: "Groceries", weight: 8, avg: 1800, var: 900 },
    { cat: "Travel", weight: 9, avg: 280, var: 180 },
    { cat: "Shopping", weight: 6, avg: 2400, var: 1800 },
    { cat: "Entertainment", weight: 4, avg: 600, var: 400 },
    { cat: "Utilities", weight: 3, avg: 1200, var: 400 },
    { cat: "Medical", weight: 2, avg: 850, var: 600 },
    { cat: "Subscriptions", weight: 3, avg: 499, var: 200 },
  ];

  const txs: any[] = [];
  // Monthly fixed
  for (let m = 0; m < 3; m++) {
    const monthBase = daysAgo(m * 30);
    const sal = new Date(monthBase); sal.setDate(1);
    txs.push({ profileId: pid, type: "income", amount: 120000, date: sal, category: "Salary", accountId: hdfc.id, paymentMethod: "netbanking", merchant: "Acme Corp", notes: "Monthly salary" });
    const rent = new Date(monthBase); rent.setDate(3);
    txs.push({ profileId: pid, type: "expense", amount: 28000, date: rent, category: "Rent", accountId: hdfc.id, paymentMethod: "upi", merchant: "Landlord", isRecurring: true });
    const emi = new Date(monthBase); emi.setDate(5);
    txs.push({ profileId: pid, type: "expense", amount: 32500, date: emi, category: "EMI", accountId: hdfc.id, paymentMethod: "netbanking", merchant: "HDFC Home Loan", isRecurring: true });
    const sip = new Date(monthBase); sip.setDate(7);
    txs.push({ profileId: pid, type: "investment", amount: 15000, date: sip, category: "SIP", accountId: hdfc.id, paymentMethod: "netbanking", merchant: "Mirae Asset SIP", isRecurring: true });
  }
  // Variable
  for (let i = 0; i < 200; i++) {
    const d = expDist[Math.floor(Math.random() * expDist.length)];
    const day = Math.floor(Math.random() * 90);
    const amount = Math.max(40, Math.round(d.avg + (Math.random() - 0.5) * 2 * d.var));
    const merchant = merchants[d.cat]?.[Math.floor(Math.random() * (merchants[d.cat]?.length || 1))] || "Unknown";
    const useCC = Math.random() < 0.4;
    const accountId = useCC ? cc.id : Math.random() < 0.7 ? hdfc.id : Math.random() < 0.5 ? icici.id : cash.id;
    const methods = ["upi", "card", "cash", "netbanking", "wallet"];
    txs.push({
      profileId: pid,
      type: "expense",
      amount,
      date: daysAgo(day),
      category: d.cat,
      accountId,
      paymentMethod: useCC ? "card" : methods[Math.floor(Math.random() * methods.length)],
      merchant,
    });
  }
  for (let i = 0; i < 4; i++) {
    txs.push({
      profileId: pid, type: "income",
      amount: 8000 + Math.round(Math.random() * 12000),
      date: daysAgo(Math.floor(Math.random() * 90)),
      category: "Freelance", accountId: icici.id, paymentMethod: "netbanking", merchant: "Client X",
    });
  }
  await prisma.transaction.createMany({ data: txs });

  await prisma.asset.createMany({
    data: [
      { profileId: pid, name: "HDFC Savings Balance", type: "bank", value: 285340, currency: profile.currency },
      { profileId: pid, name: "ICICI Savings Balance", type: "bank", value: 92500, currency: profile.currency },
      { profileId: pid, name: "Cash", type: "cash", value: 3200, currency: profile.currency },
      { profileId: pid, name: "Gold (50g)", type: "gold", value: 320000, currency: profile.currency },
      { profileId: pid, name: "Mirae Asset Large Cap", type: "mutual_fund", value: 285000, currency: profile.currency },
      { profileId: pid, name: "Parag Parikh Flexi Cap", type: "mutual_fund", value: 130000, currency: profile.currency },
      { profileId: pid, name: "Direct Equity (Zerodha)", type: "stock", value: 215000, currency: profile.currency },
      { profileId: pid, name: "HDFC FD", type: "fd_rd", value: 200000, currency: profile.currency },
      { profileId: pid, name: "Honda City", type: "vehicle", value: 750000, currency: profile.currency },
    ],
  });

  await prisma.liability.createMany({
    data: [
      { profileId: pid, name: "HDFC Home Loan", type: "home_loan", principal: 4500000, outstanding: 3850000, interestRate: 8.6, tenureMonths: 240, emiAmount: 32500, startDate: daysAgo(720), lender: "HDFC Bank" },
      { profileId: pid, name: "HDFC Credit Card", type: "credit_card", principal: 42800, outstanding: 42800, interestRate: 42, lender: "HDFC Bank" },
      { profileId: pid, name: "Honda City Auto Loan", type: "vehicle_loan", principal: 450000, outstanding: 180000, interestRate: 9.2, tenureMonths: 60, emiAmount: 9400, startDate: daysAgo(900), lender: "ICICI Bank" },
    ],
  });

  await prisma.investment.createMany({
    data: [
      { profileId: pid, name: "Mirae Asset Large Cap (SIP ₹10K)", type: "sip", invested: 240000, currentValue: 285000, startDate: daysAgo(730), risk: "medium" },
      { profileId: pid, name: "Parag Parikh Flexi Cap (SIP ₹5K)", type: "sip", invested: 120000, currentValue: 130000, startDate: daysAgo(730), risk: "medium" },
      { profileId: pid, name: "Reliance Industries", type: "stock", invested: 95000, currentValue: 110000, units: 35, risk: "high" },
      { profileId: pid, name: "HDFC Bank", type: "stock", invested: 70000, currentValue: 78000, units: 50, risk: "medium" },
      { profileId: pid, name: "Nifty BeES ETF", type: "stock", invested: 50000, currentValue: 62000, risk: "medium" },
      { profileId: pid, name: "HDFC FD - 6.8%", type: "fd_rd", invested: 200000, currentValue: 215600, risk: "low" },
      { profileId: pid, name: "Sovereign Gold Bond", type: "gold", invested: 90000, currentValue: 112000, risk: "low" },
    ],
  });

  await prisma.subscription.createMany({
    data: [
      { profileId: pid, name: "Netflix", amount: 649, cycle: "monthly", nextRenewal: daysFromNow(5), category: "Entertainment", currency: profile.currency },
      { profileId: pid, name: "Spotify Family", amount: 179, cycle: "monthly", nextRenewal: daysFromNow(8), category: "Entertainment", currency: profile.currency },
      { profileId: pid, name: "iCloud 2TB", amount: 749, cycle: "monthly", nextRenewal: daysFromNow(12), category: "Subscriptions", currency: profile.currency },
      { profileId: pid, name: "ChatGPT Plus", amount: 1900, cycle: "monthly", nextRenewal: daysFromNow(15), category: "Subscriptions", currency: profile.currency },
      { profileId: pid, name: "Amazon Prime", amount: 1499, cycle: "yearly", nextRenewal: daysFromNow(120), category: "Subscriptions", currency: profile.currency },
      { profileId: pid, name: "Notion Pro", amount: 999, cycle: "monthly", nextRenewal: daysFromNow(3), category: "Subscriptions", currency: profile.currency },
    ],
  });

  await prisma.bill.createMany({
    data: [
      { profileId: pid, name: "Electricity (Tata Power)", amount: 2400, dueDate: daysFromNow(6), category: "utility", cycle: "monthly" },
      { profileId: pid, name: "Airtel Fiber", amount: 1199, dueDate: daysFromNow(9), category: "utility", cycle: "monthly" },
      { profileId: pid, name: "HDFC Credit Card", amount: 42800, dueDate: daysFromNow(14), category: "credit_card", cycle: "monthly" },
      { profileId: pid, name: "Home Loan EMI", amount: 32500, dueDate: daysFromNow(20), category: "emi", cycle: "monthly" },
      { profileId: pid, name: "Vehicle Loan EMI", amount: 9400, dueDate: daysFromNow(20), category: "emi", cycle: "monthly" },
    ],
  });

  await prisma.budget.createMany({
    data: [
      { profileId: pid, category: "Food", amount: 8000 },
      { profileId: pid, category: "Groceries", amount: 12000 },
      { profileId: pid, category: "Travel", amount: 6000 },
      { profileId: pid, category: "Shopping", amount: 5000 },
      { profileId: pid, category: "Entertainment", amount: 3000 },
      { profileId: pid, category: "Subscriptions", amount: 4500 },
    ],
  });

  await prisma.financialGoal.createMany({
    data: [
      { profileId: pid, name: "Emergency Fund (6 months)", targetAmount: 600000, currentAmount: 380000, targetDate: daysFromNow(365), priority: "high" },
      { profileId: pid, name: "Clear Credit Card Debt", targetAmount: 42800, currentAmount: 0, targetDate: daysFromNow(120), priority: "high" },
      { profileId: pid, name: "Down Payment for Second Home", targetAmount: 2500000, currentAmount: 415000, targetDate: daysFromNow(1825), priority: "medium" },
    ],
  });

  return NextResponse.json({ ok: true, transactions: txs.length });
});
