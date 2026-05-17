"use client";

import { useEffect, useState } from "react";
import { Plus, Wallet, Trash2, Edit, Building2, CreditCard, Coins, Briefcase } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { MoreDetails } from "@/components/more-details";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/empty-state";
import { toast } from "@/components/ui/toast";
import { formatMoney } from "@/lib/utils";

const TYPES = [
  { v: "bank", l: "Bank Account", icon: Building2 },
  { v: "cash", l: "Cash", icon: Wallet },
  { v: "credit_card", l: "Credit Card", icon: CreditCard },
  { v: "wallet", l: "Wallet", icon: Coins },
  { v: "investment", l: "Investment Account", icon: Briefcase },
  { v: "loan", l: "Loan Account", icon: CreditCard },
];

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [form, setForm] = useState<any>({
    name: "",
    type: "bank",
    institution: "",
    openingBalance: 0,
    currentBalance: 0,
    currency: "INR",
    notes: "",
    active: true,
  });

  async function load() {
    setLoading(true);
    const [a, p] = await Promise.all([
      fetch("/api/accounts").then((r) => r.json()),
      fetch("/api/profile").then((r) => r.json()),
    ]);
    setAccounts(a);
    setProfile(p);
    setForm((f: any) => ({ ...f, currency: p?.currency || "INR" }));
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  function startEdit(a: any) {
    setEditing(a);
    setForm({
      name: a.name,
      type: a.type,
      institution: a.institution || "",
      openingBalance: a.openingBalance,
      currentBalance: a.currentBalance,
      currency: a.currency,
      notes: a.notes || "",
      active: a.active,
    });
    setOpen(true);
  }

  function startNew() {
    setEditing(null);
    setForm({
      name: "",
      type: "bank",
      institution: "",
      openingBalance: 0,
      currentBalance: 0,
      currency: profile?.currency || "INR",
      notes: "",
      active: true,
    });
    setOpen(true);
  }

  async function save() {
    if (!form.name.trim()) {
      toast.error("Name required");
      return;
    }
    const url = editing ? `/api/accounts/${editing.id}` : "/api/accounts";
    const method = editing ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (!res.ok) {
      toast.error("Save failed");
      return;
    }
    toast.success(editing ? "Account updated" : "Account added");
    setOpen(false);
    load();
  }

  async function remove(id: string) {
    if (!confirm("Delete this account? Transactions will keep their references nulled.")) return;
    await fetch(`/api/accounts/${id}`, { method: "DELETE" });
    toast.success("Deleted");
    load();
  }

  const c = profile?.currency || "INR";
  const totalBank = accounts.filter((a) => a.type === "bank").reduce((s, a) => s + a.currentBalance, 0);
  const totalCash = accounts.filter((a) => a.type === "cash" || a.type === "wallet").reduce((s, a) => s + a.currentBalance, 0);
  const totalCC = accounts.filter((a) => a.type === "credit_card").reduce((s, a) => s + a.currentBalance, 0);
  const totalInv = accounts.filter((a) => a.type === "investment").reduce((s, a) => s + a.currentBalance, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Bank balance" value={formatMoney(totalBank, c)} icon={Building2} accent="info" index={0} />
        <StatCard label="Cash & wallets" value={formatMoney(totalCash, c)} icon={Wallet} accent="positive" index={1} />
        <StatCard label="Credit card balance" value={formatMoney(totalCC, c)} icon={CreditCard} accent={totalCC < 0 ? "negative" : "default"} index={2} />
        <StatCard label="Investment accounts" value={formatMoney(totalInv, c)} icon={Briefcase} accent="info" index={3} />
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">{accounts.length} account{accounts.length !== 1 ? "s" : ""}</div>
        <Button variant="gradient" onClick={startNew}><Plus className="h-4 w-4" /> Add account</Button>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-32 skeleton" />)}
        </div>
      ) : accounts.length === 0 ? (
        <EmptyState icon={Wallet} title="No accounts yet" description="Add bank, cash, wallet, credit card, or investment accounts to track balances." action={<Button variant="gradient" onClick={startNew}>Add account</Button>} />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {accounts.map((a) => {
            const TypeIcon = TYPES.find((t) => t.v === a.type)?.icon || Wallet;
            return (
              <Card key={a.id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="h-9 w-9 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
                      <TypeIcon className="h-4 w-4 text-indigo-300" />
                    </div>
                    <div className="flex items-center gap-1">
                      <Badge variant={a.active ? "muted" : "outline"}>{a.active ? "active" : "inactive"}</Badge>
                    </div>
                  </div>
                  <div className="mt-4 font-medium tracking-tight">{a.name}</div>
                  <div className="text-xs text-muted-foreground">{a.institution || TYPES.find((t) => t.v === a.type)?.l}</div>
                  <div className={`mt-4 text-2xl font-semibold num ${a.currentBalance < 0 ? "text-rose-300" : ""}`}>{formatMoney(a.currentBalance, a.currency || c)}</div>
                  {a.notes && <div className="mt-2 text-xs text-muted-foreground line-clamp-2">{a.notes}</div>}
                  <div className="mt-4 flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => startEdit(a)}><Edit className="h-3 w-3" /> Edit</Button>
                    <Button variant="ghost" size="sm" onClick={() => remove(a.id)}><Trash2 className="h-3 w-3" /> Delete</Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit account" : "New account"}</DialogTitle>
            <DialogDescription>Track balance and metadata for any money source.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Name</Label>
              <Input className="mt-2" placeholder="e.g. HDFC Savings" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                  <SelectTrigger className="mt-2"><SelectValue /></SelectTrigger>
                  <SelectContent>{TYPES.map((t) => <SelectItem key={t.v} value={t.v}>{t.l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Current balance</Label>
                <Input type="number" className="mt-2" value={form.currentBalance} onChange={(e) => setForm({ ...form, currentBalance: parseFloat(e.target.value || "0"), openingBalance: editing ? form.openingBalance : parseFloat(e.target.value || "0") })} />
              </div>
            </div>
            <MoreDetails label="More options" collapsedLabel="More (institution, notes, opening balance…)">
              <div>
                <Label>Institution</Label>
                <Input className="mt-2" placeholder="e.g. HDFC Bank" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} />
              </div>
              <div>
                <Label>Opening balance</Label>
                <Input type="number" className="mt-2" value={form.openingBalance} onChange={(e) => setForm({ ...form, openingBalance: parseFloat(e.target.value || "0") })} />
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea className="mt-2" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border bg-background/40 p-3">
                <Label className="cursor-pointer">Active</Label>
                <Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} />
              </div>
            </MoreDetails>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="gradient" onClick={save}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
