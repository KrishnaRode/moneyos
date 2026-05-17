"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  KeyRound, ArrowRight, ArrowLeft, Shield, User, Check, AlertTriangle,
  Trash2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/password-input";
import { PasswordStrength } from "@/components/password-strength";
import { RecoveryCodesDisplay } from "@/components/recovery-codes-display";
import { Badge } from "@/components/ui/badge";
import { checkPassword } from "@/lib/password-strength";
import { toast } from "@/components/ui/toast";

type Step = "pick" | "code" | "new-password" | "done" | "nuclear";

export default function ForgotPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("pick");
  const [profiles, setProfiles] = useState<{ id: string; name: string; currency: string }[]>([]);
  const [profileId, setProfileId] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [regenerated, setRegenerated] = useState<string[] | null>(null);
  const [nukePassword, setNukePassword] = useState("");

  useEffect(() => {
    fetch("/api/auth/status").then((r) => r.json()).then((d) => {
      if (d.needsSetup) router.replace("/setup");
      setProfiles(d.profiles);
      if (d.profiles.length === 1) setProfileId(d.profiles[0].id);
    });
  }, [router]);

  const profile = profiles.find((p) => p.id === profileId);
  const pwCheck = checkPassword(newPassword, { name: profile?.name });
  const passwordsMatch = newPassword === confirm && newPassword.length > 0;
  const canSubmitNew = pwCheck.ok && passwordsMatch && !busy;

  async function verifyCode() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/recovery-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId, recoveryCode: code }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error || "Invalid recovery code");
        return;
      }
      setStep("new-password");
    } finally {
      setBusy(false);
    }
  }

  async function resetWithCode() {
    if (!canSubmitNew) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/recovery-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId, recoveryCode: code, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Reset failed");
        if (data.details) data.details.forEach((d: string) => toast.error(d));
        return;
      }
      toast.success("Password reset. You're signed in.");
      if (data.regeneratedCodes) {
        setRegenerated(data.regeneratedCodes);
      }
      setStep("done");
    } finally {
      setBusy(false);
    }
  }

  async function nuclearReset() {
    setBusy(true);
    try {
      const res = await fetch(`/api/auth/profiles/${profileId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: nukePassword }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error || "Could not delete");
        return;
      }
      toast.success("Profile and all data deleted");
      router.push("/setup");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[500px] w-[1000px] rounded-full bg-gradient-radial blur-3xl opacity-50" />

      <div className="relative w-full max-w-lg">
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-amber-500 to-rose-500 ring-glow flex items-center justify-center">
            <KeyRound className="h-6 w-6 text-white" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">Forgot password</h1>
          <p className="text-sm text-muted-foreground max-w-sm">
            Since there's no email or cloud account, recovery uses the codes you saved at setup.
          </p>
        </div>

        <Card>
          <CardContent className="p-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                {step === "pick" && (
                  <div className="space-y-4">
                    <Label>Which profile?</Label>
                    {profiles.length === 0 ? (
                      <div className="text-sm text-muted-foreground">No profiles found.</div>
                    ) : (
                      <div className="grid gap-2">
                        {profiles.map((p) => (
                          <button
                            key={p.id}
                            onClick={() => setProfileId(p.id)}
                            className={`flex items-center gap-3 rounded-lg border p-3 transition-colors text-left ${
                              profileId === p.id ? "border-primary bg-primary/10" : "border-border hover:border-muted-foreground/40"
                            }`}
                          >
                            <div className="h-8 w-8 rounded-md bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
                              <User className="h-4 w-4 text-indigo-300" />
                            </div>
                            <div>
                              <div className="text-sm font-medium">{p.name}</div>
                              <div className="text-xs text-muted-foreground">{p.currency}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                    <Button
                      variant="gradient"
                      className="w-full"
                      disabled={!profileId}
                      onClick={() => setStep("code")}
                    >
                      Continue with recovery code <ArrowRight className="h-4 w-4" />
                    </Button>
                    <div className="text-center pt-2 border-t border-border">
                      <button
                        className="text-xs text-rose-300 hover:text-rose-200 inline-flex items-center gap-1"
                        onClick={() => setStep("nuclear")}
                      >
                        <Trash2 className="h-3 w-3" /> No codes? Delete profile and start over
                      </button>
                    </div>
                  </div>
                )}

                {step === "code" && (
                  <div className="space-y-4">
                    <div>
                      <Label>Recovery code</Label>
                      <Input
                        className="mt-2 font-mono tracking-wider"
                        autoFocus
                        value={code}
                        onChange={(e) => {
                          setCode(e.target.value.toUpperCase());
                          setError("");
                        }}
                        placeholder="XXXX-XXXX-XXXX"
                      />
                      <div className="mt-2 text-xs text-muted-foreground">
                        Recovery codes were shown <strong>once</strong>, during the setup wizard right after you
                        created this profile. If you saved them (Copy / Download / Print), paste one here.
                        If you never saw them, use the link below to delete the profile and start fresh.
                      </div>
                    </div>
                    {error && (
                      <div className="rounded-lg border border-rose-500/30 bg-rose-500/[0.06] p-3 text-sm text-rose-200 flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" /> {error}
                      </div>
                    )}
                    <Button variant="gradient" className="w-full" onClick={verifyCode} disabled={busy || code.length < 12}>
                      {busy ? "Verifying..." : "Verify code"} <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}

                {step === "new-password" && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-emerald-400" />
                      <span>Recovery code accepted. Set a new password.</span>
                    </div>
                    <div>
                      <Label>New password</Label>
                      <PasswordInput className="mt-2" autoFocus value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                      <div className="mt-3"><PasswordStrength password={newPassword} name={profile?.name} /></div>
                    </div>
                    <div>
                      <Label>Confirm new password</Label>
                      <PasswordInput className="mt-2" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
                      {confirm.length > 0 && !passwordsMatch && <div className="mt-2 text-xs text-rose-300">Passwords don't match</div>}
                    </div>
                    {error && (
                      <div className="rounded-lg border border-rose-500/30 bg-rose-500/[0.06] p-3 text-sm text-rose-200">{error}</div>
                    )}
                    <Button variant="gradient" className="w-full" onClick={resetWithCode} disabled={!canSubmitNew}>
                      {busy ? "Resetting..." : "Reset password & sign in"} <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}

                {step === "done" && (
                  <div className="text-center space-y-4">
                    <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
                      <Check className="h-6 w-6 text-emerald-400" />
                    </div>
                    <div>
                      <div className="text-xl font-semibold tracking-tight">Password reset</div>
                      <div className="text-sm text-muted-foreground mt-1">You're signed in.</div>
                    </div>
                    {regenerated && (
                      <div className="text-left">
                        <Badge variant="warning" className="mb-2">New recovery codes</Badge>
                        <p className="text-xs text-muted-foreground mb-3">
                          You used your last recovery code. Here's a fresh batch — save these.
                        </p>
                        <RecoveryCodesDisplay codes={regenerated} profileName={profile?.name} />
                      </div>
                    )}
                    <Button variant="gradient" className="w-full" onClick={() => router.push("/dashboard")}>
                      Open MoneyOS <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}

                {step === "nuclear" && (
                  <div className="space-y-4">
                    <div className="rounded-lg border border-rose-500/30 bg-rose-500/[0.06] p-4">
                      <div className="flex items-start gap-3">
                        <AlertTriangle className="h-5 w-5 text-rose-400 mt-0.5" />
                        <div className="text-sm">
                          <div className="font-semibold">Last resort: delete profile</div>
                          <div className="text-muted-foreground mt-1">
                            Without recovery codes there's no way to keep your data and reset the password.
                            You can delete the profile and start over — <strong>this erases all transactions, accounts,
                            assets, and chat history for this profile</strong>.
                          </div>
                          <div className="text-muted-foreground mt-2 text-xs">
                            To prevent accidental deletion, we still need the password (or someone with brief access to a logged-in
                            session could nuke your data).
                          </div>
                        </div>
                      </div>
                    </div>
                    <div>
                      <Label>Password</Label>
                      <PasswordInput className="mt-2" value={nukePassword} onChange={(e) => setNukePassword(e.target.value)} placeholder="Enter password to confirm" />
                    </div>
                    {error && <div className="text-sm text-rose-300">{error}</div>}
                    <div className="flex gap-2">
                      <Button variant="ghost" onClick={() => setStep("pick")}>
                        <ArrowLeft className="h-4 w-4" /> Back
                      </Button>
                      <Button variant="destructive" className="flex-1" onClick={nuclearReset} disabled={busy || !nukePassword}>
                        <Trash2 className="h-4 w-4" /> Delete profile permanently
                      </Button>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="mt-6 pt-4 border-t border-border flex items-center justify-between text-xs">
              <Link href="/unlock" className="text-muted-foreground hover:text-foreground">
                <ArrowLeft className="inline h-3 w-3" /> Back to unlock
              </Link>
              <span className="text-muted-foreground inline-flex items-center gap-1">
                <Shield className="h-3 w-3 text-emerald-400" /> Local only
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
