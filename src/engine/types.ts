import type { CardDeck } from "@/data/cards";
import type { DiceSkinId } from "@/data/diceSkins";
import type { MapId } from "@/data/maps";

export type GamePhase =
  | "ROLL"
  | "BUY_OR_AUCTION"
  | "AUCTION"
  | "CARD_PREVIEW"
  | "DEBT_RESOLUTION"
  | "END_TURN"
  | "GAME_OVER";

export interface PlayerConfig {
  name: string;
  color: string;
  token: string;
  isBot: boolean;
}

export interface Player extends PlayerConfig {
  id: string;
  cash: number;
  position: number;
  inJail: boolean;
  jailTurns: number;
  jailCards: CardDeck[];
  bankrupt: boolean;
}

export interface PropertyState {
  ownerId: string | null;
  /** 0..4 = houses, 5 = hotel */
  houses: number;
  mortgaged: boolean;
}

export interface AuctionState {
  tileId: number;
  highestBid: number;
  highestBidderId: string | null;
  activeBidderIds: string[];
  currentBidderIndex: number;
  afterAuctionPhase: "ROLL" | "END_TURN";
}

export interface DebtState {
  debtorId: string;
  creditorId: string | "bank";
  amount: number;
  reason: string;
  afterDebtPhase: "ROLL" | "END_TURN";
  /** For pay_each_player cards where multiple players are owed */
  remainingPayments?: Array<{ creditorId: string; amount: number }>;
  /** When debt occurred before landing resolution (e.g. 3rd failed Jail roll $50 fine) */
  pendingLanding?: { tileId: number; diceTotal: number };
}

export interface PendingCardState {
  cardId: string;
  deck: CardDeck;
}

export interface LogEntry {
  id: number;
  turn: number;
  text: string;
  tone: "info" | "money" | "danger" | "card" | "success";
}

export interface TradeProposal {
  fromPlayerId: string;
  toPlayerId: string;
  offerCash: number;
  offerTileIds: number[];
  offerJailCards: number;
  requestCash: number;
  requestTileIds: number[];
  requestJailCards: number;
}

export interface GameState {
  version: number;
  mapId?: MapId;
  diceSkinId?: DiceSkinId;
  turn: number;
  phase: GamePhase;
  players: Player[];
  currentPlayerIndex: number;
  properties: Record<number, PropertyState>;
  lastDice: [number, number] | null;
  lastRollWasDouble: boolean;
  consecutiveDoubles: number;
  chanceDeck: string[];
  communityDeck: string[];
  pendingCard: PendingCardState | null;
  auction: AuctionState | null;
  pendingAuctionQueue: number[];
  debt: DebtState | null;
  winnerId: string | null;
  logs: LogEntry[];
  nextLogId: number;
}

export type GameAction =
  | { type: "ROLL_DICE"; dice?: [number, number] }
  | { type: "PAY_JAIL_FINE" }
  | { type: "USE_JAIL_CARD" }
  | { type: "BUY_PROPERTY" }
  | { type: "DECLINE_PROPERTY" }
  | { type: "PLACE_BID"; playerId: string; amount: number }
  | { type: "PASS_AUCTION"; playerId: string }
  | { type: "RESOLVE_CARD"; dice?: [number, number] }
  | { type: "BUILD_HOUSE"; playerId: string; tileId: number }
  | { type: "SELL_HOUSE"; playerId: string; tileId: number }
  | { type: "MORTGAGE_PROPERTY"; playerId: string; tileId: number }
  | { type: "UNMORTGAGE_PROPERTY"; playerId: string; tileId: number }
  | { type: "EXECUTE_TRADE"; trade: TradeProposal }
  | { type: "PAY_DEBT" }
  | { type: "DECLARE_BANKRUPTCY" }
  | { type: "END_TURN" }
  | { type: "SET_DICE_SKIN"; skinId: DiceSkinId };
