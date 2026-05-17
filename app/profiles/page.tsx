"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, Plus, LogOut, Lock, Trash2, Edit, Shield, ArrowRight, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { PasswordInput } from "@/components/password-input";
import { useAuth } from "@/components/app-shell";
import { toast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";

interface ProfileSummary {
  id: string;
  name: string;
  currency: string;
  locked: boolean;
  lastUnlockedAt?: string;
}

export default function ProfilesPage() {
  const router = useRouter();
  const auth = useAuth();
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [deleteFor, setDeleteFor] = useState<ProfileSummary | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const data = await fetch("/api/auth/status").then((r) => r.json());
    setProfiles(data.profiles);
    if (auth.profile) setRenameValue(auth.profile.name);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveRename() {
    if (!auth.profile) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/auth/profiles/${auth.profile.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: renameValue.trim() }),
      });
      if (!res.ok) {
        const d = await res.json();
        toast.error(d.error || "Rename failed");
        return;
      }
      toast.success("Profile renamed");
      setRenameOpen(false);
      auth.refresh();
      load();
    } finally {
      setBusy(false);
    }
  }

  async function deleteProfile() {
    if (!deleteFor || !deletePassword) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/auth/profiles/${deleteFor.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword }),
      });
      if (!res.ok) {
        const d = await res.json();
        toast.error(d.error || "Delete failed");
        return;
      }
      toast.success(`Deleted "${deleteFor.name}"`);
      setDeleteFor(null);
      setDeletePassword("");
      const data = await fetch("/api/auth/status").then((r) => r.json());
      if (data.needsSetup) router.push("/setup");
      else if (!data.authenticated) router.push("/unlock");
      else {
        auth.refresh();
        load();
      }
    } finally {
      setBusy(false);
    }
  }

  async function switchProfile() {
    await fetch("/api/auth/lock", { method: "POST" });
    router.push("/unlock");
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle>Profiles on this device</CardTitle>
          <CardDescription>
            Each profile has its own data, password, and recovery codes — fully isolated.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {profiles.map((p) => {
              const isCurrent = auth.profile?.id === p.id;
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between rounded-xl border p-4 ${
                    isCurrent ? "border-primary/40 bg-primary/[0.04]" : "border-border bg-background/40"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
                      <User className="h-4 w-4 text-indigo-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium flex items-center gap-2 flex-wrap">
                        {p.name}
                        {isCurrent && (
                          <Badge variant="success" className="gap-1">
                            <CheckCircle2 className="h-3 w-3" /> active
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {p.currency} · {p.lastUnlockedAt ? `last opened ${formatDate(p.lastUnlockedAt)}` : "never opened"}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {isCurrent && (
                      <Button variant="outline" size="sm" onClick={() => setRenameOpen(true)}>
                        <Edit className="h-3 w-3" /> Rename
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setDeleteFor(p);
                        setDeletePassword("");
                      }}
                      className="text-rose-300 hover:text-rose-200 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid sm:grid-cols-2 gap-4">
        <Card className="hover:border-white/15 transition-colors">
          <CardContent className="p-5">
            <Plus className="h-5 w-5 text-indigo-300 mb-3" />
            <div className="font-medium">Add another profile</div>
            <div className="text-sm text-muted-foreground mt-1 mb-4">
              For someone else who shares this laptop. Each profile is fully isolated.
            </div>
            <Link href="/setup?add=1">
              <Button variant="outline" size="sm">
                Set up new profile <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:border-white/15 transition-colors">
          <CardContent className="p-5">
            <LogOut className="h-5 w-5 text-indigo-300 mb-3" />
            <div className="font-medium">Switch profile</div>
            <div className="text-sm text-muted-foreground mt-1 mb-4">
              Sign out of this profile and pick another to unlock.
            </div>
            <Button variant="outline" size="sm" onClick={switchProfile}>
              <Lock className="h-3 w-3" /> Lock & switch
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-gradient-to-br from-emerald-500/[0.05] to-transparent">
        <CardContent className="p-5 text-sm text-muted-foreground space-y-2">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <Shield className="h-4 w-4 text-emerald-400" /> How isolation works
          </div>
          <div>· Every transaction, account, asset, liability, etc. has a profile id.</div>
          <div>· When you unlock with profile A's password, the app shows only profile A's data.</div>
          <div>· Sessions are independent. Locking one profile doesn't affect another.</div>
          <div>· The underlying SQLite file is shared on disk but the foreign-keyed scoping prevents data crossover in the app.</div>
        </CardContent>
      </Card>

      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename profile</DialogTitle>
            <DialogDescription>Just a label — doesn't change anything in your data.</DialogDescription>
          </DialogHeader>
          <Label>Name</Label>
          <Input value={renameValue} onChange={(e) => setRenameValue(e.target.value)} autoFocus />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRenameOpen(false)}>Cancel</Button>
            <Button variant="gradient" onClick={saveRename} disabled={busy || !renameValue.trim()}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteFor} onOpenChange={(v) => !v && setDeleteFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete "{deleteFor?.name}"?</DialogTitle>
            <DialogDescription>
              This permanently erases all transactions, accounts, assets, liabilities, and chat for this profile.
              You will need that profile's password to confirm.
            </DialogDescription>
          </DialogHeader>
          <Label>Password for "{deleteFor?.name}"</Label>
          <PasswordInput value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} autoFocus />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteFor(null)}>Cancel</Button>
            <Button variant="destructive" onClick={deleteProfile} disabled={busy || !deletePassword}>
              <Trash2 className="h-4 w-4" /> Delete permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
