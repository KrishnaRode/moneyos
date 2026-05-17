"use client";

import { motion } from "framer-motion";
import { Check, X, Shield, ShieldAlert, ShieldCheck } from "lucide-react";
import { checkPassword, PASSWORD_RULES_DESC } from "@/lib/password-strength";
import { cn } from "@/lib/utils";

interface Props {
  password: string;
  name?: string;
  className?: string;
  showRules?: boolean;
  compact?: boolean;
}

const BAND_COLORS: Record<string, string> = {
  "very-weak": "from-rose-500 to-rose-600",
  weak: "from-rose-500 to-amber-500",
  fair: "from-amber-500 to-amber-400",
  strong: "from-emerald-500 to-emerald-400",
  "very-strong": "from-emerald-500 to-cyan-400",
};

const BAND_LABEL: Record<string, string> = {
  "very-weak": "Very weak",
  weak: "Weak",
  fair: "Fair",
  strong: "Strong",
  "very-strong": "Very strong",
};

export function PasswordStrength({ password, name, className, showRules = true, compact = false }: Props) {
  const result = checkPassword(password, { name });
  const Icon = result.score >= 65 ? ShieldCheck : result.score >= 45 ? Shield : ShieldAlert;

  if (!password) {
    return (
      <div className={cn("space-y-2", className)}>
        <div className="h-1.5 rounded-full bg-secondary/60 overflow-hidden" />
        <div className="text-xs text-muted-foreground">Enter a password to see strength</div>
        {showRules && !compact && (
          <ul className="text-xs text-muted-foreground space-y-1 mt-2">
            {PASSWORD_RULES_DESC.map((r) => (
              <li key={r} className="flex items-center gap-1.5">
                <span className="h-1 w-1 rounded-full bg-muted-foreground/40" />
                {r}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className={cn("space-y-2", className)}>
      <div className="h-1.5 rounded-full bg-secondary/60 overflow-hidden">
        <motion.div
          className={cn("h-full rounded-full bg-gradient-to-r", BAND_COLORS[result.band])}
          initial={false}
          animate={{ width: `${result.score}%` }}
          transition={{ duration: 0.2 }}
        />
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <Icon className={cn(
            "h-3.5 w-3.5",
            result.score >= 65 ? "text-emerald-400" : result.score >= 45 ? "text-amber-400" : "text-rose-400"
          )} />
          {BAND_LABEL[result.band]}
        </span>
        <span className="text-muted-foreground num">
          {result.bits.toFixed(0)} bits entropy
        </span>
      </div>

      {result.errors.length > 0 && (
        <div className="text-xs text-rose-300 space-y-0.5">
          {result.errors.map((e) => (
            <div key={e} className="flex items-start gap-1.5">
              <X className="h-3 w-3 mt-0.5 shrink-0" /> {e}
            </div>
          ))}
        </div>
      )}

      {showRules && (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs mt-2">
          <Rule ok={result.rules.minLength} label="12+ characters" />
          <Rule ok={result.rules.classesOk} label="3+ character classes" />
          <Rule ok={result.rules.notCommon} label="Not a leaked password" />
          <Rule ok={result.rules.notKeyboardRun && result.rules.notRepeated} label="No keyboard/repeat patterns" />
          {!compact && <Rule ok={result.rules.notUserish} label="Doesn't include your name" />}
          {!compact && <Rule ok={result.score >= 45} label="Reasonable strength" />}
        </div>
      )}

      {result.hints.length > 0 && result.errors.length === 0 && result.score < 85 && !compact && (
        <div className="text-xs text-muted-foreground mt-1">
          Tip: {result.hints[0]}
        </div>
      )}
    </div>
  );
}

function Rule({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className={cn("flex items-center gap-1.5", ok ? "text-emerald-400" : "text-muted-foreground")}>
      {ok ? <Check className="h-3 w-3" /> : <span className="h-1 w-1 rounded-full bg-muted-foreground/40 ml-1" />}
      {label}
    </div>
  );
}
