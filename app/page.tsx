"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Shield,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Wallet,
  Bot,
  BarChart3,
  FileText,
  Lock,
  Cpu,
  WifiOff,
  ArrowRight,
  ChevronRight,
  Check,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const FEATURES = [
  {
    icon: Wallet,
    title: "Track every rupee",
    desc: "Manual entry, CSV/XLSX import, bank statements. Income, expenses, EMIs, loans, lent/borrowed money.",
  },
  {
    icon: TrendingUp,
    title: "Assets & investments",
    desc: "Net worth, asset allocation, portfolio drift, SIPs, FDs, gold, stocks, property. All in one place.",
  },
  {
    icon: TrendingDown,
    title: "Debt intelligence",
    desc: "Payoff timelines, avalanche prioritization, EMI calendar, debt-to-income alerts.",
  },
  {
    icon: Bot,
    title: "Private AI coach",
    desc: "Ask anything about your money. Powered by Ollama on your laptop. No prompts ever leave your device.",
  },
  {
    icon: BarChart3,
    title: "Enterprise analytics",
    desc: "Cashflow trends, expense heatmaps, savings rate, financial health score, anomaly detection.",
  },
  {
    icon: Sparkles,
    title: "Deterministic predictions",
    desc: "Cash shortage risk, debt payoff dates, net worth projections. Computed in code — explained in plain English.",
  },
  {
    icon: FileText,
    title: "Beautiful reports",
    desc: "Monthly and yearly reports. Export to CSV, XLSX, or polished printable HTML.",
  },
  {
    icon: Lock,
    title: "Your data, your laptop",
    desc: "SQLite file on disk. No cloud, no telemetry, no account. Export or delete at any time.",
  },
];

const COMPARE = [
  { row: "Where your data lives", us: "Local SQLite on your laptop", them: "Cloud server you don't control" },
  { row: "AI model", us: "Ollama running on your machine", them: "Public LLM API" },
  { row: "Account required", us: "None", them: "Email + password + verification" },
  { row: "Network calls", us: "Zero", them: "Every request" },
  { row: "Bank statement leaks", us: "Impossible", them: "Possible via logs or breach" },
];

export default function LandingPage() {
  const [authState, setAuthState] = useState<{ needsSetup: boolean; authenticated: boolean } | null>(null);

  useEffect(() => {
    fetch("/api/auth/status")
      .then((r) => r.json())
      .then((d) => setAuthState({ needsSetup: d.needsSetup, authenticated: d.authenticated }))
      .catch(() => {});
  }, []);

  const ctaHref = authState
    ? authState.authenticated
      ? "/dashboard"
      : authState.needsSetup
      ? "/setup"
      : "/unlock"
    : "/setup";
  const ctaLabel = authState
    ? authState.authenticated
      ? "Open dashboard"
      : authState.needsSetup
      ? "Set up locally"
      : "Unlock"
    : "Set up locally";

  return (
    <div className="relative overflow-hidden">
      {/* Ambient glow */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[600px] w-[1100px] rounded-full bg-gradient-radial blur-3xl opacity-70" />
      <div className="pointer-events-none absolute top-[40%] -right-32 h-[500px] w-[500px] rounded-full bg-fuchsia-500/10 blur-3xl" />

      {/* Header */}
      <header className="relative z-10 max-w-7xl mx-auto flex items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2.5">
          <div className="relative h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-cyan-400 ring-glow">
            <Shield className="absolute inset-0 m-auto h-4 w-4 text-white" />
          </div>
          <div>
            <div className="font-semibold tracking-tight">MoneyOS</div>
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Local Edition</div>
          </div>
        </div>
        <nav className="hidden md:flex items-center gap-7 text-sm text-muted-foreground">
          <a href="#features" className="hover:text-foreground">Features</a>
          <a href="#privacy" className="hover:text-foreground">Privacy</a>
          <a href="#preview" className="hover:text-foreground">Preview</a>
          <a href="#faq" className="hover:text-foreground">FAQ</a>
        </nav>
        <Link href={ctaHref}>
          <Button variant="gradient">
            Launch <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </header>

      {/* Hero */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 pt-12 pb-24 lg:pt-24 lg:pb-32 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Badge variant="outline" className="gap-1.5 mb-6">
            <Lock className="h-3 w-3 text-emerald-400" />
            100% Offline · No Cloud Account · Open Source Friendly
          </Badge>
          <h1 className="text-5xl md:text-7xl font-semibold tracking-[-0.04em] leading-[1.05]">
            <span className="block">Stop pasting your</span>
            <span className="block text-muted-foreground/40 line-through">bank statements</span>
            <span className="gradient-text">into public AI tools.</span>
          </h1>
          <p className="mt-7 max-w-2xl mx-auto text-lg text-muted-foreground leading-relaxed">
            MoneyOS Local is a private, offline AI-powered personal finance intelligence app.
            Track money, predict cashflow, and chat with a local AI coach — without your salary,
            EMIs, or investments ever leaving your laptop.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link href={ctaHref}>
              <Button size="xl" variant="gradient" className="h-12 px-6 text-base">
                {ctaLabel} <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            {authState && authState.authenticated && (
              <Link href="/profiles">
                <Button size="xl" variant="outline" className="h-12 px-6 text-base">
                  Manage profiles
                </Button>
              </Link>
            )}
          </div>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><WifiOff className="h-3 w-3" /> Works offline</span>
            <span className="inline-flex items-center gap-1.5"><Cpu className="h-3 w-3" /> Ollama or mock AI</span>
            <span className="inline-flex items-center gap-1.5"><Lock className="h-3 w-3" /> SQLite on disk</span>
            <span className="inline-flex items-center gap-1.5"><Zap className="h-3 w-3" /> Next.js + React</span>
          </div>
        </motion.div>

        {/* Privacy promise card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="mt-16 max-w-2xl mx-auto rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent p-5 text-left"
        >
          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-emerald-400 mt-0.5 shrink-0" />
            <div>
              <div className="font-semibold">Your money data stays on your laptop.</div>
              <div className="text-sm text-muted-foreground mt-1">
                Every transaction, every chat with the AI coach, every report — processed locally.
                The only network call this app can make is to{" "}
                <code className="text-foreground/90 px-1 py-0.5 rounded bg-card/60">http://localhost:11434</code> for your
                local Ollama model. No exceptions.
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Mock dashboard preview */}
      <section id="preview" className="relative z-10 max-w-7xl mx-auto px-6 pb-24">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="relative premium-card p-2 ring-1 ring-white/10 shadow-2xl shadow-indigo-500/10"
        >
          <div className="rounded-xl overflow-hidden bg-card/40 p-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Net Worth", value: "₹14,32,540", sub: "+₹1.2L this month", color: "text-emerald-400" },
                { label: "Monthly Income", value: "₹1,20,000", sub: "Salary + freelance", color: "" },
                { label: "Monthly Expense", value: "₹98,420", sub: "-3.4% vs last month", color: "text-emerald-400" },
                { label: "Savings Rate", value: "18.0%", sub: "Target: 25%", color: "text-amber-400" },
              ].map((s, i) => (
                <div key={i} className="rounded-xl bg-background/40 border border-border p-4">
                  <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{s.label}</div>
                  <div className="text-xl font-semibold mt-2 num">{s.value}</div>
                  <div className={`mt-1 text-xs ${s.color || "text-muted-foreground"}`}>{s.sub}</div>
                </div>
              ))}
            </div>
            <div className="grid md:grid-cols-3 gap-4 mt-4">
              <div className="md:col-span-2 rounded-xl bg-background/40 border border-border p-4">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-medium">Cashflow · last 6 months</div>
                  <Badge variant="muted">Income vs Expense</Badge>
                </div>
                <div className="mt-4 h-32 flex items-end gap-2">
                  {[60, 70, 55, 80, 65, 75].map((h, i) => (
                    <div key={i} className="flex-1 flex flex-col gap-1">
                      <div className="rounded-t bg-gradient-to-t from-indigo-500 to-fuchsia-400" style={{ height: `${h}%` }} />
                      <div className="rounded-t bg-rose-500/50" style={{ height: `${h * 0.7}%` }} />
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl bg-background/40 border border-border p-4">
                <div className="text-sm font-medium">Financial Health</div>
                <div className="mt-2 flex items-center gap-3">
                  <div className="relative h-20 w-20">
                    <svg viewBox="0 0 36 36" className="h-20 w-20 -rotate-90">
                      <circle cx="18" cy="18" r="15" fill="none" stroke="hsl(240 8% 16%)" strokeWidth="3" />
                      <circle cx="18" cy="18" r="15" fill="none" stroke="url(#hg)" strokeWidth="3" strokeDasharray="94.2" strokeDashoffset="33" strokeLinecap="round" />
                      <defs>
                        <linearGradient id="hg">
                          <stop offset="0%" stopColor="#10b981" />
                          <stop offset="100%" stopColor="#22d3ee" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center font-semibold">72</div>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    <div className="text-sm text-foreground font-medium">Good</div>
                    Strong savings · Watch debt
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section id="features" className="relative z-10 max-w-7xl mx-auto px-6 pb-24">
        <div className="text-center mb-12">
          <div className="text-xs uppercase tracking-widest text-muted-foreground mb-3">Capabilities</div>
          <h2 className="text-3xl md:text-5xl font-semibold tracking-tight">
            A complete <span className="gradient-text">finance command center</span>
            <br />
            that never phones home.
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.04 }}
              className="premium-card p-5 hover:border-white/15 transition-colors"
            >
              <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-indigo-500/30 to-fuchsia-500/10 border border-white/10 flex items-center justify-center mb-4">
                <f.icon className="h-4 w-4 text-indigo-300" />
              </div>
              <div className="font-semibold tracking-tight">{f.title}</div>
              <div className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{f.desc}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Privacy comparison */}
      <section id="privacy" className="relative z-10 max-w-5xl mx-auto px-6 pb-24">
        <div className="premium-card overflow-hidden">
          <div className="p-8 border-b border-border bg-gradient-to-r from-emerald-500/[0.06] to-transparent">
            <div className="text-xs uppercase tracking-widest text-emerald-400 mb-2">Privacy first</div>
            <h2 className="text-3xl font-semibold tracking-tight">
              You wouldn't email your salary to a stranger.
              <br />
              <span className="text-muted-foreground">So why paste it into a cloud LLM?</span>
            </h2>
          </div>
          <div className="grid grid-cols-3 text-sm">
            <div className="p-4 border-b border-border bg-muted/30 font-medium text-muted-foreground">Comparison</div>
            <div className="p-4 border-b border-l border-border bg-emerald-500/10 font-medium">MoneyOS Local</div>
            <div className="p-4 border-b border-l border-border bg-rose-500/[0.06] font-medium text-muted-foreground">Public AI Tools</div>
            {COMPARE.map((c, i) => (
              <div key={i} className="contents">
                <div className="p-4 border-b border-border text-muted-foreground">{c.row}</div>
                <div className="p-4 border-l border-b border-border flex items-start gap-2"><Check className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" /> {c.us}</div>
                <div className="p-4 border-l border-b border-border text-muted-foreground">{c.them}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="relative z-10 max-w-3xl mx-auto px-6 pb-32">
        <h2 className="text-3xl font-semibold tracking-tight text-center mb-10">Common questions</h2>
        <div className="space-y-3">
          {[
            { q: "Where is my data stored?", a: "In a single SQLite file on your laptop (prisma/dev.db). You can back it up or delete it anytime from Settings." },
            { q: "Do I need Ollama?", a: "No. If Ollama isn't running, MoneyOS falls back to a built-in mock AI that uses deterministic rules over your data. Install Ollama only if you want richer natural-language conversations." },
            { q: "Which Ollama model should I use?", a: "Default is qwen2.5:7b — great quality/size tradeoff. llama3.2:3b is faster on lower-end machines. Configure in Settings." },
            { q: "Does the app phone home?", a: "Never. The only outbound request the app can make is to http://localhost:11434, your local Ollama. No analytics, no telemetry, no cloud sync." },
            { q: "Is this financial advice?", a: "No. MoneyOS surfaces patterns in your data and offers educational suggestions. The AI coach always reminds you this isn't certified advice — verify with a professional for important decisions." },
          ].map((f, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: i * 0.03 }}
              className="premium-card p-5"
            >
              <div className="font-medium">{f.q}</div>
              <div className="mt-1.5 text-sm text-muted-foreground">{f.a}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 max-w-3xl mx-auto px-6 pb-28">
        <div className="premium-card p-10 text-center bg-gradient-to-br from-indigo-500/[0.08] to-fuchsia-500/[0.04]">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight">
            Ready to take your money back from the cloud?
          </h2>
          <p className="mt-3 text-muted-foreground">Set up in under 60 seconds. Works offline. No account.</p>
          <div className="mt-7 flex items-center justify-center gap-3">
            <Link href={ctaHref}>
              <Button size="xl" variant="gradient">
                {ctaLabel} <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="relative z-10 max-w-7xl mx-auto px-6 pb-8 text-center text-xs text-muted-foreground">
        MoneyOS Local · Built for people who'd rather not share their finances with a stranger's server.
      </footer>
    </div>
  );
}
