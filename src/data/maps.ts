import { BOARD_TILES, type BoardTile } from "./board";

export type MapId = "world" | "nusantara" | "galaxy";

export interface MapConfig {
  id: MapId;
  nameId: string;
  nameEn: string;
  icon: string;
  descId: string;
  descEn: string;
  /** Board visual styling */
  centerBg: string;
  centerInk: string;
  boardFrame: string;
  tileBg: string;
  accentHex: string;
  bgmStyle: "lounge" | "tropical" | "synth";
}

export const MAP_CONFIGS: MapConfig[] = [
  {
    id: "world",
    nameId: "Peta Dunia",
    nameEn: "World Tour",
    icon: "🌍",
    descId: "22 negara ikonik dunia & 4 bandara internasional klasik.",
    descEn: "22 iconic countries & 4 international airports.",
    centerBg: "#e8f0e6",
    centerInk: "#052e16",
    boardFrame: "#273a30",
    tileBg: "#f5f0e4",
    accentHex: "#059669",
    bgmStyle: "lounge",
  },
  {
    id: "nusantara",
    nameId: "Nusantara & Asia",
    nameEn: "Archipelago & Asia",
    icon: "🏝️",
    descId: "Destinasi wisata Indonesia & kota besar Asia (Bali, Raja Ampat, Tokyo).",
    descEn: "Indonesian islands & top Asian cities (Bali, Raja Ampat, Tokyo).",
    centerBg: "#f5efe0",
    centerInk: "#431407",
    boardFrame: "#5c3a21",
    tileBg: "#fbf6eb",
    accentHex: "#d97706",
    bgmStyle: "tropical",
  },
  {
    id: "galaxy",
    nameId: "Galaksi Masa Depan",
    nameEn: "Galactic Frontier",
    icon: "🌌",
    descId: "Koloni planet, bulan, dan pelabuhan bintang luar angkasa.",
    descEn: "Space colonies, moons, and interstellar starports.",
    centerBg: "#e5eaf8",
    centerInk: "#1e1b4b",
    boardFrame: "#312e81",
    tileBg: "#f1f4fc",
    accentHex: "#4f46e5",
    bgmStyle: "synth",
  },
];

export const MAP_CONFIGS_BY_ID: Record<MapId, MapConfig> = Object.fromEntries(
  MAP_CONFIGS.map((m) => [m.id, m]),
) as Record<MapId, MapConfig>;

/** Per-map tile label & flag overrides (keeps exact standard prices, rents & groups!) */
const NUSANTARA_OVERRIDES: Record<
  number,
  { name: string; shortName?: string; flag?: string }
> = {
  1: { name: "Yogyakarta", shortName: "Jogja", flag: "🏯" },
  3: { name: "Bandung", flag: "🏔️" },
  5: { name: "Bandara Soetta", shortName: "Soetta", flag: "🇮🇩" },
  6: { name: "Semarang", flag: "🏛️" },
  8: { name: "Surabaya", flag: "🦈" },
  9: { name: "Malang", flag: "🍎" },
  11: { name: "Lombok", flag: "🏖️" },
  12: { name: "PLTS Nusantara", shortName: "PLTS" },
  13: { name: "Labuan Bajo", shortName: "Bajo", flag: "🦎" },
  14: { name: "Danau Toba", shortName: "Toba", flag: "🌊" },
  15: { name: "Bandara Ngurah Rai", shortName: "Ngurah Rai", flag: "🇮🇩" },
  16: { name: "Ubud", flag: "🌴" },
  18: { name: "Seminyak", flag: "🏄" },
  19: { name: "Nusa Dua", flag: "🌺" },
  21: { name: "Kuala Lumpur", shortName: "K. Lumpur", flag: "🇲🇾" },
  23: { name: "Bangkok", flag: "🇹🇭" },
  24: { name: "Singapura", flag: "🇸🇬" },
  25: { name: "Bandara Changi", shortName: "Changi", flag: "🇸🇬" },
  26: { name: "Hong Kong", flag: "🇭🇰" },
  27: { name: "Taipei", flag: "🇹🇼" },
  28: { name: "Satelit Palapa", shortName: "Palapa" },
  29: { name: "Seoul", flag: "🇰🇷" },
  31: { name: "Kyoto", flag: "⛩️" },
  32: { name: "Osaka", flag: "🏯" },
  34: { name: "Tokyo", flag: "🇯🇵" },
  35: { name: "Bandara Narita", shortName: "Narita", flag: "🇯🇵" },
  37: { name: "Raja Ampat", shortName: "Raja Ampat", flag: "🏝️" },
  39: { name: "Jakarta SCBD", shortName: "Jakarta", flag: "🏙️" },
};

const GALAXY_OVERRIDES: Record<
  number,
  { name: string; shortName?: string; flag?: string }
> = {
  1: { name: "Pos Bulan", shortName: "Bulan", flag: "🌙" },
  3: { name: "Kawah Tycho", shortName: "Tycho", flag: "☄️" },
  5: { name: "Starport Alpha", shortName: "Alpha", flag: "🚀" },
  6: { name: "Phobos", flag: "🪨" },
  8: { name: "Deimos", flag: "🌑" },
  9: { name: "Koloni Mars", shortName: "Mars", flag: "🔴" },
  11: { name: "Sabuk Ceres", shortName: "Ceres", flag: "🛰️" },
  12: { name: "Reaktor Fusi", shortName: "Fusi" },
  13: { name: "Europa", flag: "🧊" },
  14: { name: "Ganymede", flag: "🪐" },
  15: { name: "Starport Vega", shortName: "Vega", flag: "🚀" },
  16: { name: "Titan", flag: "🟠" },
  18: { name: "Enceladus", flag: "❄️" },
  19: { name: "Cincin Saturnus", shortName: "Saturnus", flag: "💫" },
  21: { name: "Triton", flag: "🔵" },
  23: { name: "Neptunus", flag: "🌊" },
  24: { name: "Pluto Outpost", shortName: "Pluto", flag: "🛸" },
  25: { name: "Starport Sirius", shortName: "Sirius", flag: "🚀" },
  26: { name: "Proxima b", flag: "🌟" },
  27: { name: "Kepler-186f", shortName: "Kepler", flag: "🌍" },
  28: { name: "Jaringan Warp", shortName: "Warp Net" },
  29: { name: "Trappist-1e", shortName: "Trappist", flag: "✨" },
  31: { name: "Nebula Orion", shortName: "Orion", flag: "🌌" },
  32: { name: "Nebula Carina", shortName: "Carina", flag: "🌠" },
  34: { name: "Pleiades", flag: "💎" },
  35: { name: "Starport Nova", shortName: "Nova", flag: "🚀" },
  37: { name: "Galaksi Andromeda", shortName: "Andromeda", flag: "🌀" },
  39: { name: "Inti Semesta", shortName: "Inti Galaksi", flag: "👑" },
};

function buildMapTiles(
  overrides: Record<number, { name: string; shortName?: string; flag?: string }>,
): BoardTile[] {
  return BOARD_TILES.map((tile) => {
    const ov = overrides[tile.id];
    if (!ov) return tile;
    return {
      ...tile,
      name: ov.name,
      shortName: ov.shortName ?? ov.name,
      flag: ov.flag ?? tile.flag,
    } as BoardTile;
  });
}

export const MAP_TILES_BY_ID: Record<MapId, BoardTile[]> = {
  world: BOARD_TILES,
  nusantara: buildMapTiles(NUSANTARA_OVERRIDES),
  galaxy: buildMapTiles(GALAXY_OVERRIDES),
};

export function getMapConfig(mapId?: MapId): MapConfig {
  return (mapId && MAP_CONFIGS_BY_ID[mapId]) || MAP_CONFIGS[0];
}

export function getMapTiles(mapId?: MapId): BoardTile[] {
  return (mapId && MAP_TILES_BY_ID[mapId]) || BOARD_TILES;
}
