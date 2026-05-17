"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  CashflowChart,
  SavingsRateChart,
  CategoryPieChart,
  CategoryBarChart,
  HeatmapGrid,
  NetWorthChart,
} from "@/components/charts";
import { StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { formatMoney, formatPercent } from "@/lib/utils";
import { Activity, TrendingUp, TrendingDown, AlertTriangle, BarChart3, Flame } from "lucide-react";

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null);
  useEffect(() => {
    fetch("/api/snapshot").then((r) => r.json()).then(setData);
  }, []);

  if (!data) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-48 skeleton" />)}
      </div>
    );
  }

  const c = data.profile?.currency || "INR";
  const m = data.metrics;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Avg monthly expense" value={formatMoney(m.avgMonthlyExpense3m, c)} icon={Flame} index={0} hint="last 3 months" />
        <StatCard label="Avg monthly income" value={formatMoney(m.avgMonthlyIncome3m, c)} icon={TrendingUp} accent="positive" index={1} hint="last 3 months" />
        <StatCard label="Savings rate" value={formatPercent(m.savingsRate)} icon={Activity} accent={m.savingsRate >= 20 ? "positive" : "warning"} index={2} />
        <StatCard label="Recurring monthly" value={formatMoney(m.recurringMonthly, c)} icon={BarChart3} accent="warning" index={3} hint="subs & bills" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Income vs Expense</CardTitle>
            <CardDescription>Monthly cashflow trend · 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            <CashflowChart data={data.monthlySeries} currency={c} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Savings rate trend</CardTitle>
            <CardDescription>% of income saved each month</CardDescription>
          </CardHeader>
          <CardContent>
            <SavingsRateChart data={data.monthlySeries} />
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Category breakdown</CardTitle>
            <CardDescription>Where money goes</CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryPieChart data={data.topExpenseCategories} currency={c} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Top categories</CardTitle>
            <CardDescription>Sorted by total spent</CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryBarChart data={data.topExpenseCategories} currency={c} />
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Top merchants</CardTitle>
            <CardDescription>Where you spend most often</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.topMerchants.map((m: any, i: number) => (
                <div key={m.merchant} className="flex items-center justify-between rounded-lg border border-border bg-background/40 px-3 py-2">
                  <div className="flex items-center gap-3">
                    <div className="h-7 w-7 rounded-md bg-indigo-500/15 text-indigo-300 flex items-center justify-center text-xs font-semibold">{i + 1}</div>
                    <div>
                      <div className="text-sm font-medium">{m.merchant}</div>
                      <div className="text-xs text-muted-foreground">{m.count} transactions</div>
                    </div>
                  </div>
                  <div className="text-sm font-semibold num">{formatMoney(m.total, c)}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Expense heatmap</CardTitle>
            <CardDescription>Last 90 days · darker = bigger spend day</CardDescription>
          </CardHeader>
          <CardContent>
            <HeatmapGrid data={data.heatmap} />
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Fixed vs Variable</CardTitle>
            <CardDescription>This month</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Fixed (rent, EMI, subs, utilities)</span>
                  <span className="font-medium num">{formatMoney(data.fixedVsVariable.fixed, c)}</span>
                </div>
                <div className="h-2 rounded-full bg-secondary overflow-hidden">
                  <div className="h-full bg-rose-500" style={{ width: `${(data.fixedVsVariable.fixed / (data.fixedVsVariable.fixed + data.fixedVsVariable.variable || 1)) * 100}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Variable (food, shopping, travel)</span>
                  <span className="font-medium num">{formatMoney(data.fixedVsVariable.variable, c)}</span>
                </div>
                <div className="h-2 rounded-full bg-secondary overflow-hidden">
                  <div className="h-full bg-amber-500" style={{ width: `${(data.fixedVsVariable.variable / (data.fixedVsVariable.fixed + data.fixedVsVariable.variable || 1)) * 100}%` }} />
                </div>
              </div>
              <div className="text-xs text-muted-foreground border-t border-border pt-3">
                Fixed expenses are predictable. Variable spend is where most savings opportunities live.
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Net worth projection</CardTitle>
            <CardDescription>Next 24 months (assumes current savings rate + 0.6% monthly growth)</CardDescription>
          </CardHeader>
          <CardContent>
            <NetWorthChart data={data.netWorthProjection.series} currency={c} />
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Budget vs Actual</CardTitle>
            <CardDescription>This month</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.budgets.length === 0 && <div className="text-sm text-muted-foreground">No budgets set.</div>}
              {data.budgets.map((b: any) => (
                <div key={b.category}>
                  <div className="flex justify-between text-sm mb-1">
                    <span>{b.category}</span>
                    <span className="num">{formatMoney(b.spent, c)} / {formatMoney(b.budget, c)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-secondary overflow-hidden">
                    <div
                      className={`h-full ${b.status === "over" ? "bg-rose-500" : b.status === "warning" ? "bg-amber-500" : "bg-emerald-500"}`}
                      style={{ width: `${Math.min(100, b.percent)}%` }}
                    />
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {b.percent.toFixed(0)}% used · {b.status === "over" ? "over budget" : b.status === "warning" ? "approaching limit" : "on track"}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top 10 expenses (this period)</CardTitle>
            <CardDescription>Largest individual transactions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-1.5">
              {(data.recentTransactions as any[])
                .filter((t) => t.type === "expense")
                .sort((a: any, b: any) => b.amount - a.amount)
                .slice(0, 10)
                .map((t: any, i: number) => (
                  <div key={t.id} className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-secondary/30">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs text-muted-foreground w-5">{i + 1}.</span>
                      <span className="text-sm truncate">{t.merchant || t.notes || t.category}</span>
                      <Badge variant="muted" className="text-[10px]">{t.category}</Badge>
                    </div>
                    <span className="text-sm font-semibold num text-rose-300">-{formatMoney(t.amount, c)}</span>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
