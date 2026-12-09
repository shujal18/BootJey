import { useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Boxes,
  Code2,
  Download,
  ExternalLink,
  Info,
  Layers,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { DocsLayout, docsNav } from "../components/Layout";
import { site } from "../lib/site";
import { slugify } from "../lib/format";
import { usePageMeta } from "../lib/usePageMeta";

import installation from "../../../docs/installation.md?raw";
import usage from "../../../docs/usage.md?raw";
import mbrVsGpt from "../../../docs/mbr-vs-gpt.md?raw";
import troubleshooting from "../../../docs/troubleshooting.md?raw";
import security from "../../../docs/security.md?raw";
import development from "../../../docs/development.md?raw";
import architecture from "../../../docs/architecture.md?raw";

type Article = {
  slug: string;
  title: string;
  description: string;
  icon: typeof BookOpen;
  body: string;
};

const articles: Article[] = [
  {
    slug: "installation",
    title: "Installation",
    description: "Install the desktop app on Windows, macOS, or Linux.",
    icon: Download,
    body: installation,
  },
  {
    slug: "usage",
    title: "Usage guide",
    description: "Create a drive step by step, from official image to verification.",
    icon: BookOpen,
    body: usage,
  },
  {
    slug: "mbr-vs-gpt",
    title: "MBR vs GPT",
    description: "What each scheme means, and why the image decides the boot layout.",
    icon: Layers,
    body: mbrVsGpt,
  },
  {
    slug: "troubleshooting",
    title: "Troubleshooting",
    description: "Fix detection, permission, capacity, and boot failures.",
    icon: Wrench,
    body: troubleshooting,
  },
  {
    slug: "security",
    title: "Security model",
    description: "Permissions, validation, and what the app deliberately cannot do.",
    icon: ShieldCheck,
    body: security,
  },
  {
    slug: "development",
    title: "Development",
    description: "Build the website and desktop app from source.",
    icon: Code2,
    body: development,
  },
  {
    slug: "architecture",
    title: "Architecture",
    description: "How the Tauri command layer and Rust core fit together.",
    icon: Boxes,
    body: architecture,
  },
];

function extractHeadings(markdown: string): Array<{ id: string; text: string; level: number }> {
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, "");
  const headings: Array<{ id: string; text: string; level: number }> = [];
  for (const line of withoutCode.split("\n")) {
    const match = /^(##|###)\s+(.+?)\s*$/.exec(line);
    if (!match) continue;
    const text = match[2].replace(/[*_`]/g, "").trim();
    headings.push({ id: slugify(text), text, level: match[1].length });
  }
  return headings;
}

function Markdown({ body }: { body: string }) {
  return (
    <div className="prose-docs">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2: ({ children }) => {
            const text = String(children);
            return <h2 id={slugify(text)}>{children}</h2>;
          },
          h3: ({ children }) => {
            const text = String(children);
            return <h3 id={slugify(text)}>{children}</h3>;
          },
          a: ({ href, children }) => {
            const external = href?.startsWith("http");
            return (
              <a
                href={href}
                target={external ? "_blank" : undefined}
                rel={external ? "noopener noreferrer" : undefined}
              >
                {children}
              </a>
            );
          },
        }}
      >
        {body}
      </ReactMarkdown>
    </div>
  );
}

function Overview() {
  usePageMeta(
    "Documentation",
    "Install, use, and troubleshoot BootJey. Learn how MBR and GPT affect booting.",
  );

  return (
    <DocsLayout>
      <div className="max-w-3xl">
        <p className="eyebrow">
          <BookOpen className="h-3.5 w-3.5" /> Documentation
        </p>
        <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
          Read before you <span className="gradient-text">erase</span>
        </h1>
        <p className="mt-5 text-base leading-7 text-slate-600 dark:text-slate-400">
          Everything the app does, how to verify a download, and what to do when a drive refuses to
          boot. These pages are written for the shipped version — features that are not implemented
          are labelled as such.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {articles.map((article) => (
          <Link
            key={article.slug}
            to={`/docs/${article.slug}`}
            className="card card-hover group flex items-start gap-4 p-5"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
              <article.icon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-[15px] font-semibold">{article.title}</h2>
              <p className="mt-1 text-[13px] leading-6 text-slate-600 dark:text-slate-400">
                {article.description}
              </p>
            </div>
            <ArrowRight className="ml-auto mt-1 h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-500 dark:text-slate-600" />
          </Link>
        ))}
      </div>

      <div className="mt-10 grid gap-4 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="text-lg font-semibold">Quick start</h2>
          <ol className="mt-4 space-y-3">
            {[
              "Install the desktop app for your platform.",
              "Download an ISO from the vendor's official site.",
              "Connect a USB drive you can erase.",
              "Select the drive and image, review the detected layout.",
              "Type the device identifier and confirm.",
              "Wait for writing and, optionally, verification.",
            ].map((step, index) => (
              <li key={step} className="flex gap-3 text-sm text-slate-600 dark:text-slate-400">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 font-mono text-[11px] font-semibold text-slate-700 dark:bg-white/10 dark:text-slate-200">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <Link
            to="/docs/usage"
            className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline dark:text-brand-300"
          >
            Full usage guide <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="card p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Info className="h-4 w-4 text-amber-500" /> Version {site.version} scope
          </h2>
          <ul className="mt-4 space-y-2.5 text-[13px] leading-6 text-slate-600 dark:text-slate-400">
            <li>• Raw image writing with MBR/GPT validation and SHA-256 verification.</li>
            <li>• Removable-device enumeration on Windows, macOS, and Linux.</li>
            <li>• No bundled ISOs; official download links only.</li>
            <li>• BootJey prompts for administrator/root rights at launch and never stores your password.</li>
            <li>
              • File-copy mode, bootloader installation, automatic updates, and a separate
              privileged helper are <strong>not implemented</strong> in this version.
            </li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={site.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline dark:text-brand-300"
            >
              Source repository <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <Link
              to="/docs/architecture"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              Architecture notes
            </Link>
          </div>
        </div>
      </div>
    </DocsLayout>
  );
}

export function Docs() {
  const { slug } = useParams();
  const index = articles.findIndex((article) => article.slug === slug);
  const article = index >= 0 ? articles[index] : null;

  usePageMeta(
    article ? article.title : "Documentation",
    article?.description ?? "BootJey documentation.",
  );

  const headings = useMemo(() => (article ? extractHeadings(article.body) : []), [article]);

  useEffect(() => {
    if (slug) window.scrollTo({ top: 0, behavior: "auto" });
  }, [slug]);

  if (!slug) return <Overview />;

  if (!article) {
    return (
      <DocsLayout>
        <div className="max-w-xl py-10">
          <h1 className="text-3xl font-bold">Page not found</h1>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            There is no documentation page at <code className="font-mono">/docs/{slug}</code>.
          </p>
          <Link
            to="/docs"
            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-600 hover:underline dark:text-brand-300"
          >
            <ArrowLeft className="h-4 w-4" /> Documentation overview
          </Link>
        </div>
      </DocsLayout>
    );
  }

  const previous = index > 0 ? articles[index - 1] : null;
  const next = index < articles.length - 1 ? articles[index + 1] : null;
  const navIndex = docsNav.findIndex((item) => item.slug === article.slug) + 1;

  return (
    <DocsLayout>
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_190px]">
        <article className="min-w-0 max-w-3xl">
          <nav aria-label="Breadcrumb" className="mb-5 text-xs text-slate-400 dark:text-slate-500">
            <Link to="/docs" className="hover:text-brand-600 dark:hover:text-brand-300">
              Docs
            </Link>
            <span className="mx-2">/</span>
            <span className="text-slate-600 dark:text-slate-300">{article.title}</span>
            <span className="ml-2 font-mono text-[10px] text-slate-300 dark:text-slate-600">
              {String(navIndex).padStart(2, "0")} / {String(docsNav.length).padStart(2, "0")}
            </span>
          </nav>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{article.title}</h1>
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{article.description}</p>

          <div className="mt-8">
            <Markdown body={article.body} />
          </div>

          <div className="mt-12 flex flex-col justify-between gap-3 border-t border-slate-200 pt-6 sm:flex-row dark:border-white/10">
            {previous ? (
              <Link
                to={`/docs/${previous.slug}`}
                className="group flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300"
              >
                <ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-0.5" />
                {previous.title}
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link
                to={`/docs/${next.slug}`}
                className="group flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-600 sm:ml-auto dark:text-slate-400 dark:hover:text-brand-300"
              >
                {next.title}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
            )}
          </div>
        </article>

        {headings.length > 0 && (
          <aside className="hidden xl:block">
            <div className="sticky top-24">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                On this page
              </p>
              <ul className="space-y-2 border-l border-slate-200 pl-3 dark:border-white/10">
                {headings.map((heading) => (
                  <li key={heading.id}>
                    <a
                      href={`#${heading.id}`}
                      className={`block text-[12px] leading-5 text-slate-500 transition hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300 ${
                        heading.level === 3 ? "pl-2" : ""
                      }`}
                    >
                      {heading.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        )}
      </div>
    </DocsLayout>
  );
}
