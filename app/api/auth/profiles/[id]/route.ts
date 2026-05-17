import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentProfile, verifyPassword, destroySession } from "@/lib/auth";

// Delete a profile. Requires password of THAT profile (not the current one)
// to avoid accidental deletion of someone else's data by a logged-in user.

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const body = await req.json().catch(() => ({}));
  const password = body.password || "";
  const target = await prisma.userProfile.findUnique({ where: { id: params.id } });
  if (!target) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const ok = await verifyPassword(password, target.passwordHash);
  if (!ok) return NextResponse.json({ error: "Password incorrect" }, { status: 401 });

  await prisma.userProfile.delete({ where: { id: params.id } }); // cascades to all data
  // If we just deleted ourselves, clear session.
  const cur = await getCurrentProfile();
  if (cur && cur.id === params.id) await destroySession();
  return NextResponse.json({ ok: true });
}

// Rename — auth required + must be the current user OR provide the target's password.
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const body = await req.json();
  const cur = await getCurrentProfile();
  if (!cur) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (cur.id !== params.id) {
    return NextResponse.json({ error: "Can only rename your own active profile" }, { status: 403 });
  }
  const name = (body.name || "").trim();
  if (!name) return NextResponse.json({ error: "Name required" }, { status: 400 });
  const updated = await prisma.userProfile.update({ where: { id: params.id }, data: { name } });
  return NextResponse.json({ id: updated.id, name: updated.name });
}
