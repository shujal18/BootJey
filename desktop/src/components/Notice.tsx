import { AlertTriangle, CheckCircle2, Info, OctagonAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../lib/format";

export type NoticeTone = "info" | "success" | "warning" | "danger";

const styles: Record<NoticeTone, { box: string; icon: string; Icon: typeof Info }> = {
  info: {
    box: "border-brand-200 bg-brand-50 text-brand-900 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-100",
    icon: "text-brand-500 dark:text-brand-300",
    Icon: Info,
  },
  success: {
    box: "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-100",
    icon: "text-emerald-500 dark:text-emerald-300",
    Icon: CheckCircle2,
  },
  warning: {
    box: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100",
    icon: "text-amber-500 dark:text-amber-300",
    Icon: AlertTriangle,
  },
  danger: {
    box: "border-red-200 bg-red-50 text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-100",
    icon: "text-red-500 dark:text-red-300",
    Icon: OctagonAlert,
  },
};

export function Notice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: NoticeTone;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const { box, icon, Icon } = styles[tone];
  return (
    <div className={cn("flex gap-3 rounded-xl border p-3.5 text-sm leading-6", box, className)}>
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", icon)} />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <div className={cn(title && "mt-0.5", "min-w-0")}>{children}</div>
      </div>
    </div>
  );
}
