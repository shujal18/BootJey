import { cn } from "../lib/format";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      role="img"
      aria-label="Universal USB Boot Creator logo"
      className={cn("h-8 w-8", className)}
    >
      <defs>
        <linearGradient id="bootjey-mark" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3B82F6" />
          <stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#bootjey-mark)" />
      <g stroke="#fff" strokeWidth="1.9" strokeLinecap="round" fill="none">
        <path d="M16 26V7" />
        <path d="M16 16.5 11.5 13M16 16.5 20.5 13" />
        <path d="M16 7l-2.4 2.6M16 7l2.4 2.6" />
      </g>
      <circle cx="16" cy="26.4" r="1.9" fill="#fff" />
      <rect x="9.6" y="10.4" width="3.8" height="3.8" rx="1" fill="#fff" />
      <circle cx="20.6" cy="12.2" r="2.1" fill="#fff" />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className={cn("flex flex-col leading-none", compact && "sr-only")}>
        <span className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-white">
          Universal USB
        </span>
        <span className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
          Boot Creator
        </span>
      </span>
    </span>
  );
}
