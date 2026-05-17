"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Upload,
  FileText,
  FileSpreadsheet,
  ArrowRight,
  Sparkles,
  Check,
  X,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast";
import { parseCSV, parseXLSX, autoDetectMapping, normalizeRows, type ColumnMapping, type ParsedFile, type NormalizedTxn } from "@/lib/import-parser";
import { formatDate, formatMoney } from "@/lib/utils";
import { EmptyState } from "@/components/empty-state";

const TARGETS = [
  { v: "date", l: "Date" },
  { v: "description", l: "Description / Narration" },
  { v: "amount", l: "Amount (signed)" },
  { v: "debit", l: "Debit / Withdrawal" },
  { v: "credit", l: "Credit / Deposit" },
  { v: "balance", l: "Balance" },
  { v: "category", l: "Category (if present)" },
  { v: "merchant", l: "Merchant" },
] as const;

export default function ImportsPage() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [parsing, setParsing] = useState(false);
  const [parsed, setParsed] = useState<ParsedFile | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [accountId, setAccountId] = useState<string>("");
  const [filename, setFilename] = useState("");
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    fetch("/api/accounts").then((r) => r.json()).then(setAccounts);
    fetch("/api/import").then((r) => r.json()).then(setBatches);
  }, []);

  const normalized: NormalizedTxn[] = parsed ? normalizeRows(parsed.rows, mapping) : [];

  async function handleFile(file: File) {
    setParsing(true);
    setFilename(file.name);
    try {
      let result: ParsedFile;
      if (file.name.toLowerCase().endsWith(".csv")) {
        const text = await file.text();
        result = await parseCSV(text);
      } else if (file.name.toLowerCase().match(/\.(xlsx|xls)$/)) {
        const buf = await file.arrayBuffer();
        result = parseXLSX(buf);
      } else {
        toast.error("Unsupported file. Use CSV or XLSX.");
        setParsing(false);
        return;
      }
      setParsed(result);
      const auto = autoDetectMapping(result.headers);
      setMapping(auto);
      if (auto.date && (auto.amount || auto.debit || auto.credit)) {
        toast.success(`Detected ${result.rows.length} rows · auto-mapped columns`);
      } else {
        toast.message("File parsed", { description: "Please map columns below." });
      }
    } catch (e: any) {
      toast.error(e.message || "Parse failed");
    } finally {
      setParsing(false);
    }
  }

  async function doImport() {
    if (normalized.length === 0) {
      toast.error("Nothing to import");
      return;
    }
    setImporting(true);
    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: filename || "upload",
          source: filename.endsWith(".csv") ? "csv" : "xlsx",
          rows: normalized,
          accountId: accountId || undefined,
          skipDuplicates: true,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const result = await res.json();
      toast.success(`Imported ${result.imported} · Skipped ${result.skipped} duplicates`);
      setParsed(null);
      setFilename("");
      setMapping({});
      // refresh history
      fetch("/api/import").then((r) => r.json()).then(setBatches);
    } catch (e: any) {
      toast.error(e.message || "Import failed");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Import bank statements & spreadsheets</CardTitle>
          <CardDescription>
            CSV and XLSX supported. Parsing happens in your browser — files are never uploaded anywhere.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <label className="block">
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
              className="hidden"
            />
            <motion.div
              whileHover={{ borderColor: "rgba(99,102,241,0.6)", y: -2 }}
              className="rounded-2xl border-2 border-dashed border-border bg-card/30 px-6 py-10 text-center cursor-pointer transition-colors"
            >
              {parsing ? (
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
                  <div className="text-sm text-muted-foreground">Parsing {filename}...</div>
                </div>
              ) : (
                <>
                  <div className="mx-auto h-12 w-12 rounded-xl bg-gradient-to-br from-indigo-500/30 to-fuchsia-500/10 border border-white/10 flex items-center justify-center mb-4">
                    <Upload className="h-5 w-5 text-indigo-300" />
                  </div>
                  <div className="font-semibold">Drop a file here or click to browse</div>
                  <div className="text-xs text-muted-foreground mt-1">Supports .csv, .xlsx, .xls — max ~10MB</div>
                  <div className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="muted"><FileText className="h-3 w-3" /> CSV</Badge>
                    <Badge variant="muted"><FileSpreadsheet className="h-3 w-3" /> XLSX</Badge>
                  </div>
                </>
              )}
            </motion.div>
          </label>
        </CardContent>
      </Card>

      {parsed && (
        <Card>
          <CardHeader>
            <CardTitle>Map columns</CardTitle>
            <CardDescription>
              {parsed.rows.length} rows detected · {parsed.headers.length} columns. Adjust if anything looks off.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label>Target account (optional)</Label>
              <Select value={accountId} onValueChange={setAccountId}>
                <SelectTrigger className="mt-2 max-w-sm"><SelectValue placeholder="Choose an account" /></SelectTrigger>
                <SelectContent>
                  {accounts.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {TARGETS.map((t) => (
                <div key={t.v}>
                  <Label>{t.l}</Label>
                  <Select
                    value={(mapping as any)[t.v] || "none"}
                    onValueChange={(v) => setMapping({ ...mapping, [t.v]: v === "none" ? undefined : v })}
                  >
                    <SelectTrigger className="mt-2"><SelectValue placeholder="(none)" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">(none)</SelectItem>
                      {parsed.headers.map((h) => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Sparkles className="h-4 w-4 text-indigo-300" />
              <span className="text-muted-foreground">
                {normalized.length} valid rows · {parsed.rows.length - normalized.length} skipped (missing date or description)
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {parsed && normalized.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Preview</CardTitle>
            <CardDescription>First 12 rows shown · AI will auto-categorize on import</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs uppercase text-muted-foreground tracking-wider">
                  <tr>
                    <th className="text-left py-2 px-2">Date</th>
                    <th className="text-left py-2 px-2">Description</th>
                    <th className="text-right py-2 px-2">Amount</th>
                    <th className="text-left py-2 px-2">Type</th>
                  </tr>
                </thead>
                <tbody>
                  {normalized.slice(0, 12).map((r, i) => (
                    <tr key={i} className="border-t border-border">
                      <td className="py-2 px-2 num">{formatDate(r.date)}</td>
                      <td className="py-2 px-2 truncate max-w-md">{r.description}</td>
                      <td className={`py-2 px-2 text-right num ${r.amount >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
                        {r.amount >= 0 ? "+" : ""}{formatMoney(Math.abs(r.amount))}
                      </td>
                      <td className="py-2 px-2">
                        <Badge variant={r.amount >= 0 ? "success" : "destructive"}>
                          {r.amount >= 0 ? "Credit" : "Debit"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2">
              <Button variant="ghost" onClick={() => { setParsed(null); setMapping({}); setFilename(""); }}>
                <X className="h-4 w-4" /> Cancel
              </Button>
              <Button variant="gradient" onClick={doImport} disabled={importing}>
                {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                Import {normalized.length} rows
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {!parsed && batches.length === 0 && (
        <EmptyState
          icon={Upload}
          title="No imports yet"
          description="Drop a CSV or XLSX above. Common bank statement layouts are auto-detected."
        />
      )}

      {batches.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent imports</CardTitle>
            <CardDescription>Last 20 batches</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {batches.map((b) => {
                const summary = b.summary ? JSON.parse(b.summary) : null;
                return (
                  <div key={b.id} className="flex items-center justify-between rounded-lg border border-border bg-background/40 px-3 py-2.5">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-md bg-indigo-500/15 text-indigo-300 flex items-center justify-center">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-sm font-medium">{b.filename}</div>
                        <div className="text-xs text-muted-foreground">{formatDate(b.importedAt, "long")} · {b.source.toUpperCase()}</div>
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {summary && <span>{summary.imported} imported · {summary.skipped} skipped</span>}
                    </div>
                    <Badge variant={b.status === "success" ? "success" : b.status === "failed" ? "destructive" : "muted"}>
                      {b.status}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
