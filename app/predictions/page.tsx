"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { ForecastChart, NetWorthChart } from "@/components/charts";
import { Sparkles, AlertTriangle, TrendingUp, PiggyBank, Calendar, Clock } from "lucide-react";
import { formatMoney, formatPercent } from "@/lib/utils";

export default function PredictionsPage() {
  const [data, setData] = useState<any>(null);
  useEffect(() => {
    fetch("/api/snapshot").then((r) => r.json()).then(setData);
  }, []);

  if (!data) return <div className="grid grid-cols-2 gap-4">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-32 skeleton" />)}</div>;

  const c = data.profile?.currency || "INR";
  const m = data.metrics;

  // Debt payoff calculations
  function payoffMonths(l: any) {
    if (!l.emiAmount || l.emiAmount <= 0) return Infinity;
    const r = (l.interestRate || 0) / 12 / 100;
    let bal = l.outstanding;
    let months = 0;
    while (bal > 0 && months < 600) {
      const interest = bal * r;
      const principal = l.emiAmount - interest;
      if (principal <= 0) return Infinity;
      bal -= principal;
      months++;
    }
    return months;
  }

  const payoffs = (data.liabilities as any[])
    .filter((l) => l.outstanding > 0)
    .map((l) => ({
      name: l.name,
      months: payoffMonths(l),
      outstanding: l.outstanding,
      emi: l.emiAmount || 0,
      rate: l.interestRate || 0,
    }));

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-br from-indigo-500/[0.06] to-transparent">
        <CardContent className="p-5">
          <div className="flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-indigo-300 mt-0.5" />
            <div>
              <div className="font-medium">Deterministic forecasts</div>
              <div className="text-sm text-muted-foreground mt-1">
                These predictions are computed by code (linear regression, amortization formulas, projected balances).
                The AI Coach only explains what these numbers mean — it never invents them.
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Next month expense"
          value={formatMoney(data.expenseForecast.nextMonth, c)}
          icon={TrendingUp}
          accent={data.expenseForecast.trend === "rising" ? "negative" : data.expenseForecast.trend === "falling" ? "positive" : "default"}
          hint={`${data.expenseForecast.trend} (${data.expenseForecast.trendPercent.toFixed(1)}%)`}
          index={0}
        />
        <StatCard
          label="Projected savings (next month)"
          value={formatMoney(data.savingsForecast.nextMonth, c)}
          icon={PiggyBank}
          accent={data.savingsForecast.nextMonth >= 0 ? "positive" : "negative"}
          index={1}
        />
        <StatCard
          label="12-month savings projection"
          value={formatMoney(data.savingsForecast.projection12m, c, { compact: true })}
          icon={PiggyBank}
          accent={data.savingsForecast.projection12m >= 0 ? "positive" : "negative"}
          index={2}
        />
        <StatCard
          label="Emergency runway"
          value={`${m.emergencyFundMonths.toFixed(1)} mo`}
          icon={Clock}
          accent={m.emergencyFundMonths >= 3 ? "positive" : "negative"}
          index={3}
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Expense forecast</CardTitle>
            <CardDescription>Linear regression over last 6 months · {data.expenseForecast.method}</CardDescription>
          </CardHeader>
          <CardContent>
            <ForecastChart data={data.expenseForecast.series} currency={c} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-amber-400" /> Cash shortage risk</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge
              variant={data.cashRisk.risk === "high" ? "destructive" : data.cashRisk.risk === "medium" ? "warning" : "success"}
              className="mb-3"
            >
              {data.cashRisk.risk.toUpperCase()} RISK
            </Badge>
            <div className="text-sm leading-relaxed">{data.cashRisk.detail}</div>
            <div className="mt-4 text-xs text-muted-foreground">
              Computed from liquid assets + projected income - projected expenses - upcoming unpaid bills.
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Net worth projection</CardTitle>
            <CardDescription>24 months · assumes current savings continue, 0.6% monthly investment growth</CardDescription>
          </CardHeader>
          <CardContent>
            <NetWorthChart data={data.netWorthProjection.series} currency={c} />
            <div className="mt-3 text-sm">
              <span className="text-muted-foreground">In 24 months:</span>{" "}
              <strong className="num">{formatMoney(data.netWorthProjection.endValue, c)}</strong>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Debt payoff timeline</CardTitle>
            <CardDescription>If you keep paying current EMIs</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {payoffs.length === 0 ? (
                <div className="text-sm text-muted-foreground">No active debts.</div>
              ) : (
                payoffs.map((p) => (
                  <div key={p.name} className="rounded-lg border border-border bg-background/40 p-3">
                    <div className="flex items-center justify-between">
                      <div className="font-medium">{p.name}</div>
                      <Badge variant="muted">{p.rate}% APR</Badge>
                    </div>
                    <div className="mt-1.5 text-sm text-muted-foreground flex items-center gap-3">
                      <span><Calendar className="inline h-3 w-3 mr-1" />
                        {p.months === Infinity ? "Never (EMI too low)" : `${Math.floor(p.months / 12)}y ${p.months % 12}mo`}
                      </span>
                      <span>EMI {formatMoney(p.emi, c)}/mo</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Recurring leakage projection</CardTitle>
            <CardDescription>If subscriptions continue at current pace</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Next 12 months</span>
                <span className="font-semibold num">{formatMoney(data.leakageProjection, c)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Next 5 years</span>
                <span className="font-semibold num">{formatMoney(data.leakageProjection * 5, c)}</span>
              </div>
              <div className="text-xs text-muted-foreground border-t border-border pt-2 mt-2">
                A small audit now compounds dramatically over 5 years.
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>EMI burden forecast</CardTitle>
            <CardDescription>Total monthly EMI</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold num">{formatMoney(data.liabilities.reduce((s: number, l: any) => s + (l.emiAmount || 0), 0), c)}</div>
            <div className="text-sm text-muted-foreground mt-1">
              {formatPercent(m.debtToIncome)} of monthly income
            </div>
            <div className="mt-4 text-xs text-muted-foreground">
              Closing the highest-rate debt first reduces total interest paid over time.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
