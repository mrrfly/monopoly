import {
  AIRPORT_TILE_IDS,
  BOARD_SIZE,
  BOARD_TILES,
  GO_SALARY,
  isOwnableTile,
  JAIL_FINE,
  JAIL_TILE_ID,
  STARTING_CASH,
  UTILITY_TILE_IDS,
} from "@/data/board";
import {
  ALL_CARDS_BY_ID,
  CHANCE_CARDS,
  COMMUNITY_CARDS,
  type CardDeck,
} from "@/data/cards";
import type { DiceSkinId } from "@/data/diceSkins";
import { getMapConfig, getMapTiles, type MapId } from "@/data/maps";
import {
  calculateRent,
  canBuildOnTile,
  canMortgageTile,
  canSellBuildingOnTile,
  canTradeTile,
  canUnmortgageTile,
  countPlayerBuildings,
  getActivePlayers,
  getAvailableBankHouses,
  getCurrentPlayer,
  getMortgageTransferFee,
  getMortgageValue,
  getPlayerById,
  getPlayerTileIds,
  getUnmortgageCost,
} from "./rules";
import type {
  AuctionState,
  GameAction,
  GameState,
  LogEntry,
  Player,
  PlayerConfig,
  PropertyState,
} from "./types";

function shuffleIds(ids: string[]): string[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function rollRandomDice(): [number, number] {
  return [
    Math.floor(Math.random() * 6) + 1,
    Math.floor(Math.random() * 6) + 1,
  ];
}

export function createInitialGameState(
  configs: PlayerConfig[],
  options?: {
    deterministicDecks?: boolean;
    quickStart?: boolean;
    mapId?: MapId;
    diceSkinId?: DiceSkinId;
  },
): GameState {
  const mapId: MapId = options?.mapId ?? "world";
  const diceSkinId: DiceSkinId = options?.diceSkinId ?? "classic";
  const mapCfg = getMapConfig(mapId);
  const startCash = options?.quickStart ? 1200 : STARTING_CASH;
  const players: Player[] = configs.map((cfg, idx) => ({
    ...cfg,
    id: `p-${idx + 1}`,
    cash: startCash,
    position: 0,
    inJail: false,
    jailTurns: 0,
    jailCards: [],
    bankrupt: false,
  }));

  const properties: Record<number, PropertyState> = {};
  for (const tile of BOARD_TILES) {
    if (isOwnableTile(tile)) {
      properties[tile.id] = { ownerId: null, houses: 0, mortgaged: false };
    }
  }

  // Quick-Start Mode: deal 2 random countries/airports to each player so action starts immediately
  if (options?.quickStart) {
    const dealPool = BOARD_TILES.filter(
      (t) => t.type === "country" || t.type === "airport",
    ).map((t) => t.id);
    if (!options.deterministicDecks) {
      for (let i = dealPool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [dealPool[i], dealPool[j]] = [dealPool[j], dealPool[i]];
      }
    }
    let cursor = 0;
    for (const p of players) {
      for (let k = 0; k < 2 && cursor < dealPool.length; k++) {
        const tid = dealPool[cursor++];
        properties[tid] = { ownerId: p.id, houses: 0, mortgaged: false };
      }
    }
  }

  const chanceIds = CHANCE_CARDS.map((c) => c.id);
  const communityIds = COMMUNITY_CARDS.map((c) => c.id);

  return {
    version: 1,
    mapId,
    diceSkinId,
    turn: 1,
    phase: "ROLL",
    players,
    currentPlayerIndex: 0,
    properties,
    lastDice: null,
    lastRollWasDouble: false,
    consecutiveDoubles: 0,
    chanceDeck: options?.deterministicDecks ? chanceIds : shuffleIds(chanceIds),
    communityDeck: options?.deterministicDecks
      ? communityIds
      : shuffleIds(communityIds),
    pendingCard: null,
    auction: null,
    pendingAuctionQueue: [],
    debt: null,
    winnerId: null,
    logs: [
      {
        id: 1,
        turn: 1,
        text: options?.quickStart
          ? `${mapCfg.icon} ${mapCfg.nameId}: Mode Cepat dimulai (${players.length} pemain, 2 properti awal + $1.200). Giliran ${players[0]?.name ?? "Pemain 1"}.`
          : `${mapCfg.icon} ${mapCfg.nameId}: Permainan dimulai dengan ${players.length} pemain. Giliran ${players[0]?.name ?? "Pemain 1"}.`,
        tone: "info",
      },
    ],
    nextLogId: 2,
  };
}

function appendLog(
  state: GameState,
  text: string,
  tone: LogEntry["tone"] = "info",
): GameState {
  const entry: LogEntry = {
    id: state.nextLogId,
    turn: state.turn,
    text,
    tone,
  };
  return {
    ...state,
    logs: [entry, ...state.logs].slice(0, 80),
    nextLogId: state.nextLogId + 1,
  };
}

function updatePlayer(
  state: GameState,
  playerId: string,
  updater: (p: Player) => Player,
): GameState {
  return {
    ...state,
    players: state.players.map((p) => (p.id === playerId ? updater(p) : p)),
  };
}

function nextPhaseAfterAction(state: GameState): "ROLL" | "END_TURN" {
  const current = getCurrentPlayer(state);
  if (state.lastRollWasDouble && !current.inJail && !current.bankrupt) {
    return "ROLL";
  }
  return "END_TURN";
}

function sendPlayerToJail(state: GameState, playerId: string, reason: string): GameState {
  const player = getPlayerById(state, playerId);
  if (!player) return state;
  let next = updatePlayer(state, playerId, (p) => ({
    ...p,
    position: JAIL_TILE_ID,
    inJail: true,
    jailTurns: 0,
  }));
  next = {
    ...next,
    lastRollWasDouble: false,
    consecutiveDoubles: 0,
    phase: "END_TURN",
  };
  return appendLog(next, `${player.name} masuk Penjara (${reason}).`, "danger");
}

function chargePlayer(
  state: GameState,
  debtorId: string,
  creditorId: string | "bank",
  amount: number,
  reason: string,
  afterPhase: "ROLL" | "END_TURN",
  remainingPayments?: Array<{ creditorId: string; amount: number }>,
  pendingLanding?: { tileId: number; diceTotal: number },
): GameState {
  if (amount <= 0) {
    return { ...state, phase: afterPhase };
  }
  const debtor = getPlayerById(state, debtorId);
  if (!debtor || debtor.bankrupt) {
    return { ...state, phase: afterPhase };
  }

  if (debtor.cash >= amount) {
    let next = updatePlayer(state, debtorId, (p) => ({
      ...p,
      cash: p.cash - amount,
    }));
    if (creditorId !== "bank") {
      next = updatePlayer(next, creditorId, (p) => ({
        ...p,
        cash: p.cash + amount,
      }));
      const creditor = getPlayerById(next, creditorId);
      next = appendLog(
        next,
        `${debtor.name} membayar $${amount} kepada ${creditor?.name ?? "Pemain"} (${reason}).`,
        "money",
      );
    } else {
      next = appendLog(
        next,
        `${debtor.name} membayar $${amount} ke Bank (${reason}).`,
        "money",
      );
    }

    if (remainingPayments && remainingPayments.length > 0) {
      const [first, ...rest] = remainingPayments;
      return chargePlayer(
        next,
        debtorId,
        first.creditorId,
        first.amount,
        reason,
        afterPhase,
        rest,
        pendingLanding,
      );
    }

    if (pendingLanding) {
      return resolveLanding(
        next,
        debtorId,
        pendingLanding.tileId,
        pendingLanding.diceTotal,
      );
    }

    return { ...next, phase: afterPhase };
  }

  // Insufficient cash -> enter DEBT_RESOLUTION
  let next: GameState = {
    ...state,
    phase: "DEBT_RESOLUTION",
    debt: {
      debtorId,
      creditorId,
      amount,
      reason,
      afterDebtPhase: afterPhase,
      remainingPayments,
      pendingLanding,
    },
  };
  const creditorLabel =
    creditorId === "bank"
      ? "Bank"
      : (getPlayerById(state, creditorId)?.name ?? "Pemain");
  next = appendLog(
    next,
    `${debtor.name} kekurangan saldo untuk membayar $${amount} ke ${creditorLabel} (${reason}). Jual bangunan, gadai, atau deklarasikan bangkrut.`,
    "danger",
  );
  return next;
}

function drawCard(state: GameState, deck: CardDeck): GameState {
  const deckKey = deck === "chance" ? "chanceDeck" : "communityDeck";
  const cards = [...state[deckKey]];
  const cardId = cards.shift();
  if (!cardId) return { ...state, phase: nextPhaseAfterAction(state) };
  const card = ALL_CARDS_BY_ID[cardId];

  // If Get Out of Jail Free, keep it out of deck until used; otherwise return to bottom
  const nextDeck =
    card?.effect.kind === "get_out_of_jail" ? cards : [...cards, cardId];

  let next: GameState = {
    ...state,
    [deckKey]: nextDeck,
    phase: "CARD_PREVIEW",
    pendingCard: { cardId, deck },
  };
  const current = getCurrentPlayer(next);
  const deckName = deck === "chance" ? "Kesempatan" : "Dana Umum";
  next = appendLog(
    next,
    `${current.name} mengambil kartu ${deckName}: "${card?.title ?? ""}".`,
    "card",
  );
  return next;
}

function resolveLanding(
  state: GameState,
  playerId: string,
  tileId: number,
  diceTotal: number,
  overrides?: { airportMultiplier?: number; utilityMultiplier?: number },
): GameState {
  const tile = getMapTiles(state.mapId)[tileId];
  const player = getPlayerById(state, playerId);
  if (!tile || !player) return state;

  const afterPhase = nextPhaseAfterAction(state);

  if (tile.type === "go" || tile.type === "jail" || tile.type === "free_parking") {
    return { ...state, phase: afterPhase };
  }

  if (tile.type === "go_to_jail") {
    return sendPlayerToJail(state, playerId, "mendarat di Masuk Penjara");
  }

  if (tile.type === "tax") {
    return chargePlayer(
      state,
      playerId,
      "bank",
      tile.amount,
      tile.name,
      afterPhase,
    );
  }

  if (tile.type === "chance") {
    return drawCard(state, "chance");
  }

  if (tile.type === "community") {
    return drawCard(state, "community");
  }

  if (isOwnableTile(tile)) {
    const prop = state.properties[tile.id];
    if (!prop || prop.ownerId === null) {
      return { ...state, phase: "BUY_OR_AUCTION" };
    }
    if (prop.ownerId === playerId) {
      return { ...state, phase: afterPhase };
    }
    if (prop.mortgaged) {
      const next = appendLog(
        state,
        `${tile.name} sedang digadai, ${player.name} bebas sewa.`,
        "info",
      );
      return { ...next, phase: afterPhase };
    }

    const rent = calculateRent(state, tile.id, diceTotal, overrides);
    return chargePlayer(
      state,
      playerId,
      prop.ownerId,
      rent,
      `sewa ${tile.name}`,
      afterPhase,
    );
  }

  return { ...state, phase: afterPhase };
}

function movePlayerTo(
  state: GameState,
  playerId: string,
  targetTileId: number,
  collectGo: boolean,
  diceTotal: number,
  overrides?: { airportMultiplier?: number; utilityMultiplier?: number },
): GameState {
  const player = getPlayerById(state, playerId);
  if (!player) return state;

  const passedGo = collectGo && targetTileId <= player.position && targetTileId !== player.position;
  // Also collect GO if landing directly on 0 when collectGo is true
  const bonusGo = collectGo && (passedGo || targetTileId === 0);

  let next = updatePlayer(state, playerId, (p) => ({
    ...p,
    position: targetTileId,
    cash: p.cash + (bonusGo ? GO_SALARY : 0),
  }));

  if (bonusGo) {
    next = appendLog(
      next,
      `${player.name} melewati/tiba di MULAI dan menerima $${GO_SALARY}.`,
      "success",
    );
  }

  const tile = getMapTiles(state.mapId)[targetTileId];
  next = appendLog(
    next,
    `${player.name} mendarat di ${tile.flag ? `${tile.flag} ` : ""}${tile.name}.`,
    "info",
  );

  return resolveLanding(next, playerId, targetTileId, diceTotal, overrides);
}

function startAuction(
  state: GameState,
  tileId: number,
  afterAuctionPhase: "ROLL" | "END_TURN",
): GameState {
  const activePlayers = getActivePlayers(state);
  if (activePlayers.length === 0) {
    return { ...state, phase: afterAuctionPhase };
  }

  // Start bidding from current player (or first active player)
  const orderedIds: string[] = [];
  for (let i = 0; i < state.players.length; i++) {
    const idx = (state.currentPlayerIndex + i) % state.players.length;
    const p = state.players[idx];
    if (!p.bankrupt) orderedIds.push(p.id);
  }

  const auction: AuctionState = {
    tileId,
    highestBid: 0,
    highestBidderId: null,
    activeBidderIds: orderedIds,
    currentBidderIndex: 0,
    afterAuctionPhase,
  };

  const tile = getMapTiles(state.mapId)[tileId];
  let next: GameState = {
    ...state,
    phase: "AUCTION",
    auction,
  };
  next = appendLog(
    next,
    `Lelang dimulai untuk ${tile.flag ? `${tile.flag} ` : ""}${tile.name}!`,
    "info",
  );
  return next;
}

function finishAuctionOrQueue(state: GameState, afterPhase: "ROLL" | "END_TURN"): GameState {
  if (state.pendingAuctionQueue.length > 0) {
    const [nextTileId, ...rest] = state.pendingAuctionQueue;
    const nextState: GameState = {
      ...state,
      pendingAuctionQueue: rest,
      auction: null,
    };
    return startAuction(nextState, nextTileId, afterPhase);
  }
  return {
    ...state,
    auction: null,
    phase: afterPhase,
  };
}

function advanceToNextPlayer(state: GameState): GameState {
  const active = getActivePlayers(state);
  if (active.length <= 1) {
    const winner = active[0];
    let next: GameState = {
      ...state,
      phase: "GAME_OVER",
      winnerId: winner?.id ?? null,
    };
    if (winner) {
      next = appendLog(
        next,
        `🏆 ${winner.name} memenangkan permainan Monopoli Dunia!`,
        "success",
      );
    }
    return next;
  }

  let nextIdx = (state.currentPlayerIndex + 1) % state.players.length;
  while (state.players[nextIdx].bankrupt) {
    nextIdx = (nextIdx + 1) % state.players.length;
  }

  const nextPlayer = state.players[nextIdx];
  let next: GameState = {
    ...state,
    turn: state.turn + 1,
    currentPlayerIndex: nextIdx,
    phase: "ROLL",
    lastRollWasDouble: false,
    consecutiveDoubles: 0,
  };
  next = appendLog(next, `Giliran ${nextPlayer.name}.`, "info");
  return next;
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  if (state.phase === "GAME_OVER") return state;

  switch (action.type) {
    case "PAY_JAIL_FINE": {
      if (state.phase !== "ROLL") return state;
      const current = getCurrentPlayer(state);
      if (!current.inJail || current.cash < JAIL_FINE) return state;

      let next = updatePlayer(state, current.id, (p) => ({
        ...p,
        cash: p.cash - JAIL_FINE,
        inJail: false,
        jailTurns: 0,
      }));
      next = appendLog(
        next,
        `${current.name} membayar denda $${JAIL_FINE} dan bebas dari Penjara.`,
        "money",
      );
      return next;
    }

    case "USE_JAIL_CARD": {
      if (state.phase !== "ROLL") return state;
      const current = getCurrentPlayer(state);
      if (!current.inJail || current.jailCards.length === 0) return state;

      const [usedDeck, ...remainingCards] = current.jailCards;
      const returnedCardId = usedDeck === "chance" ? "ch-8" : "cc-5";

      let next = updatePlayer(state, current.id, (p) => ({
        ...p,
        inJail: false,
        jailTurns: 0,
        jailCards: remainingCards,
      }));
      next = {
        ...next,
        chanceDeck:
          usedDeck === "chance"
            ? [...next.chanceDeck, returnedCardId]
            : next.chanceDeck,
        communityDeck:
          usedDeck === "community"
            ? [...next.communityDeck, returnedCardId]
            : next.communityDeck,
      };
      next = appendLog(
        next,
        `${current.name} menggunakan Kartu Bebas Penjara dan keluar dari Penjara.`,
        "card",
      );
      return next;
    }

    case "ROLL_DICE": {
      if (state.phase !== "ROLL") return state;
      const current = getCurrentPlayer(state);
      if (current.bankrupt) return advanceToNextPlayer(state);

      const dice = action.dice ?? rollRandomDice();
      const [d1, d2] = dice;
      const total = d1 + d2;
      const isDouble = d1 === d2;

      // Player is in Jail
      if (current.inJail) {
        let next: GameState = {
          ...state,
          lastDice: dice,
          lastRollWasDouble: false, // Escaping jail via double does NOT grant extra roll per official rules
          consecutiveDoubles: 0,
        };

        if (isDouble) {
          next = updatePlayer(next, current.id, (p) => ({
            ...p,
            inJail: false,
            jailTurns: 0,
          }));
          next = appendLog(
            next,
            `${current.name} melempar kembar (${d1}+${d2}) dan bebas dari Penjara!`,
            "success",
          );
          const target = (current.position + total) % BOARD_SIZE;
          return movePlayerTo(next, current.id, target, true, total);
        }

        const nextJailTurns = current.jailTurns + 1;
        if (nextJailTurns >= 3) {
          // 3rd failed roll: mandatory $50 fine and move
          next = updatePlayer(next, current.id, (p) => ({
            ...p,
            inJail: false,
            jailTurns: 0,
          }));
          next = appendLog(
            next,
            `${current.name} gagal kembar 3× di Penjara (${d1}+${d2}). Wajib bayar $${JAIL_FINE} dan maju ${total} langkah.`,
            "danger",
          );
          if (current.cash >= JAIL_FINE) {
            next = updatePlayer(next, current.id, (p) => ({
              ...p,
              cash: p.cash - JAIL_FINE,
            }));
            const target = (current.position + total) % BOARD_SIZE;
            return movePlayerTo(next, current.id, target, true, total);
          } else {
            // Must resolve $50 fine first, then resolve landing on target tile
            const target = (current.position + total) % BOARD_SIZE;
            next = updatePlayer(next, current.id, (p) => ({
              ...p,
              position: target,
            }));
            return chargePlayer(
              next,
              current.id,
              "bank",
              JAIL_FINE,
              "Denda wajib keluar Penjara",
              "END_TURN",
              undefined,
              { tileId: target, diceTotal: total },
            );
          }
        }

        next = updatePlayer(next, current.id, (p) => ({
          ...p,
          jailTurns: nextJailTurns,
        }));
        next = appendLog(
          next,
          `${current.name} melempar ${d1}+${d2} (bukan kembar), tetap di Penjara (${nextJailTurns}/3).`,
          "info",
        );
        return { ...next, phase: "END_TURN" };
      }

      // Normal roll
      const nextDoubles = isDouble ? state.consecutiveDoubles + 1 : 0;
      let next: GameState = {
        ...state,
        lastDice: dice,
        lastRollWasDouble: isDouble,
        consecutiveDoubles: nextDoubles,
      };

      next = appendLog(
        next,
        `${current.name} melempar dadu: ${d1} + ${d2} = ${total}${isDouble ? " (KEMBAR!)" : ""}.`,
        "info",
      );

      if (nextDoubles >= 3) {
        return sendPlayerToJail(next, current.id, "3× angka kembar berturut-turut");
      }

      const target = (current.position + total) % BOARD_SIZE;
      return movePlayerTo(next, current.id, target, true, total);
    }

    case "BUY_PROPERTY": {
      if (state.phase !== "BUY_OR_AUCTION") return state;
      const current = getCurrentPlayer(state);
      const tile = getMapTiles(state.mapId)[current.position];
      if (!tile || !isOwnableTile(tile)) return state;
      const prop = state.properties[tile.id];
      if (!prop || prop.ownerId !== null) return state;
      if (current.cash < tile.price) return state;

      let next = updatePlayer(state, current.id, (p) => ({
        ...p,
        cash: p.cash - tile.price,
      }));
      next = {
        ...next,
        properties: {
          ...next.properties,
          [tile.id]: { ...prop, ownerId: current.id },
        },
        phase: nextPhaseAfterAction(next),
      };
      next = appendLog(
        next,
        `${current.name} membeli ${tile.flag ? `${tile.flag} ` : ""}${tile.name} seharga $${tile.price}.`,
        "success",
      );
      return next;
    }

    case "DECLINE_PROPERTY": {
      if (state.phase !== "BUY_OR_AUCTION") return state;
      const current = getCurrentPlayer(state);
      const tile = getMapTiles(state.mapId)[current.position];
      if (!tile || !isOwnableTile(tile)) return state;
      const next = appendLog(
        state,
        `${current.name} tidak membeli ${tile.name}, properti masuk lelang wajib.`,
        "info",
      );
      return startAuction(next, tile.id, nextPhaseAfterAction(next));
    }

    case "PLACE_BID": {
      if (state.phase !== "AUCTION" || !state.auction) return state;
      const auction = state.auction;
      const bidderId = auction.activeBidderIds[auction.currentBidderIndex];
      if (bidderId !== action.playerId) return state;

      const bidder = getPlayerById(state, bidderId);
      if (!bidder || bidder.bankrupt) return state;
      if (action.amount <= auction.highestBid || action.amount > bidder.cash) {
        return state;
      }

      const nextIndex =
        (auction.currentBidderIndex + 1) % auction.activeBidderIds.length;
      const nextAuction: AuctionState = {
        ...auction,
        highestBid: action.amount,
        highestBidderId: bidderId,
        currentBidderIndex: nextIndex,
      };

      // If only 1 bidder left in pool and they just bid, they win immediately
      if (nextAuction.activeBidderIds.length === 1) {
        const tile = getMapTiles(state.mapId)[auction.tileId];
        let next = updatePlayer(state, bidderId, (p) => ({
          ...p,
          cash: p.cash - action.amount,
        }));
        next = {
          ...next,
          properties: {
            ...next.properties,
            [auction.tileId]: {
              ...next.properties[auction.tileId],
              ownerId: bidderId,
            },
          },
        };
        next = appendLog(
          next,
          `${bidder.name} memenangkan lelang ${tile.name} seharga $${action.amount}!`,
          "success",
        );
        return finishAuctionOrQueue(next, auction.afterAuctionPhase);
      }

      let next: GameState = { ...state, auction: nextAuction };
      next = appendLog(
        next,
        `${bidder.name} menawar $${action.amount}.`,
        "info",
      );
      return next;
    }

    case "PASS_AUCTION": {
      if (state.phase !== "AUCTION" || !state.auction) return state;
      const auction = state.auction;
      const bidderId = auction.activeBidderIds[auction.currentBidderIndex];
      if (bidderId !== action.playerId) return state;

      const bidder = getPlayerById(state, bidderId);
      const remaining = auction.activeBidderIds.filter((id) => id !== bidderId);

      // Case 1: Nobody left
      if (remaining.length === 0) {
        const tile = getMapTiles(state.mapId)[auction.tileId];
        const next = appendLog(
          state,
          `Tidak ada penawar untuk ${tile.name}. Properti tetap milik Bank.`,
          "info",
        );
        return finishAuctionOrQueue(next, auction.afterAuctionPhase);
      }

      // Case 2: 1 bidder left AND there is already a highestBidder (must be that remaining bidder)
      if (remaining.length === 1 && auction.highestBidderId === remaining[0]) {
        const winner = getPlayerById(state, remaining[0])!;
        const tile = getMapTiles(state.mapId)[auction.tileId];
        let next = updatePlayer(state, winner.id, (p) => ({
          ...p,
          cash: p.cash - auction.highestBid,
        }));
        next = {
          ...next,
          properties: {
            ...next.properties,
            [auction.tileId]: {
              ...next.properties[auction.tileId],
              ownerId: winner.id,
            },
          },
        };
        next = appendLog(
          next,
          `${winner.name} memenangkan lelang ${tile.name} seharga $${auction.highestBid}!`,
          "success",
        );
        return finishAuctionOrQueue(next, auction.afterAuctionPhase);
      }

      // Continue auction with remaining bidders
      const nextIndex = auction.currentBidderIndex % remaining.length;
      let next: GameState = {
        ...state,
        auction: {
          ...auction,
          activeBidderIds: remaining,
          currentBidderIndex: nextIndex,
        },
      };
      next = appendLog(
        next,
        `${bidder?.name ?? "Pemain"} mundur dari lelang.`,
        "info",
      );
      return next;
    }

    case "RESOLVE_CARD": {
      if (state.phase !== "CARD_PREVIEW" || !state.pendingCard) return state;
      const card = ALL_CARDS_BY_ID[state.pendingCard.cardId];
      const deck = state.pendingCard.deck;
      const current = getCurrentPlayer(state);
      const afterPhase = nextPhaseAfterAction(state);

      let next: GameState = { ...state, pendingCard: null };
      if (!card) return { ...next, phase: afterPhase };

      const effect = card.effect;
      const diceTotal =
        (state.lastDice ? state.lastDice[0] + state.lastDice[1] : 7);

      switch (effect.kind) {
        case "gain_cash": {
          next = updatePlayer(next, current.id, (p) => ({
            ...p,
            cash: p.cash + effect.amount,
          }));
          next = appendLog(
            next,
            `${current.name} menerima $${effect.amount} (${card.title}).`,
            "success",
          );
          return { ...next, phase: afterPhase };
        }
        case "pay_cash": {
          return chargePlayer(
            next,
            current.id,
            "bank",
            effect.amount,
            card.title,
            afterPhase,
          );
        }
        case "go_to_jail": {
          return sendPlayerToJail(next, current.id, `kartu ${card.title}`);
        }
        case "get_out_of_jail": {
          next = updatePlayer(next, current.id, (p) => ({
            ...p,
            jailCards: [...p.jailCards, deck],
          }));
          next = appendLog(
            next,
            `${current.name} menyimpan Kartu Bebas Penjara.`,
            "card",
          );
          return { ...next, phase: afterPhase };
        }
        case "move_to": {
          return movePlayerTo(
            next,
            current.id,
            effect.tileId,
            effect.collectGo,
            diceTotal,
          );
        }
        case "move_relative": {
          const target =
            (current.position + effect.steps + BOARD_SIZE) % BOARD_SIZE;
          const tile = getMapTiles(state.mapId)[target];
          next = updatePlayer(next, current.id, (p) => ({
            ...p,
            position: target,
          }));
          next = appendLog(
            next,
            `${current.name} berpindah ke ${tile.name}.`,
            "info",
          );
          return resolveLanding(next, current.id, target, diceTotal);
        }
        case "move_nearest": {
          const targets =
            effect.target === "airport" ? AIRPORT_TILE_IDS : UTILITY_TILE_IDS;
          const nextTarget =
            targets.find((id) => id > current.position) ?? targets[0];
          const cardDice =
            effect.target === "utility"
              ? (action.dice ?? rollRandomDice())
              : state.lastDice;
          const utilTotal = cardDice ? cardDice[0] + cardDice[1] : diceTotal;
          if (effect.target === "utility" && cardDice) {
            next = { ...next, lastDice: cardDice };
          }
          return movePlayerTo(next, current.id, nextTarget, true, utilTotal, {
            airportMultiplier:
              effect.target === "airport" ? effect.multiplier : undefined,
            utilityMultiplier:
              effect.target === "utility" ? effect.multiplier : undefined,
          });
        }
        case "repairs": {
          const { houses, hotels } = countPlayerBuildings(next, current.id);
          const totalCost =
            houses * effect.perHouse + hotels * effect.perHotel;
          if (totalCost === 0) {
            next = appendLog(
              next,
              `${current.name} tidak memiliki bangunan, biaya renovasi $0.`,
              "info",
            );
            return { ...next, phase: afterPhase };
          }
          return chargePlayer(
            next,
            current.id,
            "bank",
            totalCost,
            `${card.title} (${houses} rumah, ${hotels} hotel)`,
            afterPhase,
          );
        }
        case "pay_each_player": {
          const others = getActivePlayers(next).filter(
            (p) => p.id !== current.id,
          );
          if (others.length === 0) return { ...next, phase: afterPhase };
          const [first, ...rest] = others.map((p) => ({
            creditorId: p.id,
            amount: effect.amount,
          }));
          return chargePlayer(
            next,
            current.id,
            first.creditorId,
            first.amount,
            card.title,
            afterPhase,
            rest,
          );
        }
        case "collect_each_player": {
          const others = getActivePlayers(next).filter(
            (p) => p.id !== current.id,
          );
          let totalCollected = 0;
          for (const other of others) {
            const paid = Math.min(other.cash, effect.amount);
            totalCollected += paid;
            next = updatePlayer(next, other.id, (p) => ({
              ...p,
              cash: p.cash - paid,
            }));
          }
          next = updatePlayer(next, current.id, (p) => ({
            ...p,
            cash: p.cash + totalCollected,
          }));
          next = appendLog(
            next,
            `${current.name} menerima total $${totalCollected} dari pemain lain (${card.title}).`,
            "success",
          );
          return { ...next, phase: afterPhase };
        }
      }
    }

    case "BUILD_HOUSE": {
      const check = canBuildOnTile(state, action.playerId, action.tileId);
      if (!check.ok) return state;
      const tile = getMapTiles(state.mapId)[action.tileId];
      if (tile.type !== "country") return state;
      const player = getPlayerById(state, action.playerId)!;
      const prop = state.properties[action.tileId];
      const nextHouses = prop.houses + 1;

      let next = updatePlayer(state, action.playerId, (p) => ({
        ...p,
        cash: p.cash - tile.houseCost,
      }));
      next = {
        ...next,
        properties: {
          ...next.properties,
          [action.tileId]: { ...prop, houses: nextHouses },
        },
      };
      next = appendLog(
        next,
        `${player.name} membangun ${nextHouses === 5 ? "Hotel" : `Rumah ke-${nextHouses}`} di ${tile.name} ($${tile.houseCost}).`,
        "success",
      );
      return next;
    }

    case "SELL_HOUSE": {
      const check = canSellBuildingOnTile(state, action.playerId, action.tileId);
      if (!check.ok) return state;
      const tile = getMapTiles(state.mapId)[action.tileId];
      if (tile.type !== "country") return state;
      const player = getPlayerById(state, action.playerId)!;
      const prop = state.properties[action.tileId];

      let nextHouses = prop.houses - 1;
      let soldLevels = 1;
      // When breaking a hotel (5 -> 4), bank must have 4 houses; if fewer, downgrade to available bank houses
      if (prop.houses === 5) {
        const availHouses = getAvailableBankHouses(state.properties);
        if (availHouses < 4) {
          nextHouses = availHouses;
          soldLevels = 5 - availHouses;
        }
      }

      const refund = Math.floor((tile.houseCost * soldLevels) / 2);

      let next = updatePlayer(state, action.playerId, (p) => ({
        ...p,
        cash: p.cash + refund,
      }));
      next = {
        ...next,
        properties: {
          ...next.properties,
          [action.tileId]: { ...prop, houses: nextHouses },
        },
      };
      next = appendLog(
        next,
        `${player.name} menjual bangunan di ${tile.name} (+$${refund}).`,
        "money",
      );
      return next;
    }

    case "MORTGAGE_PROPERTY": {
      const check = canMortgageTile(state, action.playerId, action.tileId);
      if (!check.ok) return state;
      const tile = getMapTiles(state.mapId)[action.tileId];
      if (!isOwnableTile(tile)) return state;
      const player = getPlayerById(state, action.playerId)!;
      const value = getMortgageValue(tile);

      let next = updatePlayer(state, action.playerId, (p) => ({
        ...p,
        cash: p.cash + value,
      }));
      next = {
        ...next,
        properties: {
          ...next.properties,
          [action.tileId]: {
            ...next.properties[action.tileId],
            mortgaged: true,
          },
        },
      };
      next = appendLog(
        next,
        `${player.name} menggadai ${tile.name} (+$${value}).`,
        "money",
      );
      return next;
    }

    case "UNMORTGAGE_PROPERTY": {
      const check = canUnmortgageTile(state, action.playerId, action.tileId);
      if (!check.ok) return state;
      const tile = getMapTiles(state.mapId)[action.tileId];
      if (!isOwnableTile(tile)) return state;
      const player = getPlayerById(state, action.playerId)!;
      const cost = getUnmortgageCost(tile);

      let next = updatePlayer(state, action.playerId, (p) => ({
        ...p,
        cash: p.cash - cost,
      }));
      next = {
        ...next,
        properties: {
          ...next.properties,
          [action.tileId]: {
            ...next.properties[action.tileId],
            mortgaged: false,
          },
        },
      };
      next = appendLog(
        next,
        `${player.name} menebus gadai ${tile.name} (-$${cost}).`,
        "success",
      );
      return next;
    }

    case "EXECUTE_TRADE": {
      const { trade } = action;
      if (trade.fromPlayerId === trade.toPlayerId) return state;
      const from = getPlayerById(state, trade.fromPlayerId);
      const to = getPlayerById(state, trade.toPlayerId);
      if (!from || !to || from.bankrupt || to.bankrupt) return state;

      if (
        trade.offerCash < 0 ||
        trade.requestCash < 0 ||
        trade.offerCash > from.cash ||
        trade.requestCash > to.cash
      ) {
        return state;
      }
      if (
        trade.offerJailCards < 0 ||
        trade.requestJailCards < 0 ||
        trade.offerJailCards > from.jailCards.length ||
        trade.requestJailCards > to.jailCards.length
      ) {
        return state;
      }

      for (const tid of trade.offerTileIds) {
        if (
          state.properties[tid]?.ownerId !== from.id ||
          !canTradeTile(state, tid)
        ) {
          return state;
        }
      }
      for (const tid of trade.requestTileIds) {
        if (
          state.properties[tid]?.ownerId !== to.id ||
          !canTradeTile(state, tid)
        ) {
          return state;
        }
      }

      // Calculate 10% mortgage transfer fee for mortgaged properties received
      let toMortgageFee = 0;
      for (const tid of trade.offerTileIds) {
        const tile = BOARD_TILES[tid];
        if (isOwnableTile(tile) && state.properties[tid]?.mortgaged) {
          toMortgageFee += getMortgageTransferFee(tile);
        }
      }
      let fromMortgageFee = 0;
      for (const tid of trade.requestTileIds) {
        const tile = BOARD_TILES[tid];
        if (isOwnableTile(tile) && state.properties[tid]?.mortgaged) {
          fromMortgageFee += getMortgageTransferFee(tile);
        }
      }

      const fromFinalCash =
        from.cash - trade.offerCash + trade.requestCash - fromMortgageFee;
      const toFinalCash =
        to.cash - trade.requestCash + trade.offerCash - toMortgageFee;

      if (fromFinalCash < 0 || toFinalCash < 0) return state;

      const fromMovedCards = from.jailCards.slice(0, trade.offerJailCards);
      const fromKeptCards = from.jailCards.slice(trade.offerJailCards);
      const toMovedCards = to.jailCards.slice(0, trade.requestJailCards);
      const toKeptCards = to.jailCards.slice(trade.requestJailCards);

      const nextProperties = { ...state.properties };
      for (const tid of trade.offerTileIds) {
        nextProperties[tid] = { ...nextProperties[tid], ownerId: to.id };
      }
      for (const tid of trade.requestTileIds) {
        nextProperties[tid] = { ...nextProperties[tid], ownerId: from.id };
      }

      let next = updatePlayer(state, from.id, (p) => ({
        ...p,
        cash: fromFinalCash,
        jailCards: [...fromKeptCards, ...toMovedCards],
      }));
      next = updatePlayer(next, to.id, (p) => ({
        ...p,
        cash: toFinalCash,
        jailCards: [...toKeptCards, ...fromMovedCards],
      }));
      next = { ...next, properties: nextProperties };
      next = appendLog(
        next,
        `Perdagangan disepakati antara ${from.name} dan ${to.name}.`,
        "success",
      );
      return next;
    }

    case "PAY_DEBT": {
      if (state.phase !== "DEBT_RESOLUTION" || !state.debt) return state;
      const debt = state.debt;
      const debtor = getPlayerById(state, debt.debtorId);
      if (!debtor || debtor.cash < debt.amount) return state;

      const cleared: GameState = { ...state, debt: null };
      return chargePlayer(
        cleared,
        debt.debtorId,
        debt.creditorId,
        debt.amount,
        debt.reason,
        debt.afterDebtPhase,
        debt.remainingPayments,
        debt.pendingLanding,
      );
    }

    case "DECLARE_BANKRUPTCY": {
      if (state.phase !== "DEBT_RESOLUTION" || !state.debt) return state;
      const debt = state.debt;
      const debtor = getPlayerById(state, debt.debtorId);
      if (!debtor) return state;

      const ownedTileIds = getPlayerTileIds(state, debtor.id);
      const nextProperties = { ...state.properties };

      // Sell any remaining buildings back to bank first (liquidated)
      let liquidatedCash = debtor.cash;
      for (const tid of ownedTileIds) {
        const tile = BOARD_TILES[tid];
        const prop = nextProperties[tid];
        if (tile.type === "country" && prop.houses > 0) {
          liquidatedCash += Math.floor((prop.houses * tile.houseCost) / 2);
          nextProperties[tid] = { ...prop, houses: 0 };
        }
      }

      let next: GameState = {
        ...state,
        properties: nextProperties,
        debt: null,
      };

      if (debt.creditorId !== "bank") {
        // Bankrupt to another player: transfer remaining cash, properties, and jail cards
        const creditor = getPlayerById(next, debt.creditorId);
        for (const tid of ownedTileIds) {
          next.properties[tid] = {
            ...next.properties[tid],
            ownerId: debt.creditorId,
          };
        }
        next = updatePlayer(next, debt.creditorId, (p) => ({
          ...p,
          cash: p.cash + liquidatedCash,
          jailCards: [...p.jailCards, ...debtor.jailCards],
        }));
        next = updatePlayer(next, debtor.id, (p) => ({
          ...p,
          cash: 0,
          jailCards: [],
          bankrupt: true,
        }));
        next = appendLog(
          next,
          `💀 ${debtor.name} BANGKRUT kepada ${creditor?.name ?? "Pemain"}! Seluruh aset berpindah tangan.`,
          "danger",
        );

        const active = getActivePlayers(next);
        if (active.length <= 1) {
          return advanceToNextPlayer(next);
        }
        return advanceToNextPlayer(next);
      } else {
        // Bankrupt to Bank: return properties to bank (unmortgaged) and auction them
        for (const tid of ownedTileIds) {
          next.properties[tid] = {
            ownerId: null,
            houses: 0,
            mortgaged: false,
          };
        }
        // Return jail cards to bottom of respective decks
        for (const deck of debtor.jailCards) {
          if (deck === "chance") {
            next = { ...next, chanceDeck: [...next.chanceDeck, "ch-8"] };
          } else {
            next = { ...next, communityDeck: [...next.communityDeck, "cc-5"] };
          }
        }
        next = updatePlayer(next, debtor.id, (p) => ({
          ...p,
          cash: 0,
          jailCards: [],
          bankrupt: true,
        }));
        next = appendLog(
          next,
          `💀 ${debtor.name} BANGKRUT ke Bank! ${ownedTileIds.length > 0 ? `${ownedTileIds.length} properti akan dilelang.` : ""}`,
          "danger",
        );

        const active = getActivePlayers(next);
        if (active.length <= 1) {
          return advanceToNextPlayer(next);
        }

        if (ownedTileIds.length > 0) {
          const [firstTile, ...restTiles] = ownedTileIds;
          next = { ...next, pendingAuctionQueue: restTiles };
          return startAuction(next, firstTile, "END_TURN");
        }
        return advanceToNextPlayer(next);
      }
    }

    case "END_TURN": {
      if (state.phase !== "END_TURN") return state;
      return advanceToNextPlayer(state);
    }

    case "SET_DICE_SKIN": {
      return {
        ...state,
        diceSkinId: action.skinId,
      };
    }

    default:
      return state;
  }
}
