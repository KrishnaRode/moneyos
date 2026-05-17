import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const all = await prisma.appSetting.findMany();
  const map: Record<string, string> = {};
  for (const s of all) map[s.key] = s.value;
  return NextResponse.json(map);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const entries: { key: string; value: string }[] = Object.entries(body).map(([key, value]) => ({
    key,
    value: String(value),
  }));
  for (const e of entries) {
    await prisma.appSetting.upsert({
      where: { key: e.key },
      update: { value: e.value },
      create: { key: e.key, value: e.value },
    });
  }
  return NextResponse.json({ ok: true });
}
