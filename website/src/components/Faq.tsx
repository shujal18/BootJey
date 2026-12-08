import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

export function Faq({
  question,
  children,
}: {
  question: string;
  children: ReactNode;
}) {
  return (
    <details className="group card px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-slate-900 dark:text-white">
        {question}
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition group-open:rotate-180" />
      </summary>
      <div className="pt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">{children}</div>
    </details>
  );
}
