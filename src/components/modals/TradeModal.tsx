import { useState } from "react";
import { ArrowLeftRight, Bot, Sparkles, X } from "lucide-react";
import { COLOR_GROUP_META } from "@/data/board";
import { getMapTiles } from "@/data/maps";
import { evaluateTradeForBot, type BotTradeEvaluation } from "@/engine/ai";
import {
  canTradeTile,
  getActivePlayers,
  getPlayerById,
  getPlayerTileIds,
} from "@/engine/rules";
import type { GameAction, GameState } from "@/engine/types";
import { getTileDisplayName, UI_TEXT, type Locale } from "@/i18n/translations";
import { sfx } from "@/utils/sound";

interface TradeModalProps {
  state: GameState;
  fromPlayerId: string;
  locale: Locale;
  onDispatch: (action: GameAction) => void;
  onClose: () => void;
}

export function TradeModal({
  state,
  fromPlayerId,
  locale,
  onDispatch,
  onClose,
}: TradeModalProps) {
  const t = UI_TEXT[locale];
  const mapTiles = getMapTiles(state.mapId);
  const fromPlayer = getPlayerById(state, fromPlayerId);
  const partners = getActivePlayers(state).filter((p) => p.id !== fromPlayerId);

  const [partnerId, setPartnerId] = useState<string>(partners[0]?.id ?? "");
  const [offerCashInput, setOfferCashInput] = useState<string>("");
  const [requestCashInput, setRequestCashInput] = useState<string>("");
  const [offerTiles, setOfferTiles] = useState<number[]>([]);
  const [requestTiles, setRequestTiles] = useState<number[]>([]);
  const [offerJailCards, setOfferJailCards] = useState<number>(0);
  const [requestJailCards, setRequestJailCards] = useState<number>(0);
  const [botFeedback, setBotFeedback] = useState<BotTradeEvaluation | null>(
    null,
  );

  if (!fromPlayer) return null;
  const partner = getPlayerById(state, partnerId);

  const offerCash = Math.max(
    0,
    Math.min(fromPlayer.cash, Number.parseInt(offerCashInput, 10) || 0),
  );
  const requestCash = partner
    ? Math.max(
        0,
        Math.min(partner.cash, Number.parseInt(requestCashInput, 10) || 0),
      )
    : 0;

  const fromTradeableTiles = getPlayerTileIds(state, fromPlayer.id).filter(
    (tid) => canTradeTile(state, tid),
  );
  const partnerTradeableTiles = partner
    ? getPlayerTileIds(state, partner.id).filter((tid) =>
        canTradeTile(state, tid),
      )
    : [];

  const toggleTile = (
    tid: number,
    list: number[],
    setter: (next: number[]) => void,
  ) => {
    setBotFeedback(null);
    if (list.includes(tid)) setter(list.filter((id) => id !== tid));
    else setter([...list, tid]);
  };

  const hasAnything =
    offerCash > 0 ||
    requestCash > 0 ||
    offerTiles.length > 0 ||
    requestTiles.length > 0 ||
    offerJailCards > 0 ||
    requestJailCards > 0;

  const handlePropose = () => {
    if (!partner || !hasAnything) return;
    const trade = {
      fromPlayerId: fromPlayer.id,
      toPlayerId: partner.id,
      offerCash,
      offerTileIds: offerTiles,
      offerJailCards,
      requestCash,
      requestTileIds: requestTiles,
      requestJailCards,
    };

    if (partner.isBot) {
      const evalResult = evaluateTradeForBot(state, trade);
      if (!evalResult.accepted) {
        sfx.payMoney();
        setBotFeedback(evalResult);
        return;
      }
    }

    onDispatch({ type: "EXECUTE_TRADE", trade });
    onClose();
  };

  const handleApplyCounter = () => {
    if (!botFeedback?.suggestedExtraCash) return;
    const adjusted = Math.min(
      fromPlayer.cash,
      offerCash + botFeedback.suggestedExtraCash,
    );
    setOfferCashInput(String(adjusted));
    setBotFeedback(null);
    sfx.click();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="animate-modal-pop w-full max-w-2xl max-h-[88vh] rounded-3xl bg-[#15201b] border border-white/15 text-white shadow-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold flex items-center gap-2">
              <ArrowLeftRight className="w-5 h-5 text-sky-400" />
              {locale === "id" ? "Perdagangan Aset (Trade)" : "Asset Trade"}
            </h3>
            <p className="text-xs text-white/55">
              {locale === "id"
                ? "AI Bot mengevaluasi kewajaran tawaran. Properti tergadai dikenai bunga transfer 10%."
                : "AI Bots evaluate offer fairness. Mortgaged properties incur a 10% transfer fee."}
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

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Partner selector */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-white/60">
              {locale === "id" ? "Pilih Partner:" : "Partner:"}
            </span>
            {partners.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPartnerId(p.id);
                  setRequestTiles([]);
                  setRequestCashInput("");
                  setRequestJailCards(0);
                  setBotFeedback(null);
                }}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  partnerId === p.id
                    ? "bg-sky-500/20 border-sky-400 text-sky-200"
                    : "bg-white/5 border-white/10 text-white/60 hover:text-white"
                }`}
              >
                <span>{p.token}</span>
                <span>{p.name}</span>
                {p.isBot && <Bot className="w-3 h-3 text-amber-300" />}
                <span className="opacity-70">(${p.cash})</span>
              </button>
            ))}
          </div>

          {/* Bot Rejection / Counter-Offer Banner */}
          {botFeedback && !botFeedback.accepted && partner && (
            <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs">
                <Bot className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-amber-200">
                    {partner.name} menolak tawaran:
                  </p>
                  <p className="opacity-90 mt-0.5">{botFeedback.reason}</p>
                </div>
              </div>
              {botFeedback.suggestedExtraCash &&
                offerCash + botFeedback.suggestedExtraCash <= fromPlayer.cash && (
                  <button
                    type="button"
                    onClick={handleApplyCounter}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-extrabold text-xs cursor-pointer shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {t.adjustOffer} (+${botFeedback.suggestedExtraCash})
                  </button>
                )}
            </div>
          )}

          {partner && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Offer side */}
              <div className="p-4 rounded-2xl bg-[#0e1512] border border-white/10 space-y-3">
                <h4 className="font-bold text-sm text-emerald-300">
                  {locale === "id" ? "Anda Tawarkan" : "You Offer"} (
                  {fromPlayer.token} {fromPlayer.name})
                </h4>

                <div>
                  <label className="text-xs text-white/60 block mb-1">
                    {locale === "id" ? "Uang Tunai" : "Cash"} (max $
                    {fromPlayer.cash})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={fromPlayer.cash}
                    placeholder="0"
                    value={offerCashInput}
                    onChange={(e) => {
                      setBotFeedback(null);
                      const raw = e.target.value;
                      if (raw === "") {
                        setOfferCashInput("");
                        return;
                      }
                      const num = Math.max(
                        0,
                        Math.min(fromPlayer.cash, Number.parseInt(raw, 10) || 0),
                      );
                      setOfferCashInput(String(num));
                    }}
                    className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-1.5 text-sm"
                  />
                </div>

                {fromPlayer.jailCards.length > 0 && (
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={offerJailCards > 0}
                      onChange={(e) => {
                        setBotFeedback(null);
                        setOfferJailCards(e.target.checked ? 1 : 0);
                      }}
                    />
                    {locale === "id"
                      ? "Sertakan 1 Kartu Bebas Penjara"
                      : "Include 1 Get Out of Jail Card"}
                  </label>
                )}

                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {fromTradeableTiles.length === 0 ? (
                    <p className="text-xs text-white/40">
                      {locale === "id"
                        ? "Tidak ada properti yang dapat ditukar."
                        : "No tradeable properties."}
                    </p>
                  ) : (
                    fromTradeableTiles.map((tid) => {
                      const tile = mapTiles[tid];
                      const selected = offerTiles.includes(tid);
                      const color =
                        tile.type === "country"
                          ? COLOR_GROUP_META[tile.group].hex
                          : "#475569";
                      return (
                        <button
                          key={tid}
                          type="button"
                          onClick={() =>
                            toggleTile(tid, offerTiles, setOfferTiles)
                          }
                          className={`w-full px-2.5 py-1.5 rounded-xl text-left text-xs font-semibold flex items-center gap-2 border transition cursor-pointer ${
                            selected
                              ? "bg-emerald-500/20 border-emerald-400 text-white"
                              : "bg-white/5 border-white/10 text-white/70"
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: color }}
                          />
                          <span className="truncate">
                            {tile.flag ? `${tile.flag} ` : ""}
                            {getTileDisplayName(tile.id, tile.name, locale)}
                          </span>
                          {state.properties[tid]?.mortgaged && (
                            <span className="ml-auto text-[10px] text-rose-300">
                              {locale === "id" ? "Gadai" : "Mortg."}
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Request side */}
              <div className="p-4 rounded-2xl bg-[#0e1512] border border-white/10 space-y-3">
                <h4 className="font-bold text-sm text-sky-300">
                  {locale === "id" ? "Anda Minta" : "You Request"} (
                  {partner.token} {partner.name})
                </h4>

                <div>
                  <label className="text-xs text-white/60 block mb-1">
                    {locale === "id" ? "Uang Tunai" : "Cash"} (max $
                    {partner.cash})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={partner.cash}
                    placeholder="0"
                    value={requestCashInput}
                    onChange={(e) => {
                      setBotFeedback(null);
                      const raw = e.target.value;
                      if (raw === "") {
                        setRequestCashInput("");
                        return;
                      }
                      const num = Math.max(
                        0,
                        Math.min(partner.cash, Number.parseInt(raw, 10) || 0),
                      );
                      setRequestCashInput(String(num));
                    }}
                    className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-1.5 text-sm"
                  />
                </div>

                {partner.jailCards.length > 0 && (
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={requestJailCards > 0}
                      onChange={(e) => {
                        setBotFeedback(null);
                        setRequestJailCards(e.target.checked ? 1 : 0);
                      }}
                    />
                    {locale === "id"
                      ? "Minta 1 Kartu Bebas Penjara"
                      : "Request 1 Get Out of Jail Card"}
                  </label>
                )}

                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {partnerTradeableTiles.length === 0 ? (
                    <p className="text-xs text-white/40">
                      {locale === "id"
                        ? "Partner tidak punya properti yang dapat ditukar."
                        : "Partner has no tradeable properties."}
                    </p>
                  ) : (
                    partnerTradeableTiles.map((tid) => {
                      const tile = mapTiles[tid];
                      const selected = requestTiles.includes(tid);
                      const color =
                        tile.type === "country"
                          ? COLOR_GROUP_META[tile.group].hex
                          : "#475569";
                      return (
                        <button
                          key={tid}
                          type="button"
                          onClick={() =>
                            toggleTile(tid, requestTiles, setRequestTiles)
                          }
                          className={`w-full px-2.5 py-1.5 rounded-xl text-left text-xs font-semibold flex items-center gap-2 border transition cursor-pointer ${
                            selected
                              ? "bg-sky-500/20 border-sky-400 text-white"
                              : "bg-white/5 border-white/10 text-white/70"
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: color }}
                          />
                          <span className="truncate">
                            {tile.flag ? `${tile.flag} ` : ""}
                            {getTileDisplayName(tile.id, tile.name, locale)}
                          </span>
                          {state.properties[tid]?.mortgaged && (
                            <span className="ml-auto text-[10px] text-rose-300">
                              {locale === "id" ? "Gadai" : "Mortg."}
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-black/25 border-t border-white/10 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold cursor-pointer"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            disabled={!partner || !hasAnything}
            onClick={handlePropose}
            className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-35 text-sky-950 text-xs font-extrabold cursor-pointer"
          >
            {partner?.isBot ? t.proposeTrade : t.agreeTrade}
          </button>
        </div>
      </div>
    </div>
  );
}
