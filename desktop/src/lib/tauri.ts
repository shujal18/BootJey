import { Channel, invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { openUrl } from "@tauri-apps/plugin-opener";
import type {
  ApiError,
  AppInfo,
  DeviceInfo,
  ImageInfo,
  LogContents,
  ProgressEvent,
  ValidationReport,
  WriteOutcome,
  WriteRequest,
} from "./types";

export class BackendUnavailableError extends Error {
  constructor() {
    super(
      "The desktop backend is not running. Start the app with `npm run tauri dev`, or install a build from the releases page.",
    );
    this.name = "BackendUnavailableError";
  }
}

export class BackendError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "BackendError";
    this.code = code;
  }
}

/** True only inside the Tauri WebView, never in a normal browser tab. */
export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

function normalizeError(error: unknown): Error {
  if (error instanceof Error) return error;
  if (typeof error === "string") return new BackendError("error", error);
  if (error && typeof error === "object") {
    const candidate = error as Partial<ApiError>;
    if (typeof candidate.message === "string") {
      return new BackendError(candidate.code ?? "error", candidate.message);
    }
  }
  return new BackendError("error", "An unknown backend error occurred.");
}

async function call<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  if (!isTauri()) throw new BackendUnavailableError();
  try {
    return await invoke<T>(command, args);
  } catch (error) {
    throw normalizeError(error);
  }
}

export function listDevices(): Promise<DeviceInfo[]> {
  return call<DeviceInfo[]>("list_devices");
}

export function inspectImage(path: string): Promise<ImageInfo> {
  return call<ImageInfo>("inspect_image", { path });
}

export function validateWrite(request: WriteRequest): Promise<ValidationReport> {
  return call<ValidationReport>("validate_write", { request });
}

export function writeImage(
  request: WriteRequest,
  onProgress: (event: ProgressEvent) => void,
): Promise<WriteOutcome> {
  if (!isTauri()) return Promise.reject(new BackendUnavailableError());
  const channel = new Channel<ProgressEvent>();
  channel.onmessage = onProgress;
  return call<WriteOutcome>("write_image", { request, channel }).catch((error) => {
    throw normalizeError(error);
  });
}

export function cancelWrite(): Promise<void> {
  return call<void>("cancel_write");
}

export function readLogs(limit = 500): Promise<LogContents> {
  return call<LogContents>("read_logs", { limit });
}

export function clearLogs(): Promise<void> {
  return call<void>("clear_logs");
}

export function appInfo(): Promise<AppInfo> {
  return call<AppInfo>("app_info");
}

/** Boolean is returned so the UI can distinguish cancellation from failure. */
export async function chooseImage(): Promise<string | null> {
  if (!isTauri()) throw new BackendUnavailableError();
  try {
    const selection = await open({
      multiple: false,
      directory: false,
      title: "Choose an ISO or raw disk image",
      filters: [
        { name: "Disk images", extensions: ["iso", "img", "raw", "dmg"] },
        { name: "All files", extensions: ["*"] },
      ],
    });
    if (!selection || Array.isArray(selection)) return null;
    return selection;
  } catch (error) {
    throw normalizeError(error);
  }
}

export async function openExternal(url: string): Promise<void> {
  if (!isTauri()) {
    window.open(url, "_blank", "noopener,noreferrer");
    return;
  }
  try {
    await openUrl(url);
  } catch (error) {
    throw normalizeError(error);
  }
}
