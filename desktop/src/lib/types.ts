/** Mirrors the camelCase serde models in bootjey-core. */

export type PartitionScheme = "mbr" | "gpt";

export interface DeviceInfo {
  id: string;
  path: string;
  displayName: string;
  vendor: string | null;
  model: string | null;
  serial: string | null;
  sizeBytes: number;
  removable: boolean;
  isSystem: boolean;
  bus: string;
  connection: string;
  partitionScheme: string | null;
  filesystems: string[];
  mountpoints: string[];
  identity: string;
}

export interface ImageInfo {
  path: string;
  fileName: string;
  sizeBytes: number;
  format: string;
  isIso9660: boolean;
  hasElTorito: boolean;
  supportsUefi: boolean;
  supportsLegacy: boolean;
  partitionScheme: string | null;
  volumeLabel: string | null;
  family: string;
  bootModes: string;
  warnings: string[];
}

export interface ValidationReport {
  device: DeviceInfo;
  image: ImageInfo;
  effectiveScheme: string | null;
  plan: string[];
  warnings: string[];
}

export interface WriteRequest {
  deviceId: string;
  deviceIdentity: string;
  deviceSizeBytes: number;
  imagePath: string;
  confirmation: string;
  acknowledgeErase: boolean;
  verify: boolean;
  scheme: string;
}

export type ProgressPhase =
  | "preparing"
  | "unmounting"
  | "writing"
  | "syncing"
  | "verifying"
  | "done";

export interface ProgressEvent {
  phase: ProgressPhase;
  bytesDone: number;
  totalBytes: number;
  percent: number;
  message: string;
}

export interface WriteOutcome {
  bytesWritten: number;
  verified: boolean;
  sha256: string;
  durationMs: number;
}

export interface AppInfo {
  name: string;
  version: string;
  coreVersion: string;
  platform: string;
  elevated: boolean;
  logPath: string;
  dataDir: string;
  backend: string;
}

export interface LogContents {
  path: string;
  lines: string[];
}

export interface ApiError {
  code: string;
  message: string;
}
