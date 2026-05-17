"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, ArrowRight, ArrowLeft, Check, Lock, Sparkles, AlertTriangle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PasswordInput } from "@/components/password-input";
import { PasswordStrength } from "@/components/password-strength";
import { RecoveryCodesDisplay } from "@/components/recovery-codes-display";
import { CURRENCIES } from "@/lib/utils";
import { checkPassword } from "@/lib/password-strength";
import { toast } from "@/components/ui/toast";

const STEPS = ["intro", "identity", "password", "recovery", "done"] as const;

export default function SetupPage() {
  const router = useRouter();
  const [step, setStep] = useState<(typeof STEPS)[number]>("intro");
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [country, setCountry] = useState("India");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [savedAck, setSavedAck] = useState(false);
  const [isAdditional, setIsAdditional] = useState(false);

  // Allow access when:
  //   - No profiles yet (first-time setup)
  //   - User explicitly wants to add another profile (?add=1)
  //   - Already authenticated (adding from Settings/Profiles)
  // Otherwise redirect to /unlock so they can sign in instead.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wantsAdd = params.has("add") || params.has("new");
    fetch("/api/auth/status")
      .then((r) => r.json())
      .then((d) => {
        if (d.authenticated && !wantsAdd) router.replace("/dashboard");
        else if (!d.needsSetup && !wantsAdd && !d.authenticated) router.replace("/unlock");
        else setIsAdditional(d.profileCount > 0);
      });
  }, [router]);

  const passwordCheck = checkPassword(password, { name });
  const passwordsMatch = password.length > 0 && password === confirm;
  const canSubmit = passwordCheck.ok && passwordsMatch && name.trim().length > 0;

  async function submit() {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), password, currency, country }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Setup failed");
        if (data.details) data.details.forEach((d: string) => toast.error(d));
        return;
      }
      setRecoveryCodes(data.recoveryCodes);
      setStep("recovery");
    } catch (e: any) {
      toast.error(e.message || "Setup failed");
    } finally {
      setSubmitting(false);
    }
  }

  function nextFromStep() {
    if (step === "intro") setStep("identity");
    else if (step === "identity") setStep("password");
    else if (step === "password") submit();
    else if (step === "recovery" && savedAck) setStep("done");
    else if (step === "done") router.push("/onboarding");
  }

  function backFromStep() {
    if (step === "identity") setStep("intro");
    else if (step === "password") setStep("identity");
  }

  const canNext = (() => {
    if (step === "intro") return true;
    if (step === "identity") return name.trim().length > 0;
    if (step === "password") return canSubmit && !submitting;
    if (step === "recovery") return savedAck;
    return true;
  })();

  const progressPct = ((STEPS.indexOf(step) + 1) / STEPS.length) * 100;

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[500px] w-[1000px] rounded-full bg-gradient-radial blur-3xl opacity-50" />

      <div className="relative w-full max-w-xl">
        <div className="mb-4">
          <div className="h-1 rounded-full bg-secondary overflow-hidden">
            <motion.div className="h-full bg-gradient-to-r from-indigo-500 to-fuchsia-500" initial={false} animate={{ width: `${progressPct}%` }} />
          </div>
          <div className="mt-2 text-xs text-muted-foreground text-center uppercase tracking-widest">
            Step {STEPS.indexOf(step) + 1} of {STEPS.length}
          </div>
        </div>

        <Card>
          <CardContent className="p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.25 }}
              >
                {step === "intro" && (
                  <div className="text-center py-2">
                    <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-cyan-400 ring-glow flex items-center justify-center mb-5">
                      <Lock className="h-6 w-6 text-white" />
                    </div>
                    <h1 className="text-3xl font-semibold tracking-tight">
                      {isAdditional ? "Add a new profile" : "Secure this install"}
                    </h1>
                    <p className="mt-3 text-muted-foreground">
                      {isAdditional
                        ? "Each profile has its own password, recovery codes, and data. Use this if someone else shares this laptop, or if you want a clean separate workspace."
                        : "MoneyOS Local needs a password before storing any financial data. Everything stays on this laptop — the password just makes sure only you can open it."}
                    </p>
                    <div className="mt-6 grid grid-cols-2 gap-3 text-left text-sm">
                      <div className="p-3 rounded-lg border border-border bg-card/30">
                        <Shield className="h-4 w-4 text-emerald-400 mb-2" />
                        <div className="font-medium">No account, no email</div>
                        <div className="text-xs text-muted-foreground">Password lives only on this device.</div>
                      </div>
                      <div className="p-3 rounded-lg border border-border bg-card/30">
                        <Sparkles className="h-4 w-4 text-indigo-400 mb-2" />
                        <div className="font-medium">10 recovery codes</div>
                        <div className="text-xs text-muted-foreground">For if you forget the password.</div>
                      </div>
                    </div>
                  </div>
                )}

                {step === "identity" && (
                  <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Tell me about you</h1>
                    <p className="text-sm text-muted-foreground mt-1">Used for personalisation. Editable later.</p>
                    <div className="mt-6 space-y-4">
                      <div>
                        <Label>Your name</Label>
                        <Input
                          className="mt-2"
                          autoFocus
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g. Priya"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Currency</Label>
                          <Select value={currency} onValueChange={setCurrency}>
                            <SelectTrigger className="mt-2"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {CURRENCIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.symbol} {c.code} · {c.name}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Country</Label>
                          <Input className="mt-2" value={country} onChange={(e) => setCountry(e.target.value)} />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {step === "password" && (
                  <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Create a password</h1>
                    <p className="text-sm text-muted-foreground mt-1">
                      This is the only thing standing between your data and someone using this laptop. Pick something strong.
                    </p>
                    <div className="mt-6 space-y-4">
                      <div>
                        <Label>Password</Label>
                        <PasswordInput
                          className="mt-2"
                          autoFocus
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="At least 12 characters"
                        />
                        <div className="mt-3">
                          <PasswordStrength password={password} name={name} />
                        </div>
                      </div>
                      <div>
                        <Label>Confirm password</Label>
                        <PasswordInput
                          className="mt-2"
                          value={confirm}
                          onChange={(e) => setConfirm(e.target.value)}
                          placeholder="Type it again"
                        />
                        {confirm.length > 0 && !passwordsMatch && (
                          <div className="mt-2 text-xs text-rose-300 flex items-center gap-1.5">
                            <AlertTriangle className="h-3 w-3" /> Passwords don't match
                          </div>
                        )}
                        {passwordsMatch && (
                          <div className="mt-2 text-xs text-emerald-400 flex items-center gap-1.5">
                            <Check className="h-3 w-3" /> Passwords match
                          </div>
                        )}
                      </div>
                      <div className="rounded-lg border border-border bg-card/30 p-3 text-xs text-muted-foreground">
                        <strong className="text-foreground">Tip:</strong> a passphrase made of 4-5 unrelated words
                        (like "salt mango quietly cricket plate") is both easier to remember and far stronger than a
                        short cryptic password.
                      </div>
                    </div>
                  </div>
                )}

                {step === "recovery" && (
                  <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Save your recovery codes</h1>
                    <p className="text-sm text-muted-foreground mt-1">
                      We won't show these again. They're the only way to reset your password if you forget it.
                    </p>
                    <div className="mt-6">
                      <RecoveryCodesDisplay codes={recoveryCodes} profileName={name} />
                    </div>
                    <label className="mt-5 inline-flex items-center gap-2 text-sm cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={savedAck}
                        onChange={(e) => setSavedAck(e.target.checked)}
                        className="h-4 w-4 rounded border-border bg-background accent-indigo-500"
                      />
                      I've saved these codes somewhere safe.
                    </label>
                  </div>
                )}

                {step === "done" && (
                  <div className="text-center py-4">
                    <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center mb-5">
                      <Check className="h-6 w-6 text-emerald-400" />
                    </div>
                    <h1 className="text-2xl font-semibold tracking-tight">You're protected.</h1>
                    <p className="mt-3 text-muted-foreground">
                      Profile created, password stored as a bcrypt hash, recovery codes saved. Next: a quick
                      personalisation so the dashboard knows what to highlight.
                    </p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="mt-8 flex items-center justify-between">
              <Button
                variant="ghost"
                onClick={backFromStep}
                disabled={step === "intro" || step === "recovery" || step === "done"}
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <Button variant="gradient" onClick={nextFromStep} disabled={!canNext}>
                {step === "password" ? (submitting ? "Creating profile..." : "Create profile") :
                 step === "recovery" ? "Continue" :
                 step === "done" ? "Personalize" :
                 "Continue"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="mt-4 text-center text-xs text-muted-foreground">
          <Shield className="inline h-3 w-3 mr-1 text-emerald-400" />
          Password is hashed with bcrypt (12 rounds) before being stored locally.
        </div>
      </div>
    </div>
  );
}
