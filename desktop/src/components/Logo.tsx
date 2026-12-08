import { Usb } from "lucide-react";
import { cn } from "../lib/format";

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 shadow-[0_8px_18px_-8px_rgba(37,99,235,.9)]">
        <Usb className="h-5 w-5 text-white" strokeWidth={2.2} />
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block text-[13px] font-bold tracking-tight text-white">Universal USB</span>
          <span className="block text-[10px] font-semibold tracking-[0.18em] text-slate-400">
            BOOT CREATOR
          </span>
        </span>
      )}
    </div>
  );
}
