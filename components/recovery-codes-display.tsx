"use client";

import { useState } from "react";
import { Copy, Download, Printer, ShieldCheck, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast";

export function RecoveryCodesDisplay({
  codes,
  profileName,
}: {
  codes: string[];
  profileName?: string;
}) {
  const [copied, setCopied] = useState(false);

  const block = codes.map((c, i) => `${String(i + 1).padStart(2, "0")}.  ${c}`).join("\n");
  const header = [
    "MoneyOS Local — Recovery Codes",
    profileName ? `Profile: ${profileName}` : "",
    `Generated: ${new Date().toISOString()}`,
    "",
    "Keep these somewhere safe and OFFLINE — a printout, a password manager,",
    "or an encrypted notes app. Each code can be used ONCE to reset your",
    "password if you forget it. After 10 uses they're gone and the only way",
    "to regain access is to delete and recreate the profile (loses all data).",
    "",
    "─────────────────────────────────────",
    "",
    block,
    "",
    "─────────────────────────────────────",
  ]
    .filter(Boolean)
    .join("\n");

  function copyAll() {
    navigator.clipboard.writeText(block);
    setCopied(true);
    toast.success("Codes copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  }

  function downloadFile() {
    const blob = new Blob([header], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `moneyos-recovery-codes-${profileName?.replace(/\s+/g, "-") || "profile"}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Recovery codes downloaded");
  }

  function printCodes() {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<!doctype html><meta charset="utf-8">
      <title>MoneyOS Recovery Codes</title>
      <style>
        body { font-family: -apple-system, system-ui, sans-serif; padding: 40px; max-width: 600px; margin: 0 auto; color: #111; }
        h1 { font-size: 22px; letter-spacing: -0.02em; }
        pre { font-family: ui-monospace, monospace; background: #f5f5f5; padding: 16px; border-radius: 8px; font-size: 14px; line-height: 1.7; }
        .meta { color: #666; font-size: 12px; }
        .warn { background: #fff7ed; border: 1px solid #fdba74; padding: 12px; border-radius: 8px; font-size: 13px; }
      </style>
      <h1>MoneyOS Local — Recovery Codes</h1>
      <p class="meta">Profile: ${profileName || "—"} · Generated ${new Date().toLocaleString()}</p>
      <div class="warn">Store these in a secure offline location. Each code is single-use. Treat them like passwords.</div>
      <pre>${block.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</pre>
      <p class="meta">MoneyOS Local · All data on this laptop.</p>
      <script>window.print();</script>
    `);
    w.document.close();
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="h-5 w-5 text-amber-400 mt-0.5" />
          <div className="text-sm">
            <div className="font-semibold">Save these recovery codes now</div>
            <div className="text-muted-foreground mt-1">
              You will see them <strong>only once</strong>. If you forget your password, one code lets you reset it.
              Without them, the only way back in is to delete the profile (losing all data).
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card/40 p-5 font-mono">
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          {codes.map((c, i) => (
            <div key={c} className="flex items-center gap-2 num">
              <span className="text-muted-foreground w-5 text-right">{String(i + 1).padStart(2, "0")}.</span>
              <code className="tracking-wider">{c}</code>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={copyAll}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied" : "Copy all"}
        </Button>
        <Button variant="outline" onClick={downloadFile}>
          <Download className="h-4 w-4" /> Download .txt
        </Button>
        <Button variant="outline" onClick={printCodes}>
          <Printer className="h-4 w-4" /> Print
        </Button>
        <Badge variant="muted" className="ml-auto">10 codes · single-use</Badge>
      </div>
    </div>
  );
}
