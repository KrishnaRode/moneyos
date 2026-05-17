"use client";

import { useEffect, useState } from "react";
import { Plus, Repeat, Calendar, Trash2, Edit, AlertTriangle, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { MoreDetails } from "@/components/more-details";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/empty-state";
import { toast } from "@/components/ui/toast";
import { formatMoney, formatDate } from "@/lib/utils";

const CYCLES = ["monthly", "yearly", "quarterly", "weekly"];

export default function SubscriptionsBillsPage() {
  const [tab, setTab] = useState("subs");
  const [subs, setSubs] = useState<any[]>([]);
  const [bills, setBills] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"sub" | "bill">("sub");
  const [editing, setEditing] = useState<any>(null);

  const [subForm, setSubForm] = useState<any>({
    name: "", amount: 0, cycle: "monthly", nextRenewal: new Date().toISOString().split("T")[0], category: "", active: true, notes: "",
  });
  const [billForm, setBillForm] = useState<any>({
    name: "", amount: 0, dueDate: new Date().toISOString().split("T")[0], category: "utility", cycle: "monthly", recurring: true, paid: false, notes: "",
  });

  async function load() {
    const [s, b, p] = await Promise.all([
      fetch("/api/subscriptions").then((r) => r.json()),
      fetch("/api/bills").then((r) => r.json()),
      fetch("/api/profile").then((r) => r.json()),
    ]);
    setSubs(s); setBills(b); setProfile(p);
  }
  useEffect(() => { load(); }, []);

  function startNewSub() { setEditing(null); setType("sub"); setSubForm({ name: "", amount: 0, cycle: "monthly", nextRenewal: new Date().toISOString().split("T")[0], category: "", active: true, notes: "" }); setOpen(true); }
  function startEditSub(s: any) { setEditing(s); setType("sub"); setSubForm({ ...s, nextRenewal: new Date(s.nextRenewal).toISOString().split("T")[0] }); setOpen(true); }
  function startNewBill() { setEditing(null); setType("bill"); setBillForm({ name: "", amount: 0, dueDate: new Date().toISOString().split("T")[0], category: "utility", cycle: "monthly", recurring: true, paid: false, notes: "" }); setOpen(true); }
  function startEditBill(b: any) { setEditing(b); setType("bill"); setBillForm({ ...b, dueDate: new Date(b.dueDate).toISOString().split("T")[0] }); setOpen(true); }

  async function save() {
    if (type === "sub") {
      const url = editing ? `/api/subscriptions/${editing.id}` : "/api/subscriptions";
      const res = await fetch(url, { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(subForm) });
      if (!res.ok) { toast.error("Save failed"); return; }
      toast.success(editing ? "Updated" : "Added");
    } else {
      const url = editing ? `/api/bills/${editing.id}` : "/api/bills";
      const res = await fetch(url, { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(billForm) });
      if (!res.ok) { toast.error("Save failed"); return; }
      toast.success(editing ? "Updated" : "Added");
    }
    setOpen(false);
    load();
  }

  async function toggleSubActive(s: any) {
    await fetch(`/api/subscriptions/${s.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active: !s.active }) });
    load();
  }
  async function togglePaid(b: any) {
    await fetch(`/api/bills/${b.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ paid: !b.paid }) });
    load();
  }
  async function remove(kind: "sub" | "bill", id: string) {
    if (!confirm("Delete this?")) return;
    await fetch(`/api/${kind === "sub" ? "subscriptions" : "bills"}/${id}`, { method: "DELETE" });
    toast.success("Deleted");
    load();
  }

  const c = profile?.currency || "INR";
  const monthlyEquivalent = subs.filter((s) => s.active).reduce((sum, s) => {
    if (s.cycle === "monthly") return sum + s.amount;
    if (s.cycle === "yearly") return sum + s.amount / 12;
    if (s.cycle === "quarterly") return sum + s.amount / 3;
    if (s.cycle === "weekly") return sum + s.amount * 4.33;
    return sum;
  }, 0);
  const annualLeakage = monthlyEquivalent * 12;
  const upcomingBills = bills.filter((b) => !b.paid && new Date(b.dueDate) >= new Date()).sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  const overdueBills = bills.filter((b) => !b.paid && new Date(b.dueDate) < new Date());

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Monthly subs" value={formatMoney(monthlyEquivalent, c)} icon={Repeat} accent="warning" index={0} />
        <StatCard label="Annual leakage" value={formatMoney(annualLeakage, c)} accent="warning" hint="If unchanged" index={1} />
        <StatCard label="Active subscriptions" value={String(subs.filter((s) => s.active).length)} hint={`${subs.length} total`} index={2} />
        <StatCard label="Overdue bills" value={String(overdueBills.length)} icon={AlertTriangle} accent={overdueBills.length ? "negative" : "positive"} index={3} />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="subs">Subscriptions</TabsTrigger>
          <TabsTrigger value="bills">Bills</TabsTrigger>
        </TabsList>

        <TabsContent value="subs">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Subscriptions</CardTitle>
                <CardDescription>Cancel anything you haven't used in 30 days</CardDescription>
              </div>
              <Button variant="gradient" size="sm" onClick={startNewSub}><Plus className="h-4 w-4" /> Add</Button>
            </CardHeader>
            <CardContent>
              {subs.length === 0 ? (
                <EmptyState icon={Repeat} title="No subscriptions" description="Track Netflix, Spotify, iCloud, gym memberships, SaaS tools..." />
              ) : (
                <div className="space-y-2">
                  {subs.map((s) => {
                    const days = Math.ceil((new Date(s.nextRenewal).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                    return (
                      <div key={s.id} className="flex items-center justify-between rounded-lg border border-border bg-background/40 p-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <Switch checked={s.active} onCheckedChange={() => toggleSubActive(s)} />
                          <div className="min-w-0">
                            <div className="font-medium truncate">{s.name}</div>
                            <div className="text-xs text-muted-foreground">{s.cycle} · next {formatDate(s.nextRenewal)} {days <= 7 && days >= 0 && <Badge variant="warning" className="ml-1">in {days}d</Badge>}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-sm font-semibold num">{formatMoney(s.amount, c)}</div>
                          <Button variant="ghost" size="icon" onClick={() => startEditSub(s)} className="h-7 w-7"><Edit className="h-3 w-3" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => remove("sub", s.id)} className="h-7 w-7"><Trash2 className="h-3 w-3" /></Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {subs.length > 5 && (
            <Card className="mt-4 bg-gradient-to-br from-amber-500/[0.08] to-transparent">
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-400 mt-0.5" />
                  <div>
                    <div className="font-medium">Subscription leakage suggestion</div>
                    <div className="text-sm text-muted-foreground mt-1">
                      Cancelling 2 unused subscriptions could save approximately {formatMoney(monthlyEquivalent * 0.25, c)}/month
                      — that's {formatMoney(monthlyEquivalent * 3, c)} a year.
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="bills">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Bills · upcoming first</CardTitle>
                <CardDescription>Rent, utilities, insurance, EMIs, credit cards</CardDescription>
              </div>
              <Button variant="gradient" size="sm" onClick={startNewBill}><Plus className="h-4 w-4" /> Add</Button>
            </CardHeader>
            <CardContent>
              {bills.length === 0 ? (
                <EmptyState icon={Calendar} title="No bills tracked" />
              ) : (
                <div className="space-y-2">
                  {overdueBills.map((b) => (
                    <div key={b.id} className="flex items-center justify-between rounded-lg border border-rose-500/30 bg-rose-500/[0.06] p-3">
                      <div>
                        <div className="font-medium">{b.name} <Badge variant="destructive">overdue</Badge></div>
                        <div className="text-xs text-muted-foreground">Was due {formatDate(b.dueDate)}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-sm font-semibold num">{formatMoney(b.amount, c)}</div>
                        <Button size="sm" variant="outline" onClick={() => togglePaid(b)}>Mark paid</Button>
                      </div>
                    </div>
                  ))}
                  {upcomingBills.map((b) => {
                    const days = Math.ceil((new Date(b.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                    return (
                      <div key={b.id} className="flex items-center justify-between rounded-lg border border-border bg-background/40 p-3">
                        <div>
                          <div className="font-medium">{b.name}</div>
                          <div className="text-xs text-muted-foreground">Due {formatDate(b.dueDate)} {days <= 7 && days >= 0 && <Badge variant="warning" className="ml-1">in {days}d</Badge>}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-sm font-semibold num">{formatMoney(b.amount, c)}</div>
                          <Button size="sm" variant="outline" onClick={() => togglePaid(b)}>Mark paid</Button>
                          <Button variant="ghost" size="icon" onClick={() => startEditBill(b)} className="h-7 w-7"><Edit className="h-3 w-3" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => remove("bill", b.id)} className="h-7 w-7"><Trash2 className="h-3 w-3" /></Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit" : "New"} {type === "sub" ? "subscription" : "bill"}</DialogTitle></DialogHeader>
          {type === "sub" ? (
            <div className="space-y-4">
              <div><Label>Name</Label><Input className="mt-2" autoFocus placeholder="e.g. Netflix, iCloud, Gym" value={subForm.name} onChange={(e) => setSubForm({ ...subForm, name: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Amount</Label><Input type="number" className="mt-2" value={subForm.amount} onChange={(e) => setSubForm({ ...subForm, amount: parseFloat(e.target.value || "0") })} /></div>
                <div><Label>Cycle</Label>
                  <Select value={subForm.cycle} onValueChange={(v) => setSubForm({ ...subForm, cycle: v })}>
                    <SelectTrigger className="mt-2"><SelectValue /></SelectTrigger>
                    <SelectContent>{CYCLES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <MoreDetails label="More options" collapsedLabel="Set renewal date, category, status…">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Next renewal</Label><Input type="date" className="mt-2" value={subForm.nextRenewal} onChange={(e) => setSubForm({ ...subForm, nextRenewal: e.target.value })} /></div>
                  <div><Label>Category</Label><Input className="mt-2" value={subForm.category || ""} onChange={(e) => setSubForm({ ...subForm, category: e.target.value })} /></div>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border bg-background/40 p-3">
                  <Label className="cursor-pointer">Active</Label>
                  <Switch checked={subForm.active} onCheckedChange={(v) => setSubForm({ ...subForm, active: v })} />
                </div>
              </MoreDetails>
            </div>
          ) : (
            <div className="space-y-4">
              <div><Label>Name</Label><Input className="mt-2" autoFocus placeholder="e.g. Electricity, Rent" value={billForm.name} onChange={(e) => setBillForm({ ...billForm, name: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Amount</Label><Input type="number" className="mt-2" value={billForm.amount} onChange={(e) => setBillForm({ ...billForm, amount: parseFloat(e.target.value || "0") })} /></div>
                <div><Label>Due date</Label><Input type="date" className="mt-2" value={billForm.dueDate} onChange={(e) => setBillForm({ ...billForm, dueDate: e.target.value })} /></div>
              </div>
              <MoreDetails label="More options" collapsedLabel="Set category, recurring, paid status…">
                <div><Label>Category</Label>
                  <Select value={billForm.category} onValueChange={(v) => setBillForm({ ...billForm, category: v })}>
                    <SelectTrigger className="mt-2"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="utility">Utility</SelectItem>
                      <SelectItem value="rent">Rent</SelectItem>
                      <SelectItem value="insurance">Insurance</SelectItem>
                      <SelectItem value="emi">EMI</SelectItem>
                      <SelectItem value="credit_card">Credit Card</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center justify-between rounded-lg border border-border bg-background/40 p-3">
                    <Label className="cursor-pointer text-sm">Recurring</Label>
                    <Switch checked={billForm.recurring} onCheckedChange={(v) => setBillForm({ ...billForm, recurring: v })} />
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-border bg-background/40 p-3">
                    <Label className="cursor-pointer text-sm">Paid</Label>
                    <Switch checked={billForm.paid} onCheckedChange={(v) => setBillForm({ ...billForm, paid: v })} />
                  </div>
                </div>
              </MoreDetails>
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="gradient" onClick={save}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
