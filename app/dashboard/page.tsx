"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Activity,
  Flame,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Calendar,
  Banknote,
  ShieldAlert,
  Receipt,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { StatCard } from "@/components/stat-card";
import { CashflowChart, CategoryPieChart, ForecastChart, HealthRing, HeatmapGrid } from "@/components/charts";
import { formatMoney, formatDate, formatPercent } from "@/lib/utils";
import { EmptyState } from "@/components/empty-state";

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [insight, setInsight] = useState<string>("");
  const [insightLoading, setInsightLoading] = useState(true);

  useEffect(() => {
    fetch("/api/snapshot")
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
    fetch("/api/ai/insight")
      .then((r) => r.json())
      .then((d) => {
        setInsight(d.text || "");
        setInsightLoading(false);
      })
      .catch(() => setInsightLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 skeleton" />
          ))}
        </div>
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 h-72 skeleton" />
          <div className="h-72 skeleton" />
        </div>
      </div>
    );
  }

  const m = data.metrics;
  const c = data.profile?.currency || "INR";
  const noData = data.counts.transactions === 0;

  if (noData) {
    return (
      <EmptyState
        icon={Wallet}
        title="Welcome to your command center"
        description="Add a transaction, import a statement, or load demo data to see the dashboard come alive."
        action={
          <div className="flex flex-wrap gap-2 justify-center">
            <Link href="/register">
              <Button variant="gradient">Add transaction</Button>
            </Link>
            <Link href="/imports">
              <Button variant="outline">Import file</Button>
            </Link>
            <Button
              variant="outline"
              onClick={async () => {
                const r = await fetch("/api/data/seed-demo", { method: "POST" });
                if (r.ok) window.location.reload();
              }}
            >
              Load demo data
            </Button>
          </div>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Stat strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Net worth"
          value={formatMoney(m.netWorth, c)}
          icon={Wallet}
          accent="info"
          hint={`${data.counts.assets} assets · ${data.counts.liabilities} debts`}
          index={0}
        />
        <StatCard
          label="Monthly income"
          value={formatMoney(m.monthlyIncome, c)}
          icon={TrendingUp}
          accent="positive"
          hint="Current month"
          index={1}
        />
        <StatCard
          label="Monthly expense"
          value={formatMoney(m.monthlyExpense, c)}
          icon={TrendingDown}
          accent="negative"
          trend={{ value: data.expenseForecast.trendPercent || 0 }}
          index={2}
        />
        <StatCard
          label="Savings"
          value={formatMoney(m.monthlySavings, c)}
          icon={PiggyBank}
          accent={m.monthlySavings >= 0 ? "positive" : "negative"}
          hint={formatPercent(m.savingsRate) + " rate"}
          index={3}
        />
        <StatCard
          label="Total assets"
          value={formatMoney(m.totalAssets, c)}
          icon={TrendingUp}
          accent="info"
          index={4}
        />
        <StatCard
          label="Total liabilities"
          value={formatMoney(m.totalLiabilities, c)}
          icon={TrendingDown}
          accent="warning"
          hint={formatPercent(m.debtToIncome) + " DTI"}
          index={5}
        />
        <StatCard
          label="Burn rate"
          value={formatMoney(m.burnRate, c, { compact: true })}
          icon={Flame}
          accent="warning"
          hint="Monthly outflow"
          index={6}
        />
        <StatCard
          label="Emergency runway"
          value={`${m.emergencyFundMonths.toFixed(1)} mo`}
          icon={Activity}
          accent={m.emergencyFundMonths >= 3 ? "positive" : "negative"}
          hint={m.emergencyFundMonths >= 6 ? "Healthy" : m.emergencyFundMonths >= 3 ? "Thin" : "Critical"}
          index={7}
        />
      </div>

      {/* Row: Cashflow + Health */}
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Cashflow · Last 6 months</CardTitle>
              <CardDescription>Income vs expense over time</CardDescription>
            </div>
            <Link href="/analytics" className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
              Analytics <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            <CashflowChart data={data.monthlySeries} currency={c} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Financial Health</CardTitle>
            <CardDescription>
              <Badge variant={data.health.band === "excellent" || data.health.band === "good" ? "success" : data.health.band === "fair" ? "default" : "destructive"}>
                {data.health.band}
              </Badge>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center mb-4">
              <HealthRing score={data.health.score} />
            </div>
            <div className="space-y-2">
              {data.health.factors.slice(0, 4).map((f: any) => (
                <div key={f.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-muted-foreground">{f.label}</span>
                    <span>{f.contribution.toFixed(0)}/{f.weight}</span>
                  </div>
                  <Progress
                    value={(f.contribution / f.weight) * 100}
                    indicatorClassName="bg-gradient-to-r from-indigo-500 to-cyan-400"
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row: AI Insight + Forecast */}
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 bg-gradient-to-br from-indigo-500/[0.08] via-fuchsia-500/[0.04] to-transparent">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-300" /> AI Insight of the Day
            </CardTitle>
            <CardDescription>Tailored to your spending and goals</CardDescription>
          </CardHeader>
          <CardContent>
            {insightLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-4 skeleton" />
                ))}
              </div>
            ) : (
              <div className="text-sm whitespace-pre-wrap leading-relaxed text-foreground/90">{insight}</div>
            )}
            <div className="mt-4">
              <Link href="/coach">
                <Button variant="outline" size="sm">
                  Open AI Coach <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Next month forecast</CardTitle>
            <CardDescription>
              Expected expense: <span className="text-foreground font-medium">{formatMoney(data.expenseForecast.nextMonth, c)}</span>
              <span className={`ml-1 ${data.expenseForecast.trend === "rising" ? "text-rose-400" : data.expenseForecast.trend === "falling" ? "text-emerald-400" : "text-muted-foreground"}`}>
                ({data.expenseForecast.trend})
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ForecastChart data={data.expenseForecast.series} currency={c} />
          </CardContent>
        </Card>
      </div>

      {/* Row: Categories + Upcoming + Alerts */}
      <div className="grid lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Top expense categories</CardTitle>
            <CardDescription>Current pattern</CardDescription>
          </CardHeader>
          <CardContent>
            {data.topExpenseCategories.length === 0 ? (
              <div className="text-sm text-muted-foreground">No expenses logged yet.</div>
            ) : (
              <CategoryPieChart data={data.topExpenseCategories.slice(0, 6)} currency={c} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-amber-400" /> Upcoming bills & EMIs
            </CardTitle>
            <CardDescription>Next 14 days</CardDescription>
          </CardHeader>
          <CardContent>
            {(() => {
              const now = new Date();
              const cutoff = new Date();
              cutoff.setDate(cutoff.getDate() + 14);
              const list = (data.bills as any[])
                .filter((b) => !b.paid)
                .filter((b) => {
                  const d = new Date(b.dueDate);
                  return d >= now && d <= cutoff;
                })
                .slice(0, 6);
              if (list.length === 0)
                return <div className="text-sm text-muted-foreground">No bills due soon. 🎉</div>;
              return (
                <div className="space-y-2">
                  {list.map((b: any) => (
                    <div key={b.id} className="flex items-center justify-between rounded-lg border border-border bg-background/40 px-3 py-2">
                      <div>
                        <div className="text-sm font-medium">{b.name}</div>
                        <div className="text-xs text-muted-foreground">{formatDate(b.dueDate)}</div>
                      </div>
                      <div className="text-sm font-semibold num">{formatMoney(b.amount, c)}</div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-rose-400" /> Risk alerts
            </CardTitle>
            <CardDescription>Worth your attention</CardDescription>
          </CardHeader>
          <CardContent>
            {data.alerts.length === 0 ? (
              <div className="text-sm text-muted-foreground">No active risk flags.</div>
            ) : (
              <div className="space-y-2">
                {data.alerts.slice(0, 4).map((a: any) => (
                  <div key={a.id} className={`rounded-lg border p-3 ${a.severity === "high" ? "border-rose-500/30 bg-rose-500/[0.06]" : a.severity === "medium" ? "border-amber-500/30 bg-amber-500/[0.06]" : "border-border bg-background/40"}`}>
                    <div className="flex items-start gap-2">
                      <AlertTriangle className={`h-4 w-4 mt-0.5 shrink-0 ${a.severity === "high" ? "text-rose-400" : "text-amber-400"}`} />
                      <div>
                        <div className="text-sm font-medium">{a.title}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">{a.detail}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Row: Recent transactions + Heatmap */}
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2"><Receipt className="h-4 w-4" /> Recent transactions</CardTitle>
              <CardDescription>Last 12 entries</CardDescription>
            </div>
            <Link href="/register" className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
              Open register <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              {data.recentTransactions.map((t: any, i: number) => (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.25, delay: i * 0.02 }}
                  className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg hover:bg-secondary/30"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`h-9 w-9 rounded-lg border flex items-center justify-center text-xs font-medium ${t.type === "income" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : t.type === "expense" ? "border-rose-500/30 bg-rose-500/10 text-rose-300" : "border-indigo-500/30 bg-indigo-500/10 text-indigo-300"}`}>
                      {(t.merchant || t.category || "?").slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{t.merchant || t.notes || t.category}</div>
                      <div className="text-xs text-muted-foreground">
                        {t.category} · {formatDate(t.date)}
                      </div>
                    </div>
                  </div>
                  <div className={`text-sm font-semibold num ${t.type === "income" ? "text-emerald-300" : t.type === "expense" ? "text-rose-300" : "text-foreground"}`}>
                    {t.type === "expense" ? "-" : t.type === "income" ? "+" : ""}{formatMoney(t.amount, c)}
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Expense heatmap</CardTitle>
            <CardDescription>Last 90 days · darker = more spending</CardDescription>
          </CardHeader>
          <CardContent>
            <HeatmapGrid data={data.heatmap} />
            <div className="mt-4 flex items-center gap-3 text-xs text-muted-foreground">
              <span>Less</span>
              <div className="flex gap-1">
                {[0.2, 0.4, 0.6, 0.8, 1].map((a) => (
                  <div key={a} className="h-3 w-3 rounded-sm" style={{ background: `hsla(244, 80%, 67%, ${a})` }} />
                ))}
              </div>
              <span>More</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Suggested debt priority</CardTitle>
            <CardDescription>Avalanche method — highest rate first</CardDescription>
          </CardHeader>
          <CardContent>
            {data.repayPriority.length === 0 ? (
              <div className="text-sm text-muted-foreground">No outstanding debts.</div>
            ) : (
              <div className="space-y-2">
                {data.repayPriority.slice(0, 4).map((p: any) => (
                  <div key={p.name} className="flex items-center justify-between rounded-lg border border-border bg-background/40 px-3 py-2">
                    <div className="flex items-center gap-3">
                      <div className="h-7 w-7 rounded-md bg-rose-500/20 text-rose-300 flex items-center justify-center text-xs font-semibold">
                        {p.rank}
                      </div>
                      <div>
                        <div className="text-sm font-medium">{p.name}</div>
                        <div className="text-xs text-muted-foreground">{p.rate.toFixed(1)}% APR</div>
                      </div>
                    </div>
                    <div className="text-sm font-semibold num">{formatMoney(p.outstanding, c)}</div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Cash shortage risk</CardTitle>
            <CardDescription>3-month outlook</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Badge
                variant={data.cashRisk.risk === "high" ? "destructive" : data.cashRisk.risk === "medium" ? "warning" : "success"}
              >
                {data.cashRisk.risk.toUpperCase()}
              </Badge>
              <span className="text-sm text-foreground/90">{data.cashRisk.detail}</span>
            </div>
            <div className="mt-4">
              <Link href="/predictions">
                <Button variant="outline" size="sm">
                  See full predictions <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
