"use client";

import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string;
  icon?: LucideIcon;
  trend?: { value: number; suffix?: string };
  hint?: string;
  accent?: "default" | "positive" | "negative" | "warning" | "info";
  index?: number;
}

const ACCENT: Record<NonNullable<StatCardProps["accent"]>, string> = {
  default: "from-slate-500/10 to-transparent",
  positive: "from-emerald-500/15 to-emerald-500/0",
  negative: "from-rose-500/15 to-rose-500/0",
  warning: "from-amber-500/15 to-amber-500/0",
  info: "from-indigo-500/15 to-indigo-500/0",
};

const ICON_TINT: Record<NonNullable<StatCardProps["accent"]>, string> = {
  default: "text-muted-foreground",
  positive: "text-emerald-400",
  negative: "text-rose-400",
  warning: "text-amber-400",
  info: "text-indigo-400",
};

export function StatCard({ label, value, icon: Icon, trend, hint, accent = "default", index = 0 }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.04 }}
      className="relative overflow-hidden premium-card p-5"
    >
      <div className={cn("absolute inset-0 bg-gradient-to-br opacity-60", ACCENT[accent])} />
      <div className="relative flex items-start justify-between">
        <div className="text-xs uppercase tracking-[0.12em] text-muted-foreground/80">{label}</div>
        {Icon && <Icon className={cn("h-4 w-4", ICON_TINT[accent])} />}
      </div>
      <div className="relative mt-3 stat-value">{value}</div>
      {(trend || hint) && (
        <div className="relative mt-1.5 flex items-center gap-2 text-xs">
          {trend && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 font-medium",
                trend.value >= 0 ? "text-emerald-400" : "text-rose-400"
              )}
            >
              {trend.value >= 0 ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {Math.abs(trend.value).toFixed(1)}
              {trend.suffix || "%"}
            </span>
          )}
          {hint && <span className="text-muted-foreground">{hint}</span>}
        </div>
      )}
    </motion.div>
  );
}
