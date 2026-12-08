import { ArrowLeft, BookOpen, Github, Usb } from "lucide-react";
import { Link } from "react-router-dom";
import { ExternalButton, NavButton } from "../components/Button";
import { site } from "../lib/site";
import { usePageMeta } from "../lib/usePageMeta";

export function NotFound() {
  usePageMeta("Page not found");

  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <div className="relative">
        <span className="absolute -inset-8 rounded-full bg-brand-500/10 blur-2xl" aria-hidden />
        <span className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-400 shadow-soft dark:border-white/10 dark:bg-white/5 dark:text-slate-500">
          <Usb className="h-9 w-9" />
        </span>
      </div>
      <p className="mt-8 font-mono text-sm font-semibold text-brand-600 dark:text-brand-300">
        404 · DRIVE NOT FOUND
      </p>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">This page is not attached</h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-400">
        The path you followed does not exist. It may have been renamed, or the link may be missing a
        segment.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        <NavButton to="/" size="md">
          <ArrowLeft className="h-4 w-4" /> Back home
        </NavButton>
        <NavButton to="/docs" variant="outline" size="md">
          <BookOpen className="h-4 w-4" /> Documentation
        </NavButton>
        <ExternalButton
          href={site.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          variant="ghost"
          size="md"
        >
          <Github className="h-4 w-4" /> GitHub
        </ExternalButton>
      </div>
      <p className="mt-8 text-xs text-slate-400 dark:text-slate-600">
        Looking for a download?{" "}
        <Link to="/downloads" className="font-semibold text-brand-600 hover:underline dark:text-brand-300">
          Check the releases page
        </Link>
        .
      </p>
    </div>
  );
}
