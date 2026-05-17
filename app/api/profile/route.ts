import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentProfile } from "@/lib/auth";

export async function GET() {
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  return NextResponse.json(profile);
}

// Update the CURRENT profile's preferences (not password — that's a different route).
export async function POST(req: NextRequest) {
  const current = await getCurrentProfile();
  if (!current) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const data = await req.json();
  const goals = Array.isArray(data.goals) ? JSON.stringify(data.goals) : data.goals;

  const updated = await prisma.userProfile.update({
    where: { id: current.id },
    data: {
      name: data.name ?? current.name,
      currency: data.currency ?? current.currency,
      country: data.country ?? current.country,
      monthlyIncome: data.monthlyIncome ?? current.monthlyIncome,
      incomeRange: data.incomeRange ?? current.incomeRange,
      goals: goals ?? current.goals,
      riskPreference: data.riskPreference ?? current.riskPreference,
      mainConcern: data.mainConcern ?? current.mainConcern,
      existingDebts: data.existingDebts ?? current.existingDebts,
      investmentXp: data.investmentXp ?? current.investmentXp,
      coachTone: data.coachTone ?? current.coachTone,
      aiMode: data.aiMode ?? current.aiMode,
      onboarded: data.onboarded ?? current.onboarded,
      idleTimeoutMin: data.idleTimeoutMin ?? current.idleTimeoutMin,
    },
  });
  return NextResponse.json(updated);
}
