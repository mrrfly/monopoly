import { useEffect, useRef, useState } from "react";
import { Bot, KeyRound, Skull } from "lucide-react";
import { COLOR_GROUP_META } from "@/data/board";
import { getMapTiles } from "@/data/maps";
import {
  calculatePlayerNetWorth,
  getPlayerTileIds,
  ownsFullGroup,
} from "@/engine/rules";
import type { GameState } from "@/engine/types";
import { getTileDisplayName, UI_TEXT, type Locale } from "@/i18n/translations";
import type { ThemeMode } from "@/utils/theme";

interface PlayerSidebarProps {
  state: GameState;
  locale: Locale;
  theme: ThemeMode;
  onSelectTile: (tileId: number) => void;
}

interface CashDelta {
  id: number;
  amount: number;
}

export function PlayerSidebar({
  state,
  locale,
  theme,
  onSelectTile,
}: PlayerSidebarProps) {
  const t = UI_TEXT[locale];
  const isLight = theme === "light";
  const mapTiles = getMapTiles(state.mapId);
  const prevCashRef = useRef<Record<string, number>>({});
  const deltaIdRef = useRef<number>(1);
  const [deltas, setDeltas] = useState<Record<string, CashDelta>>({});

  useEffect(() => {
    const updates: Record<string, CashDelta> = {};
    for (const p of state.players) {
      const prev = prevCashRef.current[p.id];
      if (prev !== undefined && prev !== p.cash) {
        updates[p.id] = { id: deltaIdRef.current++, amount: p.cash - prev };
      }
      prevCashRef.current[p.id] = p.cash;
    }

    if (Object.keys(updates).length > 0) {
      setDeltas((curr) => ({ ...curr, ...updates }));
      const ids = Object.fromEntries(
        Object.entries(updates).map(([k, v]) => [k, v.id]),
      );
      const timer = window.setTimeout(() => {
        setDeltas((curr) => {
          const next = { ...curr };
          for (const [pid, did] of Object.entries(ids)) {
            if (next[pid]?.id === did) delete next[pid];
          }
          return next;
        });
      }, 1500);
      return () => window.clearTimeout(timer);
    }
  }, [state.players]);

  return (
    <div className="space-y-2.5">
      {state.players.map((player, idx) => {
        const isCurrent = idx === state.currentPlayerIndex && !player.bankrupt;
        const ownedIds = getPlayerTileIds(state, player.id);
        const netWorth = calculatePlayerNetWorth(state, player.id);
        const delta = deltas[player.id];
        const posTile = mapTiles[player.position];

        return (
          <div
            key={player.id}
            className={`relative p-3 rounded-2xl border transition ${
              player.bankrupt
                ? "opacity-45"
                : isCurrent
                  ? isLight
                    ? "border-emerald-500 shadow-md"
                    : "border-emerald-400/50 shadow-lg shadow-emerald-950/40"
                  : ""
            }`}
            style={{
              backgroundColor: player.bankrupt
                ? "var(--bg-surface-inner)"
                : isCurrent
                  ? "var(--bg-surface-active)"
                  : "var(--bg-surface)",
              borderColor: isCurrent ? undefined : "var(--border-subtle)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-base border-2 border-white/80 shrink-0 shadow-xs"
                  style={{ backgroundColor: player.color }}
                >
                  {player.token}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-sm truncate">
                      {player.name}
                    </span>
                    {player.isBot && (
                      <Bot
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isLight ? "text-amber-600" : "text-amber-300"
                        }`}
                      />
                    )}
                    {player.inJail && !player.bankrupt && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          isLight
                            ? "bg-amber-200 text-amber-950"
                            : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {t.jail}
                      </span>
                    )}
                    {player.bankrupt && (
                      <span
                        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          isLight
                            ? "bg-rose-200 text-rose-900"
                            : "bg-rose-500/20 text-rose-300"
                        }`}
                      >
                        <Skull className="w-3 h-3" /> {t.bankrupt}
                      </span>
                    )}
                  </div>
                  <div
                    className="text-[11px] truncate"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {posTile
                      ? getTileDisplayName(posTile.id, posTile.name, locale)
                      : ""}{" "}
                    • {t.netWorth} ${netWorth.toLocaleString("id-ID")}
                  </div>
                </div>
              </div>

              <div className="relative text-right shrink-0">
                {/* Floating Cash Delta Badge */}
                {delta && (
                  <span
                    key={delta.id}
                    className={`animate-float-up pointer-events-none absolute -top-5 right-0 px-1.5 py-0.5 rounded-full text-[11px] font-extrabold shadow whitespace-nowrap ${
                      delta.amount > 0
                        ? "bg-emerald-500 text-emerald-950"
                        : "bg-rose-500 text-white"
                    }`}
                  >
                    {delta.amount > 0
                      ? `+$${delta.amount}`
                      : `-$${Math.abs(delta.amount)}`}
                  </span>
                )}

                <div
                  className={`font-extrabold text-base ${
                    isLight ? "text-emerald-700" : "text-emerald-300"
                  }`}
                >
                  ${player.cash.toLocaleString("id-ID")}
                </div>
                {player.jailCards.length > 0 && (
                  <div
                    className={`inline-flex items-center gap-0.5 text-[10px] font-semibold ${
                      isLight ? "text-sky-700" : "text-sky-300"
                    }`}
                  >
                    <KeyRound className="w-3 h-3" />×{player.jailCards.length}
                  </div>
                )}
              </div>
            </div>

            {/* Owned properties strip */}
            {ownedIds.length > 0 && !player.bankrupt && (
              <div
                className="mt-2.5 pt-2 border-t flex flex-wrap gap-1"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                {ownedIds.map((tid) => {
                  const tile = mapTiles[tid];
                  const prop = state.properties[tid];
                  const isMonopoly =
                    tile.type === "country" &&
                    ownsFullGroup(state.properties, player.id, tile.group);
                  const bg =
                    tile.type === "country"
                      ? COLOR_GROUP_META[tile.group].hex
                      : tile.type === "airport"
                        ? "#475569"
                        : "#0284c7";
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => onSelectTile(tid)}
                      title={`${getTileDisplayName(tile.id, tile.name, locale)}${
                        isMonopoly ? " ★ Monopoli" : ""
                      }${prop?.mortgaged ? " (Gadai)" : ""}`}
                      className={`h-4 px-1.5 rounded text-[9px] font-bold text-white flex items-center gap-0.5 hover:brightness-110 transition cursor-pointer ${
                        prop?.mortgaged ? "opacity-40 line-through" : ""
                      } ${isMonopoly ? "ring-1 ring-amber-300" : ""}`}
                      style={{ backgroundColor: bg }}
                    >
                      <span>
                        {tile.flag ?? (tile.type === "utility" ? "⚡" : "✈️")}
                      </span>
                      {isMonopoly && prop.houses === 0 && (
                        <span className="text-amber-200">★</span>
                      )}
                      {prop && prop.houses > 0 && (
                        <span>{prop.houses === 5 ? "H" : prop.houses}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
