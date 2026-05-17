"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  CalendarRange,
  Upload,
  Wallet,
  Coins,
  TrendingDown,
  TrendingUp,
  Repeat,
  Bot,
  BarChart3,
  Sparkles,
  FileText,
  Settings,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV: { href: string; label: string; icon: any; group: string }[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, group: "overview" },
  { href: "/register", label: "Daily Register", icon: CalendarRange, group: "overview" },
  { href: "/imports", label: "Imports", icon: Upload, group: "overview" },
  { href: "/accounts", label: "Accounts", icon: Wallet, group: "money" },
  { href: "/assets", label: "Assets", icon: Coins, group: "money" },
  { href: "/liabilities", label: "Liabilities", icon: TrendingDown, group: "money" },
  { href: "/investments", label: "Investments", icon: TrendingUp, group: "money" },
  { href: "/subscriptions", label: "Subs & Bills", icon: Repeat, group: "money" },
  { href: "/coach", label: "AI Coach", icon: Bot, group: "intel" },
  { href: "/analytics", label: "Analytics", icon: BarChart3, group: "intel" },
  { href: "/predictions", label: "Predictions", icon: Sparkles, group: "intel" },
  { href: "/reports", label: "Reports", icon: FileText, group: "intel" },
  { href: "/settings", label: "Settings", icon: Settings, group: "system" },
];

export function Sidebar() {
  const pathname = usePathname();

  const groups: { key: string; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "money", label: "Money" },
    { key: "intel", label: "Intelligence" },
    { key: "system", label: "System" },
  ];

  return (
    <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-border bg-card/40 backdrop-blur-xl">
      <Link href="/" className="px-6 py-5 flex items-center gap-2.5 group">
        <div className="relative">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-cyan-400 ring-glow" />
          <Shield className="absolute inset-0 m-auto h-4 w-4 text-white" />
        </div>
        <div>
          <div className="font-semibold tracking-tight">MoneyOS</div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Local</div>
        </div>
      </Link>

      <nav className="flex-1 px-3 pb-6 space-y-6">
        {groups.map((g) => (
          <div key={g.key}>
            <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/60">
              {g.label}
            </div>
            <div className="space-y-1">
              {NAV.filter((n) => n.group === g.key).map((item) => {
                const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all",
                      active
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="active-nav"
                        className="absolute inset-0 rounded-lg bg-gradient-to-r from-indigo-500/15 to-fuchsia-500/10 border border-white/10"
                        transition={{ type: "spring", stiffness: 400, damping: 38 }}
                      />
                    )}
                    <Icon className={cn("relative h-4 w-4", active && "text-primary")} />
                    <span className="relative">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="px-4 py-4 mx-3 mb-4 rounded-xl border border-border bg-gradient-to-br from-emerald-500/[0.06] to-indigo-500/[0.04]">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <Shield className="h-3.5 w-3.5 text-emerald-400" />
          <span>Private & Local</span>
        </div>
        <div className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
          Your data never leaves this device. No cloud login. No analytics.
        </div>
      </div>
    </aside>
  );
}
