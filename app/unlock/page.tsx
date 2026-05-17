"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Shield, Lock, User, ArrowRight, AlertTriangle, Clock, KeyRound, UserPlus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { PasswordInput } from "@/components/password-input";
import { toast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";

interface ProfileSummary {
  id: string;
  name: string;
  currency: string;
  locked: boolean;
  unlocksAt?: string;
  lastUnlockedAt?: string;
}

export default function UnlockPage() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>("");
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);
  const [lockedUntil, setLockedUntil] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    fetch("/api/auth/status")
      .then((r) => r.json())
      .then((d) => {
        if (d.needsSetup) router.replace("/setup");
        else if (d.authenticated) router.replace("/dashboard");
        else {
          setProfiles(d.profiles);
          if (d.profiles.length > 0) setSelectedId(d.profiles[0].id);
        }
      });
  }, [router]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const selected = profiles.find((p) => p.id === selectedId);
  const isLocked = !!(selected?.locked && selected.unlocksAt && new Date(selected.unlocksAt).getTime() > now);
  const lockSecondsLeft = isLocked
    ? Math.max(0, Math.ceil((new Date(selected!.unlocksAt!).getTime() - now) / 1000))
    : 0;

  async function submit() {
    if (!selectedId || !password) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/auth/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: selectedId, password }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Welcome back, ${data.name}`);
        router.push(data.onboarded ? "/dashboard" : "/onboarding");
        return;
      }
      if (res.status === 423 || data.locked) {
        setError("Too many failed attempts. This profile is temporarily locked.");
        setLockedUntil(data.unlocksAt);
        // refresh profile status
        const s = await fetch("/api/auth/status").then((r) => r.json());
        setProfiles(s.profiles);
      } else {
        setError(data.error || "Invalid password");
        if (typeof data.attemptsLeft === "number") setAttemptsLeft(data.attemptsLeft);
      }
    } catch (e: any) {
      setError(e.message || "Unlock failed");
    } finally {
      setSubmitting(false);
      setPassword("");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[500px] w-[1000px] rounded-full bg-gradient-radial blur-3xl opacity-50" />

      <div className="relative w-full max-w-md">
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-cyan-400 ring-glow flex items-center justify-center">
            <Lock className="h-6 w-6 text-white" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">Welcome back</h1>
          <p className="text-sm text-muted-foreground">Unlock your private finance workspace.</p>
        </div>

        <Card>
          <CardContent className="p-6 space-y-4">
            {profiles.length > 1 && (
              <div>
                <Label>Profile</Label>
                <div className="mt-2 grid gap-2">
                  {profiles.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setSelectedId(p.id);
                        setError("");
                        setAttemptsLeft(null);
                      }}
                      className={`flex items-center justify-between rounded-lg border p-3 transition-colors text-left ${
                        selectedId === p.id ? "border-primary bg-primary/10" : "border-border hover:border-muted-foreground/40"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-md bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
                          <User className="h-4 w-4 text-indigo-300" />
                        </div>
                        <div>
                          <div className="font-medium text-sm">{p.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {p.currency} {p.lastUnlockedAt ? `· last opened ${formatDate(p.lastUnlockedAt)}` : "· never opened"}
                          </div>
                        </div>
                      </div>
                      {p.locked && p.unlocksAt && new Date(p.unlocksAt).getTime() > now && (
                        <Badge variant="destructive">locked</Badge>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {profiles.length === 1 && selected && (
              <div className="flex items-center gap-3 rounded-lg border border-border bg-background/40 p-3">
                <div className="h-8 w-8 rounded-md bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
                  <User className="h-4 w-4 text-indigo-300" />
                </div>
                <div>
                  <div className="font-medium text-sm">{selected.name}</div>
                  <div className="text-xs text-muted-foreground">{selected.currency}</div>
                </div>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!isLocked) submit();
              }}
              className="space-y-4"
            >
              <div>
                <Label>Password</Label>
                <PasswordInput
                  className="mt-2"
                  withIcon
                  autoFocus
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="Enter your password"
                  disabled={isLocked || submitting}
                />
              </div>

              {error && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/[0.06] p-3 text-sm text-rose-200 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                  <div>
                    <div>{error}</div>
                    {attemptsLeft !== null && attemptsLeft > 0 && (
                      <div className="text-xs text-rose-300/80 mt-0.5">
                        {attemptsLeft} attempt{attemptsLeft !== 1 ? "s" : ""} left before lockout
                      </div>
                    )}
                  </div>
                </div>
              )}

              {isLocked && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/[0.06] p-3 text-sm text-amber-100 flex items-start gap-2">
                  <Clock className="h-4 w-4 mt-0.5 shrink-0 text-amber-400" />
                  <div>
                    <div>Locked due to repeated failed attempts.</div>
                    <div className="text-xs text-amber-200/70 mt-0.5">
                      Try again in {Math.floor(lockSecondsLeft / 60)}m {lockSecondsLeft % 60}s, or use a recovery code.
                    </div>
                  </div>
                </div>
              )}

              <Button
                type="submit"
                variant="gradient"
                className="w-full"
                disabled={!password || submitting || isLocked}
              >
                {submitting ? "Unlocking..." : "Unlock"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="flex items-center justify-between pt-2 border-t border-border">
              <Link href="/forgot" className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
                <KeyRound className="h-3 w-3" /> Forgot password?
              </Link>
              <Link href="/" className="text-xs text-muted-foreground hover:text-foreground">
                Back to home
              </Link>
            </div>
          </CardContent>
        </Card>

        <Link
          href="/setup?add=1"
          className="mt-4 flex items-center gap-3 rounded-xl border border-dashed border-border bg-card/30 px-4 py-3 hover:border-primary/40 hover:bg-card/50 transition-colors group"
        >
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-indigo-500/30 to-fuchsia-500/10 border border-white/10 flex items-center justify-center">
            <UserPlus className="h-4 w-4 text-indigo-300" />
          </div>
          <div className="flex-1">
            <div className="text-sm font-medium">Create a new profile on this device</div>
            <div className="text-xs text-muted-foreground">For a new user or a separate workspace — fully isolated.</div>
          </div>
          <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
        </Link>

        <div className="mt-4 text-center text-xs text-muted-foreground">
          <Shield className="inline h-3 w-3 mr-1 text-emerald-400" />
          Sessions auto-expire after 15 minutes of inactivity.
        </div>
      </div>
    </div>
  );
}
