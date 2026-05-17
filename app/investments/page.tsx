"use client";

import { useEffect, useState } from "react";
import { Plus, Edit, Trash2, TrendingUp, PieChart as PieIcon, Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { MoreDetails } from "@/components/more-details";
import { StatCard } from "@/components/stat-card";
import { CategoryPieChart } from "@/components/charts";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast";
import { formatMoney, formatPercent } from "@/lib/utils";

const TYPES = [
  { v: "sip", l: "SIP" },
  { v: "lumpsum", l: "Lumpsum" },
  { v: "mutual_fund", l: "Mutual Fund" },
  { v: "stock", l: "Stock" },
  { v: "fd_rd", l: "FD / RD" },
  { v: "gold", l: "Gold" },
  { v: "crypto", l: "Crypto" },
  { v: "other", l: "Other" },
];

export default function InvestmentsPage() {
  const [investments, setInvestments] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<any>({
    name: "", type: "sip", invested: 0, currentValue: 0, units: 0,
    startDate: "", risk: "medium", notes: "",
  });

  async function load() {
    setLoading(true);
    const [i, p] = await Promise.all([
      fetch("/api/investments").then((r) => r.json()),
      fetch("/api/profile").then((r) => r.json()),
    ]);
    setInvestments(i);
    setProfile(p);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  function startEdit(i: any) {
    setEditing(i);
    setForm({
      name: i.name, type: i.type, invested: i.invested, currentValue: i.currentValue, units: i.units || 0,
      startDate: i.startDate ? new Date(i.startDate).toISOString().split("T")[0] : "",
      risk: i.risk || "medium", notes: i.notes || "",
    });
    setOpen(true);
  }
  function startNew() {
    setEditing(null);
    setForm({ name: "", type: "sip", invested: 0, currentValue: 0, units: 0, startDate: "", risk: "medium", notes: "" });
    setOpen(true);
  }
  async function save() {
    if (!form.name.trim()) { toast.error("Name required"); return; }
    const url = editing ? `/api/investments/${editing.id}` : "/api/investments";
    const res = await fetch(url, { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    if (!res.ok) { toast.error("Save failed"); return; }
    toast.success(editing ? "Updated" : "Added");
    setOpen(false);
    load();
  }
  async function remove(id: string) {
    if (!confirm("Delete this investment?")) return;
    await fetch(`/api/investments/${id}`, { method: "DELETE" });
    toast.success("Deleted");
    load();
  }

  const c = profile?.currency || "INR";
  const totalInvested = investments.reduce((s, i) => s + i.invested, 0);
  const totalValue = investments.reduce((s, i) => s + i.currentValue, 0);
  const totalGain = totalValue - totalInvested;
  const gainPct = totalInvested > 0 ? (totalGain / totalInvested) * 100 : 0;

  const allocation: Record<string, number> = {};
  for (const i of investments) allocation[i.type] = (allocation[i.type] || 0) + i.currentValue;
  const allocChart = Object.entries(allocation).map(([k, v]) => ({ category: TYPES.find((t) => t.v === k)?.l || k, total: v }));
  const riskDist: Record<string, number> = {};
  for (const i of investments) {
    const r = i.risk || "medium";
    riskDist[r] = (riskDist[r] || 0) + i.currentValue;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total invested" value={formatMoney(totalInvested, c)} icon={Target} accent="info" index={0} />
        <StatCard label="Current value" value={formatMoney(totalValue, c)} icon={TrendingUp} accent="positive" index={1} />
        <StatCard label="Gain / Loss" value={formatMoney(totalGain, c)} accent={totalGain >= 0 ? "positive" : "negative"} hint={formatPercent(gainPct)} index={2} />
        <StatCard label="Holdings" value={String(investments.length)} icon={PieIcon} index={3} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Portfolio</CardTitle>
            <CardDescription>SIPs, stocks, FDs, gold, crypto and more</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex justify-end mb-4"><Button variant="gradient" size="sm" onClick={startNew}><Plus className="h-4 w-4" /> Add investment</Button></div>
            {loading ? (
              <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-12 skeleton" />)}</div>
            ) : investments.length === 0 ? (
              <EmptyState icon={TrendingUp} title="No investments" description="Track SIPs, stocks, FDs, gold, crypto — anything that grows your money." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="text-left py-2 px-2">Holding</th>
                      <th className="text-left py-2 px-2">Type</th>
                      <th className="text-right py-2 px-2">Invested</th>
                      <th className="text-right py-2 px-2">Current</th>
                      <th className="text-right py-2 px-2">Gain</th>
                      <th className="py-2 px-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {investments.map((i) => {
                      const g = i.currentValue - i.invested;
                      const gp = i.invested > 0 ? (g / i.invested) * 100 : 0;
                      return (
                        <tr key={i.id} className="border-t border-border hover:bg-secondary/30">
                          <td className="py-2.5 px-2 font-medium">{i.name}</td>
                          <td className="py-2.5 px-2 text-muted-foreground"><Badge variant="muted">{TYPES.find((t) => t.v === i.type)?.l}</Badge></td>
                          <td className="py-2.5 px-2 text-right num">{formatMoney(i.invested, c, { compact: true })}</td>
                          <td className="py-2.5 px-2 text-right num font-semibold">{formatMoney(i.currentValue, c, { compact: true })}</td>
                          <td className={`py-2.5 px-2 text-right num ${g >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
                            {g >= 0 ? "+" : ""}{formatMoney(g, c, { compact: true })}
                            <div className="text-xs">{formatPercent(gp)}</div>
                          </td>
                          <td className="py-2.5 px-2 text-right">
                            <Button variant="ghost" size="icon" onClick={() => startEdit(i)} className="h-7 w-7"><Edit className="h-3 w-3" /></Button>
                            <Button variant="ghost" size="icon" onClick={() => remove(i.id)} className="h-7 w-7"><Trash2 className="h-3 w-3" /></Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Allocation</CardTitle>
              <CardDescription>By asset class</CardDescription>
            </CardHeader>
            <CardContent>
              {allocChart.length === 0 ? <div className="text-sm text-muted-foreground">No data</div> : <CategoryPieChart data={allocChart} currency={c} />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Risk distribution</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {Object.entries(riskDist).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between text-sm">
                  <Badge variant={k === "high" ? "destructive" : k === "low" ? "success" : "default"} className="capitalize">{k}</Badge>
                  <span className="num">{formatMoney(v, c, { compact: true })} <span className="text-muted-foreground">· {((v / Math.max(totalValue, 1)) * 100).toFixed(0)}%</span></span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit investment" : "New investment"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Name</Label><Input className="mt-2" autoFocus placeholder="e.g. Mirae Asset Large Cap (SIP ₹10K)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                  <SelectTrigger className="mt-2"><SelectValue /></SelectTrigger>
                  <SelectContent>{TYPES.map((t) => <SelectItem key={t.v} value={t.v}>{t.l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Current value</Label><Input type="number" className="mt-2" placeholder="What it's worth today" value={form.currentValue} onChange={(e) => setForm({ ...form, currentValue: parseFloat(e.target.value || "0"), invested: editing ? form.invested : parseFloat(e.target.value || "0") })} /></div>
            </div>
            <MoreDetails label="Investment details" collapsedLabel="Add cost, units, risk, start date…">
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Amount invested</Label><Input type="number" className="mt-2" value={form.invested} onChange={(e) => setForm({ ...form, invested: parseFloat(e.target.value || "0") })} /></div>
                <div><Label>Risk</Label>
                  <Select value={form.risk} onValueChange={(v) => setForm({ ...form, risk: v })}>
                    <SelectTrigger className="mt-2"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Units</Label><Input type="number" step="0.001" className="mt-2" value={form.units} onChange={(e) => setForm({ ...form, units: parseFloat(e.target.value || "0") })} /></div>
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
