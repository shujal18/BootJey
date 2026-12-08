import {
  Check,
  Copy,
  Loader2,
  RefreshCw,
  ScrollText,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { BackendUnavailablePanel } from "../components/BackendBanner";
import { EmptyState } from "../components/EmptyState";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { StatusPill } from "../components/StatusPill";
import { cn } from "../lib/format";
import * as api from "../lib/tauri";
import type { LogContents } from "../lib/types";
import { useDesktop } from "../state/DesktopContext";

export function Logs() {
  const { backendAvailable } = useDesktop();
  const [contents, setContents] = useState<LogContents | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [copied, setCopied] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const load = useCallback(async () => {
    if (!backendAvailable) return;
    setLoading(true);
    setError(null);
    try {
      setContents(await api.readLogs(800));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not read the log file.");
    } finally {
      setLoading(false);
    }
  }, [backendAvailable]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!autoRefresh || !backendAvailable) return;
    const timer = window.setInterval(() => void load(), 5000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, backendAvailable, load]);

  const clear = async () => {
    setError(null);
    try {
      await api.clearLogs();
      setConfirmingClear(false);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not clear the log file.");
    }
  };

  const copyAll = async () => {
    if (!contents) return;
    try {
      await navigator.clipboard.writeText(contents.lines.join("\n"));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("Could not copy the log to the clipboard.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Logs"
        description="Local application log. It records validation decisions, partial-write byte counts, and errors. Nothing is uploaded."
        actions={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void load()}
              disabled={!backendAvailable || loading}
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
              Refresh
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void copyAll()}
              disabled={!contents || contents.lines.length === 0}
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </>
        }
      />

      {!backendAvailable && <BackendUnavailablePanel />}

      {error && (
        <Notice tone="danger" className="mb-4">
          {error}
        </Notice>
      )}

      <section className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center dark:border-white/10">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone={contents && contents.lines.length > 0 ? "brand" : "neutral"}>
                {contents?.lines.length ?? 0} lines
              </StatusPill>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={autoRefresh}
                  onChange={(event) => setAutoRefresh(event.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  disabled={!backendAvailable}
                />
                Auto-refresh every 5s
              </label>
            </div>
            <p className="mt-1.5 break-all font-mono text-[11px] text-slate-400 dark:text-slate-500">
              {contents?.path ?? "Log path is resolved when the backend starts."}
            </p>
          </div>

          {confirmingClear ? (
            <div className="flex shrink-0 items-center gap-2">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Delete all entries?</span>
              <button type="button" className="btn-secondary h-8 px-2.5 text-[11px]" onClick={() => setConfirmingClear(false)}>
                Cancel
              </button>
              <button type="button" className="btn-danger h-8 px-2.5 text-[11px]" onClick={() => void clear()}>
                Delete
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn-secondary h-8 shrink-0 px-2.5 text-[11px]"
              onClick={() => setConfirmingClear(true)}
              disabled={!backendAvailable}
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear log
            </button>
          )}
        </div>

        {loading && !contents ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500 dark:text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" /> Reading log…
          </div>
        ) : !contents || contents.lines.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={ScrollText}
              title="The log is empty"
              description={
                backendAvailable
                  ? "No operations have been recorded yet. A validation failure or a write attempt will appear here."
                  : "Run the Tauri backend to read the local log file."
              }
            />
          </div>
        ) : (
          <div className="max-h-[56vh] overflow-auto bg-slate-950 p-4 font-mono text-[11px] leading-5 text-slate-300">
            {contents.lines.map((line, index) => (
              <div
                key={`${index}-${line.slice(0, 24)}`}
                className={cn(
                  "whitespace-pre-wrap break-words",
                  /\[ERROR\]/.test(line) && "text-red-300",
                  /\[WARN\]/.test(line) && "text-amber-300",
                  /\[INFO\]/.test(line) && "text-slate-300",
                )}
              >
                {line}
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-200 p-3.5 text-[11px] leading-5 text-slate-500 dark:border-white/10 dark:text-slate-400">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
        <p>
          Logs may contain file paths, device model names, and error text. They never contain image
          contents or USB data. Clear them before sharing a log in a public issue if paths are
          sensitive.
        </p>
      </div>
    </div>
  );
}
