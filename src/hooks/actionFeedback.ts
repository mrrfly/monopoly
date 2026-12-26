import type { ConfirmEvent } from "@/components/modals/EventConfirmModal";
import { getMapTiles } from "@/data/maps";
import {
  canBuildOnTile,
  getCurrentPlayer,
  getPlayerById,
  getPlayerTileIds,
} from "@/engine/rules";
import type { GameAction, GameState } from "@/engine/types";
import { sfx } from "@/utils/sound";

export interface ActionFeedbackResult {
  notice?: {
    text: string;
    tone: "success" | "danger" | "money" | "card" | "info";
  };
  confirm?: ConfirmEvent;
}

function checkNewlyEligibleToBuild(
  prev: GameState,
  next: GameState,
  playerId: string,
): ConfirmEvent | null {
  const player = getPlayerById(next, playerId);
  if (!player || player.isBot || player.bankrupt) return null;
  const mapTiles = getMapTiles(next.mapId);
  const prevBuildable = new Set(
    getPlayerTileIds(prev, playerId).filter(
      (tid) => canBuildOnTile(prev, playerId, tid).ok,
    ),
  );
  const nowBuildable = getPlayerTileIds(next, playerId).filter(
    (tid) => canBuildOnTile(next, playerId, tid).ok,
  );
  const newlyUnlocked = nowBuildable.filter((tid) => !prevBuildable.has(tid));
  if (newlyUnlocked.length === 0) return null;

  const names = newlyUnlocked
    .slice(0, 3)
    .map((tid) => {
      const t = mapTiles[tid];
      return `${t?.flag ? `${t.flag} ` : ""}${t?.name ?? ""}`;
    })
    .join(", ");

  return {
    badge: "★ Layak Bangun Rumah / Hotel",
    title: "Properti Siap Di-upgrade!",
    subtitle: names,
    description:
      "Anda telah menguasai 1 grup warna penuh dan saldo mencukupi. Anda sudah bisa membangun Rumah atau upgrade ke Hotel sekarang!",
    tone: "success",
    actionLabel: "Bangun Sekarang",
    actionType: "open_manage",
  };
}

/**
 * Plays sound effects and computes floating notice / confirmation modal for non-animated game actions.
 */
export function runActionFeedback(
  current: GameState,
  next: GameState,
  action: GameAction,
): ActionFeedbackResult {
  const result: ActionFeedbackResult = {};
  const mapTiles = getMapTiles(current.mapId);

  switch (action.type) {
    case "BUY_PROPERTY": {
      const buyer = getCurrentPlayer(current);
      const tile = mapTiles[buyer.position];
      sfx.buy();
      result.notice = {
        text: `Beli ${tile?.name ?? "Properti"}!`,
        tone: "success",
      };
      if (buyer.isBot && tile) {
        result.confirm = {
          badge: "Pembelian AI Bot",
          title: `${buyer.token} ${buyer.name} Membeli Properti`,
          subtitle: `${tile.flag ? `${tile.flag} ` : ""}${tile.name}`,
          description:
            next.logs[0]?.text ?? `${buyer.name} membeli ${tile.name}.`,
          tone: "success",
        };
      } else {
        const buildAlert = checkNewlyEligibleToBuild(current, next, buyer.id);
        if (buildAlert) {
          sfx.passGo();
          result.confirm = buildAlert;
        }
      }
      break;
    }

    case "DECLINE_PROPERTY":
      sfx.auctionBid();
      result.notice = { text: "🔨 Lelang Dimulai!", tone: "money" };
      break;

    case "PLACE_BID":
      sfx.auctionBid();
      if (current.auction && next.phase !== "AUCTION") {
        const tile = mapTiles[current.auction.tileId];
        const winner = getPlayerById(next, action.playerId);
        sfx.auctionWin();
        const buildAlert = winner
          ? checkNewlyEligibleToBuild(current, next, winner.id)
          : null;
        result.confirm = buildAlert ?? {
          badge: "Hasil Lelang",
          title: `${winner?.token ?? "🏆"} ${winner?.name ?? "Pemain"} Menang Lelang!`,
          subtitle: `${tile?.flag ? `${tile.flag} ` : ""}${tile?.name ?? ""} ($${action.amount})`,
          description:
            next.logs[0]?.text ??
            "Properti resmi berpindah tangan ke pemenang lelang.",
          tone: "auction",
        };
      }
      break;

    case "PASS_AUCTION":
      if (current.auction && next.phase !== "AUCTION") {
        const tile = mapTiles[current.auction.tileId];
        const winnerId = current.auction.highestBidderId;
        const winner = winnerId ? getPlayerById(next, winnerId) : null;
        if (winner) {
          sfx.auctionWin();
          result.notice = { text: "🔨 Lelang Terjual!", tone: "success" };
          const buildAlert = checkNewlyEligibleToBuild(
            current,
            next,
            winner.id,
          );
          result.confirm = buildAlert ?? {
            badge: "Hasil Lelang",
            title: `${winner.token} ${winner.name} Menang Lelang!`,
            subtitle: `${tile?.flag ? `${tile.flag} ` : ""}${tile?.name ?? ""} ($${current.auction.highestBid})`,
            description:
              next.logs[0]?.text ??
              `${winner.name} memenangkan lelang ${tile?.name ?? ""}.`,
            tone: "auction",
          };
        } else {
          sfx.click();
          result.confirm = {
            badge: "Hasil Lelang",
            title: "Tidak Ada Penawar",
            subtitle: `${tile?.flag ? `${tile.flag} ` : ""}${tile?.name ?? ""}`,
            description:
              "Semua pemain mundur. Properti tetap menjadi milik Bank.",
            tone: "info",
          };
        }
      } else {
        sfx.click();
      }
      break;

    case "BUILD_HOUSE":
      sfx.build();
      result.notice = { text: "🏠 Bangunan Bertambah!", tone: "success" };
      break;

    case "SELL_HOUSE":
    case "MORTGAGE_PROPERTY":
      sfx.payMoney();
      break;

    case "UNMORTGAGE_PROPERTY": {
      sfx.buy();
      const buildAlert = checkNewlyEligibleToBuild(
        current,
        next,
        action.playerId,
      );
      if (buildAlert) result.confirm = buildAlert;
      break;
    }

    case "EXECUTE_TRADE": {
      sfx.buy();
      result.notice = { text: "🤝 Kesepakatan Selesai!", tone: "success" };
      const buildAlert = checkNewlyEligibleToBuild(
        current,
        next,
        action.trade.fromPlayerId,
      );
      if (buildAlert) {
        sfx.passGo();
        result.confirm = buildAlert;
      }
      break;
    }

    case "PAY_JAIL_FINE":
    case "PAY_DEBT":
      sfx.payMoney();
      break;

    case "USE_JAIL_CARD":
      sfx.passGo();
      result.notice = { text: "🗝️ Bebas Penjara!", tone: "card" };
      break;

    case "RESOLVE_CARD": {
      const prevP = getCurrentPlayer(current);
      const nextP = next.players.find((p) => p.id === prevP.id);
      if (nextP && nextP.cash > prevP.cash) {
        sfx.passGo();
        result.notice = {
          text: `+$${nextP.cash - prevP.cash}`,
          tone: "success",
        };
      } else if (nextP && nextP.cash < prevP.cash) {
        sfx.payMoney();
        result.notice = {
          text: `-$${prevP.cash - nextP.cash}`,
          tone: "money",
        };
      } else {
        sfx.cardFlip();
      }
      break;
    }

    case "DECLARE_BANKRUPTCY":
      if (next.phase === "GAME_OVER") sfx.victory();
      else sfx.bankrupt();
      result.notice = { text: "💀 Bangkrut!", tone: "danger" };
      break;

    case "END_TURN":
      sfx.endTurn();
      break;
  }

  if (next.phase === "GAME_OVER" && current.phase !== "GAME_OVER") {
    sfx.victory();
  }

  return result;
}
