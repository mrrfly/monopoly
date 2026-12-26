import { RotateCcw, Trophy } from "lucide-react";
import { calculatePlayerNetWorth, getPlayerById } from "@/engine/rules";
import type { GameState } from "@/engine/types";

interface GameOverModalProps {
  state: GameState;
  onBackToLobby: () => void;
}

export function GameOverModal({ state, onBackToLobby }: GameOverModalProps) {
  if (state.phase !== "GAME_OVER") return null;
  const winner = state.winnerId
    ? getPlayerById(state, state.winnerId)
    : undefined;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="animate-modal-pop w-full max-w-md rounded-3xl bg-[#15201b] border border-amber-400/40 text-white p-6 text-center shadow-2xl">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/20 text-amber-300 flex items-center justify-center mb-4">
          <Trophy className="w-9 h-9" />
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-amber-300">
          Permainan Selesai • Giliran #{state.turn}
        </p>
        <h2
          className="text-3xl font-extrabold mt-1"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {winner ? `${winner.token} ${winner.name} Menang!` : "Permainan Berakhir"}
        </h2>
        {winner && (
          <p className="text-sm text-emerald-300 font-semibold mt-1">
            Total Kekayaan: $
            {calculatePlayerNetWorth(state, winner.id).toLocaleString("id-ID")}
          </p>
        )}

        <button
          type="button"
          onClick={onBackToLobby}
          className="mt-6 w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-extrabold text-sm transition cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Main Lagi di Lobby
        </button>
      </div>
    </div>
  );
}
