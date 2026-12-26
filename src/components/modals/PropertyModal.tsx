import { Gavel, ShoppingBag, X } from "lucide-react";
import { COLOR_GROUP_META, isOwnableTile } from "@/data/board";
import { getMapTiles } from "@/data/maps";
import {
  getCurrentPlayer,
  getMortgageValue,
  getPlayerById,
  getUnmortgageCost,
} from "@/engine/rules";
import type { GameAction, GameState } from "@/engine/types";

interface PropertyModalProps {
  state: GameState;
  tileId: number;
  mode: "buy" | "inspect";
  onDispatch: (action: GameAction) => void;
  onClose: () => void;
}

export function PropertyModal({
  state,
  tileId,
  mode,
  onDispatch,
  onClose,
}: PropertyModalProps) {
  const tile = getMapTiles(state.mapId)[tileId];
  if (!tile) return null;

  const prop = state.properties[tileId];
  const owner = prop?.ownerId ? getPlayerById(state, prop.ownerId) : undefined;
  const current = getCurrentPlayer(state);
  const canAfford = isOwnableTile(tile) && current.cash >= tile.price;

  const headerColor =
    tile.type === "country"
      ? COLOR_GROUP_META[tile.group].hex
      : tile.type === "airport"
        ? "#334155"
        : tile.type === "utility"
          ? "#0369a1"
          : "#1f2937";

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="animate-modal-pop w-full max-w-sm rounded-3xl bg-[#f7f3e8] text-stone-900 shadow-2xl overflow-hidden border-2 border-stone-300">
        {/* Title Deed Header */}
        <div
          className="px-5 py-4 text-white flex items-center justify-between"
          style={{ backgroundColor: headerColor }}
        >
          <div>
            <p className="text-[10px] uppercase tracking-widest opacity-85 font-bold">
              {tile.type === "country"
                ? `Grup ${COLOR_GROUP_META[tile.group].label}`
                : tile.type === "airport"
                  ? "Bandara Internasional"
                  : tile.type === "utility"
                    ? "Utilitas Dunia"
                    : "Petak Khusus"}
            </p>
            <h3
              className="text-xl font-extrabold flex items-center gap-2 mt-0.5"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {tile.flag && <span>{tile.flag}</span>}
              <span>{tile.name}</span>
            </h3>
          </div>
          {mode === "inspect" && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full bg-black/20 hover:bg-black/35 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {isOwnableTile(tile) ? (
            <>
              <div className="flex items-center justify-between text-sm font-bold border-b border-stone-300 pb-2.5">
                <span className="text-stone-600">Harga Beli</span>
                <span className="text-lg text-emerald-800">${tile.price}</span>
              </div>

              {tile.type === "country" && (
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span>Sewa Dasar</span>
                    <span className="font-bold">${tile.rent[0]}</span>
                  </div>
                  <div className="flex justify-between text-emerald-800">
                    <span>Sewa Monopoli (1 Grup Lengkap)</span>
                    <span className="font-bold">${tile.rent[0] * 2}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Dengan 1 Rumah</span>
                    <span className="font-bold">${tile.rent[1]}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Dengan 2 Rumah</span>
                    <span className="font-bold">${tile.rent[2]}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Dengan 3 Rumah</span>
                    <span className="font-bold">${tile.rent[3]}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Dengan 4 Rumah</span>
                    <span className="font-bold">${tile.rent[4]}</span>
                  </div>
                  <div className="flex justify-between text-rose-800 font-semibold">
                    <span>Dengan 1 Hotel</span>
                    <span className="font-extrabold">${tile.rent[5]}</span>
                  </div>
                  <div className="pt-2 mt-2 border-t border-stone-300 flex justify-between text-stone-600">
                    <span>Biaya Bangun Rumah / Hotel</span>
                    <span className="font-bold text-stone-900">
                      ${tile.houseCost}
                    </span>
                  </div>
                </div>
              )}

              {tile.type === "airport" && (
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span>Jika memiliki 1 Bandara</span>
                    <span className="font-bold">$25</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Jika memiliki 2 Bandara</span>
                    <span className="font-bold">$50</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Jika memiliki 3 Bandara</span>
                    <span className="font-bold">$100</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Jika memiliki 4 Bandara</span>
                    <span className="font-bold">$200</span>
                  </div>
                </div>
              )}

              {tile.type === "utility" && (
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span>Jika memiliki 1 Utilitas</span>
                    <span className="font-bold">4× hasil dadu</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Jika memiliki 2 Utilitas</span>
                    <span className="font-bold">10× hasil dadu</span>
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-stone-300 flex justify-between text-xs text-stone-600">
                <span>Nilai Gadai / Tebus (+10%)</span>
                <span className="font-bold text-stone-900">
                  ${getMortgageValue(tile)} / ${getUnmortgageCost(tile)}
                </span>
              </div>

              {mode === "inspect" && (
                <div className="p-2.5 rounded-xl bg-stone-200/70 text-xs flex items-center justify-between">
                  <span className="text-stone-600">Status Kepemilikan</span>
                  {owner ? (
                    <span className="font-bold flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded-full inline-block"
                        style={{ backgroundColor: owner.color }}
                      />
                      {owner.name}
                      {prop?.mortgaged ? " (Digadai)" : ""}
                    </span>
                  ) : (
                    <span className="font-semibold text-stone-500">
                      Belum dimiliki (Bank)
                    </span>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-stone-700">
              {tile.type === "go" &&
                "Melewati atau berhenti di MULAI memberi gaji $200 dari Bank."}
              {tile.type === "tax" &&
                `Pemain yang mendarat di petak ini wajib membayar pajak $${tile.amount} ke Bank.`}
              {tile.type === "jail" &&
                "Jika hanya lewat, Anda aman. Jika dipenjara, bayar $50, pakai kartu Bebas Penjara, atau lempar angka kembar."}
              {tile.type === "free_parking" &&
                "Area istirahat sesuai aturan resmi. Tidak ada denda dan tidak ada bonus jackpot."}
              {tile.type === "go_to_jail" &&
                "Langsung masuk Penjara tanpa melewati MULAI."}
              {tile.type === "chance" &&
                "Ambil 1 kartu teratas dari tumpukan Kesempatan dan ikuti instruksinya."}
              {tile.type === "community" &&
                "Ambil 1 kartu teratas dari tumpukan Dana Umum dan ikuti instruksinya."}
            </p>
          )}

          {/* Action Buttons */}
          {mode === "buy" && isOwnableTile(tile) ? (
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                disabled={!canAfford}
                onClick={() => onDispatch({ type: "BUY_PROPERTY" })}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 text-white font-bold text-sm transition cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                Beli ${tile.price}
              </button>
              <button
                type="button"
                onClick={() => onDispatch({ type: "DECLINE_PROPERTY" })}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm transition cursor-pointer"
              >
                <Gavel className="w-4 h-4" />
                Lelang Wajib
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-sm transition cursor-pointer"
            >
              Tutup
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
