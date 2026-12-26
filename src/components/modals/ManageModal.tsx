import { Building2, Home, Landmark, X } from "lucide-react";
import { COLOR_GROUP_META, isOwnableTile } from "@/data/board";
import { getMapTiles } from "@/data/maps";
import {
  canBuildOnTile,
  canMortgageTile,
  canSellBuildingOnTile,
  canUnmortgageTile,
  getMortgageValue,
  getPlayerById,
  getPlayerTileIds,
  getUnmortgageCost,
} from "@/engine/rules";
import type { GameAction, GameState } from "@/engine/types";

interface ManageModalProps {
  state: GameState;
  playerId: string;
  onDispatch: (action: GameAction) => void;
  onClose: () => void;
}

export function ManageModal({
  state,
  playerId,
  onDispatch,
  onClose,
}: ManageModalProps) {
  const player = getPlayerById(state, playerId);
  if (!player) return null;

  const ownedIds = getPlayerTileIds(state, player.id);
  const mapTiles = getMapTiles(state.mapId);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="animate-modal-pop w-full max-w-2xl max-h-[85vh] rounded-3xl bg-[#15201b] border border-white/15 text-white shadow-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold flex items-center gap-2">
              <Building2 className="w-5 h-5 text-emerald-400" />
              Kelola Properti: {player.token} {player.name}
            </h3>
            <p className="text-xs text-white/60">
              Saldo saat ini:{" "}
              <strong className="text-emerald-300">
                ${player.cash.toLocaleString("id-ID")}
              </strong>{" "}
              • Aturan bangun merata berlaku per grup warna
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/15 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-2.5">
          {ownedIds.length === 0 ? (
            <div className="py-12 text-center text-sm text-white/50">
              Anda belum memiliki properti apa pun.
            </div>
          ) : (
            ownedIds.map((tid) => {
              const tile = mapTiles[tid];
              if (!isOwnableTile(tile)) return null;
              const prop = state.properties[tid];
              const buildCheck = canBuildOnTile(state, player.id, tid);
              const sellCheck = canSellBuildingOnTile(state, player.id, tid);
              const mortgageCheck = canMortgageTile(state, player.id, tid);
              const unmortgageCheck = canUnmortgageTile(state, player.id, tid);

              const badgeColor =
                tile.type === "country"
                  ? COLOR_GROUP_META[tile.group].hex
                  : tile.type === "airport"
                    ? "#475569"
                    : "#0284c7";

              return (
                <div
                  key={tid}
                  className="p-3.5 rounded-2xl bg-[#0e1512] border border-white/10 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-3 h-10 rounded-full shrink-0"
                      style={{ backgroundColor: badgeColor }}
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-sm flex items-center gap-1.5">
                        {tile.flag && <span>{tile.flag}</span>}
                        <span className="truncate">{tile.name}</span>
                        {prop.mortgaged && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                            Digadai
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-white/55 mt-0.5">
                        {tile.type === "country" ? (
                          <>
                            {prop.houses === 5
                              ? "1 Hotel"
                              : `${prop.houses} Rumah`}{" "}
                            • Harga bangun ${tile.houseCost}
                          </>
                        ) : tile.type === "airport" ? (
                          "Bandara Internasional"
                        ) : (
                          "Utilitas Dunia"
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {tile.type === "country" && (
                      <>
                        <button
                          type="button"
                          disabled={!buildCheck.ok}
                          title={buildCheck.reason}
                          onClick={() =>
                            onDispatch({
                              type: "BUILD_HOUSE",
                              playerId: player.id,
                              tileId: tid,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-30 text-white text-xs font-bold transition cursor-pointer"
                        >
                          <Home className="w-3.5 h-3.5" />
                          {prop.houses === 4 ? "Hotel" : "+Rumah"} ($
                          {tile.houseCost})
                        </button>
                        <button
                          type="button"
                          disabled={!sellCheck.ok}
                          title={sellCheck.reason}
                          onClick={() =>
                            onDispatch({
                              type: "SELL_HOUSE",
                              playerId: player.id,
                              tileId: tid,
                            })
                          }
                          className="px-2.5 py-1.5 rounded-xl bg-amber-600/80 hover:bg-amber-500 disabled:opacity-30 text-white text-xs font-bold transition cursor-pointer"
                        >
                          Jual (+${Math.floor(tile.houseCost / 2)})
                        </button>
                      </>
                    )}

                    {!prop.mortgaged ? (
                      <button
                        type="button"
                        disabled={!mortgageCheck.ok}
                        title={mortgageCheck.reason}
                        onClick={() =>
                          onDispatch({
                            type: "MORTGAGE_PROPERTY",
                            playerId: player.id,
                            tileId: tid,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-rose-500/30 disabled:opacity-30 text-white text-xs font-bold transition cursor-pointer"
                      >
                        <Landmark className="w-3.5 h-3.5" />
                        Gadai (+${getMortgageValue(tile)})
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!unmortgageCheck.ok}
                        title={unmortgageCheck.reason}
                        onClick={() =>
                          onDispatch({
                            type: "UNMORTGAGE_PROPERTY",
                            playerId: player.id,
                            tileId: tid,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-30 text-white text-xs font-bold transition cursor-pointer"
                      >
                        Tebus (-${getUnmortgageCost(tile)})
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
