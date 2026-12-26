import { Droplets, HelpCircle, Landmark, Plane, Sparkles, Zap } from "lucide-react";
import {
  COLOR_GROUP_META,
  isOwnableTile,
  type BoardTile as BoardTileData,
} from "@/data/board";
import type { MapId } from "@/data/maps";
import type { Player, PropertyState } from "@/engine/types";
import { getTileDisplayName, type Locale } from "@/i18n/translations";

interface BoardTileProps {
  tile: BoardTileData;
  property?: PropertyState;
  owner?: Player;
  isMonopoly?: boolean;
  isHighlighted: boolean;
  isInTrail?: boolean;
  locale: Locale;
  mapId?: MapId;
  tileBg?: string;
  side: "bottom" | "left" | "top" | "right" | "corner";
  onClick: () => void;
}

export function BoardTile({
  tile,
  property,
  owner,
  isMonopoly,
  isHighlighted,
  isInTrail,
  locale,
  mapId = "world",
  tileBg = "#f5f0e4",
  side,
  onClick,
}: BoardTileProps) {
  const isMortgaged = property?.mortgaged ?? false;
  const houses = property?.houses ?? 0;

  const groupMeta =
    tile.type === "country" ? COLOR_GROUP_META[tile.group] : null;

  const displayName =
    mapId === "world"
      ? getTileDisplayName(tile.id, tile.shortName ?? tile.name, locale, true)
      : (tile.shortName ?? tile.name);
  const fullName =
    mapId === "world"
      ? getTileDisplayName(tile.id, tile.name, locale, false)
      : tile.name;

  // Color strip placement depends on board edge
  const stripPositionClass =
    side === "bottom"
      ? "top-0 left-0 right-0 h-[19%]"
      : side === "top"
        ? "bottom-0 left-0 right-0 h-[19%]"
        : side === "left"
          ? "top-0 bottom-0 right-0 w-[19%]"
          : side === "right"
            ? "top-0 bottom-0 left-0 w-[19%]"
            : "";

  const contentPaddingClass =
    tile.type !== "country"
      ? "p-0.5 sm:p-1"
      : side === "bottom"
        ? "pt-[23%] px-0.5 pb-1"
        : side === "top"
          ? "pb-[23%] px-0.5 pt-1"
          : side === "left"
            ? "pr-[23%] pl-0.5 py-0.5"
            : "pl-[23%] pr-0.5 py-0.5";

  return (
    <button
      type="button"
      onClick={onClick}
      style={{ backgroundColor: isHighlighted ? "#e6f7eb" : isInTrail ? "#edf9f0" : tileBg }}
      className={`relative w-full h-full hover:brightness-103 text-stone-900 border border-stone-400/70 flex flex-col items-center justify-between overflow-hidden transition-colors duration-200 cursor-pointer select-none ${
        isHighlighted
          ? "ring-2 ring-inset ring-emerald-600 z-10"
          : isInTrail
            ? "ring-1 ring-inset ring-emerald-400/70"
            : ""
      } ${isMortgaged ? "opacity-70" : ""}`}
      title={`${fullName}${isOwnableTile(tile) ? ` ($${tile.price})` : ""}${
        isMonopoly ? " ★ Monopoli" : ""
      }`}
    >
      {/* Color group header strip */}
      {groupMeta && (
        <div
          className={`absolute flex items-center justify-center gap-0.5 ${stripPositionClass}`}
          style={{ backgroundColor: groupMeta.hex }}
        >
          {/* Monopoly star when owned as full set with no buildings yet */}
          {isMonopoly && houses === 0 && (
            <span
              className="text-[10px] sm:text-xs font-black text-amber-200 drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)] leading-none"
              title="Monopoli (Sewa 2×)"
            >
              ★
            </span>
          )}

          {/* Houses (1-4) */}
          {houses > 0 && houses < 5 && (
            <div
              className={`flex gap-0.5 ${
                side === "left" || side === "right" ? "flex-col" : "flex-row"
              }`}
            >
              {Array.from({ length: houses }).map((_, i) => (
                <span
                  key={i}
                  className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-[2px] bg-emerald-300 border border-emerald-950/80 shadow-xs"
                />
              ))}
            </div>
          )}

          {/* Hotel (5) */}
          {houses === 5 && (
            <span className="px-1 py-0.5 rounded-[3px] bg-red-600 border border-white text-[8px] sm:text-[9px] font-black text-white leading-none shadow">
              H
            </span>
          )}
        </div>
      )}

      {/* Owner indicator bar */}
      {owner && (
        <div
          className="absolute bottom-0 left-0 right-0 h-1.5"
          style={{ backgroundColor: owner.color }}
        />
      )}

      {/* Mortgaged badge */}
      {isMortgaged && (
        <span className="absolute top-0.5 right-0.5 px-1 rounded bg-red-700 text-[7px] font-bold text-white uppercase z-10">
          {locale === "id" ? "Gadai" : "Mortg"}
        </span>
      )}

      {/* Main Tile Body */}
      <div
        className={`w-full h-full flex flex-col items-center justify-between text-center leading-tight ${contentPaddingClass}`}
      >
        {tile.type === "go" && (
          <div className="w-full h-full flex flex-col items-center justify-center bg-emerald-100/85 rounded-sm p-1">
            <span className="text-[11px] sm:text-sm font-black tracking-wider text-emerald-900">
              {displayName}
            </span>
            <span className="text-[9px] sm:text-xs font-bold text-emerald-700 mt-0.5">
              +$200 →
            </span>
          </div>
        )}

        {tile.type === "jail" && (
          <div className="w-full h-full flex flex-col items-center justify-center bg-amber-100/75 rounded-sm p-1">
            <span className="text-base sm:text-2xl leading-none">⛓️</span>
            <span className="text-[8px] sm:text-xs font-extrabold text-amber-950 mt-1">
              {displayName}
            </span>
          </div>
        )}

        {tile.type === "free_parking" && (
          <div className="w-full h-full flex flex-col items-center justify-center bg-sky-100/75 rounded-sm p-1">
            <span className="text-base sm:text-2xl leading-none">🅿️</span>
            <span className="text-[8px] sm:text-[11px] font-extrabold text-sky-950 mt-1">
              {displayName}
            </span>
          </div>
        )}

        {tile.type === "go_to_jail" && (
          <div className="w-full h-full flex flex-col items-center justify-center bg-rose-100/85 rounded-sm p-1">
            <span className="text-base sm:text-2xl leading-none">🚔</span>
            <span className="text-[8px] sm:text-[11px] font-extrabold text-rose-950 mt-1">
              {displayName}
            </span>
          </div>
        )}

        {tile.type === "country" && (
          <div className="w-full h-full flex flex-col items-center justify-evenly">
            <span className="text-xs sm:text-lg leading-none">
              {tile.flag}
            </span>
            <span className="hidden sm:block text-[10px] font-bold text-stone-900 line-clamp-1 px-0.5 leading-none">
              {displayName}
            </span>
            <span className="text-[7px] sm:text-[9.5px] font-bold text-stone-700 leading-none">
              ${tile.price}
            </span>
          </div>
        )}

        {tile.type === "airport" && (
          <>
            <Plane className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-slate-700 mt-1 shrink-0" />
            <span className="text-[8px] sm:text-[10px] font-bold text-stone-900 leading-tight px-0.5">
              {tile.flag} {displayName}
            </span>
            <span className="text-[8px] sm:text-[10px] font-bold text-stone-600 mb-0.5">
              ${tile.price}
            </span>
          </>
        )}

        {tile.type === "utility" && (
          <>
            {tile.icon === "energy" ? (
              <Zap className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-amber-600 mt-1 shrink-0" />
            ) : (
              <Droplets className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-sky-600 mt-1 shrink-0" />
            )}
            <span className="text-[8px] sm:text-[10px] font-bold text-stone-900 leading-tight px-0.5">
              {displayName}
            </span>
            <span className="text-[8px] sm:text-[10px] font-bold text-stone-600 mb-0.5">
              ${tile.price}
            </span>
          </>
        )}

        {tile.type === "tax" && (
          <>
            <Landmark className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-rose-700 mt-1 shrink-0" />
            <span className="text-[8px] sm:text-[10px] font-bold text-rose-950 leading-tight px-0.5">
              {displayName}
            </span>
            <span className="text-[8px] sm:text-[10.5px] font-extrabold text-rose-700 mb-0.5">
              -${tile.amount}
            </span>
          </>
        )}

        {tile.type === "chance" && (
          <>
            <HelpCircle className="w-4 h-4 sm:w-6 sm:h-6 text-orange-600 mt-1.5 shrink-0" />
            <span className="text-[8px] sm:text-[10px] font-extrabold text-orange-900 uppercase">
              {displayName}
            </span>
            <span className="hidden sm:inline text-[9px] font-semibold text-orange-700/75 mb-0.5">
              {locale === "id" ? "Kartu" : "Card"}
            </span>
          </>
        )}

        {tile.type === "community" && (
          <>
            <Sparkles className="w-4 h-4 sm:w-6 sm:h-6 text-sky-700 mt-1.5 shrink-0" />
            <span className="text-[8px] sm:text-[10px] font-extrabold text-sky-950 uppercase">
              {displayName}
            </span>
            <span className="hidden sm:inline text-[9px] font-semibold text-sky-700/75 mb-0.5">
              {locale === "id" ? "Kartu" : "Card"}
            </span>
          </>
        )}
      </div>
    </button>
  );
}
