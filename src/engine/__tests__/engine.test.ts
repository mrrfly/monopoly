import { describe, expect, test } from "bun:test";
import { createInitialGameState, gameReducer } from "../reducer";
import { evaluateTradeForBot, getNextBotAction } from "../ai";
import { rollControlledDice } from "@/utils/diceControl";
import {
  calculateRent,
  canBuildOnTile,
  canMortgageTile,
  canSellBuildingOnTile,
  getAvailableBankHotels,
  getAvailableBankHouses,
} from "../rules";
import type { GameState, PlayerConfig } from "../types";

const TWO_PLAYERS: PlayerConfig[] = [
  { name: "Andi", color: "#ef4444", token: "✈️", isBot: false },
  { name: "Budi", color: "#3b82f6", token: "🚢", isBot: false },
];

function makeState(configs = TWO_PLAYERS): GameState {
  return createInitialGameState(configs, { deterministicDecks: true });
}

describe("Monopoli Dunia — Core Rules Engine", () => {
  test("initializes 40-tile board and $1500 starting cash", () => {
    const state = makeState();
    expect(state.players).toHaveLength(2);
    expect(state.players[0].cash).toBe(1500);
    expect(state.players[1].cash).toBe(1500);
    expect(state.phase).toBe("ROLL");
    expect(getAvailableBankHouses(state.properties)).toBe(32);
    expect(getAvailableBankHotels(state.properties)).toBe(12);
  });

  test("movement, buying property, and passing GO collects $200", () => {
    let state = makeState();
    // Move player 1 to Indonesia (tile 1) via roll 1+2=3 -> Vietnam (tile 3, $60)
    state = gameReducer(state, { type: "ROLL_DICE", dice: [1, 2] });
    expect(state.players[0].position).toBe(3);
    expect(state.phase).toBe("BUY_OR_AUCTION");

    state = gameReducer(state, { type: "BUY_PROPERTY" });
    expect(state.properties[3].ownerId).toBe("p-1");
    expect(state.players[0].cash).toBe(1440);
    expect(state.phase).toBe("END_TURN");

    // Simulate passing GO from tile 38 -> roll 3+4=7 -> tile 5 (Changi)
    state = {
      ...state,
      phase: "ROLL",
      players: state.players.map((p) =>
        p.id === "p-1" ? { ...p, position: 38 } : p,
      ),
    };
    state = gameReducer(state, { type: "ROLL_DICE", dice: [3, 4] });
    expect(state.players[0].position).toBe(5);
    expect(state.players[0].cash).toBe(1440 + 200);
  });

  test("3 consecutive doubles sends player straight to Jail", () => {
    let state = makeState();
    // 1st double: 2+2=4 (Income Tax $200) -> still ROLL because double
    state = gameReducer(state, { type: "ROLL_DICE", dice: [2, 2] });
    expect(state.players[0].position).toBe(4);
    expect(state.players[0].cash).toBe(1300);
    expect(state.phase).toBe("ROLL");
    expect(state.consecutiveDoubles).toBe(1);

    // 2nd double: 3+3=6 -> tile 10 (Jail - just visiting) -> still ROLL
    state = gameReducer(state, { type: "ROLL_DICE", dice: [3, 3] });
    expect(state.players[0].position).toBe(10);
    expect(state.players[0].inJail).toBe(false);
    expect(state.phase).toBe("ROLL");
    expect(state.consecutiveDoubles).toBe(2);

    // 3rd double: 4+4=8 -> straight to Jail!
    state = gameReducer(state, { type: "ROLL_DICE", dice: [4, 4] });
    expect(state.players[0].position).toBe(10);
    expect(state.players[0].inJail).toBe(true);
    expect(state.phase).toBe("END_TURN");
  });

  test("declining property triggers mandatory auction and awards highest bidder", () => {
    let state = makeState();
    // Roll 1+5=6 -> Thailand ($100)
    state = gameReducer(state, { type: "ROLL_DICE", dice: [1, 5] });
    expect(state.phase).toBe("BUY_OR_AUCTION");

    state = gameReducer(state, { type: "DECLINE_PROPERTY" });
    expect(state.phase).toBe("AUCTION");
    expect(state.auction?.tileId).toBe(6);

    // Andi bids $50, Budi bids $80, Andi passes -> Budi wins for $80
    state = gameReducer(state, {
      type: "PLACE_BID",
      playerId: "p-1",
      amount: 50,
    });
    state = gameReducer(state, {
      type: "PLACE_BID",
      playerId: "p-2",
      amount: 80,
    });
    state = gameReducer(state, { type: "PASS_AUCTION", playerId: "p-1" });

    expect(state.phase).toBe("END_TURN");
    expect(state.properties[6].ownerId).toBe("p-2");
    expect(state.players[1].cash).toBe(1500 - 80);
  });

  test("monopoly doubles base rent, airports scale 25/50/100/200, utilities 4x/10x", () => {
    let state = makeState();
    // Give p-1 Indonesia (1) only -> base rent $2
    state.properties[1].ownerId = "p-1";
    expect(calculateRent(state, 1, 7)).toBe(2);

    // Give p-1 Vietnam (3) too -> full brown monopoly -> $2 * 2 = $4
    state.properties[3].ownerId = "p-1";
    expect(calculateRent(state, 1, 7)).toBe(4);
    expect(calculateRent(state, 3, 7)).toBe(8);

    // Airports
    state.properties[5].ownerId = "p-1";
    expect(calculateRent(state, 5, 7)).toBe(25);
    state.properties[15].ownerId = "p-1";
    expect(calculateRent(state, 5, 7)).toBe(50);
    state.properties[25].ownerId = "p-1";
    expect(calculateRent(state, 5, 7)).toBe(100);
    state.properties[35].ownerId = "p-1";
    expect(calculateRent(state, 5, 7)).toBe(200);

    // Utilities
    state.properties[12].ownerId = "p-2";
    expect(calculateRent(state, 12, 8)).toBe(32); // 4 * 8
    state.properties[28].ownerId = "p-2";
    expect(calculateRent(state, 12, 8)).toBe(80); // 10 * 8
  });

  test("even building & even selling rules and hotel upgrade", () => {
    let state = makeState();
    state.properties[1].ownerId = "p-1";
    state.properties[3].ownerId = "p-1";

    // Build 1 house on Indonesia (1)
    expect(canBuildOnTile(state, "p-1", 1).ok).toBe(true);
    state = gameReducer(state, {
      type: "BUILD_HOUSE",
      playerId: "p-1",
      tileId: 1,
    });
    expect(state.properties[1].houses).toBe(1);

    // Cannot build 2nd house on Indonesia before Vietnam has 1 house
    expect(canBuildOnTile(state, "p-1", 1).ok).toBe(false);
    expect(canBuildOnTile(state, "p-1", 3).ok).toBe(true);

    // Build evenly up to Hotel (5) on both
    for (let level = 1; level <= 5; level++) {
      if (state.properties[3].houses < level) {
        state = gameReducer(state, {
          type: "BUILD_HOUSE",
          playerId: "p-1",
          tileId: 3,
        });
      }
      if (state.properties[1].houses < level) {
        state = gameReducer(state, {
          type: "BUILD_HOUSE",
          playerId: "p-1",
          tileId: 1,
        });
      }
    }
    expect(state.properties[1].houses).toBe(5);
    expect(state.properties[3].houses).toBe(5);
    expect(getAvailableBankHotels(state.properties)).toBe(10);
    expect(calculateRent(state, 1, 7)).toBe(250); // Indonesia hotel rent

    // Sell 1 level on Indonesia -> cannot sell again on Indonesia before selling on Vietnam
    state = gameReducer(state, {
      type: "SELL_HOUSE",
      playerId: "p-1",
      tileId: 1,
    });
    expect(state.properties[1].houses).toBe(4);
    expect(canSellBuildingOnTile(state, "p-1", 1).ok).toBe(false);
    expect(canSellBuildingOnTile(state, "p-1", 3).ok).toBe(true);
  });

  test("mortgage blocks rent and unmortgage charges 10% interest", () => {
    let state = makeState();
    state.properties[39].ownerId = "p-1"; // Amerika Serikat $400 -> mortgage $200, unmortgage $220

    expect(canMortgageTile(state, "p-1", 39).ok).toBe(true);
    state = gameReducer(state, {
      type: "MORTGAGE_PROPERTY",
      playerId: "p-1",
      tileId: 39,
    });
    expect(state.properties[39].mortgaged).toBe(true);
    expect(state.players[0].cash).toBe(1700);
    expect(calculateRent(state, 39, 7)).toBe(0);

    state = gameReducer(state, {
      type: "UNMORTGAGE_PROPERTY",
      playerId: "p-1",
      tileId: 39,
    });
    expect(state.properties[39].mortgaged).toBe(false);
    expect(state.players[0].cash).toBe(1700 - 220);
  });

  test("trade transfers properties, cash, and charges 10% fee for mortgaged property", () => {
    let state = makeState();
    state.properties[1].ownerId = "p-1";
    state.properties[1].mortgaged = true; // Indonesia $60 -> mortgage $30 -> 10% fee = $3
    state.properties[6].ownerId = "p-2"; // Thailand

    state = gameReducer(state, {
      type: "EXECUTE_TRADE",
      trade: {
        fromPlayerId: "p-1",
        toPlayerId: "p-2",
        offerCash: 100,
        offerTileIds: [1],
        offerJailCards: 0,
        requestCash: 0,
        requestTileIds: [6],
        requestJailCards: 0,
      },
    });

    expect(state.properties[1].ownerId).toBe("p-2");
    expect(state.properties[6].ownerId).toBe("p-1");
    expect(state.players[0].cash).toBe(1400);
    expect(state.players[1].cash).toBe(1500 + 100 - 3);
  });

  test("debt resolution and bankruptcy to player ends 2-player game", () => {
    let state = makeState();
    state.properties[39].ownerId = "p-2";
    state.properties[37].ownerId = "p-2";
    state.properties[39].houses = 5; // Hotel rent $2000
    state.players[0].cash = 100;
    state.players[0].position = 35;

    // p-1 rolls 2+2=4 -> lands on Amerika Serikat (39), owes $2000
    state = gameReducer(state, { type: "ROLL_DICE", dice: [2, 2] });
    expect(state.phase).toBe("DEBT_RESOLUTION");
    expect(state.debt?.amount).toBe(2000);
    expect(state.debt?.creditorId).toBe("p-2");

    state = gameReducer(state, { type: "DECLARE_BANKRUPTCY" });
    expect(state.players[0].bankrupt).toBe(true);
    expect(state.phase).toBe("GAME_OVER");
    expect(state.winnerId).toBe("p-2");
    expect(state.players[1].cash).toBe(1600);
  });

  test("AI bots can play 120 actions without deadlocking", () => {
    let state = makeState([
      { name: "Bot A", color: "#ef4444", token: "🤖", isBot: true },
      { name: "Bot B", color: "#3b82f6", token: "🚀", isBot: true },
      { name: "Bot C", color: "#10b981", token: "🦁", isBot: true },
    ]);

    for (let step = 0; step < 120; step++) {
      if (state.phase === "GAME_OVER") break;
      const action = getNextBotAction(state);
      expect(action).not.toBeNull();
      if (!action) break;
      state = gameReducer(state, action);
    }

    expect(state.turn).toBeGreaterThan(1);
  });

  test("quickStart mode deals 2 initial properties per player with $1200 cash", () => {
    const state = createInitialGameState(TWO_PLAYERS, {
      deterministicDecks: true,
      quickStart: true,
    });
    expect(state.players[0].cash).toBe(1200);
    expect(state.players[1].cash).toBe(1200);
    const p1Owned = Object.values(state.properties).filter(
      (p) => p.ownerId === "p-1",
    ).length;
    const p2Owned = Object.values(state.properties).filter(
      (p) => p.ownerId === "p-2",
    ).length;
    expect(p1Owned).toBe(2);
    expect(p2Owned).toBe(2);
  });

  test("AI Bot rejects unfair trade and accepts fair trade", () => {
    const state = makeState();
    state.properties[39].ownerId = "p-2"; // Amerika Serikat ($400) owned by Bot

    // Unfair: $10 for USA ($400)
    const unfair = evaluateTradeForBot(state, {
      fromPlayerId: "p-1",
      toPlayerId: "p-2",
      offerCash: 10,
      offerTileIds: [],
      offerJailCards: 0,
      requestCash: 0,
      requestTileIds: [39],
      requestJailCards: 0,
    });
    expect(unfair.accepted).toBe(false);
    expect(unfair.suggestedExtraCash).toBeGreaterThan(300);

    // Fair: $420 for USA ($400)
    const fair = evaluateTradeForBot(state, {
      fromPlayerId: "p-1",
      toPlayerId: "p-2",
      offerCash: 420,
      offerTileIds: [],
      offerJailCards: 0,
      requestCash: 0,
      requestTileIds: [39],
      requestJailCards: 0,
    });
    expect(fair.accepted).toBe(true);
  });

  test("rollControlledDice respects odd and even parity selections", () => {
    for (let i = 0; i < 30; i++) {
      const [a, b] = rollControlledDice("odd", 50, "frost");
      expect((a + b) % 2).toBe(1);
    }
    for (let i = 0; i < 30; i++) {
      const [a, b] = rollControlledDice("even", 85, "cyber");
      expect((a + b) % 2).toBe(0);
    }
  });

  test("dice skins are purely cosmetic and keep standard cash rules fair", () => {
    let goldState = createInitialGameState(TWO_PLAYERS, {
      deterministicDecks: true,
      mapId: "nusantara",
      diceSkinId: "gold",
    });
    goldState = gameReducer(goldState, { type: "ROLL_DICE", dice: [3, 3] });
    expect(goldState.players[0].cash).toBe(1500);

    let dragonState = createInitialGameState(TWO_PLAYERS, {
      deterministicDecks: true,
      mapId: "galaxy",
      diceSkinId: "dragon",
    });
    dragonState = {
      ...dragonState,
      players: dragonState.players.map((p) =>
        p.id === "p-1" ? { ...p, position: 38 } : p,
      ),
    };
    dragonState = gameReducer(dragonState, { type: "ROLL_DICE", dice: [2, 3] });
    expect(dragonState.players[0].cash).toBe(1500 + 200);
  });

  test("RESOLVE_CARD executes repairs, move_nearest 2x airport rent, and get_out_of_jail", () => {
    let state = makeState();
    // Give p-2 Bandara Changi (5) and p-1 2 houses on Indonesia (1)
    state.properties[5].ownerId = "p-2";
    state.properties[1].ownerId = "p-1";
    state.properties[3].ownerId = "p-1";
    state.properties[1].houses = 2;

    // 1. Repairs card (ch-11: $25/house, $100/hotel) -> $50
    state = {
      ...state,
      phase: "CARD_PREVIEW",
      pendingCard: { cardId: "ch-11", deck: "chance" },
    };
    state = gameReducer(state, { type: "RESOLVE_CARD" });
    expect(state.players[0].cash).toBe(1450);

    // 2. Move nearest airport (ch-5: 2x normal rent = $50 to p-2)
    state = {
      ...state,
      phase: "CARD_PREVIEW",
      pendingCard: { cardId: "ch-5", deck: "chance" },
      players: state.players.map((p) =>
        p.id === "p-1" ? { ...p, position: 2 } : p,
      ),
    };
    state = gameReducer(state, { type: "RESOLVE_CARD" });
    expect(state.players[0].position).toBe(5);
    expect(state.players[0].cash).toBe(1400);
    expect(state.players[1].cash).toBe(1550);

    // 3. Get Out of Jail Free card (ch-8) + USE_JAIL_CARD
    state = {
      ...state,
      phase: "CARD_PREVIEW",
      pendingCard: { cardId: "ch-8", deck: "chance" },
    };
    state = gameReducer(state, { type: "RESOLVE_CARD" });
    expect(state.players[0].jailCards).toEqual(["chance"]);

    state = {
      ...state,
      phase: "ROLL",
      players: state.players.map((p) =>
        p.id === "p-1" ? { ...p, inJail: true, position: 10 } : p,
      ),
    };
    state = gameReducer(state, { type: "USE_JAIL_CARD" });
    expect(state.players[0].inJail).toBe(false);
    expect(state.players[0].jailCards).toEqual([]);
  });

  test("3rd failed Jail roll with < $50 resolves debt AND then resolves landing on target tile", () => {
    let state = makeState();
    state.properties[13].ownerId = "p-2"; // Turki ($10 rent)
    state.properties[1].ownerId = "p-1"; // Indonesia (can mortgage for $30)
    state.properties[3].ownerId = "p-1"; // Vietnam (can mortgage for $30)
    state.players[0] = {
      ...state.players[0],
      position: 10,
      inJail: true,
      jailTurns: 2,
      cash: 20,
    };

    // Roll 1+2=3 (non-double) -> 3rd failed roll -> moves to tile 13 (Turki) and owes $50 fine
    state = gameReducer(state, { type: "ROLL_DICE", dice: [1, 2] });
    expect(state.phase).toBe("DEBT_RESOLUTION");
    expect(state.players[0].position).toBe(13);
    expect(state.debt?.pendingLanding).toEqual({ tileId: 13, diceTotal: 3 });

    // Mortgage both brown tiles (+$60 -> cash $80), pay $50 fine -> immediately pays $10 Turki rent to p-2!
    state = gameReducer(state, {
      type: "MORTGAGE_PROPERTY",
      playerId: "p-1",
      tileId: 1,
    });
    state = gameReducer(state, {
      type: "MORTGAGE_PROPERTY",
      playerId: "p-1",
      tileId: 3,
    });
    state = gameReducer(state, { type: "PAY_DEBT" });
    expect(state.phase).toBe("END_TURN");
    expect(state.players[0].cash).toBe(20); // 80 - 50 fine - 10 rent
    expect(state.players[1].cash).toBe(1510);
  });

  test("bankruptcy to Bank auctions owned properties and map logs use active map tile names", () => {
    let state = createInitialGameState(
      [
        ...TWO_PLAYERS,
        { name: "Citra", color: "#10b981", token: "🚗", isBot: false },
      ],
      { deterministicDecks: true, mapId: "galaxy" },
    );
    state.properties[9].ownerId = "p-1"; // Koloni Mars on Galaxy map
    state.players[0].cash = 10;
    state.players[0].position = 2;

    // Roll 1+1=2 -> tile 4 (Income Tax $200) -> enters DEBT_RESOLUTION to bank
    state = gameReducer(state, { type: "ROLL_DICE", dice: [1, 1] });
    expect(state.phase).toBe("DEBT_RESOLUTION");

    // Declare bankruptcy to Bank -> Koloni Mars returns to bank & starts auction with Galaxy tile name
    state = gameReducer(state, { type: "DECLARE_BANKRUPTCY" });
    expect(state.players[0].bankrupt).toBe(true);
    expect(state.phase).toBe("AUCTION");
    expect(state.auction?.tileId).toBe(9);
    expect(state.logs[0].text).toContain("Koloni Mars");
  });
});
