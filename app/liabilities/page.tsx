"use client";

import { useEffect, useState } from "react";
import { Plus, Edit, Trash2, TrendingDown, AlertTriangle, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { MoreDetails } from "@/components/more-details";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/stat-card";
import { CategoryBarChart } from "@/components/charts";
import { EmptyState } from "@/components/empty-state";
import { toast } from "@/components/ui/toast";
import { formatMoney, formatDate } from "@/lib/utils";

const TYPES = [
  { v: "personal_loan", l: "Personal Loan" },
  { v: "home_loan", l: "Home Loan" },
  { v: "vehicle_loan", l: "Vehicle Loan" },
  { v: "credit_card", l: "Credit Card" },
  { v: "borrowed", l: "Money Borrowed" },
  { v: "emi", l: "EMI" },
  { v: "other", l: "Other" },
];

export default function LiabilitiesPage() {
  const [liabilities, setLiabilities] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<any>({
    name: "", type: "personal_loan", principal: 0, outstanding: 0,
    interestRate: 0, tenureMonths: 0, emiAmount: 0,
    startDate: "", endDate: "", lender: "", notes: "",
  });

  async function load() {
    setLoading(true);
    const [l, p] = await Promise.all([
      fetch("/api/liabilities").then((r) => r.json()),
      fetch("/api/profile").then((r) => r.json()),
    ]);
    setLiabilities(l);
    setProfile(p);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  function startEdit(l: any) {
    setEditing(l);
    setForm({
      name: l.name, type: l.type, principal: l.principal, outstanding: l.outstanding,
      interestRate: l.interestRate || 0, tenureMonths: l.tenureMonths || 0, emiAmount: l.emiAmount || 0,
      startDate: l.startDate ? new Date(l.startDate).toISOString().split("T")[0] : "",
      endDate: l.endDate ? new Date(l.endDate).toISOString().split("T")[0] : "",
      lender: l.lender || "", notes: l.notes || "",
    });
    setOpen(true);
  }
  function startNew() {
    setEditing(null);
    setForm({
      name: "", type: "personal_loan", principal: 0, outstanding: 0,
      interestRate: 0, tenureMonths: 0, emiAmount: 0,
      startDate: "", endDate: "", lender: "", notes: "",
    });
    setOpen(true);
  }
  async function save() {
    if (!form.name.trim()) { toast.error("Name required"); return; }
    const url = editing ? `/api/liabilities/${editing.id}` : "/api/liabilities";
    const res = await fetch(url, { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    if (!res.ok) { toast.error("Save failed"); return; }
    toast.success(editing ? "Updated" : "Added");
    setOpen(false);
    load();
  }
  async function remove(id: string) {
    if (!confirm("Delete this liability?")) return;
    await fetch(`/api/liabilities/${id}`, { method: "DELETE" });
    toast.success("Deleted");
    load();
  }

  const c = profile?.currency || "INR";
  const totalOutstanding = liabilities.reduce((s, l) => s + l.outstanding, 0);
  const totalEMI = liabilities.reduce((s, l) => s + (l.emiAmount || 0), 0);
  const totalInterest = liabilities.reduce((s, l) => s + l.outstanding * ((l.interestRate || 0) / 100), 0);
  const dti = profile?.monthlyIncome ? (totalEMI / profile.monthlyIncome) * 100 : 0;

  const waterfall = [...liabilities].sort((a, b) => b.outstanding - a.outstanding).map((l) => ({ category: l.name, total: l.outstanding }));
  const priority = [...liabilities]
    .filter((l) => l.outstanding > 0)
    .sort((a, b) => (b.interestRate || 0) - (a.interestRate || 0));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total outstanding" value={formatMoney(totalOutstanding, c)} icon={TrendingDown} accent="negative" index={0} />
        <StatCard label="Monthly EMI" value={formatMoney(totalEMI, c)} accent="warning" index={1} />
        <StatCard label="Debt-to-income" value={`${dti.toFixed(1)}%`} accent={dti > 40 ? "negative" : dti > 25 ? "warning" : "positive"} hint=">40% is risky" index={2} />
        <StatCard label="Annual interest burden" value={formatMoney(totalInterest, c)} icon={AlertTriangle} accent="warning" index={3} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Debts</CardTitle>
            <CardDescription>Click rows to edit. Pay highest-rate first (avalanche).</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex justify-end mb-4">
              <Button variant="gradient" size="sm" onClick={startNew}><Plus className="h-4 w-4" /> Add liability</Button>
            </div>
            {loading ? (
              <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-16 skeleton" />)}</div>
            ) : liabilities.length === 0 ? (
              <EmptyState icon={TrendingDown} title="No debts tracked" description="Add loans, credit cards, EMIs, or money you owe." />
            ) : (
              <div className="space-y-3">
                {liabilities.map((l) => {
                  const payoffPct = l.principal > 0 ? ((l.principal - l.outstanding) / l.principal) * 100 : 0;
                  return (
                    <div key={l.id} className="rounded-xl border border-border bg-background/40 p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">{l.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {TYPES.find((t) => t.v === l.type)?.l} {l.lender && `· ${l.lender}`} {l.interestRate ? `· ${l.interestRate}% APR` : ""}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-semibold num text-rose-300">{formatMoney(l.outstanding, c)}</div>
                          {l.emiAmount > 0 && <div className="text-xs text-muted-foreground">EMI {formatMoney(l.emiAmount, c)}/mo</div>}
                        </div>
                      </div>
                      <div className="mt-3">
                        <div className="flex justify-between text-xs text-muted-foreground mb-1">
                          <span>Paid {payoffPct.toFixed(0)}%</span>
                          <span>{formatMoney(l.principal - l.outstanding, c)} of {formatMoney(l.principal, c)}</span>
                        </div>
                        <Progress value={payoffPct} indicatorClassName="bg-gradient-to-r from-emerald-500 to-cyan-400" />
                      </div>
                      <div className="mt-3 flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => startEdit(l)}><Edit className="h-3 w-3" /> Edit</Button>
                        <Button variant="ghost" size="sm" onClick={() => remove(l.id)}><Trash2 className="h-3 w-3" /> Delete</Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Repayment priority</CardTitle>
              <CardDescription>Avalanche method</CardDescription>
            </CardHeader>
            <CardContent>
              {priority.length === 0 ? <div className="text-sm text-muted-foreground">No active debts</div> : (
                <div className="space-y-2">
                  {priority.slice(0, 5).map((l, i) => (
                    <div key={l.id} className="flex items-center gap-3 rounded-lg border border-border bg-background/40 p-2">
                      <div className="h-7 w-7 rounded-md bg-rose-500/15 text-rose-300 flex items-center justify-center text-xs font-semibold">{i + 1}</div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm truncate">{l.name}</div>
                        <div className="text-xs text-muted-foreground">{l.interestRate || 0}% · {formatMoney(l.outstanding, c, { compact: true })}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Calendar className="h-4 w-4" /> EMI calendar</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {liabilities.filter((l) => l.emiAmount > 0).map((l) => (
                  <div key={l.id} className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground truncate mr-2">{l.name}</span>
                    <span className="font-semibold num">{formatMoney(l.emiAmount, c)}</span>
                  </div>
                ))}
                <div className="border-t border-border pt-2 mt-2 flex justify-between text-sm">
                  <span>Total monthly</span>
                  <span className="font-bold num">{formatMoney(totalEMI, c)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Debt waterfall</CardTitle>
          <CardDescription>Ordered by outstanding balance</CardDescription>
        </CardHeader>
        <CardContent>
          {waterfall.length === 0 ? <div className="text-sm text-muted-foreground">No data</div> : <CategoryBarChart data={waterfall} currency={c} />}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit liability" : "New liability"}</DialogTitle>
          </DialogHeader>
          <div className="max-h-[70vh] overflow-y-auto pr-1 space-y-4">
            <div><Label>Name</Label><Input className="mt-2" autoFocus placeholder="e.g. HDFC Home Loan" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                  <SelectTrigger className="mt-2"><SelectValue /></SelectTrigger>
                  <SelectContent>{TYPES.map((t) => <SelectItem key={t.v} value={t.v}>{t.l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Outstanding</Label><Input type="number" className="mt-2" placeholder="What you still owe" value={form.outstanding} onChange={(e) => setForm({ ...form, outstanding: parseFloat(e.target.value || "0"), principal: editing ? form.principal : parseFloat(e.target.value || "0") })} /></div>
            </div>
            <MoreDetails label="Loan details" collapsedLabel="Add interest rate, EMI, tenure, lender…">
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Interest rate (% APR)</Label><Input type="number" step="0.01" className="mt-2" value={form.interestRate} onChange={(e) => setForm({ ...form, interestRate: parseFloat(e.target.value || "0") })} /></div>
                <div><Label>EMI amount</Label><Input type="number" className="mt-2" value={form.emiAmount} onChange={(e) => setForm({ ...form, emiAmount: parseFloat(e.target.value || "0") })} /></div>
                <div><Label>Tenure (months)</Label><Input type="number" className="mt-2" value={form.tenureMonths} onChange={(e) => setForm({ ...form, tenureMonths: parseInt(e.target.value || "0") })} /></div>
                <div><Label>Original principal</Label><Input type="number" className="mt-2" value={form.principal} onChange={(e) => setForm({ ...form, principal: parseFloat(e.target.value || "0") })} /></div>
                <div><Label>Lender</Label><Input className="mt-2" value={form.lender} onChange={(e) => setForm({ ...form, lender: e.target.value })} /></div>
                <div><Label>Start date</Label><Input type="date" className="mt-2" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></div>
              </div>
              <div><Label>Notes</Label><Textarea rows={2} className="mt-2" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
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
