import {
  CheckCircle2,
  Circle,
  Clock3,
  HardDrive,
  Info,
  LayoutDashboard,
  ScrollText,
  Settings,
  ShieldCheck,
  Usb,
} from "lucide-react";
import { LogoMark } from "./Logo";

function MiniProgress() {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium">
        <span className="text-slate-300">Writing image</span>
        <span className="font-mono text-brand-300">68%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-brand-500 to-sky-400" />
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-500">
        <span>4.05 GB / 5.96 GB</span>
        <span>3m 12s remaining</span>
      </div>
    </div>
  );
}

/**
 * A purely presentational preview of the desktop UI. It carries a visible
 * "preview" label so it is never mistaken for a live screenshot.
 */
export function AppPreview() {
  return (
    <div className="relative">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-tr from-brand-600/25 via-sky-400/10 to-transparent blur-2xl" />

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1424] shadow-[0_40px_100px_-30px_rgba(2,6,23,0.9)]">
        {/* window chrome */}
        <div className="flex items-center gap-2 border-b border-white/[0.07] bg-[#0a101d] px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/80" />
          <div className="ml-3 flex items-center gap-2 text-[11px] font-medium text-slate-400">
            <LogoMark className="h-4 w-4" />
            Universal USB Creator
          </div>
          <span className="ml-auto rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
            Preview
          </span>
        </div>

        <div className="flex min-h-[340px]">
          {/* sidebar */}
          <aside className="hidden w-12 shrink-0 flex-col items-center gap-1 border-r border-white/[0.07] bg-[#0a101d] py-4 sm:flex">
            <span className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600/20 text-brand-300">
              <LayoutDashboard className="h-4 w-4" />
            </span>
            {[Usb, HardDrive, ScrollText, Settings, Info].map((Icon, index) => (
              <span
                key={index}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600"
              >
                <Icon className="h-4 w-4" />
              </span>
            ))}
          </aside>

          <div className="flex-1 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[15px] font-semibold text-white">Create bootable USB</h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Ubuntu 24.04 LTS · GPT · UEFI
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                <ShieldCheck className="h-3 w-3" /> Safe target
              </span>
            </div>

            <div className="mt-4 grid gap-3">
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Target device
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">/dev/sdb</span>
                </div>
                <div className="mt-2 flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500/15 text-brand-300">
                    <Usb className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-medium text-slate-200">
                      SanDisk Ultra USB 3.0
                    </p>
                    <p className="text-[10px] text-slate-500">28.7 GB · Removable</p>
                  </div>
                  <Circle className="ml-auto h-2 w-2 fill-emerald-400 text-emerald-400" />
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Image
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">5.96 GB</span>
                </div>
                <p className="mt-2 truncate font-mono text-[11px] text-slate-300">
                  ubuntu-24.04-desktop-amd64.iso
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-brand-400/40 bg-brand-500/10 px-3 py-2">
                  <p className="text-[10px] font-semibold text-brand-200">GPT</p>
                  <p className="text-[9px] text-brand-300/70">UEFI · recommended</p>
                </div>
                <div className="rounded-lg border border-white/[0.08] px-3 py-2 opacity-60">
                  <p className="text-[10px] font-semibold text-slate-300">MBR</p>
                  <p className="text-[9px] text-slate-500">Legacy BIOS</p>
                </div>
              </div>

              <MiniProgress />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-white/[0.07] bg-[#0a101d] px-4 py-2.5 text-[10px] text-slate-500">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          Device re-checked immediately before writing
          <span className="ml-auto inline-flex items-center gap-1">
            <Clock3 className="h-3 w-3" /> 2 passes
          </span>
        </div>
      </div>

      <p className="mt-3 text-center text-[11px] text-slate-500 dark:text-slate-500">
        Illustrative interface preview — the shipping app reads your real devices and images.
      </p>
    </div>
  );
}
