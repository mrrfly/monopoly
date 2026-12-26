import { useEffect, useRef, useState } from "react";
import {
  Building2,
  Dices,
  Gavel,
  Home,
  KeyRound,
  ShieldAlert,
  SkipForward,
} from "lucide-react";
import { JAIL_FINE } from "@/data/board";
import { getMapConfig, getMapTiles } from "@/data/maps";
import {
  getAvailableBankHotels,
  getAvailableBankHouses,
  getCurrentPlayer,
  getPlayerById,
  ownsFullGroup,
} from "@/engine/rules";
import type { GameAction, GameState } from "@/engine/types";
import type { FloatingNotice } from "@/hooks/useMonopolyGame";
import { getTileDisplayName, UI_TEXT, type Locale } from "@/i18n/translations";
import {
  getGaugeZone,
  rollControlledDice,
  type DiceParity,
} from "@/utils/diceControl";
import { sfx } from "@/utils/sound";
import { BoardTile } from "./BoardTile";
import { DiceTray } from "./DiceTray";

interface MonopolyBoardProps {
  state: GameState;
  visualPositions: Record<string, number>;
  trailTileIds: number[];
  movingPlayerId: string | null;
  isDiceRolling: boolean;
  rollingDiceFace: [number, number] | null;
  rollCount: number;
  isAnimating: boolean;
  floatingNotice: FloatingNotice | null;
  locale: Locale;
  onDispatch: (action: GameAction) => void;
  onSelectTile: (tileId: number) => void;
  onOpenManage: () => void;
}

/**
 * Maps tile index (0..39) to 1-indexed CSS grid [row, col] on an 11x11 board.
 */
function getTileGridPosition(tileId: number): {
  row: number;
  col: number;
  side: "bottom" | "left" | "top" | "right" | "corner";
} {
  if (tileId === 0) return { row: 11, col: 11, side: "corner" };
  if (tileId >= 1 && tileId <= 9)
    return { row: 11, col: 11 - tileId, side: "bottom" };
  if (tileId === 10) return { row: 11, col: 1, side: "corner" };
  if (tileId >= 11 && tileId <= 19)
    return { row: 11 - (tileId - 10), col: 1, side: "left" };
  if (tileId === 20) return { row: 1, col: 1, side: "corner" };
  if (tileId >= 21 && tileId <= 29)
    return { row: 1, col: 1 + (tileId - 20), side: "top" };
  if (tileId === 30) return { row: 1, col: 11, side: "corner" };
  return { row: 1 + (tileId - 30), col: 11, side: "right" };
}

const OUTER_TRACK = 1.65;
const TOTAL_TRACK = OUTER_TRACK * 2 + 9; // 12.3

/** Exact % center of 1-indexed track (1..11) for grid `1.65fr repeat(9, 1fr) 1.65fr` */
function getTrackCenterPct(trackIndex: number): number {
  if (trackIndex === 1) return ((OUTER_TRACK / 2) / TOTAL_TRACK) * 100;
  if (trackIndex === 11)
    return ((OUTER_TRACK + 9 + OUTER_TRACK / 2) / TOTAL_TRACK) * 100;
  return ((OUTER_TRACK + (trackIndex - 2) + 0.5) / TOTAL_TRACK) * 100;
}

/**
 * Offsets for multiple players standing on the same tile (in % of board width/height)
 */
const CLUSTER_OFFSETS: Record<number, Array<[number, number]>> = {
  1: [[0, 0]],
  2: [
    [-2.0, -1.5],
    [2.0, 1.5],
  ],
  3: [
    [0, -2.1],
    [-2.1, 1.7],
    [2.1, 1.7],
  ],
  4: [
    [-2.0, -1.9],
    [2.0, -1.9],
    [-2.0, 1.9],
    [2.0, 1.9],
  ],
  5: [
    [-2.1, -2.0],
    [2.1, -2.0],
    [0, 0],
    [-2.1, 2.0],
    [2.1, 2.0],
  ],
  6: [
    [-2.2, -2.0],
    [0, -2.0],
    [2.2, -2.0],
    [-2.2, 2.0],
    [0, 2.0],
    [2.2, 2.0],
  ],
};

export function MonopolyBoard({
  state,
  visualPositions,
  trailTileIds,
  movingPlayerId,
  isDiceRolling,
  rollingDiceFace,
  rollCount,
  isAnimating,
  floatingNotice,
  locale,
  onDispatch,
  onSelectTile,
  onOpenManage,
}: MonopolyBoardProps) {
  const t = UI_TEXT[locale];
  const mapCfg = getMapConfig(state.mapId);
  const mapTiles = getMapTiles(state.mapId);
  const current = getCurrentPlayer(state);
  const availHouses = getAvailableBankHouses(state.properties);
  const availHotels = getAvailableBankHotels(state.properties);
  const isHumanTurn = !current.isBot;

  // LINE Let's Get Rich–style Odd/Even selector + Hold-to-Charge Dice Gauge
  const [parity, setParity] = useState<DiceParity>("any");
  const [isCharging, setIsCharging] = useState<boolean>(false);
  const [gaugePower, setGaugePower] = useState<number>(0);
  const chargeStartRef = useRef<number>(0);
  const chargePowerRef = useRef<number>(0);
  const chargeDirRef = useRef<1 | -1>(1);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);

  const stopChargeLoop = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  useEffect(() => () => stopChargeLoop(), []);

  useEffect(() => {
    if (!isCharging) return;
    const onGlobalPointerUp = () => {
      stopChargeLoop();
      const heldMs = performance.now() - chargeStartRef.current;
      const power = heldMs >= 160 ? chargePowerRef.current : undefined;
      const chosenParity = parity;

      setIsCharging(false);
      setGaugePower(0);
      setParity("any");

      const dice = rollControlledDice(chosenParity, power, state.diceSkinId);
      onDispatch({ type: "ROLL_DICE", dice });
    };
    window.addEventListener("pointerup", onGlobalPointerUp);
    window.addEventListener("pointercancel", onGlobalPointerUp);
    return () => {
      window.removeEventListener("pointerup", onGlobalPointerUp);
      window.removeEventListener("pointercancel", onGlobalPointerUp);
    };
  }, [isCharging, parity, state.diceSkinId, onDispatch]);

  const handleRollPointerDown = () => {
    if (isAnimating || !isHumanTurn || state.phase !== "ROLL") return;
    setIsCharging(true);
    chargeStartRef.current = performance.now();
    chargePowerRef.current = 0;
    chargeDirRef.current = 1;
    lastTickRef.current = 0;
    setGaugePower(0);

    const step = (now: number) => {
      const next = chargePowerRef.current + chargeDirRef.current * 2.6;
      if (next >= 100) {
        chargePowerRef.current = 100;
        chargeDirRef.current = -1;
      } else if (next <= 0) {
        chargePowerRef.current = 0;
        chargeDirRef.current = 1;
      } else {
        chargePowerRef.current = next;
      }
      setGaugePower(Math.round(chargePowerRef.current));

      if (now - lastTickRef.current > 110) {
        lastTickRef.current = now;
        sfx.chargeTick(chargePowerRef.current);
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  };

  const activePlayers = state.players.filter((p) => !p.bankrupt);

  // Group players by their current visual tile to compute non-overlapping cluster offsets
  const tileOccupants: Record<number, string[]> = {};
  for (const p of activePlayers) {
    const pos = visualPositions[p.id] ?? p.position;
    if (!tileOccupants[pos]) tileOccupants[pos] = [];
    tileOccupants[pos].push(p.id);
  }

  const currentVisualPos = visualPositions[current.id] ?? current.position;
  const shownDice = rollingDiceFace ?? state.lastDice;
  const shownDouble =
    !isDiceRolling &&
    shownDice !== null &&
    shownDice[0] === shownDice[1];

  return (
    <div
      className="relative w-full max-w-[min(860px,calc(100vh-88px))] aspect-square mx-auto rounded-2xl overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.65)] border-4 grid"
      style={{
        borderColor: mapCfg.boardFrame,
        backgroundColor: mapCfg.tileBg,
        gridTemplateColumns: `${OUTER_TRACK}fr repeat(9, 1fr) ${OUTER_TRACK}fr`,
        gridTemplateRows: `${OUTER_TRACK}fr repeat(9, 1fr) ${OUTER_TRACK}fr`,
      }}
    >
      {mapTiles.map((tile) => {
        const { row, col, side } = getTileGridPosition(tile.id);
        const prop = state.properties[tile.id];
        const owner = prop?.ownerId
          ? getPlayerById(state, prop.ownerId)
          : undefined;
        const isHighlighted = !current.bankrupt && currentVisualPos === tile.id;
        const isInTrail = trailTileIds.includes(tile.id);
        const isMonopoly =
          tile.type === "country" &&
          owner !== undefined &&
          ownsFullGroup(state.properties, owner.id, tile.group);

        return (
          <div
            key={tile.id}
            style={{ gridRow: row, gridColumn: col }}
            className="min-w-0 min-h-0"
          >
            <BoardTile
              tile={tile}
              property={prop}
              owner={owner}
              isMonopoly={isMonopoly}
              isHighlighted={isHighlighted}
              isInTrail={isInTrail}
              locale={locale}
              mapId={state.mapId}
              tileBg={mapCfg.tileBg}
              side={side}
              onClick={() => onSelectTile(tile.id)}
            />
          </div>
        );
      })}

      {/* Center 9x9 Board Arena */}
      <div
        style={{
          gridRow: "2 / 11",
          gridColumn: "2 / 11",
          backgroundColor: mapCfg.centerBg,
          color: mapCfg.centerInk,
        }}
        className="relative flex flex-col items-center justify-between p-3 sm:p-5 overflow-hidden"
      >
        {/* Subtle decorative inner frame */}
        <div className="pointer-events-none absolute inset-2.5 border border-emerald-900/15 rounded-xl" />

        {/* Floating Feedback Toast */}
        {floatingNotice && (
          <div
            key={floatingNotice.id}
            className={`animate-float-up pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 rounded-full text-xs sm:text-sm font-extrabold shadow-lg border whitespace-nowrap ${
              floatingNotice.tone === "success"
                ? "bg-emerald-600 text-white border-emerald-300"
                : floatingNotice.tone === "danger"
                  ? "bg-rose-600 text-white border-rose-300"
                  : floatingNotice.tone === "money"
                    ? "bg-amber-500 text-amber-950 border-amber-200"
                    : floatingNotice.tone === "card"
                      ? "bg-sky-600 text-white border-sky-300"
                      : "bg-stone-900 text-white border-white/20"
            }`}
          >
            {floatingNotice.text}
          </div>
        )}

        {/* Top Bar: Title + Bank Stock */}
        <div className="w-full flex flex-wrap items-center justify-between gap-2 z-10">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest opacity-65">
              {t.turn} #{state.turn} • {mapCfg.icon}{" "}
              {locale === "id" ? mapCfg.nameId : mapCfg.nameEn}
            </p>
            <h2
              className="text-base sm:text-2xl font-extrabold tracking-tight leading-none"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {t.appTitle}
            </h2>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-bold">
            <span
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-900/10 text-emerald-900"
              title="Stok Rumah di Bank"
            >
              <Home className="w-3.5 h-3.5 text-emerald-700" />
              {availHouses}
            </span>
            <span
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-900/10 text-rose-900"
              title="Stok Hotel di Bank"
            >
              <Building2 className="w-3.5 h-3.5 text-rose-700" />
              {availHotels}
            </span>
          </div>
        </div>

        {/* Decorative Card Deck Stacks (Authentic Monopoly Board Center) */}
        <div className="pointer-events-none hidden sm:flex items-center justify-between w-full px-2 mt-1 z-10">
          <div className="w-24 h-14 rounded-xl bg-sky-100/90 border-2 border-dashed border-sky-400/70 shadow-sm flex flex-col items-center justify-center -rotate-6">
            <span className="text-[9px] font-black uppercase tracking-wider text-sky-900">
              {locale === "id" ? "Dana Umum" : "Community"}
            </span>
            <span className="text-[10px] font-bold text-sky-700">
              ✨ {state.communityDeck.length}
            </span>
          </div>
          <div className="w-24 h-14 rounded-xl bg-amber-100/90 border-2 border-dashed border-orange-400/70 shadow-sm flex flex-col items-center justify-center rotate-6">
            <span className="text-[9px] font-black uppercase tracking-wider text-orange-900">
              {locale === "id" ? "Kesempatan" : "Chance"}
            </span>
            <span className="text-[10px] font-bold text-orange-700">
              ❓ {state.chanceDeck.length}
            </span>
          </div>
        </div>

        {/* Middle: Active Player + Dice + Contextual Action */}
        <div className="flex flex-col items-center justify-center gap-3 z-10 w-full max-w-sm">
          {/* Active Player Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-emerald-900/15 shadow-sm">
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center text-xs border border-white shadow-xs"
              style={{ backgroundColor: current.color }}
            >
              {current.token}
            </span>
            <span className="font-bold text-xs sm:text-sm text-emerald-950">
              {current.name}
            </span>
            <span className="text-xs font-extrabold text-emerald-700">
              ${current.cash.toLocaleString("id-ID")}
            </span>
            {current.inJail && (
              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-900 text-[10px] font-bold">
                Penjara
              </span>
            )}
          </div>

          {/* Dice (scaled slightly on narrow mobile screens to keep center clean) */}
          <div className="scale-75 sm:scale-100 origin-center -my-2 sm:my-0">
            <DiceTray
              dice={shownDice}
              isDouble={shownDouble}
              isRolling={isDiceRolling}
              rollCount={rollCount}
              skinId={state.diceSkinId}
            />
          </div>

          {/* Main Action Controls (on mobile < sm, Roll/EndTurn live in the thumb-friendly bottom dock) */}
          <div className="w-full hidden sm:flex flex-col items-center gap-2">
            {isAnimating && (
              <div className="px-4 py-2 rounded-xl bg-emerald-700/15 border border-emerald-700/25 text-emerald-950 text-xs font-bold">
                {isDiceRolling
                  ? `${current.token} ${current.name} ${locale === "id" ? "melempar dadu..." : "is rolling..."}`
                  : `${current.token} ${current.name} → ${
                      state.mapId === "world" || !state.mapId
                        ? getTileDisplayName(
                            currentVisualPos,
                            mapTiles[currentVisualPos]?.name ?? "",
                            locale,
                          )
                        : (mapTiles[currentVisualPos]?.name ?? "")
                    }`}
              </div>
            )}

            {!isAnimating &&
              !isHumanTurn &&
              state.phase !== "AUCTION" &&
              state.phase !== "DEBT_RESOLUTION" && (
                <div className="px-4 py-2 rounded-xl bg-emerald-900/10 text-emerald-900 text-xs font-semibold animate-pulse">
                  {current.name} (Bot) sedang berpikir...
                </div>
              )}

            {!isAnimating && isHumanTurn && state.phase === "ROLL" && (
              <div className="flex flex-col items-center gap-2 w-full">
                {/* Odd / Even Selector (LINE Let's Get Rich style) */}
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-emerald-950/10 border border-emerald-900/15">
                  {(
                    [
                      { id: "any", label: locale === "id" ? "Acak" : "Any" },
                      { id: "odd", label: locale === "id" ? "Ganjil" : "Odd" },
                      { id: "even", label: locale === "id" ? "Genap" : "Even" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        sfx.click();
                        setParity(opt.id);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                        parity === opt.id
                          ? opt.id === "odd"
                            ? "bg-amber-500 text-amber-950 shadow-xs"
                            : opt.id === "even"
                              ? "bg-sky-600 text-white shadow-xs"
                              : "bg-emerald-800 text-white shadow-xs"
                          : "text-emerald-950/65 hover:text-emerald-950"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {/* Power Gauge Bar (fixed height slot so Roll button never shifts) */}
                <div className="w-full max-w-[230px] h-8 flex flex-col justify-center">
                  {isCharging ? (
                    <div className="space-y-1">
                      <div className="h-3 w-full rounded-full bg-emerald-950/15 overflow-hidden border border-emerald-900/20 relative">
                        <div
                          className="h-full rounded-full transition-none"
                          style={{
                            width: `${gaugePower}%`,
                            background:
                              gaugePower < 34
                                ? "linear-gradient(90deg, #10b981, #34d399)"
                                : gaugePower < 68
                                  ? "linear-gradient(90deg, #10b981, #f59e0b)"
                                  : "linear-gradient(90deg, #f59e0b, #ef4444)",
                          }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] font-extrabold text-emerald-950/80 px-0.5">
                        <span>2–5</span>
                        <span className="text-emerald-800">
                          {locale === "id"
                            ? getGaugeZone(gaugePower).labelId
                            : getGaugeZone(gaugePower).labelEn}
                        </span>
                        <span>9–12</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-center text-[10px] font-semibold text-emerald-950/55">
                      {locale === "id"
                        ? "Tahan tombol dadu untuk atur kekuatan lemparan"
                        : "Hold roll button to charge throw power"}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onPointerDown={handleRollPointerDown}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-bold text-sm shadow-md transition select-none touch-none cursor-pointer ${
                      isCharging
                        ? "bg-amber-600 scale-95 ring-4 ring-amber-400/40"
                        : "bg-emerald-700 hover:bg-emerald-600"
                    }`}
                  >
                    <Dices className="w-4 h-4" />
                    {isCharging
                      ? locale === "id"
                        ? "Lepas untuk Lempar!"
                        : "Release to Roll!"
                      : current.inJail
                        ? t.rollJail
                        : parity === "odd"
                          ? `${t.rollDice} (${locale === "id" ? "Ganjil" : "Odd"})`
                          : parity === "even"
                            ? `${t.rollDice} (${locale === "id" ? "Genap" : "Even"})`
                            : t.rollDice}
                  </button>

                  {current.inJail && current.cash >= JAIL_FINE && (
                    <button
                      type="button"
                      onClick={() => onDispatch({ type: "PAY_JAIL_FINE" })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow transition cursor-pointer"
                    >
                      {t.payFine} ${JAIL_FINE}
                    </button>
                  )}

                  {current.inJail && current.jailCards.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onDispatch({ type: "USE_JAIL_CARD" })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow transition cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      {t.useJailCard}
                    </button>
                  )}
                </div>
              </div>
            )}

            {!isAnimating && isHumanTurn && state.phase === "END_TURN" && (
              <button
                type="button"
                onClick={() => onDispatch({ type: "END_TURN" })}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-sm shadow-md transition cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
                {t.endTurn}
              </button>
            )}

            {!isAnimating &&
              state.phase === "DEBT_RESOLUTION" &&
              state.debt && (
                <div className="w-full p-3 rounded-xl bg-rose-100 border border-rose-300 text-rose-950 text-center space-y-2">
                  <div className="flex items-center justify-center gap-1.5 font-bold text-xs">
                    <ShieldAlert className="w-4 h-4 text-rose-700" />
                    Utang ${state.debt.amount} ({state.debt.reason})
                  </div>
                  {!getPlayerById(state, state.debt.debtorId)?.isBot && (
                    <div className="flex flex-wrap justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={onOpenManage}
                        className="px-3 py-1.5 rounded-lg bg-white border border-rose-300 text-rose-900 text-xs font-bold hover:bg-rose-50 cursor-pointer"
                      >
                        Jual / Gadai Aset
                      </button>
                      <button
                        type="button"
                        disabled={
                          (getPlayerById(state, state.debt.debtorId)?.cash ??
                            0) < state.debt.amount
                        }
                        onClick={() => onDispatch({ type: "PAY_DEBT" })}
                        className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                      >
                        Bayar Utang
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onDispatch({ type: "DECLARE_BANKRUPTCY" })
                        }
                        className="px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Bangkrut
                      </button>
                    </div>
                  )}
                </div>
              )}

            {!isAnimating && state.phase === "AUCTION" && state.auction && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-100 border border-amber-300 text-amber-950 text-xs font-bold">
                <Gavel className="w-3.5 h-3.5" />
                Lelang berlangsung untuk{" "}
                {mapTiles[state.auction.tileId]?.name}
              </div>
            )}
          </div>
        </div>

        {/* Bottom: Latest Event Ticker */}
        <div className="w-full z-10">
          {state.logs[0] && (
            <div className="px-2 sm:px-3 py-1 sm:py-2 rounded-lg sm:rounded-xl bg-white/80 border border-emerald-900/10 text-[9px] sm:text-xs font-medium text-emerald-950/90 text-center truncate">
              {state.logs[0].text}
            </div>
          )}
        </div>
      </div>

      {/* Animated Player Tokens Overlay Layer */}
      <div className="pointer-events-none absolute inset-0 z-30">
        {activePlayers.map((player) => {
          const pos = visualPositions[player.id] ?? player.position;
          const { row, col } = getTileGridPosition(pos);
          const occupants = tileOccupants[pos] ?? [player.id];
          const slotIdx = occupants.indexOf(player.id);
          const offsets =
            CLUSTER_OFFSETS[Math.min(6, occupants.length)] ??
            CLUSTER_OFFSETS[1];
          const [dx, dy] = offsets[slotIdx] ?? [0, 0];

          const leftPct = getTrackCenterPct(col) + dx;
          const topPct = getTrackCenterPct(row) + dy;
          const isCurrent = player.id === current.id;
          const isMoving = player.id === movingPlayerId;

          return (
            <div
              key={player.id}
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
                zIndex: isMoving ? 50 : isCurrent ? 40 : 30,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-250 ease-out"
            >
              <div className="relative flex flex-col items-center">
                {/* Active player pulse halo */}
                {isCurrent && (
                  <span
                    className="absolute inset-0 rounded-full animate-ping opacity-55"
                    style={{ backgroundColor: player.color }}
                  />
                )}

                {/* Pawn Piece */}
                <div
                  key={isMoving ? `${player.id}-${pos}` : player.id}
                  className={`relative w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-sm sm:text-lg border-[2.5px] border-white shadow-[0_5px_12px_rgba(0,0,0,0.48)] transition-transform duration-200 ${
                    isMoving
                      ? "animate-pawn-hop"
                      : isCurrent
                        ? "scale-110"
                        : "scale-100"
                  }`}
                  style={{ backgroundColor: player.color }}
                  title={`${player.name} ($${player.cash})`}
                >
                  <span className="drop-shadow-xs leading-none">
                    {player.token}
                  </span>
                </div>

                {/* Compact Name Tag for active/moving player */}
                {(isCurrent || isMoving) && (
                  <span
                    className="mt-0.5 px-1.5 py-0.5 rounded-full text-[8px] sm:text-[9px] font-extrabold text-white shadow whitespace-nowrap leading-none border border-white/60"
                    style={{ backgroundColor: player.color }}
                  >
                    {player.name}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
