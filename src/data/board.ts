export type ColorGroup =
  | "brown"
  | "lightblue"
  | "pink"
  | "orange"
  | "red"
  | "yellow"
  | "green"
  | "darkblue";

export type TileType =
  | "go"
  | "country"
  | "airport"
  | "utility"
  | "tax"
  | "chance"
  | "community"
  | "jail"
  | "free_parking"
  | "go_to_jail";

export interface BaseTile {
  id: number;
  name: string;
  shortName?: string;
  type: TileType;
  flag?: string;
}

export interface CountryTile extends BaseTile {
  type: "country";
  group: ColorGroup;
  flag: string;
  price: number;
  houseCost: number;
  /** [base, 1 house, 2 houses, 3 houses, 4 houses, hotel] */
  rent: [number, number, number, number, number, number];
}

export interface AirportTile extends BaseTile {
  type: "airport";
  flag: string;
  price: number;
}

export interface UtilityTile extends BaseTile {
  type: "utility";
  icon: "energy" | "water";
  price: number;
}

export interface TaxTile extends BaseTile {
  type: "tax";
  amount: number;
}

export interface SpecialTile extends BaseTile {
  type: "go" | "chance" | "community" | "jail" | "free_parking" | "go_to_jail";
}

export type BoardTile =
  | CountryTile
  | AirportTile
  | UtilityTile
  | TaxTile
  | SpecialTile;

export type OwnableTile = CountryTile | AirportTile | UtilityTile;

export const COLOR_GROUP_META: Record<
  ColorGroup,
  { label: string; hex: string; textHex: string; borderHex: string }
> = {
  brown: {
    label: "Cokelat",
    hex: "#8b5a2b",
    textHex: "#ffffff",
    borderHex: "#a8703b",
  },
  lightblue: {
    label: "Biru Muda",
    hex: "#67b7dc",
    textHex: "#0f172a",
    borderHex: "#87ccf0",
  },
  pink: {
    label: "Merah Muda",
    hex: "#d64a8a",
    textHex: "#ffffff",
    borderHex: "#ea69a3",
  },
  orange: {
    label: "Oranye",
    hex: "#e67e22",
    textHex: "#0f172a",
    borderHex: "#f39c4b",
  },
  red: {
    label: "Merah",
    hex: "#d63031",
    textHex: "#ffffff",
    borderHex: "#ee5253",
  },
  yellow: {
    label: "Kuning",
    hex: "#e9c436",
    textHex: "#0f172a",
    borderHex: "#f5d75c",
  },
  green: {
    label: "Hijau",
    hex: "#1f9d55",
    textHex: "#ffffff",
    borderHex: "#34b86b",
  },
  darkblue: {
    label: "Biru Tua",
    hex: "#1e40af",
    textHex: "#ffffff",
    borderHex: "#3b5fd6",
  },
};

export const BOARD_TILES: BoardTile[] = [
  { id: 0, name: "MULAI", shortName: "MULAI", type: "go" },
  {
    id: 1,
    name: "Indonesia",
    type: "country",
    group: "brown",
    flag: "🇮🇩",
    price: 60,
    houseCost: 50,
    rent: [2, 10, 30, 90, 160, 250],
  },
  { id: 2, name: "Dana Umum", shortName: "Dana Umum", type: "community" },
  {
    id: 3,
    name: "Vietnam",
    type: "country",
    group: "brown",
    flag: "🇻🇳",
    price: 60,
    houseCost: 50,
    rent: [4, 20, 60, 180, 320, 450],
  },
  { id: 4, name: "Pajak Penghasilan", shortName: "Pajak", type: "tax", amount: 200 },
  {
    id: 5,
    name: "Bandara Changi",
    shortName: "Changi",
    type: "airport",
    flag: "🇸🇬",
    price: 200,
  },
  {
    id: 6,
    name: "Thailand",
    type: "country",
    group: "lightblue",
    flag: "🇹🇭",
    price: 100,
    houseCost: 50,
    rent: [6, 30, 90, 270, 400, 550],
  },
  { id: 7, name: "Kesempatan", shortName: "Kesempatan", type: "chance" },
  {
    id: 8,
    name: "Malaysia",
    type: "country",
    group: "lightblue",
    flag: "🇲🇾",
    price: 100,
    houseCost: 50,
    rent: [6, 30, 90, 270, 400, 550],
  },
  {
    id: 9,
    name: "Filipina",
    type: "country",
    group: "lightblue",
    flag: "🇵🇭",
    price: 120,
    houseCost: 50,
    rent: [8, 40, 100, 300, 450, 600],
  },
  { id: 10, name: "Penjara / Hanya Lewat", shortName: "PENJARA", type: "jail" },
  {
    id: 11,
    name: "Mesir",
    type: "country",
    group: "pink",
    flag: "🇪🇬",
    price: 140,
    houseCost: 100,
    rent: [10, 50, 150, 450, 625, 750],
  },
  {
    id: 12,
    name: "Energi Dunia",
    shortName: "Energi",
    type: "utility",
    icon: "energy",
    price: 150,
  },
  {
    id: 13,
    name: "Turki",
    type: "country",
    group: "pink",
    flag: "🇹🇷",
    price: 140,
    houseCost: 100,
    rent: [10, 50, 150, 450, 625, 750],
  },
  {
    id: 14,
    name: "Yunani",
    type: "country",
    group: "pink",
    flag: "🇬🇷",
    price: 160,
    houseCost: 100,
    rent: [12, 60, 180, 500, 700, 900],
  },
  {
    id: 15,
    name: "Bandara Heathrow",
    shortName: "Heathrow",
    type: "airport",
    flag: "🇬🇧",
    price: 200,
  },
  {
    id: 16,
    name: "Brasil",
    type: "country",
    group: "orange",
    flag: "🇧🇷",
    price: 180,
    houseCost: 100,
    rent: [14, 70, 200, 550, 750, 950],
  },
  { id: 17, name: "Dana Umum", shortName: "Dana Umum", type: "community" },
  {
    id: 18,
    name: "Argentina",
    type: "country",
    group: "orange",
    flag: "🇦🇷",
    price: 180,
    houseCost: 100,
    rent: [14, 70, 200, 550, 750, 950],
  },
  {
    id: 19,
    name: "Meksiko",
    type: "country",
    group: "orange",
    flag: "🇲🇽",
    price: 200,
    houseCost: 100,
    rent: [16, 80, 220, 600, 800, 1000],
  },
  { id: 20, name: "Parkir Bebas", shortName: "PARKIR", type: "free_parking" },
  {
    id: 21,
    name: "Spanyol",
    type: "country",
    group: "red",
    flag: "🇪🇸",
    price: 220,
    houseCost: 150,
    rent: [18, 90, 250, 700, 875, 1050],
  },
  { id: 22, name: "Kesempatan", shortName: "Kesempatan", type: "chance" },
  {
    id: 23,
    name: "Italia",
    type: "country",
    group: "red",
    flag: "🇮🇹",
    price: 220,
    houseCost: 150,
    rent: [18, 90, 250, 700, 875, 1050],
  },
  {
    id: 24,
    name: "Prancis",
    type: "country",
    group: "red",
    flag: "🇫🇷",
    price: 240,
    houseCost: 150,
    rent: [20, 100, 300, 750, 925, 1100],
  },
  {
    id: 25,
    name: "Bandara JFK",
    shortName: "JFK",
    type: "airport",
    flag: "🇺🇸",
    price: 200,
  },
  {
    id: 26,
    name: "Jerman",
    type: "country",
    group: "yellow",
    flag: "🇩🇪",
    price: 260,
    houseCost: 150,
    rent: [22, 110, 330, 800, 975, 1150],
  },
  {
    id: 27,
    name: "Belanda",
    type: "country",
    group: "yellow",
    flag: "🇳🇱",
    price: 260,
    houseCost: 150,
    rent: [22, 110, 330, 800, 975, 1150],
  },
  {
    id: 28,
    name: "Air & Telekomunikasi",
    shortName: "Air & Telko",
    type: "utility",
    icon: "water",
    price: 150,
  },
  {
    id: 29,
    name: "Inggris",
    type: "country",
    group: "yellow",
    flag: "🇬🇧",
    price: 280,
    houseCost: 150,
    rent: [24, 120, 360, 850, 1025, 1200],
  },
  { id: 30, name: "Masuk Penjara", shortName: "PENJARA!", type: "go_to_jail" },
  {
    id: 31,
    name: "Korea Selatan",
    shortName: "Korea Sel.",
    type: "country",
    group: "green",
    flag: "🇰🇷",
    price: 300,
    houseCost: 200,
    rent: [26, 130, 390, 900, 1100, 1275],
  },
  {
    id: 32,
    name: "Jepang",
    type: "country",
    group: "green",
    flag: "🇯🇵",
    price: 300,
    houseCost: 200,
    rent: [26, 130, 390, 900, 1100, 1275],
  },
  { id: 33, name: "Dana Umum", shortName: "Dana Umum", type: "community" },
  {
    id: 34,
    name: "Australia",
    type: "country",
    group: "green",
    flag: "🇦🇺",
    price: 320,
    houseCost: 200,
    rent: [28, 150, 450, 1000, 1200, 1400],
  },
  {
    id: 35,
    name: "Bandara Haneda",
    shortName: "Haneda",
    type: "airport",
    flag: "🇯🇵",
    price: 200,
  },
  { id: 36, name: "Kesempatan", shortName: "Kesempatan", type: "chance" },
  {
    id: 37,
    name: "Swiss",
    type: "country",
    group: "darkblue",
    flag: "🇨🇭",
    price: 350,
    houseCost: 200,
    rent: [35, 175, 500, 1100, 1300, 1500],
  },
  { id: 38, name: "Pajak Mewah", shortName: "Pajak Mewah", type: "tax", amount: 100 },
  {
    id: 39,
    name: "Amerika Serikat",
    shortName: "A. Serikat",
    type: "country",
    group: "darkblue",
    flag: "🇺🇸",
    price: 400,
    houseCost: 200,
    rent: [50, 200, 600, 1400, 1700, 2000],
  },
];

export const AIRPORT_TILE_IDS = [5, 15, 25, 35] as const;
export const UTILITY_TILE_IDS = [12, 28] as const;

export function isOwnableTile(tile: BoardTile): tile is OwnableTile {
  return (
    tile.type === "country" ||
    tile.type === "airport" ||
    tile.type === "utility"
  );
}

export function getGroupTileIds(group: ColorGroup): number[] {
  return BOARD_TILES.filter(
    (t): t is CountryTile => t.type === "country" && t.group === group,
  ).map((t) => t.id);
}

export const BOARD_SIZE = 40;
export const GO_SALARY = 200;
export const JAIL_TILE_ID = 10;
export const JAIL_FINE = 50;
export const STARTING_CASH = 1500;
export const MAX_BANK_HOUSES = 32;
export const MAX_BANK_HOTELS = 12;
