"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Shield,
  Bot,
  Cpu,
  Target,
  Sparkles,
  Wallet,
  HeartHandshake,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast";
import { CURRENCIES } from "@/lib/utils";

const INCOME_RANGES = ["<30k", "30k-60k", "60k-100k", "100k-150k", "150k-300k", "300k+"];
const COUNTRIES = ["India", "United States", "United Kingdom", "Singapore", "UAE", "Australia", "Canada", "Other"];

const GOALS = [
  "Build emergency fund",
  "Pay off debt",
  "Save for a home",
  "Invest more consistently",
  "Reduce monthly expenses",
  "Plan retirement",
  "Save for travel",
  "Track every rupee",
];

const CONCERNS = [
  "I don't know where my money goes",
  "Too many subscriptions / leakage",
  "Credit card debt",
  "Not saving enough",
  "EMIs eat my income",
  "Don't know how to invest",
  "Family / dependent expenses",
];

const TONES = [
  { value: "friendly", label: "Friendly", desc: "Encouraging and warm" },
  { value: "strict", label: "Strict", desc: "No-nonsense, direct" },
  { value: "analyst", label: "Analyst", desc: "Data and numbers first" },
  { value: "minimal", label: "Minimal", desc: "Short, surgical replies" },
];

const STEPS = [
  { id: "welcome", title: "Welcome" },
  { id: "identity", title: "About you" },
  { id: "money", title: "Your money" },
  { id: "goals", title: "Goals" },
  { id: "risk", title: "Risk & experience" },
  { id: "ai", title: "AI Coach" },
  { id: "done", title: "Ready" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [profile, setProfile] = useState({
    name: "",
    currency: "INR",
    country: "India",
    incomeRange: "60k-100k",
    monthlyIncome: 80000,
    goals: [] as string[],
    riskPreference: "medium",
    mainConcern: "",
    existingDebts: "",
    investmentXp: "beginner",
    coachTone: "friendly",
    aiMode: "mock",
  });

  // Profile already exists from /setup. Hydrate from /api/profile so onboarding
  // is a personalization step on top of the secured profile.
  useEffect(() => {
    fetch("/api/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((p) => {
        if (!p) {
          router.replace("/setup");
          return;
        }
        setProfile((prev) => ({
          ...prev,
          name: p.name || prev.name,
          currency: p.currency || prev.currency,
          country: p.country || prev.country,
          monthlyIncome: p.monthlyIncome || prev.monthlyIncome,
          coachTone: p.coachTone || prev.coachTone,
          aiMode: p.aiMode || prev.aiMode,
        }));
      });
  }, [router]);

  function next() {
    if (step < STEPS.length - 1) setStep(step + 1);
  }
  function back() {
    if (step > 0) setStep(step - 1);
  }
  function toggleGoal(g: string) {
    setProfile((p) => ({
      ...p,
      goals: p.goals.includes(g) ? p.goals.filter((x) => x !== g) : [...p.goals, g],
    }));
  }

  async function finish() {
    setSubmitting(true);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...profile, onboarded: true }),
      });
      if (!res.ok) throw new Error(await res.text());
      toast.success("Profile saved locally");
      router.push("/dashboard");
    } catch (e: any) {
      toast.error(e.message || "Failed to save profile");
      setSubmitting(false);
    }
  }

  const canNext = (() => {
    switch (step) {
      case 1:
        return profile.name.trim().length > 0;
      default:
        return true;
    }
  })();

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[500px] w-[1000px] rounded-full bg-gradient-radial blur-3xl opacity-50" />

      <div className="relative w-full max-w-2xl">
        {/* Progress */}
        <div className="flex items-center gap-2 mb-6">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex-1">
              <div
                className={`h-1 rounded-full transition-colors ${
                  i <= step ? "bg-gradient-to-r from-indigo-500 to-fuchsia-500" : "bg-secondary"
                }`}
              />
            </div>
          ))}
        </div>
        <div className="text-xs uppercase tracking-widest text-muted-foreground mb-3 text-center">
          Step {step + 1} of {STEPS.length} · {STEPS[step].title}
        </div>

        <Card className="overflow-hidden">
          <CardContent className="p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.3 }}
              >
                {step === 0 && (
                  <div className="text-center py-4">
                    <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-cyan-400 ring-glow flex items-center justify-center mb-5">
                      <Shield className="h-6 w-6 text-white" />
                    </div>
                    <h1 className="text-3xl font-semibold tracking-tight">Welcome to MoneyOS Local</h1>
                    <p className="mt-3 text-muted-foreground">
                      Your private finance command center. Everything stays on this laptop — including the AI
                      that helps you understand your money.
                    </p>
                    <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                      <div className="p-3 rounded-lg border border-border bg-card/30">
                        <Shield className="h-4 w-4 text-emerald-400 mx-auto" />
                        <div className="mt-2 text-xs text-muted-foreground">Local SQLite</div>
                      </div>
                      <div className="p-3 rounded-lg border border-border bg-card/30">
                        <Cpu className="h-4 w-4 text-indigo-400 mx-auto" />
                        <div className="mt-2 text-xs text-muted-foreground">Ollama or Mock</div>
                      </div>
                      <div className="p-3 rounded-lg border border-border bg-card/30">
                        <Sparkles className="h-4 w-4 text-fuchsia-400 mx-auto" />
                        <div className="mt-2 text-xs text-muted-foreground">No cloud, no key</div>
                      </div>
                    </div>
                  </div>
                )}

                {step === 1 && (
                  <div>
                    <h2 className="text-2xl font-semibold tracking-tight mb-1">A little about you</h2>
                    <p className="text-sm text-muted-foreground mb-6">Stored locally, never shared.</p>
                    <div className="space-y-4">
                      <div>
                        <Label>Your name</Label>
                        <Input
                          className="mt-2"
                          value={profile.name}
                          onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                          placeholder="e.g. Priya"
                          autoFocus
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Currency</Label>
                          <Select value={profile.currency} onValueChange={(v) => setProfile({ ...profile, currency: v })}>
                            <SelectTrigger className="mt-2">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {CURRENCIES.map((c) => (
                                <SelectItem key={c.code} value={c.code}>
                                  {c.symbol} {c.code} — {c.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Country</Label>
                          <Select value={profile.country} onValueChange={(v) => setProfile({ ...profile, country: v })}>
                            <SelectTrigger className="mt-2">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {COUNTRIES.map((c) => (
                                <SelectItem key={c} value={c}>{c}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div>
                    <h2 className="text-2xl font-semibold tracking-tight mb-1">Your monthly money</h2>
                    <p className="text-sm text-muted-foreground mb-6">Helps us calibrate budgets and projections.</p>
                    <div className="space-y-4">
                      <div>
                        <Label>Monthly income range</Label>
                        <div className="mt-2 grid grid-cols-3 gap-2">
                          {INCOME_RANGES.map((r) => (
                            <button
                              key={r}
                              onClick={() => setProfile({ ...profile, incomeRange: r })}
                              className={`rounded-lg border px-3 py-2 text-sm transition-colors ${
                                profile.incomeRange === r
                                  ? "border-primary bg-primary/10 text-foreground"
                                  : "border-border text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              {r}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <Label>Approx monthly income ({profile.currency})</Label>
                        <Input
                          type="number"
                          className="mt-2"
                          value={profile.monthlyIncome}
                          onChange={(e) =>
                            setProfile({ ...profile, monthlyIncome: parseInt(e.target.value || "0") })
                          }
                        />
                      </div>
                      <div>
                        <Label>Existing debts (optional)</Label>
                        <Textarea
                          className="mt-2"
                          rows={3}
                          placeholder="e.g. Home loan ₹35L outstanding, credit card ₹40K"
                          value={profile.existingDebts}
                          onChange={(e) => setProfile({ ...profile, existingDebts: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div>
                    <h2 className="text-2xl font-semibold tracking-tight mb-1">What are you working toward?</h2>
                    <p className="text-sm text-muted-foreground mb-6">Pick a few. We'll tailor suggestions.</p>
                    <div className="grid grid-cols-2 gap-2">
                      {GOALS.map((g) => {
                        const sel = profile.goals.includes(g);
                        return (
                          <button
                            key={g}
                            onClick={() => toggleGoal(g)}
                            className={`text-left rounded-lg border px-4 py-3 text-sm transition-colors ${
                              sel
                                ? "border-primary bg-primary/10 text-foreground"
                                : "border-border text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              {sel && <Check className="h-3.5 w-3.5 text-primary" />}
                              {g}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-6">
                      <Label>Biggest money concern</Label>
                      <Select value={profile.mainConcern} onValueChange={(v) => setProfile({ ...profile, mainConcern: v })}>
                        <SelectTrigger className="mt-2">
                          <SelectValue placeholder="Pick one" />
                        </SelectTrigger>
                        <SelectContent>
                          {CONCERNS.map((c) => (
                            <SelectItem key={c} value={c}>{c}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div>
                    <h2 className="text-2xl font-semibold tracking-tight mb-1">Risk & experience</h2>
                    <p className="text-sm text-muted-foreground mb-6">For risk-aware suggestions.</p>
                    <div className="space-y-4">
                      <div>
                        <Label>Risk preference</Label>
                        <div className="mt-2 grid grid-cols-3 gap-2">
                          {[
                            { v: "low", l: "Low", d: "Stability first" },
                            { v: "medium", l: "Medium", d: "Balanced" },
                            { v: "high", l: "High", d: "Aggressive growth" },
                          ].map((r) => (
                            <button
                              key={r.v}
                              onClick={() => setProfile({ ...profile, riskPreference: r.v })}
                              className={`rounded-lg border p-3 text-left transition-colors ${
                                profile.riskPreference === r.v
                                  ? "border-primary bg-primary/10"
                                  : "border-border hover:border-muted-foreground/40"
                              }`}
                            >
                              <div className="font-medium">{r.l}</div>
                              <div className="text-xs text-muted-foreground">{r.d}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <Label>Investment experience</Label>
                        <div className="mt-2 grid grid-cols-3 gap-2">
                          {["beginner", "intermediate", "advanced"].map((x) => (
                            <button
                              key={x}
                              onClick={() => setProfile({ ...profile, investmentXp: x })}
                              className={`rounded-lg border px-3 py-2 text-sm capitalize transition-colors ${
                                profile.investmentXp === x
                                  ? "border-primary bg-primary/10 text-foreground"
                                  : "border-border text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              {x}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {step === 5 && (
                  <div>
                    <h2 className="text-2xl font-semibold tracking-tight mb-1">How should your AI coach behave?</h2>
                    <p className="text-sm text-muted-foreground mb-6">Pick a tone. Change anytime in Settings.</p>
                    <div className="grid grid-cols-2 gap-2">
                      {TONES.map((t) => (
                        <button
                          key={t.value}
                          onClick={() => setProfile({ ...profile, coachTone: t.value })}
                          className={`rounded-lg border p-4 text-left transition-colors ${
                            profile.coachTone === t.value
                              ? "border-primary bg-primary/10"
                              : "border-border hover:border-muted-foreground/40"
                          }`}
                        >
                          <div className="font-medium">{t.label}</div>
                          <div className="text-xs text-muted-foreground mt-1">{t.desc}</div>
                        </button>
                      ))}
                    </div>
                    <div className="mt-6">
                      <Label>AI mode</Label>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        {[
                          { v: "mock", l: "Mock AI", d: "Built-in, deterministic. No setup required." },
                          { v: "ollama", l: "Ollama", d: "Use a local LLM (qwen2.5:7b default)." },
                        ].map((m) => (
                          <button
                            key={m.v}
                            onClick={() => setProfile({ ...profile, aiMode: m.v })}
                            className={`rounded-lg border p-4 text-left transition-colors ${
                              profile.aiMode === m.v
                                ? "border-primary bg-primary/10"
                                : "border-border hover:border-muted-foreground/40"
                            }`}
                          >
                            <div className="flex items-center gap-2 font-medium">
                              {m.v === "mock" ? <Bot className="h-4 w-4" /> : <Cpu className="h-4 w-4" />}
                              {m.l}
                            </div>
                            <div className="text-xs text-muted-foreground mt-1">{m.d}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {step === 6 && (
                  <div className="text-center py-4">
                    <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center mb-5">
                      <Check className="h-6 w-6 text-emerald-400" />
                    </div>
                    <h2 className="text-2xl font-semibold tracking-tight">You're all set, {profile.name || "friend"}.</h2>
                    <p className="mt-3 text-muted-foreground">
                      MoneyOS will create a private profile on this device. The dashboard will fill out as you
                      add or import transactions.
                    </p>
                    <div className="mt-6 inline-flex flex-col gap-2 text-left p-4 rounded-lg border border-border bg-card/40 text-sm">
                      <div className="flex justify-between gap-8"><span className="text-muted-foreground">Currency</span><strong>{profile.currency}</strong></div>
                      <div className="flex justify-between gap-8"><span className="text-muted-foreground">Country</span><strong>{profile.country}</strong></div>
                      <div className="flex justify-between gap-8"><span className="text-muted-foreground">Risk</span><strong className="capitalize">{profile.riskPreference}</strong></div>
                      <div className="flex justify-between gap-8"><span className="text-muted-foreground">AI</span><strong className="capitalize">{profile.aiMode}</strong></div>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="mt-8 flex items-center justify-between">
              <Button variant="ghost" onClick={back} disabled={step === 0}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              {step < STEPS.length - 1 ? (
                <Button onClick={next} disabled={!canNext} variant="gradient">
                  Continue <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button onClick={finish} variant="gradient" disabled={submitting}>
                  {submitting ? "Saving..." : "Enter MoneyOS"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="mt-4 text-center text-xs text-muted-foreground">
          <Shield className="inline h-3 w-3 mr-1 text-emerald-400" />
          This data is written to your local SQLite file — never sent anywhere.
        </div>
      </div>
    </div>
  );
}
