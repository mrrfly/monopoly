import { useEffect } from "react";
import { Check, HelpCircle, Sparkles } from "lucide-react";
import { ALL_CARDS_BY_ID } from "@/data/cards";
import { getCurrentPlayer } from "@/engine/rules";
import type { GameAction, GameState } from "@/engine/types";

interface CardModalProps {
  state: GameState;
  onDispatch: (action: GameAction) => void;
}

export function CardModal({ state, onDispatch }: CardModalProps) {
  const pendingCard = state.pendingCard;
  const card = pendingCard ? ALL_CARDS_BY_ID[pendingCard.cardId] : null;

  useEffect(() => {
    if (!card) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onDispatch({ type: "RESOLVE_CARD" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [card, onDispatch]);

  if (!pendingCard || !card) return null;

  const isChance = pendingCard.deck === "chance";
  const current = getCurrentPlayer(state);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className={`animate-card-flip w-full max-w-sm rounded-3xl p-6 text-center shadow-2xl border-2 ${
          isChance
            ? "bg-amber-50 border-orange-400 text-orange-950"
            : "bg-sky-50 border-sky-400 text-sky-950"
        }`}
      >
        <div
          className={`w-12 h-12 mx-auto rounded-2xl flex items-center justify-center mb-3 ${
            isChance
              ? "bg-orange-500 text-white"
              : "bg-sky-600 text-white"
          }`}
        >
          {isChance ? (
            <HelpCircle className="w-6 h-6" />
          ) : (
            <Sparkles className="w-6 h-6" />
          )}
        </div>

        <p className="text-xs font-extrabold uppercase tracking-widest opacity-70">
          {isChance ? "Kartu Kesempatan" : "Kartu Dana Umum"} • {current.token}{" "}
          {current.name}
        </p>
        <h3
          className="text-2xl font-extrabold mt-1"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {card.title}
        </h3>
        <p className="mt-3 text-sm leading-relaxed opacity-85">
          {card.description}
        </p>

        <button
          type="button"
          onClick={() => onDispatch({ type: "RESOLVE_CARD" })}
          className={`mt-6 w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm text-white transition cursor-pointer ${
            isChance
              ? "bg-orange-600 hover:bg-orange-500"
              : "bg-sky-700 hover:bg-sky-600"
          }`}
        >
          <Check className="w-4 h-4" />
          OK, Jalankan Efek Kartu
        </button>
      </div>
    </div>
  );
}
