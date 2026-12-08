import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "../lib/format";
import { useTheme, type ThemeMode } from "../lib/theme";

const options: Array<{ mode: ThemeMode; label: string; Icon: typeof Sun }> = [
  { mode: "light", label: "Light", Icon: Sun },
  { mode: "dark", label: "Dark", Icon: Moon },
  { mode: "system", label: "System", Icon: Monitor },
];

export function ThemeToggle() {
  const { mode, setMode } = useTheme();
  return (
    <div
      role="group"
      aria-label="Colour theme"
      className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5 dark:border-white/10 dark:bg-white/5"
    >
      {options.map(({ mode: option, label, Icon }) => (
        <button
          key={option}
          type="button"
          onClick={() => setMode(option)}
          title={`${label} theme`}
          aria-pressed={mode === option}
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-md transition",
            mode === option
              ? "bg-brand-600 text-white"
              : "text-slate-400 hover:text-slate-700 dark:hover:text-white",
          )}
        >
          <Icon className="h-3.5 w-3.5" />
          <span className="sr-only">{label}</span>
        </button>
      ))}
    </div>
  );
}
