import { NextResponse } from "next/server";
import { getCurrentProfile } from "./auth";
import type { UserProfile } from "@prisma/client";

// Wrap a route handler so it only runs when there's a valid session.
// Returns 401 JSON otherwise. Passes the resolved profile to the handler.
export function withProfile<Args extends any[]>(
  handler: (profile: UserProfile, ...args: Args) => Promise<Response> | Response
) {
  return async (...args: Args): Promise<Response> => {
    const profile = await getCurrentProfile();
    if (!profile) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    return handler(profile, ...args);
  };
}

// Helper: scope filter for any model that has profileId.
export function scopeOf(profile: UserProfile) {
  return { profileId: profile.id };
}
