import { describe, expect, it } from "vitest";
import {
  classifyAsset,
  collectDownloads,
  findCompanion,
  primaryDownload,
  type GithubAsset,
} from "./releases";

const asset = (name: string, size = 1024): GithubAsset => ({
  name,
  size,
  browser_download_url: `https://github.com/example/releases/download/v1/${name}`,
});

describe("classifyAsset", () => {
  it("classifies Windows installers", () => {
    const exe = classifyAsset(asset("BootJey_0.1.0_x64-setup.exe"));
    expect(exe).toMatchObject({ platform: "windows", arch: "x64", kind: "installer" });

    const msi = classifyAsset(asset("BootJey_0.1.0_x64_en-US.msi"));
    expect(msi).toMatchObject({ platform: "windows", arch: "x64", kind: "installer" });
  });

  it("classifies macOS installers and Apple Silicon", () => {
    const dmg = classifyAsset(asset("BootJey_0.1.0_aarch64.dmg"));
    expect(dmg).toMatchObject({ platform: "macos", arch: "arm64", kind: "installer" });

    const universal = classifyAsset(asset("BootJey_0.1.0_universal.dmg"));
    expect(universal).toMatchObject({ platform: "macos", arch: "universal" });

    const pkg = classifyAsset(asset("BootJey_0.1.0_arm64.pkg"));
    expect(pkg).toMatchObject({ platform: "macos", arch: "arm64", kind: "installer" });
  });

  it("classifies Linux packages", () => {
    expect(classifyAsset(asset("BootJey_0.1.0_amd64.AppImage"))).toMatchObject({
      platform: "linux",
      arch: "x64",
      kind: "installer",
    });
    expect(classifyAsset(asset("bootjey_0.1.0_amd64.deb"))).toMatchObject({
      platform: "linux",
      kind: "installer",
    });
    expect(classifyAsset(asset("bootjey-0.1.0-1.x86_64.rpm"))).toMatchObject({
      platform: "linux",
      arch: "x64",
    });
  });

  it("rejects unrelated files and flags signatures", () => {
    expect(classifyAsset(asset("source.zip"))).toBeNull();
    expect(classifyAsset(asset("latest.json"))).toMatchObject({ kind: "metadata" });
    expect(classifyAsset(asset("BootJey_0.1.0_x64-setup.exe.sig"))).toMatchObject({
      kind: "signature",
    });
  });

  it("never invents a download URL", () => {
    const result = classifyAsset(asset("BootJey_0.1.0_x64-setup.exe"));
    expect(result?.url).toBe(
      "https://github.com/example/releases/download/v1/BootJey_0.1.0_x64-setup.exe",
    );
  });
});

describe("collectDownloads", () => {
  it("groups assets by platform with a stable preference order", () => {
    const downloads = collectDownloads([
      asset("BootJey_0.1.0_x64.dmg"),
      asset("BootJey_aarch64.dmg"),
      asset("BootJey_universal.dmg"),
      asset("BootJey_x64-setup.exe"),
      asset("BootJey_amd64.AppImage"),
      asset("BootJey_amd64.deb"),
      asset("BootJey-0.1.0-1.x86_64.rpm"),
      asset("BootJey.deb.sig"),
    ]);

    expect(downloads.macos.map((a) => a.arch)).toEqual(["universal", "arm64", "x64"]);
    expect(downloads.windows).toHaveLength(1);
    expect(downloads.linux.map((a) => a.filename)).toEqual([
      "BootJey_amd64.deb",
      "BootJey-0.1.0-1.x86_64.rpm",
      "BootJey_amd64.AppImage",
    ]);
    expect(primaryDownload(downloads, "linux")?.filename).toBe("BootJey_amd64.deb");
  });

  it("returns null for a platform with no published build", () => {
    const downloads = collectDownloads([asset("BootJey_x64-setup.exe")]);
    expect(primaryDownload(downloads, "macos")).toBeNull();
  });
});

describe("findCompanion", () => {
  it("finds a checksum for an installer", () => {
    const installer = asset("BootJey_0.1.0_amd64.AppImage");
    const assets = [installer, asset("BootJey_0.1.0_amd64.AppImage.sha256")];
    expect(findCompanion(assets, installer.name, ["checksum"])?.filename).toBe(
      "BootJey_0.1.0_amd64.AppImage.sha256",
    );
  });
});
