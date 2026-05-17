import { NextRequest, NextResponse } from "next/server";
import { checkPassword } from "@/lib/password-strength";

// Used for SSR-validation parity if needed. The client also imports the lib
// directly for live UI feedback. This endpoint is a defense-in-depth sanity
// check that the same evaluator backs both sides.

export async function POST(req: NextRequest) {
  const body = await req.json();
  const password = body.password || "";
  const name = body.name || "";
  // Don't echo the password back.
  return NextResponse.json(checkPassword(password, { name }));
}
