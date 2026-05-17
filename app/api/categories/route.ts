import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  return NextResponse.json(
    await prisma.category.findMany({ orderBy: [{ group: "asc" }, { name: "asc" }] })
  );
}
