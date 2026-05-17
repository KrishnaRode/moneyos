"use client";
import { Toaster as Sonner } from "sonner";

export function Toaster() {
  return (
    <Sonner
      theme="dark"
      position="bottom-right"
      toastOptions={{
        style: {
          background: "hsl(240 12% 9%)",
          color: "hsl(220 14% 96%)",
          border: "1px solid hsl(240 8% 16%)",
          backdropFilter: "blur(16px)",
        },
        className: "rounded-xl",
      }}
    />
  );
}

export { toast } from "sonner";
