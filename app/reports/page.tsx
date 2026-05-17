"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  FileText,
  Download,
  FileSpreadsheet,
  FileType,
  Sparkles,
  Calendar,
  CalendarRange,
  Receipt,
  Coins,
  TrendingDown,
  TrendingUp,
  Repeat,
  Activity,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast";

const REPORTS = [
  { id: "monthly", title: "Monthly Finance Report", icon: Calendar, desc: "Income, expenses, top categories, all transactions of this month.", supportsNarrative: true },
  { id: "yearly", title: "Yearly Finance Report", icon: CalendarRange, desc: "Year-over-year totals, monthly breakdown, category trends." },
  { id: "transactions", title: "Transaction Report", icon: Receipt, desc: "Every transaction in the database." },
  { id: "assets", title: "Asset Report", icon: Coins, desc: "All assets with allocation percentages." },
  { id: "liabilities", title: "Liability Report", icon: TrendingDown, desc: "Outstanding debts, EMIs, rates, lenders." },
  { id: "investments", title: "Investment Report", icon: TrendingUp, desc: "Portfolio with gains and losses." },
  { id: "subscriptions", title: "Subscription Leakage Report", icon: Repeat, desc: "Cost projection of all active subscriptions." },
  { id: "health", title: "Financial Health Report", icon: Activity, desc: "Score breakdown with contributing factors." },
];

export default function ReportsPage() {
  const [previewing, setPreviewing] = useState<string | null>(null);

  function exportReport(name: string, format: "html" | "csv" | "xlsx", narrative = false) {
    const url = `/api/reports/export?name=${name}&format=${format}${narrative ? "&narrative=1" : ""}`;
    if (format === "html") {
      window.open(url, "_blank");
    } else {
      const a = document.createElement("a");
      a.href = url;
      a.download = "";
      a.click();
    }
    toast.success(`Exporting ${format.toUpperCase()}...`);
  }

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-br from-indigo-500/[0.06] to-transparent">
        <CardContent className="p-5">
          <div className="flex items-start gap-3">
            <FileText className="h-5 w-5 text-indigo-300 mt-0.5" />
            <div>
              <div className="font-medium">All reports run locally</div>
              <div className="text-sm text-muted-foreground mt-1">
                Reports are generated on this laptop from your local SQLite database. HTML exports are printable.
                XLSX has multi-sheet layouts. Optional AI narrative summaries use Ollama or the built-in mock AI.
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {REPORTS.map((r, i) => (
          <motion.div
            key={r.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.04 }}
          >
            <Card className="h-full flex flex-col">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-indigo-500/30 to-fuchsia-500/10 border border-white/10 flex items-center justify-center">
                    <r.icon className="h-4 w-4 text-indigo-300" />
                  </div>
                  {r.supportsNarrative && <Badge variant="muted" className="gap-1"><Sparkles className="h-3 w-3" /> AI narrative</Badge>}
                </div>
                <CardTitle className="mt-3 text-base">{r.title}</CardTitle>
                <CardDescription>{r.desc}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto pt-0">
                <div className="grid grid-cols-3 gap-2">
                  <Button variant="outline" size="sm" onClick={() => exportReport(r.id, "html", !!r.supportsNarrative)}>
                    <FileText className="h-3 w-3" /> HTML
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => exportReport(r.id, "xlsx")}>
                    <FileSpreadsheet className="h-3 w-3" /> XLSX
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => exportReport(r.id, "csv")}>
                    <FileType className="h-3 w-3" /> CSV
                  </Button>
                </div>
                {r.supportsNarrative && (
                  <Button variant="gradient" size="sm" className="w-full mt-2" onClick={() => exportReport(r.id, "html", true)}>
                    <Sparkles className="h-3 w-3" /> Generate with AI narrative
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tips</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <div>· HTML reports look great in dark mode and print cleanly to PDF (Cmd/Ctrl + P).</div>
          <div>· XLSX exports include one sheet per section for easy filtering in Excel/Numbers.</div>
          <div>· The AI narrative is opt-in and respects your AI mode (Ollama or Mock).</div>
        </CardContent>
      </Card>
    </div>
  );
}
