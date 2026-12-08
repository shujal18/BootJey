import {
  Ban,
  Check,
  CheckCircle2,
  CircleAlert,
  Copy,
  FileImage,
  HardDrive,
  Loader2,
  ShieldAlert,
  TriangleAlert,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn, formatBytes, formatDuration, formatSpeed } from "../lib/format";
import { schemeLabel } from "../lib/image";
import * as api from "../lib/tauri";
import type {
  DeviceInfo,
  ImageInfo,
  ProgressEvent,
  ValidationReport,
  WriteOutcome,
  WriteRequest,
} from "../lib/types";
import { Notice } from "./Notice";
import { ProgressBar } from "./ProgressBar";
import { StatusPill } from "./StatusPill";

type Step = "confirm" | "validating" | "review" | "writing" | "done" | "error";

const phaseLabels: Record<string, string> = {
  preparing: "Validating the request",
  unmounting: "Unmounting the target",
  writing: "Writing the image",
  syncing: "Flushing caches",
  verifying: "Reading back and verifying",
  done: "Finished",
};

export function ConfirmWriteDialog({
  open,
  device,
  image,
  scheme,
  verify,
  onClose,
  onFinished,
}: {
  open: boolean;
  device: DeviceInfo;
  image: ImageInfo;
  scheme: "auto" | "mbr" | "gpt";
  verify: boolean;
  onClose: () => void;
  onFinished: () => void;
}) {
  const [step, setStep] = useState<Step>("confirm");
  const [confirmation, setConfirmation] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [progress, setProgress] = useState<ProgressEvent | null>(null);
  const [outcome, setOutcome] = useState<WriteOutcome | null>(null);
  const [cancelRequested, setCancelRequested] = useState(false);
  const [copied, setCopied] = useState(false);
  const startedAt = useRef(0);

  useEffect(() => {
    if (!open) return;
    setStep("confirm");
    setConfirmation("");
    setAcknowledged(false);
    setError(null);
    setReport(null);
    setProgress(null);
    setOutcome(null);
    setCancelRequested(false);
    setCopied(false);
  }, [open, device.id, image.path]);

  const writing = step === "writing";

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !writing) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, writing, onClose]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  if (!open) return null;

  const request = (): WriteRequest => ({
    deviceId: device.id,
    deviceIdentity: device.identity,
    deviceSizeBytes: device.sizeBytes,
    imagePath: image.path,
    confirmation: confirmation.trim(),
    acknowledgeErase: acknowledged,
    verify,
    scheme,
  });

  const typedCorrectly = confirmation.trim() === device.id;

  const handleValidate = async () => {
    setError(null);
    setStep("validating");
    try {
      const result = await api.validateWrite(request());
      setReport(result);
      setStep("review");
    } catch (caught) {
      setStep("confirm");
      setError(caught instanceof Error ? caught.message : "Validation failed.");
    }
  };

  const handleWrite = async () => {
    setStep("writing");
    setError(null);
    setProgress(null);
    setCancelRequested(false);
    startedAt.current = Date.now();
    try {
      const result = await api.writeImage(request(), (event) => setProgress(event));
      setOutcome(result);
      setStep("done");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The write failed.");
      setStep("error");
    } finally {
      onFinished();
    }
  };

  const handleCancel = async () => {
    if (cancelRequested) return;
    setCancelRequested(true);
    try {
      await api.cancelWrite();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not request cancellation.");
    }
  };

  const copyHash = async () => {
    if (!outcome) return;
    try {
      await navigator.clipboard.writeText(outcome.sha256);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("Could not copy the checksum to the clipboard.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
        onClick={() => {
          if (!writing) onClose();
        }}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Confirm USB write"
        className="relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-ink-900"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-white/10">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Step {step === "confirm" ? "1" : step === "review" ? "2" : "3"} of 3
            </p>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {step === "done"
                ? "Write complete"
                : step === "error"
                  ? "Write did not finish"
                  : step === "writing"
                    ? "Writing to the device"
                    : step === "review"
                      ? "Review exactly what will happen"
                      : "Confirm the target device"}
            </h2>
          </div>
          {!writing && (
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost -mr-1 h-8 px-2"
              aria-label="Close dialog"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          )}
        </div>

        <div className="overflow-y-auto px-5 py-5">
          {step === "confirm" && (
            <div className="space-y-4">
              <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm leading-6 text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-100">
                <ShieldAlert className="mt-0.5 h-4.5 w-4.5 shrink-0 text-red-500 dark:text-red-300" />
                <div>
                  <p className="font-semibold">Everything on this device will be erased.</p>
                  <p className="mt-0.5 text-[12px]">
                    Partitions, filesystems, and existing data are overwritten without recovery.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-3.5 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <HardDrive className="h-4 w-4 text-slate-400" />
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {device.displayName}
                  </p>
                  <StatusPill tone="brand" className="ml-auto">
                    {formatBytes(device.sizeBytes)}
                  </StatusPill>
                </div>
                <p className="mt-1.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                  {device.id}
                </p>
                <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                  Image: {image.fileName} · {formatBytes(image.sizeBytes)} ·{" "}
                  {schemeLabel(image.partitionScheme)} · {verify ? "verify after write" : "no verification"}
                </p>
              </div>

              <label className="block">
                <span className="label">Type the device identifier to continue</span>
                <input
                  autoFocus
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="off"
                  placeholder={device.id}
                  className={cn(
                    "input mt-2 font-mono",
                    confirmation.length > 0 &&
                      !typedCorrectly &&
                      "border-red-400 focus:border-red-500 focus:ring-red-500/30",
                  )}
                />
                <span className="mt-1.5 block font-mono text-[11px] text-slate-400 dark:text-slate-500">
                  Expected: {device.id}
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5 dark:border-white/10">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(event) => setAcknowledged(event.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <span className="text-[12px] leading-5 text-slate-600 dark:text-slate-300">
                  I understand that this permanently erases <strong>{device.id}</strong> and that
                  the application will revalidate the device immediately before writing.
                </span>
              </label>

              {error && <Notice tone="danger">{error}</Notice>}
            </div>
          )}

          {step === "validating" && (
            <div className="flex flex-col items-center gap-3 py-10 text-slate-500 dark:text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
              <p className="text-sm">Re-enumerating devices and validating the image…</p>
            </div>
          )}

          {step === "review" && report && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Write plan
                </p>
                <ul className="mt-3 space-y-2">
                  {report.plan.map((line) => (
                    <li
                      key={line}
                      className="flex gap-2.5 text-[13px] leading-6 text-slate-600 dark:text-slate-300"
                    >
                      <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      <span className="min-w-0 break-words">{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {report.warnings.length > 0 && (
                <div className="space-y-2">
                  {report.warnings.map((warning) => (
                    <Notice key={warning} tone="warning">
                      {warning}
                    </Notice>
                  ))}
                </div>
              )}

              <Notice tone="danger" title="This is the point of no return">
                Pressing the button below opens {device.id} for raw writing. Do not unplug the
                drive, close the app, or put the computer to sleep while it runs.
              </Notice>
            </div>
          )}

          {step === "writing" && (
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {phaseLabels[progress?.phase ?? "preparing"] ?? "Working"}…
                  </p>
                  <p className="truncate text-[12px] text-slate-500 dark:text-slate-400">
                    {progress?.message ?? "Starting"}
                  </p>
                </div>
                <span className="font-mono text-lg font-bold text-brand-600 dark:text-brand-300">
                  {progress?.percent ?? 0}%
                </span>
              </div>

              <ProgressBar percent={progress?.percent ?? 0} />

              <div className="grid grid-cols-2 gap-3 text-[12px] sm:grid-cols-3">
                <div className="rounded-lg border border-slate-200 px-3 py-2 dark:border-white/10">
                  <p className="text-slate-400 dark:text-slate-500">Written</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-700 dark:text-slate-200">
                    {formatBytes(progress?.bytesDone ?? 0)} /{" "}
                    {formatBytes(progress?.totalBytes || image.sizeBytes)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 px-3 py-2 dark:border-white/10">
                  <p className="text-slate-400 dark:text-slate-500">Speed</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-700 dark:text-slate-200">
                    {formatSpeed(progress?.bytesDone ?? 0, Date.now() - startedAt.current)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 px-3 py-2 dark:border-white/10">
                  <p className="text-slate-400 dark:text-slate-500">Verify</p>
                  <p className="mt-0.5 font-semibold text-slate-700 dark:text-slate-200">
                    {verify ? "On" : "Off"}
                  </p>
                </div>
              </div>

              <Notice tone="warning">
                Do not remove the drive until this finishes. Interrupting a write leaves the device
                incomplete, and the app reports it as a failure rather than a success.
              </Notice>

              {error && <Notice tone="danger">{error}</Notice>}
            </div>
          )}

          {step === "done" && outcome && (
            <div className="space-y-4">
              <div className="flex flex-col items-center py-2 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 dark:bg-emerald-500/10 dark:text-emerald-300">
                  <CheckCircle2 className="h-7 w-7" />
                </span>
                <p className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                  {outcome.verified ? "Image written and verified" : "Image written"}
                </p>
                <p className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">
                  {outcome.verified
                    ? "The written region was read back and the SHA-256 digest matched."
                    : "The write was flushed, but verification was disabled."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-[12px]">
                <div className="rounded-lg border border-slate-200 px-3 py-2 dark:border-white/10">
                  <p className="text-slate-400 dark:text-slate-500">Bytes written</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-700 dark:text-slate-200">
                    {formatBytes(outcome.bytesWritten)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 px-3 py-2 dark:border-white/10">
                  <p className="text-slate-400 dark:text-slate-500">Duration</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-700 dark:text-slate-200">
                    {formatDuration(outcome.durationMs)}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 px-3 py-2 dark:border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Source SHA-256
                  </p>
                  <button
                    type="button"
                    onClick={() => void copyHash()}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 hover:underline dark:text-brand-300"
                  >
                    {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <p className="mt-1 break-all font-mono text-[11px] text-slate-600 dark:text-slate-300">
                  {outcome.sha256}
                </p>
              </div>

              <Notice tone="success">
                You can safely remove the drive. If the machine does not boot from it, verify the
                ISO's own checksum and your firmware mode (UEFI vs Legacy).
              </Notice>
            </div>
          )}

          {step === "error" && (
            <div className="space-y-4">
              <div className="flex flex-col items-center py-2 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-500 dark:bg-red-500/10 dark:text-red-300">
                  <CircleAlert className="h-7 w-7" />
                </span>
                <p className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                  The write did not complete
                </p>
                <p className="mt-1 max-w-md text-[12px] leading-5 text-slate-500 dark:text-slate-400">
                  The device may be partially written and is not reliably bootable. Reconnect it,
                  refresh the device list, and run the write again.
                </p>
              </div>

              {error && <Notice tone="danger">{error}</Notice>}

              <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 text-[12px] leading-5 text-slate-500 dark:border-white/10 dark:text-slate-400">
                <FileImage className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                  A partial write is never reported as success. Check the Logs page for the exact
                  error and the number of bytes written.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-5 py-4 dark:border-white/10">
          {step === "confirm" && (
            <>
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={!typedCorrectly || !acknowledged}
                onClick={() => void handleValidate()}
              >
                Review write
              </button>
            </>
          )}

          {step === "validating" && (
            <button type="button" className="btn-secondary" disabled>
              <Loader2 className="h-4 w-4 animate-spin" /> Validating
            </button>
          )}

          {step === "review" && (
            <>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setStep("confirm");
                  setError(null);
                }}
              >
                Back
              </button>
              <button type="button" className="btn-danger" onClick={() => void handleWrite()}>
                <TriangleAlert className="h-4 w-4" /> Erase and write to {device.id}
              </button>
            </>
          )}

          {step === "writing" && (
            <>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                Keep the drive connected
              </span>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => void handleCancel()}
                disabled={cancelRequested}
              >
                {cancelRequested ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Cancelling…
                  </>
                ) : (
                  <>
                    <Ban className="h-4 w-4" /> Cancel write
                  </>
                )}
              </button>
            </>
          )}

          {step === "done" && (
            <>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {outcome?.verified ? "Verified" : "Flushed"}
              </span>
              <button type="button" className="btn-primary" onClick={onClose}>
                Close
              </button>
            </>
          )}

          {step === "error" && (
            <>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setStep("review");
                  setError(null);
                }}
              >
                Back to review
              </button>
              <button type="button" className="btn-primary" onClick={onClose}>
                Close
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
