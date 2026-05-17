"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Cpu, Bot, Shield, Download, Trash2, HardDrive, CheckCircle2,
  AlertTriangle, Moon, KeyRound, Users, Lock, Clock, RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { PasswordInput } from "@/components/password-input";
import { PasswordStrength } from "@/components/password-strength";
import { RecoveryCodesDisplay } from "@/components/recovery-codes-display";
import { CURRENCIES } from "@/lib/utils";
import { checkPassword } from "@/lib/password-strength";
import { toast } from "@/components/ui/toast";

export default function SettingsPage() {
  const [profile, setProfile] = useState<any>(null);
  const [aiStatus, setAiStatus] = useState<any>(null);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [ollamaModel, setOllamaModel] = useState("qwen2.5:7b");
  const [useMock, setUseMock] = useState(false);
  const [idleTimeout, setIdleTimeout] = useState(15);
  const [remainingCodes, setRemainingCodes] = useState(0);

  // Change password
  const [pwOpen, setPwOpen] = useState(false);
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [regenRecovery, setRegenRecovery] = useState(true);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState("");

  // Regen recovery codes
  const [codesOpen, setCodesOpen] = useState(false);
  const [codesPassword, setCodesPassword] = useState("");
  const [newCodes, setNewCodes] = useState<string[] | null>(null);
  const [codesBusy, setCodesBusy] = useState(false);

  // Reset data
  const [resetOpen, setResetOpen] = useState(false);
  const [resetPassword, setResetPassword] = useState("");
  const [resetBusy, setResetBusy] = useState(false);

  async function load() {
    const [p, s, a, codes] = await Promise.all([
      fetch("/api/profile").then((r) => r.json()),
      fetch("/api/settings").then((r) => r.json()),
      fetch("/api/ai/status").then((r) => r.json()),
      fetch("/api/auth/recovery-codes").then((r) => r.json()),
    ]);
    setProfile(p);
    setSettings(s);
    setAiStatus(a);
    setOllamaModel(s.ollama_model || a?.model || "qwen2.5:7b");
    setUseMock(p?.aiMode === "mock");
    setIdleTimeout(p?.idleTimeoutMin || 15);
    setRemainingCodes(codes.remaining || 0);
  }
  useEffect(() => { load(); }, []);

  async function saveProfile(patch: any) {
    const res = await fetch("/api/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
    if (res.ok) {
      toast.success("Saved");
      load();
    } else toast.error("Save failed");
  }
  async function saveSettings(patch: any) {
    await fetch("/api/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
    toast.success("Settings saved");
    load();
  }

  function backup() {
    const a = document.createElement("a");
    a.href = "/api/data/export";
    a.click();
    toast.success("Backup downloading...");
  }

  const newPwCheck = checkPassword(newPw, { name: profile?.name });
  const newPwMatches = newPw.length > 0 && newPw === confirmPw;
  const canChangePw = oldPw.length > 0 && newPwCheck.ok && newPwMatches && !pwBusy;

  async function changePassword() {
    setPwBusy(true);
    setPwError("");
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldPassword: oldPw, newPassword: newPw, regenerateRecovery: regenRecovery }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwError(data.error || "Failed to change password");
        return;
      }
      toast.success("Password updated");
      if (data.recoveryCodes) {
        setNewCodes(data.recoveryCodes);
        setCodesOpen(true);
      }
      setPwOpen(false);
      setOldPw("");
      setNewPw("");
      setConfirmPw("");
      load();
    } finally {
      setPwBusy(false);
    }
  }

  async function regenerateCodes() {
    setCodesBusy(true);
    try {
      const res = await fetch("/api/auth/recovery-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: codesPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed");
        return;
      }
      setNewCodes(data.recoveryCodes);
      setCodesPassword("");
      toast.success("New recovery codes generated");
      load();
    } finally {
      setCodesBusy(false);
    }
  }

  async function resetData() {
    setResetBusy(true);
    try {
      const res = await fetch("/api/data/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: resetPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Reset failed");
        return;
      }
      toast.success("All data cleared for this profile");
      setResetOpen(false);
      window.location.href = "/dashboard";
    } finally {
      setResetBusy(false);
    }
  }

  if (!profile) {
    return <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-32 skeleton" />)}</div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Security section — top of page since it's the most important */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Shield className="h-4 w-4 text-emerald-400" /> Security</CardTitle>
          <CardDescription>Password, recovery codes, idle auto-lock, profiles</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="flex items-start justify-between gap-4 p-4 rounded-lg border border-border bg-background/40">
              <div>
                <div className="font-medium text-sm flex items-center gap-1.5"><Lock className="h-3.5 w-3.5" /> Password</div>
                <div className="text-xs text-muted-foreground mt-1">
                  Last changed {profile.passwordChangedAt ? new Date(profile.passwordChangedAt).toLocaleDateString() : "—"}
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setPwOpen(true)}>Change</Button>
            </div>

            <div className="flex items-start justify-between gap-4 p-4 rounded-lg border border-border bg-background/40">
              <div>
                <div className="font-medium text-sm flex items-center gap-1.5"><KeyRound className="h-3.5 w-3.5" /> Recovery codes</div>
                <div className="text-xs text-muted-foreground mt-1">
                  {remainingCodes} of 10 unused
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => { setCodesPassword(""); setNewCodes(null); setCodesOpen(true); }}>
                <RefreshCw className="h-3 w-3" /> Regenerate
              </Button>
            </div>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-foreground flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> Auto-lock after idle</Label>
              <div className="text-xs text-muted-foreground mt-1">App locks itself after this many minutes of inactivity.</div>
            </div>
            <Select
              value={String(idleTimeout)}
              onValueChange={(v) => {
                const n = parseInt(v);
                setIdleTimeout(n);
                saveProfile({ idleTimeoutMin: n });
              }}
            >
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="5">5 minutes</SelectItem>
                <SelectItem value="15">15 minutes</SelectItem>
                <SelectItem value="30">30 minutes</SelectItem>
                <SelectItem value="60">1 hour</SelectItem>
                <SelectItem value="240">4 hours</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator />

          <Link href="/profiles" className="flex items-center justify-between rounded-lg hover:bg-secondary/40 -mx-2 px-2 py-2 transition-colors">
            <div className="flex items-center gap-3">
              <Users className="h-4 w-4 text-indigo-300" />
              <div>
                <div className="font-medium text-sm">Manage profiles on this device</div>
                <div className="text-xs text-muted-foreground">Add another user, rename, delete</div>
              </div>
            </div>
            <Badge variant="muted">Open</Badge>
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Personalization preferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Name</Label>
              <Input className="mt-2" defaultValue={profile.name} onBlur={(e) => saveProfile({ name: e.target.value })} />
            </div>
            <div>
              <Label>Currency</Label>
              <Select defaultValue={profile.currency} onValueChange={(v) => saveProfile({ currency: v })}>
                <SelectTrigger className="mt-2"><SelectValue /></SelectTrigger>
                <SelectContent>{CURRENCIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.symbol} {c.code}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Country</Label>
              <Input className="mt-2" defaultValue={profile.country} onBlur={(e) => saveProfile({ country: e.target.value })} />
            </div>
            <div>
              <Label>Monthly income</Label>
              <Input type="number" className="mt-2" defaultValue={profile.monthlyIncome || 0} onBlur={(e) => saveProfile({ monthlyIncome: parseFloat(e.target.value || "0") })} />
            </div>
            <div>
              <Label>Coach tone</Label>
              <Select defaultValue={profile.coachTone || "friendly"} onValueChange={(v) => saveProfile({ coachTone: v })}>
                <SelectTrigger className="mt-2"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="friendly">Friendly</SelectItem>
                  <SelectItem value="strict">Strict</SelectItem>
                  <SelectItem value="analyst">Analyst</SelectItem>
                  <SelectItem value="minimal">Minimal</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Risk preference</Label>
              <Select defaultValue={profile.riskPreference || "medium"} onValueChange={(v) => saveProfile({ riskPreference: v })}>
                <SelectTrigger className="mt-2"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                {aiStatus?.available ? <Cpu className="h-4 w-4 text-emerald-400" /> : <Bot className="h-4 w-4" />}
                AI Coach
              </CardTitle>
              <CardDescription>
                {aiStatus?.available ? `Ollama detected · running ${aiStatus.model}` : "Ollama not reachable · using built-in mock AI"}
              </CardDescription>
            </div>
            <Badge variant={aiStatus?.available ? "success" : "muted"}>{aiStatus?.available ? "Connected" : "Mock"}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Ollama model</Label>
            <div className="mt-2 flex gap-2">
              <Input value={ollamaModel} onChange={(e) => setOllamaModel(e.target.value)} placeholder="e.g. qwen2.5:7b" />
              <Button variant="outline" onClick={() => saveSettings({ ollama_model: ollamaModel })}>Save</Button>
            </div>
          </div>
          <Separator />
          <div className="flex items-start justify-between gap-4">
            <div>
              <Label className="text-foreground">Force Mock AI</Label>
              <div className="text-xs text-muted-foreground">Always use built-in deterministic answers.</div>
            </div>
            <Switch checked={useMock} onCheckedChange={(v) => { setUseMock(v); saveProfile({ aiMode: v ? "mock" : "ollama" }); }} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><HardDrive className="h-4 w-4" /> Data</CardTitle>
          <CardDescription>Backup, export, or wipe this profile's data</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-background/40">
            <div>
              <div className="font-medium text-sm">Backup as JSON</div>
              <div className="text-xs text-muted-foreground">Excludes password hash and recovery codes. Safe to store anywhere.</div>
            </div>
            <Button variant="outline" onClick={backup}><Download className="h-4 w-4" /> Download</Button>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg border border-rose-500/30 bg-rose-500/[0.06]">
            <div>
              <div className="font-medium text-sm flex items-center gap-1"><AlertTriangle className="h-3 w-3 text-rose-400" /> Wipe all data in this profile</div>
              <div className="text-xs text-muted-foreground">Deletes transactions, accounts, assets, liabilities, chat. Keeps the profile + password.</div>
            </div>
            <Button variant="destructive" onClick={() => { setResetPassword(""); setResetOpen(true); }}>
              <Trash2 className="h-4 w-4" /> Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-emerald-500/[0.06] to-transparent">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Shield className="h-4 w-4 text-emerald-400" /> What we protect</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <div className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5" /> Password hashed with bcrypt (12 rounds) — never stored or sent in plaintext</div>
          <div className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5" /> Sessions HMAC-signed (httpOnly cookie) and slide-expire after {idleTimeout} min idle</div>
          <div className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5" /> Progressive lockout: 5 wrong → 5 min, 10 wrong → 30 min, 15 wrong → 4 hours</div>
          <div className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5" /> 10 recovery codes (single-use, bcrypt-hashed) for password reset</div>
          <div className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5" /> Every data query scoped by profileId — no cross-profile leakage</div>
          <div className="flex items-start gap-2 mt-3 text-amber-300/80"><AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>The SQLite file itself is unencrypted. Anyone with file-system access could open it. For true at-rest protection, enable macOS FileVault / Windows BitLocker.</span>
          </div>
        </CardContent>
      </Card>

      {/* Change password dialog */}
      <Dialog open={pwOpen} onOpenChange={setPwOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change password</DialogTitle>
            <DialogDescription>You'll stay signed in on this device.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Current password</Label>
              <PasswordInput className="mt-2" value={oldPw} onChange={(e) => setOldPw(e.target.value)} autoFocus />
            </div>
            <div>
              <Label>New password</Label>
              <PasswordInput className="mt-2" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
              <div className="mt-3"><PasswordStrength password={newPw} name={profile.name} compact /></div>
            </div>
            <div>
              <Label>Confirm new password</Label>
              <PasswordInput className="mt-2" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} />
              {confirmPw.length > 0 && !newPwMatches && <div className="mt-1 text-xs text-rose-300">Passwords don't match</div>}
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={regenRecovery} onCheckedChange={setRegenRecovery} />
              <Label className="cursor-pointer">Also generate fresh recovery codes</Label>
            </div>
            {pwError && <div className="rounded-lg border border-rose-500/30 bg-rose-500/[0.06] p-2 text-sm text-rose-200">{pwError}</div>}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPwOpen(false)}>Cancel</Button>
            <Button variant="gradient" onClick={changePassword} disabled={!canChangePw}>{pwBusy ? "Updating..." : "Update password"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Recovery codes dialog */}
      <Dialog open={codesOpen} onOpenChange={setCodesOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{newCodes ? "Your new recovery codes" : "Regenerate recovery codes"}</DialogTitle>
            <DialogDescription>
              {newCodes ? "Save these before closing — old codes are now invalid." : "Generates a fresh set of 10 single-use codes. Old codes will stop working."}
            </DialogDescription>
          </DialogHeader>
          {newCodes ? (
            <RecoveryCodesDisplay codes={newCodes} profileName={profile.name} />
          ) : (
            <div className="space-y-4">
              <Label>Confirm with password</Label>
              <PasswordInput value={codesPassword} onChange={(e) => setCodesPassword(e.target.value)} autoFocus />
            </div>
          )}
          <DialogFooter>
            {newCodes ? (
              <Button variant="gradient" onClick={() => { setNewCodes(null); setCodesOpen(false); }}>Done</Button>
            ) : (
              <>
                <Button variant="ghost" onClick={() => setCodesOpen(false)}>Cancel</Button>
                <Button variant="gradient" onClick={regenerateCodes} disabled={!codesPassword || codesBusy}>
                  {codesBusy ? "Generating..." : "Generate new codes"}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset data dialog */}
      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Wipe all data?</DialogTitle>
            <DialogDescription>
              Deletes every transaction, account, asset, liability, and chat for this profile. Profile + password are kept.
            </DialogDescription>
          </DialogHeader>
          <Label>Password</Label>
          <PasswordInput value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} autoFocus />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={resetData} disabled={!resetPassword || resetBusy}>
              <Trash2 className="h-4 w-4" /> {resetBusy ? "Wiping..." : "Wipe data"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
