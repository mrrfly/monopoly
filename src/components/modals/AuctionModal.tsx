import { useState } from "react";
import { Gavel } from "lucide-react";
import { isOwnableTile } from "@/data/board";
import { getMapTiles } from "@/data/maps";
import { getPlayerById } from "@/engine/rules";
import type { GameAction, GameState } from "@/engine/types";

interface AuctionModalProps {
  state: GameState;
  onDispatch: (action: GameAction) => void;
}

export function AuctionModal({ state, onDispatch }: AuctionModalProps) {
  const auction = state.auction;
  const [customBid, setCustomBid] = useState<string>("");

  if (!auction) return null;

  const tile = getMapTiles(state.mapId)[auction.tileId];
  const currentBidderId = auction.activeBidderIds[auction.currentBidderIndex];
  const currentBidder = getPlayerById(state, currentBidderId);
  const highestBidder = auction.highestBidderId
    ? getPlayerById(state, auction.highestBidderId)
    : null;

  const minNextBid = auction.highestBid + 10;
  const isHumanBidder = currentBidder && !currentBidder.isBot;

  const submitBid = (amount: number) => {
    if (!currentBidder) return;
    if (amount <= auction.highestBid || amount > currentBidder.cash) return;
    onDispatch({ type: "PLACE_BID", playerId: currentBidder.id, amount });
    setCustomBid("");
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="animate-modal-pop w-full max-w-md rounded-3xl bg-[#15201b] border border-amber-400/30 text-white shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-amber-500/15 border-b border-amber-400/20 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center">
            <Gavel className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Lelang Wajib
            </p>
            <h3 className="text-lg font-extrabold">
              {tile.flag ? `${tile.flag} ` : ""}
              {tile.name}{" "}
              {isOwnableTile(tile) && (
                <span className="text-sm font-normal text-white/60">
                  (Harga papan ${tile.price})
                </span>
              )}
            </h3>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Current Highest Bid */}
          <div className="p-4 rounded-2xl bg-black/30 border border-white/10 text-center">
            <p className="text-xs text-white/55">Tawaran Tertinggi Saat Ini</p>
            <p className="text-3xl font-black text-amber-300 mt-1">
              ${auction.highestBid}
            </p>
            <p className="text-xs text-white/70 mt-1">
              {highestBidder
                ? `Oleh ${highestBidder.token} ${highestBidder.name}`
                : "Belum ada penawar"}
            </p>
          </div>

          {/* Active Bidders */}
          <div className="flex flex-wrap gap-1.5 justify-center">
            {auction.activeBidderIds.map((pid) => {
              const p = getPlayerById(state, pid);
              if (!p) return null;
              const isTurn = pid === currentBidderId;
              return (
                <span
                  key={pid}
                  className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                    isTurn
                      ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                      : "bg-white/5 border-white/10 text-white/60"
                  }`}
                >
                  {p.token} {p.name} (${p.cash})
                </span>
              );
            })}
          </div>

          {/* Bidder Controls */}
          {currentBidder && (
            <div className="space-y-3 pt-2 border-t border-white/10">
              <p className="text-xs text-center text-white/80">
                Giliran menawar:{" "}
                <strong className="text-emerald-300">
                  {currentBidder.token} {currentBidder.name}
                </strong>{" "}
                (Saldo ${currentBidder.cash})
              </p>

              {isHumanBidder ? (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    {[10, 25, 50].map((inc) => {
                      const target = auction.highestBid + inc;
                      const disabled = target > currentBidder.cash;
                      return (
                        <button
                          key={inc}
                          type="button"
                          disabled={disabled}
                          onClick={() => submitBid(target)}
                          className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-35 text-white font-bold text-sm transition cursor-pointer"
                        >
                          ${target}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={auction.highestBid + 1}
                      max={currentBidder.cash}
                      value={customBid}
                      onChange={(e) => setCustomBid(e.target.value)}
                      placeholder={`Tawar bebas (min $${minNextBid})`}
                      className="flex-1 bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-400"
                    />
                    <button
                      type="button"
                      disabled={
                        !customBid ||
                        Number(customBid) <= auction.highestBid ||
                        Number(customBid) > currentBidder.cash
                      }
                      onClick={() => submitBid(Number(customBid))}
                      className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-35 text-amber-950 font-bold text-sm cursor-pointer"
                    >
                      Tawar
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onDispatch({
                        type: "PASS_AUCTION",
                        playerId: currentBidder.id,
                      })
                    }
                    className="w-full py-2 rounded-xl bg-white/10 hover:bg-rose-500/25 hover:text-rose-200 text-white/80 font-bold text-xs transition cursor-pointer"
                  >
                    Mundur dari Lelang (Pass)
                  </button>
                </>
              ) : (
                <p className="text-center text-xs text-amber-300 animate-pulse py-2">
                  Bot {currentBidder.name} sedang menimbang tawaran...
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
