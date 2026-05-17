import { NextResponse } from "next/server";
import { getAIStatus } from "@/lib/ai";

export async function GET() {
  return NextResponse.json(await getAIStatus());
}
