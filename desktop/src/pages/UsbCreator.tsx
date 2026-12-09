import {
  ArrowRight,
  Check,
  FileImage,
  HardDrive,
  Layers,
  Loader2,
  RefreshCw,
  ShieldCheck,
  TriangleAlert,
  Usb,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { BackendUnavailablePanel } from "../components/BackendBanner";
import { ConfirmWriteDialog } from "../components/ConfirmWriteDialog";
import { DeviceOption, DeviceSafetyNote, SystemDiskGuard } from "../components/DeviceOption";
import { EmptyState } from "../components/EmptyState";
import { ImageSummary } from "../components/ImageSummary";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { StatusPill } from "../components/StatusPill";
import { cn, formatBytes } from "../lib/format";
import { schemeConflict, schemeLabel } from "../lib/image";
import { useDesktop } from "../state/DesktopContext";

type SchemeChoice = "auto" | "mbr" | "gpt";

const schemeOptions: Array<{
  value: SchemeChoice;
  title: string;
  description: string;
}> = [
  {
    value: "auto",
    title: "Automatic",
    description: "Use the layout detected inside the image. Recommended for every supported image.",
  },
  {
    value: "mbr",
    title: "MBR",
    description: "Master Boot Record. Required by some older BIOS/CSM systems. Not every image uses it.",
  },
  {
    value: "gpt",
    title: "GPT",
    description: "GUID Partition Table. Used by UEFI firmware and most modern images.",
  },
];

function PathInput({ onSubmit }: { onSubmit: (path: string) => void }) {
  const [value, setValue] = useState("");
  return (
    <form
      className="mt-3 flex w-full max-w-md gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (value.trim()) onSubmit(value.trim());
      }}
    >
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="/path/to/image.iso"
        spellCheck={false}
        className="input h-9 font-mono text-[11px]"
        aria-label="Image path"
      />
      <button type="submit" className="btn-secondary h-9 shrink-0 px-3 text-[11px]" disabled={!value.trim()}>
        Inspect
      </button>
    </form>
  );
}

export function UsbCreator() {
  const {
    backendAvailable,
    appInfo,
    devices,
    devicesLoading,
    devicesError,
    refreshDevices,
    selectedDevice,
    selectDevice,
    image,
    imageLoading,
    imageError,
    chooseImage,
    inspectImage,
    clearImage,
    verifyDefault,
  } = useDesktop();

  const [scheme, setScheme] = useState<SchemeChoice>("auto");
  const [verify, setVerify] = useState(verifyDefault);
  const [backedUp, setBackedUp] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    setVerify(verifyDefault);
  }, [verifyDefault]);

  const imageScheme = image?.partitionScheme?.toLowerCase() ?? null;
  const mbrConflict = image ? schemeConflict("mbr", image) : null;
  const gptConflict = image ? schemeConflict("gpt", image) : null;

  useEffect(() => {
    // If the user picked a scheme that the new image cannot satisfy, fall back
    // to automatic rather than sending a request the backend must refuse.
    if (scheme === "mbr" && mbrConflict) setScheme("auto");
    if (scheme === "gpt" && gptConflict) setScheme("auto");
  }, [scheme, mbrConflict, gptConflict]);

  const capacityProblem = useMemo(() => {
    if (!selectedDevice || !image) return null;
    if (image.sizeBytes + 1024 * 1024 > selectedDevice.sizeBytes) {
      return `The image is ${formatBytes(image.sizeBytes)}, which does not fit on this ${formatBytes(
        selectedDevice.sizeBytes,
      )} device.`;
    }
    return null;
  }, [selectedDevice, image]);

  const elevated = appInfo?.elevated ?? true;
  const ready = Boolean(
    selectedDevice && image && backedUp && !capacityProblem && elevated,
  );

  return (
    <div>
      <PageHeader
        title="USB Creator"
        description="Choose a removable drive, point at an ISO or raw image, review the exact plan, then confirm by typing the device identifier."
        actions={
          <button
            type="button"
            className="btn-secondary"
            onClick={() => void refreshDevices()}
            disabled={!backendAvailable || devicesLoading}
          >
            <RefreshCw className={cn("h-4 w-4", devicesLoading && "animate-spin")} />
            Refresh drives
          </button>
        }
      />

      {!backendAvailable && <BackendUnavailablePanel />}

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <section className="card p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400">
                  <Usb className="h-4 w-4" />
                </span>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  1 · Target device
                </h2>
              </div>
              <StatusPill tone={devices.length ? "brand" : "neutral"}>
                {devices.length} removable {devices.length === 1 ? "device" : "devices"}
              </StatusPill>
            </div>

            {devicesError && (
              <Notice tone="danger" className="mb-3">
                {devicesError}
              </Notice>
            )}

            {devices.length === 0 ? (
              <EmptyState
                icon={Usb}
                title={backendAvailable ? "No removable devices detected" : "Backend not connected"}
                description={
                  backendAvailable
                    ? "Connect a USB flash drive or SD card, then refresh. Internal disks are deliberately excluded."
                    : "Device enumeration requires the Tauri backend. The browser preview cannot access drives."
                }
                action={
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => void refreshDevices()}
                    disabled={!backendAvailable || devicesLoading}
                  >
                    <RefreshCw className={cn("h-4 w-4", devicesLoading && "animate-spin")} />
                    Scan again
                  </button>
                }
              />
            ) : (
              <div className="space-y-2.5">
                {devices.map((device) => (
                  <DeviceOption
                    key={device.id}
                    device={device}
                    selected={selectedDevice?.id === device.id}
                    onSelect={() => {
                      selectDevice(device.id);
                      setBackedUp(false);
                    }}
                  />
                ))}
              </div>
            )}

            <div className="mt-3 space-y-2">
              <DeviceSafetyNote />
              <SystemDiskGuard />
            </div>
          </section>

          <section className="card p-5">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400">
                <FileImage className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">2 · Image</h2>
            </div>

            {image ? (
              <ImageSummary
                image={image}
                busy={imageLoading}
                onChange={() => void chooseImage()}
                onClear={() => {
                  clearImage();
                  setBackedUp(false);
                }}
              />
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 px-6 py-9 text-center dark:border-white/15">
                {imageLoading ? (
                  <>
                    <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
                    <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                      Probing the image…
                    </p>
                  </>
                ) : (
                  <>
                    <FileImage className="h-7 w-7 text-slate-400 dark:text-slate-500" />
                    <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                      No image selected
                    </p>
                    <p className="mt-1 max-w-sm text-[12px] leading-5 text-slate-500 dark:text-slate-400">
                      Choose an .iso, .img, or raw disk image. The file is only read to inspect its
                      boot metadata.
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => void chooseImage()}
                        disabled={!backendAvailable}
                      >
                        <FileImage className="h-4 w-4" /> Choose image
                      </button>
                    </div>
                    <PathInput onSubmit={(path) => void inspectImage(path)} />
                  </>
                )}
              </div>
            )}

            {imageError && (
              <Notice tone="danger" className="mt-3">
                {imageError}
              </Notice>
            )}
            <p className="mt-3 text-[11px] leading-5 text-slate-400 dark:text-slate-500">
              Images are never uploaded. The app reads the ISO 9660 volume descriptor, El Torito
              boot catalog, and partition-table signature locally to report what is inside.
            </p>
          </section>

          <section className="card p-5">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400">
                <Layers className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                3 · Layout and verification
              </h2>
            </div>

            <fieldset>
              <legend className="label">Partition scheme</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {schemeOptions.map((option) => {
                  const conflict = option.value === "mbr" ? mbrConflict : option.value === "gpt" ? gptConflict : null;
                  const disabled = Boolean(conflict);
                  return (
                    <label
                      key={option.value}
                      className={cn(
                        "cursor-pointer rounded-xl border p-3 transition",
                        scheme === option.value
                          ? "border-brand-500 bg-brand-50/60 ring-1 ring-brand-500/30 dark:bg-brand-500/[0.08]"
                          : "border-slate-200 hover:border-slate-300 dark:border-white/10 dark:hover:border-white/20",
                        disabled && "cursor-not-allowed opacity-55",
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="scheme"
                          value={option.value}
                          checked={scheme === option.value}
                          disabled={disabled}
                          onChange={() => setScheme(option.value)}
                          className="h-3.5 w-3.5 text-brand-600 focus:ring-brand-500"
                        />
                        <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">
                          {option.title}
                        </span>
                        {option.value === "auto" && <StatusPill tone="brand">Recommended</StatusPill>}
                      </div>
                      <p className="mt-1.5 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                        {option.description}
                      </p>
                      {conflict && (
                        <p className="mt-1.5 text-[11px] leading-5 text-amber-600 dark:text-amber-400">
                          Unavailable for this image.
                        </p>
                      )}
                    </label>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] leading-5 text-slate-400 dark:text-slate-500">
                The backend writes the image byte-for-byte and refuses a forced scheme that
                contradicts the image's own table. It does not rewrite partition tables.
                {imageScheme && (
                  <>
                    {" "}
                    This image contains <strong>{imageScheme.toUpperCase()}</strong>.
                  </>
                )}
              </p>
            </fieldset>

            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 dark:border-white/10">
              <input
                type="checkbox"
                checked={verify}
                onChange={(event) => setVerify(event.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              <span>
                <span className="block text-[13px] font-semibold text-slate-800 dark:text-slate-100">
                  Verify after writing (recommended)
                </span>
                <span className="mt-0.5 block text-[11px] leading-5 text-slate-500 dark:text-slate-400">
                  Reads the written region back and compares SHA-256 digests. This takes roughly as
                  long as reading the image once more.
                </span>
              </span>
            </label>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="card p-5 xl:sticky xl:top-24">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Review</h2>

            {appInfo && !appInfo.elevated && (
              <Notice tone="warning" className="mt-3" title="Not running with elevated rights">
                Raw device access will be denied. Quit the app and start it again, then approve the
                administrator prompt: UAC on Windows, administrator authorization on macOS, or the
                PolicyKit/sudo prompt on Linux.
              </Notice>
            )}

            <dl className="mt-4 space-y-3 text-[12px]">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-slate-400 dark:text-slate-500">Target</dt>
                <dd className="text-right font-medium text-slate-700 dark:text-slate-200">
                  {selectedDevice ? (
                    <>
                      <span className="block">{selectedDevice.displayName}</span>
                      <span className="mt-0.5 block font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {selectedDevice.id}
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-400 dark:text-slate-500">Not selected</span>
                  )}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-slate-400 dark:text-slate-500">Image</dt>
                <dd className="max-w-[210px] truncate text-right font-medium text-slate-700 dark:text-slate-200">
                  {image ? image.fileName : <span className="text-slate-400 dark:text-slate-500">Not selected</span>}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-slate-400 dark:text-slate-500">Layout</dt>
                <dd className="text-right font-medium text-slate-700 dark:text-slate-200">
                  {scheme === "auto"
                    ? `Automatic (${schemeLabel(image?.partitionScheme)})`
                    : scheme.toUpperCase()}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-slate-400 dark:text-slate-500">Verification</dt>
                <dd className="text-right font-medium text-slate-700 dark:text-slate-200">
                  {verify ? "SHA-256 read-back" : "Disabled"}
                </dd>
              </div>
              <div className="divide-row flex items-start justify-between gap-3 pt-3">
                <dt className="text-slate-400 dark:text-slate-500">Fits on device</dt>
                <dd>
                  {!selectedDevice || !image ? (
                    <StatusPill>Waiting for selection</StatusPill>
                  ) : capacityProblem ? (
                    <StatusPill tone="danger">No</StatusPill>
                  ) : (
                    <StatusPill tone="success">Yes</StatusPill>
                  )}
                </dd>
              </div>
            </dl>

            {capacityProblem && (
              <Notice tone="danger" className="mt-3">
                {capacityProblem}
              </Notice>
            )}

            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-500/30 dark:bg-amber-500/10">
              <input
                type="checkbox"
                checked={backedUp}
                onChange={(event) => setBackedUp(event.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-amber-300 text-amber-600 focus:ring-amber-500"
              />
              <span className="text-[12px] leading-5 text-amber-900 dark:text-amber-100">
                I have backed up anything I need from the selected drive. I understand it will be
                completely erased.
              </span>
            </label>

            <button
              type="button"
              className="btn-primary mt-4 w-full"
              disabled={!ready || !backendAvailable}
              onClick={() => setDialogOpen(true)}
            >
              <ShieldCheck className="h-4 w-4" />
              Review and write…
              <ArrowRight className="h-4 w-4" />
            </button>

            {!ready && (
              <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-5 text-slate-400 dark:text-slate-500">
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {!elevated
                  ? "Administrator/root rights were not granted. Quit the app and start it again, then approve the OS privilege prompt."
                  : "Select a drive, choose an image, and confirm the backup notice to continue. The next step requires typing the device identifier."}
              </p>
            )}

            <div className="mt-4 flex items-center gap-2 border-t border-slate-200 pt-3 text-[11px] text-slate-400 dark:border-white/10 dark:text-slate-500">
              <Check className="h-3.5 w-3.5 text-emerald-500" />
              No formatting, no fake progress, no silent failures.
            </div>
          </div>

          <div className="card flex items-center gap-3 p-4">
            <HardDrive className="h-5 w-5 shrink-0 text-slate-400 dark:text-slate-500" />
            <p className="text-[11px] leading-5 text-slate-500 dark:text-slate-400">
              File-copy mode and bootloader installation are <strong>not implemented</strong> in
              v0.1. This build writes raw/hybrid images only.
            </p>
          </div>
        </aside>
      </div>

      {selectedDevice && image && (
        <ConfirmWriteDialog
          open={dialogOpen}
          device={selectedDevice}
          image={image}
          scheme={scheme}
          verify={verify}
          onClose={() => setDialogOpen(false)}
          onFinished={() => void refreshDevices()}
        />
      )}
    </div>
  );
}
