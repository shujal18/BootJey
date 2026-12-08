import { useState } from "react";
import { Menu, X, Github, ArrowUpRight } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { navLinks, site } from "../lib/site";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { cn } from "../lib/format";

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-slate-50/85 backdrop-blur-xl dark:border-white/[0.06] dark:bg-ink-900/80">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link
          to="/"
          className="rounded-lg focus-visible:ring-2"
          aria-label={`${site.name} home`}
        >
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              className={({ isActive }) =>
                cn(
                  "rounded-lg px-3.5 py-2 text-sm font-medium transition",
                  isActive
                    ? "bg-brand-50 text-brand-700 dark:bg-white/[0.07] dark:text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white",
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <a
            href={site.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-900 sm:flex dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:border-white/20 dark:hover:text-white"
          >
            <Github className="h-4 w-4" />
            GitHub
            <ArrowUpRight className="h-3 w-3 opacity-60" />
          </a>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 lg:hidden dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className="border-t border-slate-200 bg-slate-50 px-5 py-3 lg:hidden dark:border-white/10 dark:bg-ink-900"
        >
          <ul className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end={link.to === "/"}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "block rounded-lg px-3 py-2.5 text-sm font-medium",
                      isActive
                        ? "bg-brand-50 text-brand-700 dark:bg-white/[0.07] dark:text-white"
                        : "text-slate-600 dark:text-slate-300",
                    )
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
            <li className="mt-1 border-t border-slate-200 pt-2 dark:border-white/10">
              <a
                href={site.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300"
              >
                <Github className="h-4 w-4" /> GitHub repository
                <ArrowUpRight className="ml-auto h-3.5 w-3.5 opacity-60" />
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
