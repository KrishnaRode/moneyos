"use client";

import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ResponsiveContainer,
  RadialBarChart,
  RadialBar,
} from "recharts";
import { formatMoney } from "@/lib/utils";

export const CHART_COLORS = [
  "hsl(244 80% 67%)",
  "hsl(152 70% 45%)",
  "hsl(38 95% 55%)",
  "hsl(330 80% 60%)",
  "hsl(190 80% 55%)",
  "hsl(270 75% 65%)",
  "hsl(50 90% 60%)",
  "hsl(0 75% 60%)",
];

function TooltipBox({ active, payload, label, currency }: any) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-border bg-popover/95 backdrop-blur-xl px-3 py-2 shadow-2xl">
      {label && <div className="text-xs font-medium text-foreground mb-1">{label}</div>}
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center justify-between gap-3 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
            <span className="text-muted-foreground">{p.name}</span>
          </span>
          <span className="font-medium num">{typeof p.value === "number" ? formatMoney(p.value, currency || "INR") : p.value}</span>
        </div>
      ))}
    </div>
  );
}

export function CashflowChart({ data, currency = "INR" }: { data: any[]; currency?: string }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="cf-inc" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(152 70% 45%)" stopOpacity={0.6} />
            <stop offset="100%" stopColor="hsl(152 70% 45%)" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="cf-exp" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(0 75% 60%)" stopOpacity={0.55} />
            <stop offset="100%" stopColor="hsl(0 75% 60%)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="hsl(240 8% 16%)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" stroke="hsl(220 8% 60%)" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis stroke="hsl(220 8% 60%)" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => formatMoney(v, currency, { compact: true })} />
        <Tooltip content={<TooltipBox currency={currency} />} />
        <Area type="monotone" name="Income" dataKey="income" stroke="hsl(152 70% 45%)" fill="url(#cf-inc)" strokeWidth={2} />
        <Area type="monotone" name="Expense" dataKey="expense" stroke="hsl(0 75% 60%)" fill="url(#cf-exp)" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function SavingsRateChart({ data }: { data: any[] }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="hsl(240 8% 16%)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" stroke="hsl(220 8% 60%)" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis stroke="hsl(220 8% 60%)" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v.toFixed(0)}%`} />
        <Tooltip content={<TooltipBox />} formatter={(v: any) => `${Number(v).toFixed(1)}%`} />
        <Line type="monotone" name="Savings rate" dataKey="savingsRate" stroke="hsl(244 80% 67%)" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function CategoryPieChart({ data, currency = "INR" }: { data: { category: string; total: number }[]; currency?: string }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie data={data} dataKey="total" nameKey="category" cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={2}>
          {data.map((_, i) => (
            <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip content={<TooltipBox currency={currency} />} />
        <Legend wrapperStyle={{ fontSize: 11, color: "hsl(220 8% 60%)" }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function CategoryBarChart({ data, currency = "INR" }: { data: { category: string; total: number }[]; currency?: string }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(260, data.length * 32)}>
      <BarChart data={data} layout="vertical" margin={{ top: 5, right: 16, left: 80, bottom: 0 }}>
        <CartesianGrid stroke="hsl(240 8% 16%)" strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" stroke="hsl(220 8% 60%)" tick={{ fontSize: 11 }} tickFormatter={(v) => formatMoney(v, currency, { compact: true })} tickLine={false} axisLine={false} />
        <YAxis dataKey="category" type="category" stroke="hsl(220 8% 60%)" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={80} />
        <Tooltip content={<TooltipBox currency={currency} />} />
        <Bar dataKey="total" radius={[0, 6, 6, 0]} fill="hsl(244 80% 67%)" />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ForecastChart({ data, currency = "INR" }: { data: any[]; currency?: string }) {
  return (
    <ResponsiveContainer width="100%" height={250}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="fc-h" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(244 80% 67%)" stopOpacity={0.5} />
            <stop offset="100%" stopColor="hsl(244 80% 67%)" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="fc-f" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(38 95% 55%)" stopOpacity={0.5} />
            <stop offset="100%" stopColor="hsl(38 95% 55%)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="hsl(240 8% 16%)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" stroke="hsl(220 8% 60%)" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis stroke="hsl(220 8% 60%)" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => formatMoney(v, currency, { compact: true })} />
        <Tooltip content={<TooltipBox currency={currency} />} />
        <Area
          type="monotone"
          name="Actual"
          dataKey={(p: any) => (p.type === "history" ? p.projected : null)}
          stroke="hsl(244 80% 67%)"
          fill="url(#fc-h)"
          strokeWidth={2}
          connectNulls
        />
        <Area
          type="monotone"
          name="Forecast"
          dataKey={(p: any) => (p.type === "forecast" ? p.projected : null)}
          stroke="hsl(38 95% 55%)"
          fill="url(#fc-f)"
          strokeWidth={2}
          strokeDasharray="6 4"
          connectNulls
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function NetWorthChart({ data, currency = "INR" }: { data: { month: string; netWorth: number }[]; currency?: string }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="nw" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(190 80% 55%)" stopOpacity={0.5} />
            <stop offset="100%" stopColor="hsl(190 80% 55%)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="hsl(240 8% 16%)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" stroke="hsl(220 8% 60%)" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis stroke="hsl(220 8% 60%)" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => formatMoney(v, currency, { compact: true })} />
        <Tooltip content={<TooltipBox currency={currency} />} />
        <Area type="monotone" name="Net Worth" dataKey="netWorth" stroke="hsl(190 80% 55%)" fill="url(#nw)" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function HealthRing({ score, size = 140 }: { score: number; size?: number }) {
  const data = [{ name: "score", value: score, fill: "url(#hg)" }];
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart innerRadius="75%" outerRadius="100%" data={data} startAngle={90} endAngle={-270}>
          <defs>
            <linearGradient id="hg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="60%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#6366f1" />
            </linearGradient>
          </defs>
          <RadialBar background={{ fill: "hsl(240 8% 14%)" }} dataKey="value" cornerRadius={20} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center">
          <div className="text-3xl font-semibold tracking-tight num">{score}</div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">of 100</div>
        </div>
      </div>
    </div>
  );
}

export function HeatmapGrid({ data }: { data: { date: string; total: number }[] }) {
  if (data.length === 0) return null;
  const max = Math.max(...data.map((d) => d.total), 1);
  const byDate = new Map(data.map((d) => [d.date, d.total]));
  const days: { date: string; total: number }[] = [];
  const today = new Date();
  for (let i = 89; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split("T")[0];
    days.push({ date: key, total: byDate.get(key) || 0 });
  }
  return (
    <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] gap-1">
      {days.map((d) => {
        const intensity = d.total / max;
        const bg = d.total === 0 ? "hsl(240 8% 12%)" : `hsla(244, 80%, 67%, ${0.15 + intensity * 0.85})`;
        return (
          <div
            key={d.date}
            className="aspect-square rounded-[3px] border border-white/[0.04]"
            style={{ background: bg }}
            title={`${d.date}: ${d.total.toFixed(0)}`}
          />
        );
      })}
    </div>
  );
}
