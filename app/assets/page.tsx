"use client";

import { useEffect, useState } from "react";
import { Plus, Edit, Trash2, Coins, TrendingUp } from "lucide-react";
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
import { toast } from "@/components/ui/toast";
import { formatMoney } from "@/lib/utils";

const TYPES = [
  { v: "bank", l: "Bank Balance" },
  { v: "cash", l: "Cash" },
  { v: "gold", l: "Gold" },
  { v: "property", l: "Property" },
  { v: "vehicle", l: "Vehicle" },
  { v: "mutual_fund", l: "Mutual Fund" },
  { v: "stock", l: "Stock" },
  { v: "fd_rd", l: "FD / RD" },
  { v: "crypto", l: "Crypto" },
  { v: "other", l: "Other" },
];

export default function AssetsPage() {
  const [assets, setAssets] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<any>({ name: "", type: "bank", value: 0, currency: "INR", acquiredOn: "", notes: "" });

  async function load() {
    setLoading(true);
    const [a, p] = await Promise.all([
      fetch("/api/assets").then((r) => r.json()),
      fetch("/api/profile").then((r) => r.json()),
    ]);
    setAssets(a);
    setProfile(p);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  function startEdit(a: any) {
    setEditing(a);
    setForm({
      name: a.name, type: a.type, value: a.value, currency: a.currency,
      acquiredOn: a.acquiredOn ? new Date(a.acquiredOn).toISOString().split("T")[0] : "",
      notes: a.notes || "",
    });
    setOpen(true);
  }
  function startNew() {
    setEditing(null);
    setForm({ name: "", type: "bank", value: 0, currency: profile?.currency || "INR", acquiredOn: "", notes: "" });
    setOpen(true);
  }
  async function save() {
    if (!form.name.trim()) { toast.error("Name required"); return; }
    const url = editing ? `/api/assets/${editing.id}` : "/api/assets";
    const res = await fetch(url, { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    if (!res.ok) { toast.error("Save failed"); return; }
    toast.success(editing ? "Asset updated" : "Asset added");
    setOpen(false);
    load();
  }
  async function remove(id: string) {
    if (!confirm("Delete this asset?")) return;
    await fetch(`/api/assets/${id}`, { method: "DELETE" });
    toast.success("Deleted");
    load();
  }

  const c = profile?.currency || "INR";
  const total = assets.reduce((s, a) => s + a.value, 0);
  // group by type
  const byType: Record<string, number> = {};
  for (const a of assets) byType[a.type] = (byType[a.type] || 0) + a.value;
  const allocation = Object.entries(byType).map(([k, v]) => ({ category: TYPES.find((t) => t.v === k)?.l || k, total: v }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total assets" value={formatMoney(total, c)} icon={TrendingUp} accent="positive" index={0} />
        <StatCard label="Asset count" value={String(assets.length)} icon={Coins} accent="info" index={1} />
        <StatCard label="Largest holding" value={assets.length ? assets[0].name : "—"} hint={assets.length ? formatMoney(assets[0].value, c) : ""} index={2} />
        <StatCard label="Asset classes" value={String(Object.keys(byType).length)} hint="Diversification" index={3} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>All assets</CardTitle>
            <CardDescription>Edit values regularly to keep net worth accurate</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-end mb-4">
              <Button variant="gradient" size="sm" onClick={startNew}><Plus className="h-4 w-4" /> Add asset</Button>
            </div>
            {loading ? (
              <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-12 skeleton" />)}</div>
            ) : assets.length === 0 ? (
              <EmptyState icon={Coins} title="No assets" description="Add bank balances, mutual funds, stocks, FDs, gold, property, vehicles..." action={<Button variant="gradient" onClick={startNew}>Add asset</Button>} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs uppercase tracking-wider text-muted-foreground">
                    <tr><th className="text-left py-2 px-2">Asset</th><th className="text-left py-2 px-2">Type</th><th className="text-right py-2 px-2">Value</th><th className="text-right py-2 px-2">%</th><th className="py-2 px-2"></th></tr>
                  </thead>
                  <tbody>
                    {assets.map((a) => (
                      <tr key={a.id} className="border-t border-border hover:bg-secondary/30">
                        <td className="py-2.5 px-2 font-medium">{a.name}</td>
                        <td className="py-2.5 px-2 text-muted-foreground">{TYPES.find((t) => t.v === a.type)?.l || a.type}</td>
                        <td className="py-2.5 px-2 text-right num font-semibold">{formatMoney(a.value, a.currency || c)}</td>
                        <td className="py-2.5 px-2 text-right num text-muted-foreground">{((a.value / Math.max(total, 1)) * 100).toFixed(1)}%</td>
                        <td className="py-2.5 px-2 text-right">
                          <Button variant="ghost" size="icon" onClick={() => startEdit(a)} className="h-7 w-7"><Edit className="h-3 w-3" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => remove(a.id)} className="h-7 w-7"><Trash2 className="h-3 w-3" /></Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Asset allocation</CardTitle>
            <CardDescription>By type</CardDescription>
          </CardHeader>
          <CardContent>
            {allocation.length === 0 ? <div className="text-sm text-muted-foreground">No data</div> : <CategoryPieChart data={allocation} currency={c} />}
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit asset" : "New asset"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div><Label>Name</Label><Input className="mt-2" autoFocus placeholder="e.g. HDFC Savings, Mirae Asset SIP, Honda City" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                  <SelectTrigger className="mt-2"><SelectValue /></SelectTrigger>
                  <SelectContent>{TYPES.map((t) => <SelectItem key={t.v} value={t.v}>{t.l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Value</Label><Input type="number" className="mt-2" value={form.value} onChange={(e) => setForm({ ...form, value: parseFloat(e.target.value || "0") })} /></div>
            </div>
            <MoreDetails label="More options" collapsedLabel="More (acquired date, notes…)">
              <div><Label>Acquired on</Label><Input type="date" className="mt-2" value={form.acquiredOn} onChange={(e) => setForm({ ...form, acquiredOn: e.target.value })} /></div>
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
