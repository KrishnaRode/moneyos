"use client";

import { useState, ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface MoreDetailsProps {
  children: ReactNode;
  label?: string;
  collapsedLabel?: string;
  defaultOpen?: boolean;
  className?: string;
}

// Progressive-disclosure wrapper. Keeps power-user fields available without
// cluttering the default view. Same shape across all forms in the app.
export function MoreDetails({
  children,
  label = "More details",
  collapsedLabel,
  defaultOpen = false,
  className,
}: MoreDetailsProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={cn("border-t border-border/60 pt-3", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
        {open ? label : collapsedLabel || label}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="pt-4 space-y-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
