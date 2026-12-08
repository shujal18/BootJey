import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { site } from "../lib/site";
import { cn } from "../lib/format";

export const docsNav = [
  { slug: "", label: "Overview" },
  { slug: "installation", label: "Installation" },
  { slug: "usage", label: "Usage guide" },
  { slug: "mbr-vs-gpt", label: "MBR vs GPT" },
  { slug: "troubleshooting", label: "Troubleshooting" },
  { slug: "security", label: "Security model" },
  { slug: "development", label: "Development" },
  { slug: "architecture", label: "Architecture" },
] as const;

function DocsSidebar() {
  const location = useLocation();
  return (
    <nav aria-label="Documentation" className="space-y-1">
      {docsNav.map((item) => {
        const to = item.slug ? `/docs/${item.slug}` : "/docs";
        const active = location.pathname === to;
        return (
          <Link
            key={item.slug || "overview"}
            to={to}
            className={cn(
              "block rounded-lg px-3 py-2 text-sm font-medium transition",
              active
                ? "bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Mobile documentation navigation, rendered above the article. */
export function DocsMobileNav() {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
        aria-expanded={open}
      >
        Documentation menu
        {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
      </button>
      {open && (
        <div className="mt-2 rounded-xl border border-slate-200 bg-white p-2 dark:border-white/10 dark:bg-ink-800">
          <DocsSidebar />
        </div>
      )}
    </div>
  );
}

export function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-page grid gap-10 py-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:py-14">
      <aside className="hidden lg:block">
        <div className="sticky top-24">
          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Documentation
          </p>
          <DocsSidebar />
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-5 text-slate-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400">
            <p className="font-semibold text-slate-700 dark:text-slate-200">Found a doc bug?</p>
            <a
              href={site.issuesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block text-brand-600 hover:underline dark:text-brand-300"
            >
              Open an issue →
            </a>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <DocsMobileNav />
        <div className="mt-6 lg:mt-0">{children}</div>
      </div>
    </div>
  );
}
