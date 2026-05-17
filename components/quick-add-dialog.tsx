"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  CalendarDays,
  Tag as TagIcon,
  CreditCard,
  Wallet,
  TrendingUp,
  TrendingDown,
  ArrowLeftRight,
  Building2,
  StickyNote,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { MoreDetails } from "@/components/more-details";
import { toast } from "@/components/ui/toast";
import { parseTransactionEntry, formatRelativeDate, type ParsedEntry } from "@/lib/tx-parser";
import { formatMoney } from "@/lib/utils";
import { cn } from "@/lib/utils";

const TYPE_META: Record<string, { label: string; icon: any; color: string }> = {
  expense: { label: "Expense", icon: TrendingDown, color: "text-rose-300 bg-rose-500/10 border-rose-500/30" },
  income: { label: "Income", icon: TrendingUp, color: "text-emerald-300 bg-emerald-500/10 border-emerald-500/30" },
  investment: { label: "Investment", icon: Sparkles, color: "text-indigo-300 bg-indigo-500/10 border-indigo-500/30" },
  transfer: { label: "Transfer", icon: ArrowLeftRight, color: "text-cyan-300 bg-cyan-500/10 border-cyan-500/30" },
};

const PAYMENT_METHODS = ["upi", "card", "cash", "netbanking", "wallet", "other"];

interface QuickAddDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSaved?: () => void;
  accounts: { id: string; name: string }[];
  categories: { name: string; group: string }[];
  defaultCurrency?: string;
}

export function QuickAddDialog({
  open,
  onOpenChange,
  onSaved,
  accounts,
  categories,
  defaultCurrency = "INR",
}: QuickAddDialogProps) {
  const [input, setInput] = useState("");
  const [parsed, setParsed] = useState<ParsedEntry | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [keepOpen, setKeepOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Manual overrides — set if user clicks a chip or expands details.
  const [accountId, setAccountId] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [recurring, setRecurring] = useState(false);
  const [reference, setReference] = useState("");
  const [overrideType, setOverrideType] = useState<string | null>(null);
  const [overrideCategory, setOverrideCategory] = useState<string | null>(null);
  const [overrideDate, setOverrideDate] = useState<string | null>(null);
  const [overrideMerchant, setOverrideMerchant] = useState<string | null>(null);
  const [overridePayment, setOverridePayment] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState("");

  // Re-parse on every keystroke.
  useEffect(() => {
    setParsed(parseTransactionEntry(input));
  }, [input]);

  // Reset when opened
  useEffect(() => {
    if (open) {
      setInput("");
      setParsed(null);
      setAccountId("");
      setNotes("");
      setRecurring(false);
      setReference("");
      setOverrideType(null);
      setOverrideCategory(null);
      setOverrideDate(null);
      setOverrideMerchant(null);
      setOverridePayment(null);
      setTagInput("");
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  // Effective values (override wins, then parsed, then default).
  const effType = overrideType || parsed?.type || "expense";
  const effCategory = overrideCategory ?? parsed?.category ?? null;
  const effDate = overrideDate ? new Date(overrideDate) : parsed?.date || new Date();
  const effMerchant = overrideMerchant ?? parsed?.merchant ?? null;
  const effPayment = overridePayment ?? parsed?.paymentMethod ?? null;
  const effTags = parsed?.tags || [];
  const allTags = useMemo(() => {
    const extra = tagInput.split(",").map((t) => t.trim()).filter(Boolean);
    return [...new Set([...effTags, ...extra])];
  }, [effTags, tagInput]);

  const canSave = !!parsed && parsed.amount > 0;

  const TypeIcon = TYPE_META[effType]?.icon || TrendingDown;
  const typeColor = TYPE_META[effType]?.color || TYPE_META.expense.color;

  const relevantCategories = categories.filter((c) =>
    effType === "income" ? c.group === "income" : effType === "investment" ? c.group === "investment" : c.group === "expense"
  );

  async function save() {
    if (!canSave || !parsed) return;
    setSubmitting(true);
    try {
      const payload = {
        type: effType,
        amount: parsed.amount,
        currency: defaultCurrency,
        date: effDate.toISOString(),
        category: effCategory,
        merchant: effMerchant,
        paymentMethod: effPayment,
        accountId: accountId || null,
        notes: notes || (effMerchant ? null : input),
        tags: allTags,
        isRecurring: recurring,
        referenceNo: reference || null,
      };
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(await res.text());
      toast.success(`${TYPE_META[effType].label} saved — ${formatMoney(parsed.amount, defaultCurrency)}`);
      onSaved?.();
      if (keepOpen) {
        setInput("");
        setOverrideMerchant(null);
        setOverrideCategory(null);
        setOverrideDate(null);
        setNotes("");
        setReference("");
        inputRef.current?.focus();
      } else {
        onOpenChange(false);
      }
    } catch (e: any) {
      toast.error(e.message || "Save failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl p-0 overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>Quick add transaction</DialogTitle>
          <DialogDescription>Type naturally — date, category, merchant are inferred</DialogDescription>
        </DialogHeader>
        <div className="p-6 pb-4">
          <div className="text-xs text-muted-foreground mb-2 inline-flex items-center gap-1.5">
            <Sparkles className="h-3 w-3 text-indigo-300" /> Quick add
          </div>
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && canSave && !e.shiftKey) {
                e.preventDefault();
                save();
              }
            }}
            placeholder='e.g. "swiggy 420 yesterday with card" or "salary 120000"'
            className="text-base h-12 border-0 bg-transparent px-0 focus-visible:ring-0 focus-visible:ring-offset-0"
          />

          <AnimatePresence>
            {parsed && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="mt-3 flex flex-wrap items-center gap-2"
              >
                <button
                  type="button"
                  onClick={() => {
                    const order = ["expense", "income", "investment", "transfer"];
                    const i = order.indexOf(effType);
                    setOverrideType(order[(i + 1) % order.length]);
                  }}
                  className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors", typeColor)}
                  title="Click to change type"
                >
                  <TypeIcon className="h-3 w-3" />
                  {TYPE_META[effType].label}
                </button>

                <Chip>
                  <span className="num font-semibold">{formatMoney(parsed.amount, defaultCurrency)}</span>
                </Chip>

                {effCategory ? (
                  <Chip>
                    <TagIcon className="h-3 w-3" />
                    {effCategory}
                  </Chip>
                ) : (
                  <ChipMuted>uncategorized</ChipMuted>
                )}

                {effMerchant && (
                  <Chip>
                    <Building2 className="h-3 w-3" />
                    {effMerchant}
                  </Chip>
                )}

                <Chip>
                  <CalendarDays className="h-3 w-3" />
                  {formatRelativeDate(effDate)}
                </Chip>

                {effPayment && (
                  <Chip>
                    <CreditCard className="h-3 w-3" />
                    {effPayment.toUpperCase()}
                  </Chip>
                )}

                {allTags.length > 0 &&
                  allTags.map((t) => (
                    <Chip key={t}>
                      <span className="text-muted-foreground">#</span>
                      {t}
                    </Chip>
                  ))}
              </motion.div>
            )}
          </AnimatePresence>

          {input && !parsed && (
            <div className="mt-3 text-xs text-muted-foreground">
              Add an amount to save — e.g. <code className="px-1 rounded bg-card/60">{input} 500</code>
            </div>
          )}
        </div>

        <div className="px-6 pb-6">
          <MoreDetails label="Details" collapsedLabel="More details (account, notes, recurring…)">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs">Type</Label>
                <Select value={effType} onValueChange={setOverrideType}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(TYPE_META).map(([v, m]) => (
                      <SelectItem key={v} value={v}>{m.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Date</Label>
                <Input
                  type="date"
                  value={overrideDate || effDate.toISOString().split("T")[0]}
                  onChange={(e) => setOverrideDate(e.target.value)}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label className="text-xs">Category</Label>
                <Select value={effCategory || "__none"} onValueChange={(v) => setOverrideCategory(v === "__none" ? null : v)}>
                  <SelectTrigger className="mt-1.5"><SelectValue placeholder="Pick category" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">— None —</SelectItem>
                    {relevantCategories.map((c) => <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Account</Label>
                <Select value={accountId || "__none"} onValueChange={(v) => setAccountId(v === "__none" ? "" : v)}>
                  <SelectTrigger className="mt-1.5"><SelectValue placeholder="Pick account" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">— None —</SelectItem>
                    {accounts.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Merchant</Label>
                <Input
                  className="mt-1.5"
                  value={overrideMerchant ?? effMerchant ?? ""}
                  onChange={(e) => setOverrideMerchant(e.target.value)}
                  placeholder="e.g. Swiggy"
                />
              </div>
              <div>
                <Label className="text-xs">Payment method</Label>
                <Select value={effPayment || "__none"} onValueChange={(v) => setOverridePayment(v === "__none" ? null : v)}>
                  <SelectTrigger className="mt-1.5"><SelectValue placeholder="—" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">— None —</SelectItem>
                    {PAYMENT_METHODS.map((m) => <SelectItem key={m} value={m}>{m.toUpperCase()}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Label className="text-xs flex items-center gap-1.5"><TagIcon className="h-3 w-3" /> Tags</Label>
                <Input
                  className="mt-1.5"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder="comma separated · also try #tag in the quick-add bar"
                />
              </div>
              <div className="col-span-2">
                <Label className="text-xs flex items-center gap-1.5"><StickyNote className="h-3 w-3" /> Notes</Label>
                <Textarea
                  rows={2}
                  className="mt-1.5"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="optional context"
                />
              </div>
              <div className="col-span-2 flex items-center justify-between gap-4 rounded-lg border border-border bg-background/40 p-3">
                <div className="flex items-center gap-2">
                  <RotateCcw className="h-3.5 w-3.5 text-muted-foreground" />
                  <Label className="text-sm cursor-pointer">Recurring</Label>
                </div>
                <Switch checked={recurring} onCheckedChange={setRecurring} />
              </div>
              <div className="col-span-2">
                <Label className="text-xs">Reference number</Label>
                <Input
                  className="mt-1.5"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="UTR / order id (optional)"
                />
              </div>
            </div>
          </MoreDetails>
        </div>

        <div className="flex items-center justify-between gap-2 px-6 py-3 border-t border-border bg-card/60">
          <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer select-none">
            <input type="checkbox" checked={keepOpen} onChange={(e) => setKeepOpen(e.target.checked)} className="accent-indigo-500 h-3 w-3" />
            Save & add another
          </label>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button variant="gradient" onClick={save} disabled={!canSave || submitting}>
              {submitting ? "Saving..." : <>Save<kbd className="ml-1.5 text-[10px] opacity-60">⏎</kbd></>}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-2.5 py-1 text-xs font-medium">
      {children}
    </span>
  );
}

function ChipMuted({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border bg-background/30 px-2.5 py-1 text-xs text-muted-foreground">
      {children}
    </span>
  );
}
