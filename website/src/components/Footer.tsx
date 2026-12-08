import { Github, Heart, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { site } from "../lib/site";
import { Logo } from "./Logo";

type FooterLink =
  | { label: string; kind: "internal"; to: string }
  | { label: string; kind: "external"; href: string };

const columns: Array<{ title: string; links: FooterLink[] }> = [
  {
    title: "Product",
    links: [
      { label: "Features", kind: "internal", to: "/features" },
      { label: "Downloads", kind: "internal", to: "/downloads" },
      { label: "Documentation", kind: "internal", to: "/docs" },
      { label: "Release notes", kind: "external", href: site.releasesUrl },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Installation", kind: "internal", to: "/docs/installation" },
      { label: "Usage guide", kind: "internal", to: "/docs/usage" },
      { label: "MBR vs GPT", kind: "internal", to: "/docs/mbr-vs-gpt" },
      { label: "Troubleshooting", kind: "internal", to: "/docs/troubleshooting" },
    ],
  },
  {
    title: "Project",
    links: [
      { label: "GitHub", kind: "external", href: site.githubUrl },
      { label: "Issues", kind: "external", href: site.issuesUrl },
      { label: "Development", kind: "internal", to: "/docs/development" },
      { label: "Security", kind: "internal", to: "/docs/security" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-white/[0.06] dark:bg-[#0a0f1c]">
      <div className="container-page py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Link to="/" aria-label={`${site.name} home`} className="inline-block rounded-lg">
              <Logo />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-slate-500 dark:text-slate-400">
              {site.description} Written in Rust, built with Tauri, and designed to make boot
              media understandable.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4" /> No account. No telemetry. Open source.
            </p>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {column.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    {link.kind === "internal" ? (
                      <Link to={link.to} className="link-muted text-sm">
                        {link.label}
                      </Link>
                    ) : (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="link-muted text-sm"
                      >
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.06] dark:text-slate-500">
          <p>
            © {new Date().getFullYear()} {site.name} · MIT licensed · {new Date().getFullYear()} shujal khanal
          </p>
          <p className="mt-2 text-[11px] leading-5 text-emerald-600 dark:text-emerald-400">
            • Shujal Khanal
          </p>
          <p className="mt-2 text-[11px] leading-5 text-slate-500 dark:text-slate-600">
            This tools is made by Shujal Khanal
          </p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <a
              href={site.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-slate-800 dark:hover:text-slate-300"
            >
              <Github className="h-3.5 w-3.5" /> Source
            </a>
            <span className="inline-flex items-center gap-1.5">
              Built with <Heart className="h-3 w-3 text-rose-500" /> and Rust
            </span>
          </p>
        </div>
        <p className="mt-4 text-[11px] leading-5 text-slate-400 dark:text-slate-600">
          Universal USB Boot Creator is an independent project. It is not affiliated with,
          endorsed by, or sponsored by Microsoft, Apple, Canonical, Debian, Fedora, or Linux
          Mint. Operating system images are not bundled; download them from official sources.
        </p>
      </div>
    </footer>
  );
}
