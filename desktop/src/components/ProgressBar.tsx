import { cn } from "../lib/format";

export function ProgressBar({
  percent,
  tone = "brand",
  className,
}: {
  percent: number;
  tone?: "brand" | "danger" | "success";
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const bar = {
    brand: "bg-gradient-to-r from-brand-500 to-brand-400",
    danger: "bg-red-500",
    success: "bg-emerald-500",
  }[tone];
  return (
    <div
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10",
        className,
      )}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-300", bar)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
