import type { LucideIcon } from "lucide-react";
import { cn } from "../lib/format";

export function FeatureCard({
  icon: Icon,
  title,
  description,
  tag,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  tag?: string;
  className?: string;
}) {
  return (
    <div className={cn("card card-hover group p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white dark:border-brand-500/20 dark:bg-brand-500/10 dark:text-brand-300 dark:group-hover:bg-brand-500 dark:group-hover:text-white">
          <Icon className="h-5 w-5" />
        </span>
        {tag && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:bg-white/5 dark:text-slate-400">
            {tag}
          </span>
        )}
      </div>
      <h3 className="mt-4 text-[15px] font-semibold">{title}</h3>
      <p className="mt-1.5 text-[13px] leading-6 text-slate-600 dark:text-slate-400">
        {description}
      </p>
    </div>
  );
}
