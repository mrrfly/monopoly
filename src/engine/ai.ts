import {
  BOARD_TILES,
  getGroupTileIds,
  isOwnableTile,
  JAIL_FINE,
} from "@/data/board";
import {
  canBuildOnTile,
  canMortgageTile,
  canSellBuildingOnTile,
  canUnmortgageTile,
  getCurrentPlayer,
  getMortgageValue,
  getPlayerById,
  getPlayerTileIds,
  getUnmortgageCost,
} from "./rules";
import type { GameAction, GameState, TradeProposal } from "./types";

export interface BotTradeEvaluation {
  accepted: boolean;
  reason: string;
  valueDelta: number;
  suggestedExtraCash?: number;
}

export function evaluateTradeForBot(
  state: GameState,
  trade: TradeProposal,
): BotTradeEvaluation {
  const botId = trade.toPlayerId;
  const proposerId = trade.fromPlayerId;

  const scoreTile = (tid: number, perspective: "gain" | "lose"): number => {
    const tile = BOARD_TILES[tid];
    if (!tile || !isOwnableTile(tile)) return 0;
    const prop = state.properties[tid];
    let val = prop?.mortgaged ? getMortgageValue(tile) : tile.price;

    if (tile.type === "country") {
      const groupIds = getGroupTileIds(tile.group);
      const botOwned = groupIds.filter(
        (id) => state.properties[id]?.ownerId === botId,
      ).length;
      const proposerOwned = groupIds.filter(
        (id) => state.properties[id]?.ownerId === proposerId,
      ).length;

      if (perspective === "gain") {
        if (botOwned === groupIds.length - 1) val = Math.round(val * 1.55);
        else if (botOwned > 0) val = Math.round(val * 1.2);
      } else {
        if (proposerOwned === groupIds.length - 1) val = Math.round(val * 1.7);
        else if (botOwned === groupIds.length) val = Math.round(val * 1.85);
        else if (botOwned >= 2) val = Math.round(val * 1.25);
      }
    } else if (tile.type === "airport") {
      val = Math.round(val * 1.1);
    }

    return val;
  };

  const botGains =
    trade.offerCash +
    trade.offerJailCards * 50 +
    trade.offerTileIds.reduce((sum, tid) => sum + scoreTile(tid, "gain"), 0);

  const botLoses =
    trade.requestCash +
    trade.requestJailCards * 50 +
    trade.requestTileIds.reduce((sum, tid) => sum + scoreTile(tid, "lose"), 0);

  const delta = botGains - botLoses;

  if (delta >= -Math.max(15, Math.round(botLoses * 0.05))) {
    return {
      accepted: true,
      valueDelta: delta,
      reason: "Tawaran ini adil dan menguntungkan. Saya setuju!",
    };
  }

  const shortfall = Math.ceil(-delta / 10) * 10;
  return {
    accepted: false,
    valueDelta: delta,
    suggestedExtraCash: shortfall,
    reason: `Tawaran belum seimbang. Tambahkan sekitar $${shortfall} atau properti bernilai setara.`,
  };
}

function evaluateTileForBot(
  state: GameState,
  botId: string,
  tileId: number,
): number {
  const tile = BOARD_TILES[tileId];
  if (!tile || !isOwnableTile(tile)) return 0;

  let value = tile.price;

  if (tile.type === "country") {
    const groupIds = getGroupTileIds(tile.group);
    const ownedByBot = groupIds.filter(
      (id) => state.properties[id]?.ownerId === botId,
    ).length;
    const ownedByOthers = groupIds.filter((id) => {
      const owner = state.properties[id]?.ownerId;
      return owner !== null && owner !== botId;
    }).length;

    // Completing a monopoly is very valuable
    if (ownedByBot === groupIds.length - 1) {
      value = Math.round(tile.price * 1.45);
    } else if (ownedByOthers === groupIds.length - 1) {
      // Blocking an opponent's monopoly is valuable too
      value = Math.round(tile.price * 1.2);
    } else if (ownedByBot > 0) {
      value = Math.round(tile.price * 1.1);
    }
  } else if (tile.type === "airport") {
    const ownedAirports = [5, 15, 25, 35].filter(
      (id) => state.properties[id]?.ownerId === botId,
    ).length;
    value = Math.round(tile.price * (0.95 + ownedAirports * 0.15));
  } else {
    value = Math.round(tile.price * 0.9);
  }

  return value;
}

/**
 * Returns the next action if a bot currently needs to act (current player, auction bidder, or debtor).
 * Returns null if it's a human player's turn to act or game is over.
 */
export function getNextBotAction(state: GameState): GameAction | null {
  if (state.phase === "GAME_OVER") return null;

  // 1. Auction phase: check whose bid turn it is
  if (state.phase === "AUCTION" && state.auction) {
    const bidderId =
      state.auction.activeBidderIds[state.auction.currentBidderIndex];
    const bidder = getPlayerById(state, bidderId);
    if (!bidder || !bidder.isBot) return null;

    const maxWilling = Math.min(
      bidder.cash - 50,
      evaluateTileForBot(state, bidder.id, state.auction.tileId),
    );
    const increment = state.auction.highestBid < 100 ? 10 : 20;
    const nextBid = Math.max(10, state.auction.highestBid + increment);

    if (nextBid <= maxWilling && nextBid <= bidder.cash) {
      return { type: "PLACE_BID", playerId: bidder.id, amount: nextBid };
    }
    return { type: "PASS_AUCTION", playerId: bidder.id };
  }

  // 2. Debt resolution phase: check debtor
  if (state.phase === "DEBT_RESOLUTION" && state.debt) {
    const debtor = getPlayerById(state, state.debt.debtorId);
    if (!debtor || !debtor.isBot) return null;

    if (debtor.cash >= state.debt.amount) {
      return { type: "PAY_DEBT" };
    }

    const ownedTiles = getPlayerTileIds(state, debtor.id);

    // Sell buildings first (most expensive house cost first)
    const sellable = ownedTiles
      .filter((id) => canSellBuildingOnTile(state, debtor.id, id).ok)
      .sort((a, b) => {
        const ta = BOARD_TILES[a];
        const tb = BOARD_TILES[b];
        const ca = ta.type === "country" ? ta.houseCost : 0;
        const cb = tb.type === "country" ? tb.houseCost : 0;
        return cb - ca;
      });
    if (sellable.length > 0) {
      return { type: "SELL_HOUSE", playerId: debtor.id, tileId: sellable[0] };
    }

    // Mortgage properties next (cheapest / non-monopoly first)
    const mortgageable = ownedTiles.filter(
      (id) => canMortgageTile(state, debtor.id, id).ok,
    );
    if (mortgageable.length > 0) {
      return {
        type: "MORTGAGE_PROPERTY",
        playerId: debtor.id,
        tileId: mortgageable[0],
      };
    }

    // Cannot raise enough cash -> bankrupt
    return { type: "DECLARE_BANKRUPTCY" };
  }

  // 3. All other phases belong to current player
  const current = getCurrentPlayer(state);
  if (!current || !current.isBot || current.bankrupt) return null;

  if (state.phase === "CARD_PREVIEW") {
    return { type: "RESOLVE_CARD" };
  }

  if (state.phase === "BUY_OR_AUCTION") {
    const tile = BOARD_TILES[current.position];
    if (tile && isOwnableTile(tile)) {
      const valuation = evaluateTileForBot(state, current.id, tile.id);
      const reserve = valuation > tile.price * 1.1 ? 60 : 140;
      if (current.cash >= tile.price + reserve || (current.cash >= tile.price && valuation >= tile.price * 1.2)) {
        return { type: "BUY_PROPERTY" };
      }
    }
    return { type: "DECLINE_PROPERTY" };
  }

  if (state.phase === "ROLL") {
    if (current.inJail) {
      if (current.jailCards.length > 0) {
        return { type: "USE_JAIL_CARD" };
      }
      if (current.cash >= 350 && current.jailTurns === 0) {
        return { type: "PAY_JAIL_FINE" };
      }
      if (current.jailTurns >= 2 && current.cash >= JAIL_FINE) {
        return { type: "PAY_JAIL_FINE" };
      }
    }
    return { type: "ROLL_DICE" };
  }

  if (state.phase === "END_TURN") {
    const ownedTiles = getPlayerTileIds(state, current.id);

    // Unmortgage if plenty of cash
    for (const tid of ownedTiles) {
      const tile = BOARD_TILES[tid];
      if (
        isOwnableTile(tile) &&
        canUnmortgageTile(state, current.id, tid).ok &&
        current.cash >= getUnmortgageCost(tile) + 280
      ) {
        return { type: "UNMORTGAGE_PROPERTY", playerId: current.id, tileId: tid };
      }
    }

    // Build houses evenly if surplus cash
    for (const tid of ownedTiles) {
      const tile = BOARD_TILES[tid];
      if (
        tile.type === "country" &&
        canBuildOnTile(state, current.id, tid).ok &&
        current.cash >= tile.houseCost + 260
      ) {
        return { type: "BUILD_HOUSE", playerId: current.id, tileId: tid };
      }
    }

    return { type: "END_TURN" };
  }

  return null;
}
