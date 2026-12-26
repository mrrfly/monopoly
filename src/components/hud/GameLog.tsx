import type { LogEntry } from "@/engine/types";
import type { ThemeMode } from "@/utils/theme";

interface GameLogProps {
  logs: LogEntry[];
  title?: string;
  theme?: ThemeMode;
}

const DARK_TONE: Record<LogEntry["tone"], string> = {
  info: "text-white/75",
  money: "text-amber-300",
  danger: "text-rose-300",
  card: "text-sky-300",
  success: "text-emerald-300",
};

const LIGHT_TONE: Record<LogEntry["tone"], string> = {
  info: "text-stone-700",
  money: "text-amber-800 font-medium",
  danger: "text-rose-700 font-medium",
  card: "text-sky-800 font-medium",
  success: "text-emerald-800 font-medium",
};

export function GameLog({
  logs,
  title = "Riwayat Permainan",
  theme = "dark",
}: GameLogProps) {
  const toneMap = theme === "light" ? LIGHT_TONE : DARK_TONE;

  return (
    <div
      className="rounded-2xl border p-3 flex flex-col max-h-56"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <h3
        className="text-xs font-bold uppercase tracking-wider mb-2"
        style={{ color: "var(--text-muted)" }}
      >
        {title}
      </h3>
      <div className="overflow-y-auto space-y-1.5 pr-1 text-xs">
        {logs.map((entry) => (
          <div key={entry.id} className="flex gap-2 leading-snug">
            <span
              className="font-mono text-[10px] shrink-0 mt-0.5"
              style={{ color: "var(--text-faint)" }}
            >
              #{entry.turn}
            </span>
            <span className={toneMap[entry.tone]}>{entry.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
