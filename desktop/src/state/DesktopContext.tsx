import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import * as api from "../lib/tauri";
import type { AppInfo, DeviceInfo, ImageInfo } from "../lib/types";

const VERIFY_KEY = "bootjey-desktop-verify";

type DesktopContextValue = {
  backendAvailable: boolean;
  appInfo: AppInfo | null;
  appInfoError: string | null;
  devices: DeviceInfo[];
  devicesLoading: boolean;
  devicesError: string | null;
  refreshDevices: () => Promise<void>;
  selectedDeviceId: string | null;
  selectedDevice: DeviceInfo | null;
  selectDevice: (id: string | null) => void;
  image: ImageInfo | null;
  imageLoading: boolean;
  imageError: string | null;
  chooseImage: () => Promise<void>;
  inspectImage: (path: string) => Promise<void>;
  clearImage: () => void;
  verifyDefault: boolean;
  setVerifyDefault: (value: boolean) => void;
};

const DesktopContext = createContext<DesktopContextValue | null>(null);

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unexpected error";
}

function readVerifyDefault(): boolean {
  try {
    const stored = localStorage.getItem(VERIFY_KEY);
    if (stored === "false") return false;
    if (stored === "true") return true;
  } catch {
    // Default below.
  }
  return true;
}

export function DesktopProvider({ children }: { children: React.ReactNode }) {
  const backendAvailable = api.isTauri();
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);
  const [appInfoError, setAppInfoError] = useState<string | null>(null);
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [devicesLoading, setDevicesLoading] = useState(false);
  const [devicesError, setDevicesError] = useState<string | null>(null);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [image, setImage] = useState<ImageInfo | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [verifyDefault, setVerifyDefaultState] = useState(readVerifyDefault);

  const refreshDevices = useCallback(async () => {
    if (!backendAvailable) return;
    setDevicesLoading(true);
    setDevicesError(null);
    try {
      const found = await api.listDevices();
      setDevices(found);
      setSelectedDeviceId((current) =>
        current && found.some((device) => device.id === current) ? current : null,
      );
    } catch (error) {
      setDevicesError(errorMessage(error));
    } finally {
      setDevicesLoading(false);
    }
  }, [backendAvailable]);

  useEffect(() => {
    if (!backendAvailable) return;
    let cancelled = false;
    api
      .appInfo()
      .then((info) => {
        if (!cancelled) setAppInfo(info);
      })
      .catch((error) => {
        if (!cancelled) setAppInfoError(errorMessage(error));
      });
    void refreshDevices();
    return () => {
      cancelled = true;
    };
  }, [backendAvailable, refreshDevices]);

  const selectDevice = useCallback((id: string | null) => {
    setSelectedDeviceId(id);
  }, []);

  const inspectImage = useCallback(async (path: string) => {
    setImageLoading(true);
    setImageError(null);
    try {
      const info = await api.inspectImage(path);
      setImage(info);
    } catch (error) {
      setImage(null);
      setImageError(errorMessage(error));
    } finally {
      setImageLoading(false);
    }
  }, []);

  const chooseImage = useCallback(async () => {
    setImageError(null);
    try {
      const path = await api.chooseImage();
      if (path) await inspectImage(path);
    } catch (error) {
      setImageError(errorMessage(error));
    }
  }, [inspectImage]);

  const clearImage = useCallback(() => {
    setImage(null);
    setImageError(null);
  }, []);

  const setVerifyDefault = useCallback((value: boolean) => {
    setVerifyDefaultState(value);
    try {
      localStorage.setItem(VERIFY_KEY, String(value));
    } catch {
      // Preference is best-effort.
    }
  }, []);

  const selectedDevice = useMemo(
    () => devices.find((device) => device.id === selectedDeviceId) ?? null,
    [devices, selectedDeviceId],
  );

  const value = useMemo<DesktopContextValue>(
    () => ({
      backendAvailable,
      appInfo,
      appInfoError,
      devices,
      devicesLoading,
      devicesError,
      refreshDevices,
      selectedDeviceId,
      selectedDevice,
      selectDevice,
      image,
      imageLoading,
      imageError,
      chooseImage,
      inspectImage,
      clearImage,
      verifyDefault,
      setVerifyDefault,
    }),
    [
      backendAvailable,
      appInfo,
      appInfoError,
      devices,
      devicesLoading,
      devicesError,
      refreshDevices,
      selectedDeviceId,
      selectedDevice,
      selectDevice,
      image,
      imageLoading,
      imageError,
      chooseImage,
      inspectImage,
      clearImage,
      verifyDefault,
      setVerifyDefault,
    ],
  );

  return <DesktopContext.Provider value={value}>{children}</DesktopContext.Provider>;
}

export function useDesktop(): DesktopContextValue {
  const value = useContext(DesktopContext);
  if (!value) throw new Error("useDesktop must be used inside DesktopProvider");
  return value;
}
