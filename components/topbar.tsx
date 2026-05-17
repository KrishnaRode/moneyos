"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Plus, Shield, Activity, Lock, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "./app-shell";
import { QuickAddDialog } from "./quick-add-dialog";

const TITLE: Record<string, string> = {
  "/dashboard": "Command Center",
  "/register": "Daily Register",
  "/imports": "Imports",
  "/accounts": "Accounts",
  "/assets": "Assets",
  "/liabilities": "Liabilities",
  "/investments": "Investments",
  "/subscriptions": "Subscriptions & Bills",
  "/coach": "AI Money Coach",
  "/analytics": "Analytics",
  "/predictions": "Predictions",
  "/reports": "Reports",
  "/settings": "Settings",
  "/profiles": "Profiles",
};

export function Topbar() {
  const pathname = usePathname();
  const { profile, lock } = useAuth();
  const [ai, setAi] = useState<{ available: boolean; mode: string; model: string } | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/ai/status").then((r) => r.json()).then((d) => !cancelled && setAi(d)).catch(() => {});
    fetch("/api/accounts").then((r) => r.json()).then((d) => !cancelled && setAccounts(d)).catch(() => {});
    fetch("/api/categories").then((r) => r.json()).then((d) => !cancelled && setCategories(d)).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setQuickAddOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const matched = Object.keys(TITLE)
    .filter((k) => pathname.startsWith(k))
    .sort((a, b) => b.length - a.length)[0];
  const title = matched ? TITLE[matched] : "MoneyOS Local";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-border bg-background/70 px-4 lg:px-8 backdrop-blur-xl">
      <div className="flex-1 min-w-0">
        <div className="text-xs text-muted-foreground">MoneyOS Local</div>
        <h1 className="text-lg font-semibold tracking-tight truncate">{title}</h1>
      </div>

      <div className="hidden md:flex items-center gap-2">
        {ai && (
          <Badge variant={ai.available ? "success" : "muted"} className="gap-1.5">
            <Activity className="h-3 w-3" />
            {ai.available ? `Ollama · ${ai.model}` : "Mock AI"}
          </Badge>
        )}
        <Badge variant="outline" className="gap-1.5">
          <Shield className="h-3 w-3 text-emerald-400" />
          Local Only
        </Badge>
      </div>

      <Button size="sm" variant="gradient" onClick={() => setQuickAddOpen(true)}>
        <Plus className="h-4 w-4" />
        <span className="hidden sm:inline">Quick Add</span>
        <kbd className="hidden md:inline ml-1 text-[10px] opacity-60 border border-white/20 rounded px-1">⌘K</kbd>
      </Button>

      {profile && (
        <div className="flex items-center gap-1">
          <Link
            href="/profiles"
            className="hidden md:flex items-center gap-2 rounded-lg border border-border px-2 py-1.5 hover:bg-secondary/40 transition-colors"
          >
            <div className="h-6 w-6 rounded-md bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
              <User className="h-3 w-3 text-indigo-300" />
            </div>
            <span className="text-xs font-medium max-w-[100px] truncate">{profile.name}</span>
          </Link>
          <Button size="icon" variant="ghost" onClick={lock} aria-label="Lock now" title="Lock now">
            <Lock className="h-4 w-4" />
          </Button>
        </div>
      )}

      <QuickAddDialog
        open={quickAddOpen}
        onOpenChange={setQuickAddOpen}
        accounts={accounts}
        categories={categories}
        defaultCurrency={profile?.currency || "INR"}
        onSaved={() => {
          // Page-local lists can listen and refresh.
          window.dispatchEvent(new CustomEvent("moneyos:tx-saved"));
        }}
      />
    </header>
  );
}
