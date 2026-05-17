import { NextRequest, NextResponse } from "next/server";
import { aiCategorize } from "@/lib/ai";
import { ruleBasedCategorize } from "@/lib/categorization";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const items: { description: string; direction?: "debit" | "credit" }[] = body.items || [];
  if (items.length === 0) return NextResponse.json([]);

  const results = await Promise.all(
    items.map(async (it) => {
      const direction = it.direction || "debit";
      const rule = ruleBasedCategorize(it.description, direction);
      if (rule.confidence >= 0.8) return { description: it.description, category: rule.category, type: rule.type, source: rule.source };
      const aiCat = await aiCategorize(it.description, direction);
      return { description: it.description, category: aiCat || rule.category, type: rule.type, source: "ai" };
    })
  );
  return NextResponse.json(results);
}
