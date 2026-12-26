import {
  AIRPORT_TILE_IDS,
  BOARD_TILES,
  getGroupTileIds,
  isOwnableTile,
  MAX_BANK_HOTELS,
  MAX_BANK_HOUSES,
  UTILITY_TILE_IDS,
  type ColorGroup,
  type OwnableTile,
} from "@/data/board";
import type { GameState, Player, PropertyState } from "./types";

export function getPlayerById(
  state: GameState,
  playerId: string,
): Player | undefined {
  return state.players.find((p) => p.id === playerId);
}

export function getCurrentPlayer(state: GameState): Player {
  return state.players[state.currentPlayerIndex];
}

export function getActivePlayers(state: GameState): Player[] {
  return state.players.filter((p) => !p.bankrupt);
}

export function getMortgageValue(tile: OwnableTile): number {
  return Math.floor(tile.price / 2);
}

export function getUnmortgageCost(tile: OwnableTile): number {
  const base = getMortgageValue(tile);
  return base + Math.ceil(base / 10);
}

export function getMortgageTransferFee(tile: OwnableTile): number {
  return Math.ceil(getMortgageValue(tile) / 10);
}

export function ownsFullGroup(
  properties: Record<number, PropertyState>,
  playerId: string,
  group: ColorGroup,
): boolean {
  const groupIds = getGroupTileIds(group);
  return groupIds.every((id) => properties[id]?.ownerId === playerId);
}

export function groupHasAnyMortgaged(
  properties: Record<number, PropertyState>,
  group: ColorGroup,
): boolean {
  const groupIds = getGroupTileIds(group);
  return groupIds.some((id) => properties[id]?.mortgaged);
}

export function groupHasAnyBuildings(
  properties: Record<number, PropertyState>,
  group: ColorGroup,
): boolean {
  const groupIds = getGroupTileIds(group);
  return groupIds.some((id) => (properties[id]?.houses ?? 0) > 0);
}

export function getAvailableBankHouses(
  properties: Record<number, PropertyState>,
): number {
  let used = 0;
  for (const prop of Object.values(properties)) {
    if (prop.houses > 0 && prop.houses < 5) {
      used += prop.houses;
    }
  }
  return Math.max(0, MAX_BANK_HOUSES - used);
}

export function getAvailableBankHotels(
  properties: Record<number, PropertyState>,
): number {
  let used = 0;
  for (const prop of Object.values(properties)) {
    if (prop.houses === 5) {
      used += 1;
    }
  }
  return Math.max(0, MAX_BANK_HOTELS - used);
}

export function canBuildOnTile(
  state: GameState,
  playerId: string,
  tileId: number,
): { ok: boolean; reason?: string } {
  const tile = BOARD_TILES[tileId];
  if (!tile || tile.type !== "country") {
    return { ok: false, reason: "Hanya negara yang dapat dibangun." };
  }
  const player = getPlayerById(state, playerId);
  const prop = state.properties[tileId];
  if (!player || player.bankrupt || !prop || prop.ownerId !== playerId) {
    return { ok: false, reason: "Anda tidak memiliki negara ini." };
  }
  if (!ownsFullGroup(state.properties, playerId, tile.group)) {
    return { ok: false, reason: "Harus menguasai seluruh grup warna." };
  }
  if (groupHasAnyMortgaged(state.properties, tile.group)) {
    return {
      ok: false,
      reason: "Tidak bisa membangun saat ada properti grup yang digadai.",
    };
  }
  if (prop.houses >= 5) {
    return { ok: false, reason: "Sudah mencapai 1 Hotel (maksimal)." };
  }
  const groupIds = getGroupTileIds(tile.group);
  const minHouses = Math.min(
    ...groupIds.map((id) => state.properties[id]?.houses ?? 0),
  );
  if (prop.houses > minHouses) {
    return {
      ok: false,
      reason: "Aturan merata: bangun dulu di negara lain dalam grup ini.",
    };
  }
  if (prop.houses === 4) {
    if (getAvailableBankHotels(state.properties) < 1) {
      return { ok: false, reason: "Stok Hotel di bank habis (maks 12)." };
    }
  } else {
    if (getAvailableBankHouses(state.properties) < 1) {
      return { ok: false, reason: "Stok Rumah di bank habis (maks 32)." };
    }
  }
  if (player.cash < tile.houseCost) {
    return { ok: false, reason: `Saldo kurang ($${tile.houseCost}).` };
  }
  return { ok: true };
}

export function canSellBuildingOnTile(
  state: GameState,
  playerId: string,
  tileId: number,
): { ok: boolean; reason?: string } {
  const tile = BOARD_TILES[tileId];
  if (!tile || tile.type !== "country") {
    return { ok: false, reason: "Bukan properti negara." };
  }
  const prop = state.properties[tileId];
  if (!prop || prop.ownerId !== playerId) {
    return { ok: false, reason: "Bukan milik Anda." };
  }
  if (prop.houses <= 0) {
    return { ok: false, reason: "Tidak ada bangunan untuk dijual." };
  }
  const groupIds = getGroupTileIds(tile.group);
  const maxHouses = Math.max(
    ...groupIds.map((id) => state.properties[id]?.houses ?? 0),
  );
  if (prop.houses < maxHouses) {
    return {
      ok: false,
      reason: "Aturan merata: jual dulu dari negara dengan bangunan terbanyak.",
    };
  }
  return { ok: true };
}

export function canMortgageTile(
  state: GameState,
  playerId: string,
  tileId: number,
): { ok: boolean; reason?: string } {
  const tile = BOARD_TILES[tileId];
  if (!tile || !isOwnableTile(tile)) {
    return { ok: false, reason: "Properti tidak valid." };
  }
  const prop = state.properties[tileId];
  if (!prop || prop.ownerId !== playerId) {
    return { ok: false, reason: "Bukan milik Anda." };
  }
  if (prop.mortgaged) {
    return { ok: false, reason: "Sudah digadai." };
  }
  if (tile.type === "country" && groupHasAnyBuildings(state.properties, tile.group)) {
    return {
      ok: false,
      reason: "Jual semua bangunan di grup warna ini sebelum menggadai.",
    };
  }
  return { ok: true };
}

export function canUnmortgageTile(
  state: GameState,
  playerId: string,
  tileId: number,
): { ok: boolean; reason?: string } {
  const tile = BOARD_TILES[tileId];
  if (!tile || !isOwnableTile(tile)) {
    return { ok: false, reason: "Properti tidak valid." };
  }
  const player = getPlayerById(state, playerId);
  const prop = state.properties[tileId];
  if (!player || !prop || prop.ownerId !== playerId) {
    return { ok: false, reason: "Bukan milik Anda." };
  }
  if (!prop.mortgaged) {
    return { ok: false, reason: "Properti tidak sedang digadai." };
  }
  const cost = getUnmortgageCost(tile);
  if (player.cash < cost) {
    return { ok: false, reason: `Saldo kurang ($${cost}).` };
  }
  return { ok: true };
}

export function canTradeTile(state: GameState, tileId: number): boolean {
  const tile = BOARD_TILES[tileId];
  if (!tile || !isOwnableTile(tile)) return false;
  const prop = state.properties[tileId];
  if (!prop || !prop.ownerId) return false;
  if (tile.type === "country" && groupHasAnyBuildings(state.properties, tile.group)) {
    return false;
  }
  return true;
}

export function calculateRent(
  state: GameState,
  tileId: number,
  diceTotal: number,
  options?: { airportMultiplier?: number; utilityMultiplier?: number },
): number {
  const tile = BOARD_TILES[tileId];
  if (!tile || !isOwnableTile(tile)) return 0;
  const prop = state.properties[tileId];
  if (!prop || !prop.ownerId || prop.mortgaged) return 0;

  if (tile.type === "country") {
    if (prop.houses > 0) {
      return tile.rent[prop.houses];
    }
    const isMonopoly =
      ownsFullGroup(state.properties, prop.ownerId, tile.group) &&
      !groupHasAnyMortgaged(state.properties, tile.group);
    return isMonopoly ? tile.rent[0] * 2 : tile.rent[0];
  }

  if (tile.type === "airport") {
    const ownedCount = AIRPORT_TILE_IDS.filter(
      (id) => state.properties[id]?.ownerId === prop.ownerId,
    ).length;
    const baseRent = 25 * Math.pow(2, Math.max(0, ownedCount - 1));
    return baseRent * (options?.airportMultiplier ?? 1);
  }

  if (tile.type === "utility") {
    if (options?.utilityMultiplier) {
      return diceTotal * options.utilityMultiplier;
    }
    const ownedCount = UTILITY_TILE_IDS.filter(
      (id) => state.properties[id]?.ownerId === prop.ownerId,
    ).length;
    const mult = ownedCount >= 2 ? 10 : 4;
    return diceTotal * mult;
  }

  return 0;
}

export function getPlayerTileIds(state: GameState, playerId: string): number[] {
  return BOARD_TILES.filter(
    (t) => isOwnableTile(t) && state.properties[t.id]?.ownerId === playerId,
  ).map((t) => t.id);
}

export function calculatePlayerNetWorth(
  state: GameState,
  playerId: string,
): number {
  const player = getPlayerById(state, playerId);
  if (!player || player.bankrupt) return 0;
  let total = player.cash;
  for (const tile of BOARD_TILES) {
    if (!isOwnableTile(tile)) continue;
    const prop = state.properties[tile.id];
    if (prop?.ownerId === playerId) {
      total += prop.mortgaged ? getMortgageValue(tile) : tile.price;
      if (tile.type === "country" && prop.houses > 0) {
        total += prop.houses * tile.houseCost;
      }
    }
  }
  return total;
}

export function countPlayerBuildings(
  state: GameState,
  playerId: string,
): { houses: number; hotels: number } {
  let houses = 0;
  let hotels = 0;
  for (const prop of Object.values(state.properties)) {
    if (prop.ownerId === playerId) {
      if (prop.houses === 5) hotels += 1;
      else houses += prop.houses;
    }
  }
  return { houses, hotels };
}
