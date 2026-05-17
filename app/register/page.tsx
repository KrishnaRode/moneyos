"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Calendar,
  Search,
  Trash2,
  Filter,
  TrendingUp,
  TrendingDown,
  ArrowLeftRight,
  Sparkles,
  CalendarDays,
  SlidersHorizontal,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MoreDetails } from "@/components/more-details";
import { QuickAddDialog } from "@/components/quick-add-dialog";
import { toast } from "@/components/ui/toast";
import { formatDate, formatMoney } from "@/lib/utils";
import { EmptyState } from "@/components/empty-state";

const TYPES = [
  { v: "expense", l: "Expense", c: "bg-rose-500/15 text-rose-300 border-rose-500/30", icon: TrendingDown },
  { v: "income", l: "Income", c: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30", icon: TrendingUp },
  { v: "investment", l: "Investment", c: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30", icon: Sparkles },
  { v: "transfer", l: "Transfer", c: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30", icon: ArrowLeftRight },
];

const PAYMENT_METHODS = ["upi", "card", "cash", "netbanking", "wallet", "other"];

export default function RegisterPage() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  // filters
  const [filterType, setFilterType] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterAccount, setFilterAccount] = useState<string>("all");
  const [filterMethod, setFilterMethod] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  async function load() {
    setLoading(true);
    const [t, a, c, p] = await Promise.all([
      fetch("/api/transactions").then((r) => r.json()),
      fetch("/api/accounts").then((r) => r.json()),
      fetch("/api/categories").then((r) => r.json()),
      fetch("/api/profile").then((r) => r.json()),
    ]);
    setTransactions(t);
    setAccounts(a);
    setCategories(c);
    setProfile(p);
    setLoading(false);
  }
  useEffect(() => {
    load();
    const onSaved = () => load();
    window.addEventListener("moneyos:tx-saved", onSaved);
    return () => window.removeEventListener("moneyos:tx-saved", onSaved);
  }, []);

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (filterType !== "all" && t.type !== filterType) return false;
      if (filterCategory !== "all" && t.category !== filterCategory) return false;
      if (filterAccount !== "all" && t.accountId !== filterAccount) return false;
      if (filterMethod !== "all" && t.paymentMethod !== filterMethod) return false;
      if (search) {
        const s = search.toLowerCase();
        const hay = `${t.merchant || ""} ${t.notes || ""} ${t.category || ""}`.toLowerCase();
        if (!hay.includes(s)) return false;
      }
      return true;
    });
  }, [transactions, filterType, filterCategory, filterAccount, filterMethod, search]);

  const grouped = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const t of filtered) {
      const key = new Date(t.date).toISOString().split("T")[0];
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  const monthSummary = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const mn = now.getMonth();
    let inc = 0;
    let exp = 0;
    let inv = 0;
    for (const t of transactions) {
      const d = new Date(t.date);
      if (d.getFullYear() === y && d.getMonth() === mn) {
        if (t.type === "income") inc += t.amount;
        else if (t.type === "expense") exp += t.amount;
        else if (t.type === "investment") inv += t.amount;
      }
    }
    return { income: inc, expense: exp, investment: inv, net: inc - exp };
  }, [transactions]);

  async function deleteOne(id: string) {
    if (!confirm("Delete this transaction?")) return;
    await fetch(`/api/transactions/${id}`, { method: "DELETE" });
    toast.success("Deleted");
    load();
  }

  async function bulkDelete() {
    if (selectedIds.size === 0) return;
    if (!confirm(`Delete ${selectedIds.size} transactions?`)) return;
    await fetch("/api/transactions", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: Array.from(selectedIds) }),
    });
    toast.success(`Deleted ${selectedIds.size}`);
    setSelectedIds(new Set());
    load();
  }

  const allCats = useMemo(() => {
    const s = new Set<string>();
    for (const t of transactions) if (t.category) s.add(t.category);
    return Array.from(s).sort();
  }, [transactions]);

  const currency = profile?.currency || "INR";
  const hasFilters =
    filterType !== "all" || filterCategory !== "all" || filterAccount !== "all" || filterMethod !== "all" || !!search;

  return (
    <div className="space-y-6">
      {/* Single primary action — clean, calm */}
      <Card className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/[0.06] via-fuchsia-500/[0.04] to-transparent pointer-events-none" />
        <CardContent className="p-5 relative flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500/30 to-fuchsia-500/10 border border-white/10 flex items-center justify-center shrink-0">
            <Sparkles className="h-4 w-4 text-indigo-300" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-medium leading-tight">Add a transaction in plain English</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              Type "<span className="text-foreground/80">swiggy 420 yesterday</span>" or "<span className="text-foreground/80">salary 120000</span>" — we'll figure out the rest.
            </div>
          </div>
          <Button variant="gradient" onClick={() => setQuickAddOpen(true)}>
            <Plus className="h-4 w-4" /> New
            <kbd className="ml-1.5 hidden md:inline text-[10px] opacity-60 border border-white/10 rounded px-1 py-0.5">⌘K</kbd>
          </Button>
        </CardContent>
      </Card>

      {/* Month summary — compact, no card chrome */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MiniStat label="Income · this month" value={formatMoney(monthSummary.income, currency)} accent="text-emerald-300" />
        <MiniStat label="Expense · this month" value={formatMoney(monthSummary.expense, currency)} accent="text-rose-300" />
        <MiniStat label="Invested · this month" value={formatMoney(monthSummary.investment, currency)} accent="text-indigo-300" />
        <MiniStat label="Net · this month" value={formatMoney(monthSummary.net, currency)} accent={monthSummary.net >= 0 ? "text-emerald-300" : "text-rose-300"} />
      </div>

      {/* Single search bar, filters collapsed by default */}
      <Card>
        <CardContent className="p-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search merchant, notes, category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 border-0 bg-transparent focus-visible:ring-0"
              />
            </div>
            {selectedIds.size > 0 && (
              <Button variant="destructive" size="sm" onClick={bulkDelete}>
                <Trash2 className="h-4 w-4" /> Delete {selectedIds.size}
              </Button>
            )}
          </div>

          <div className="px-1">
            <MoreDetails
              label="Filters"
              collapsedLabel={hasFilters ? `Filters · ${[filterType, filterCategory, filterAccount, filterMethod].filter((v) => v !== "all").length} active` : "Filters"}
              defaultOpen={hasFilters}
            >
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <SmallSelect label="Type" value={filterType} onChange={setFilterType} options={[["all", "All types"], ...TYPES.map((t) => [t.v, t.l] as [string, string])]} />
                <SmallSelect label="Category" value={filterCategory} onChange={setFilterCategory} options={[["all", "All categories"], ...allCats.map((c) => [c, c] as [string, string])]} />
                <SmallSelect label="Account" value={filterAccount} onChange={setFilterAccount} options={[["all", "All accounts"], ...accounts.map((a) => [a.id, a.name] as [string, string])]} />
                <SmallSelect label="Method" value={filterMethod} onChange={setFilterMethod} options={[["all", "All methods"], ...PAYMENT_METHODS.map((m) => [m, m.toUpperCase()] as [string, string])]} />
              </div>
              {hasFilters && (
                <button
                  onClick={() => {
                    setFilterType("all");
                    setFilterCategory("all");
                    setFilterAccount("all");
                    setFilterMethod("all");
                    setSearch("");
                  }}
                  className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                >
                  <Filter className="h-3 w-3" /> Clear all filters · {filtered.length} match
                </button>
              )}
            </MoreDetails>
          </div>
        </CardContent>
      </Card>

      {/* Timeline */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-20 skeleton" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={hasFilters ? "No matches" : "No transactions yet"}
          description={hasFilters ? "Try clearing filters." : "Press ⌘K or click New to add your first one."}
          action={
            !hasFilters && (
              <Button variant="gradient" onClick={() => setQuickAddOpen(true)}>
                <Plus className="h-4 w-4" /> Add transaction
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-6">
          {grouped.map(([date, items]) => {
            const dayInc = items.filter((t: any) => t.type === "income").reduce((s: number, t: any) => s + t.amount, 0);
            const dayExp = items.filter((t: any) => t.type === "expense").reduce((s: number, t: any) => s + t.amount, 0);
            return (
              <div key={date}>
                <div className="flex items-center justify-between px-1 mb-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-sm font-medium">{formatDate(date, "long")}</span>
                    <span className="text-xs text-muted-foreground">
                      · {items.length} item{items.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    {dayInc > 0 && <span className="text-emerald-300">+{formatMoney(dayInc, currency, { compact: true })}</span>}
                    {dayExp > 0 && <span className="text-rose-300">-{formatMoney(dayExp, currency, { compact: true })}</span>}
                  </div>
                </div>
                <Card>
                  <CardContent className="p-0">
                    <div className="divide-y divide-border">
                      {items.map((t: any) => {
                        const typeMeta = TYPES.find((x) => x.v === t.type) || TYPES[0];
                        const Icon = typeMeta.icon;
                        const selected = selectedIds.has(t.id);
                        return (
                          <div
                            key={t.id}
                            className={`flex items-center gap-3 px-4 py-3 transition-colors ${selected ? "bg-primary/10" : "hover:bg-secondary/30"}`}
                          >
                            <input
                              type="checkbox"
                              checked={selected}
                              onChange={(e) => {
                                const next = new Set(selectedIds);
                                if (e.target.checked) next.add(t.id);
                                else next.delete(t.id);
                                setSelectedIds(next);
                              }}
                              className="h-4 w-4 rounded border-border bg-background accent-indigo-500"
                            />
                            <div className={`h-9 w-9 rounded-lg border flex items-center justify-center ${typeMeta.c}`}>
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium truncate">{t.merchant || t.notes || t.category || "—"}</div>
                              <div className="text-xs text-muted-foreground flex items-center gap-2">
                                <span>{t.category || "Uncategorized"}</span>
                                {t.account && <span>· {t.account.name}</span>}
                                {t.paymentMethod && <span>· {t.paymentMethod.toUpperCase()}</span>}
                                {t.isRecurring && <Badge variant="muted" className="ml-1">recurring</Badge>}
                              </div>
                            </div>
                            <div className={`text-sm font-semibold num ${t.type === "income" ? "text-emerald-300" : t.type === "expense" ? "text-rose-300" : ""}`}>
                              {t.type === "expense" ? "-" : t.type === "income" ? "+" : ""}
                              {formatMoney(t.amount, currency)}
                            </div>
                            <Button variant="ghost" size="icon" onClick={() => deleteOne(t.id)} className="h-8 w-8">
                              <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      )}

      <QuickAddDialog
        open={quickAddOpen}
        onOpenChange={setQuickAddOpen}
        onSaved={load}
        accounts={accounts}
        categories={categories}
        defaultCurrency={currency}
      />
    </div>
  );
}

function MiniStat({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card/40 px-4 py-3">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className={`mt-1.5 text-xl font-semibold num ${accent || ""}`}>{value}</div>
    </div>
  );
}

function SmallSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: [string, string][];
}) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1.5">{label}</div>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-9 text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(([v, l]) => (
            <SelectItem key={v} value={v}>{l}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
