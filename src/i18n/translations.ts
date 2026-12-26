export type Locale = "id" | "en";

const LOCALE_KEY = "monopoli-dunia:locale:v1";

export function loadLocale(): Locale {
  try {
    const val = localStorage.getItem(LOCALE_KEY);
    return val === "en" ? "en" : "id";
  } catch {
    return "id";
  }
}

export function saveLocale(locale: Locale): void {
  try {
    localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    // ignore
  }
}

export const TILE_NAMES_EN: Record<number, { name: string; shortName?: string }> = {
  0: { name: "GO", shortName: "GO" },
  1: { name: "Indonesia" },
  2: { name: "Community Chest", shortName: "Chest" },
  3: { name: "Vietnam" },
  4: { name: "Income Tax", shortName: "Tax" },
  5: { name: "Changi Airport", shortName: "Changi" },
  6: { name: "Thailand" },
  7: { name: "Chance", shortName: "Chance" },
  8: { name: "Malaysia" },
  9: { name: "Philippines", shortName: "Philippines" },
  10: { name: "Jail / Just Visiting", shortName: "JAIL" },
  11: { name: "Egypt" },
  12: { name: "Global Energy", shortName: "Energy" },
  13: { name: "Turkey" },
  14: { name: "Greece" },
  15: { name: "Heathrow Airport", shortName: "Heathrow" },
  16: { name: "Brazil" },
  17: { name: "Community Chest", shortName: "Chest" },
  18: { name: "Argentina" },
  19: { name: "Mexico" },
  20: { name: "Free Parking", shortName: "PARKING" },
  21: { name: "Spain" },
  22: { name: "Chance", shortName: "Chance" },
  23: { name: "Italy" },
  24: { name: "France" },
  25: { name: "JFK Airport", shortName: "JFK" },
  26: { name: "Germany" },
  27: { name: "Netherlands" },
  28: { name: "Water & Telecom", shortName: "Water" },
  29: { name: "United Kingdom", shortName: "UK" },
  30: { name: "Go To Jail", shortName: "GO TO JAIL" },
  31: { name: "South Korea", shortName: "S. Korea" },
  32: { name: "Japan" },
  33: { name: "Community Chest", shortName: "Chest" },
  34: { name: "Australia" },
  35: { name: "Haneda Airport", shortName: "Haneda" },
  36: { name: "Chance", shortName: "Chance" },
  37: { name: "Switzerland" },
  38: { name: "Luxury Tax", shortName: "Luxury Tax" },
  39: { name: "United States", shortName: "USA" },
};

export function getTileDisplayName(
  tileId: number,
  fallbackName: string,
  locale: Locale,
  short = false,
): string {
  if (locale === "en") {
    const en = TILE_NAMES_EN[tileId];
    if (en) return short ? (en.shortName ?? en.name) : en.name;
  }
  return fallbackName;
}

export const UI_TEXT = {
  id: {
    appTitle: "Monopoli Dunia",
    savedBannerTitle: "Ada permainan tersimpan",
    resume: "Lanjutkan",
    setupPlayers: "Atur Pemain",
    addPlayer: "Tambah Pemain",
    human: "Manusia",
    aiBot: "AI Bot",
    modeStandard: "Mode Standar",
    modeStandardDesc: "Modal $1.500, semua negara mulai dari Bank.",
    modeQuick: "Mode Cepat",
    modeQuickDesc: "Tiap pemain langsung dapat 2 negara acak + $1.200.",
    startGame: "Mulai Permainan",
    soundOn: "Suara",
    soundOff: "Bisu",
    botFast: "Cepat",
    botNormal: "Normal",
    botSlow: "Santai",
    lobby: "Lobby",
    reset: "Reset",
    resetConfirm: "Reset permainan dan hapus simpanan?",
    manageProps: "Kelola Properti",
    trade: "Berdagang",
    turn: "Giliran",
    rollDice: "Lempar Dadu",
    rollJail: "Lempar Dadu (Cari Kembar)",
    payFine: "Bayar Denda",
    useJailCard: "Pakai Kartu Bebas",
    endTurn: "Akhiri Giliran",
    rolling: "Melempar dadu...",
    double: "Kembar!",
    jail: "Penjara",
    bankrupt: "Bangkrut",
    netWorth: "Kekayaan",
    history: "Riwayat Permainan",
    okContinue: "OK, Lanjutkan",
    buy: "Beli",
    auction: "Lelang Wajib",
    close: "Tutup",
    cancel: "Batal",
    proposeTrade: "Ajukan Penawaran",
    agreeTrade: "Sepakati Pertukaran",
    adjustOffer: "Sesuaikan Tawaran",
  },
  en: {
    appTitle: "World Monopoly",
    savedBannerTitle: "Saved game found",
    resume: "Resume",
    setupPlayers: "Setup Players",
    addPlayer: "Add Player",
    human: "Human",
    aiBot: "AI Bot",
    modeStandard: "Standard Mode",
    modeStandardDesc: "$1,500 starting cash, all countries start unowned.",
    modeQuick: "Quick Mode",
    modeQuickDesc: "Each player starts with 2 random countries + $1,200.",
    startGame: "Start Game",
    soundOn: "Sound",
    soundOff: "Muted",
    botFast: "Fast",
    botNormal: "Normal",
    botSlow: "Relaxed",
    lobby: "Lobby",
    reset: "Reset",
    resetConfirm: "Reset game and clear saved progress?",
    manageProps: "Manage Properties",
    trade: "Trade",
    turn: "Turn",
    rollDice: "Roll Dice",
    rollJail: "Roll for Doubles",
    payFine: "Pay Fine",
    useJailCard: "Use Jail Card",
    endTurn: "End Turn",
    rolling: "Rolling dice...",
    double: "Doubles!",
    jail: "Jail",
    bankrupt: "Bankrupt",
    netWorth: "Net Worth",
    history: "Game Log",
    okContinue: "OK, Continue",
    buy: "Buy",
    auction: "Auction",
    close: "Close",
    cancel: "Cancel",
    proposeTrade: "Propose Trade",
    agreeTrade: "Execute Trade",
    adjustOffer: "Adjust Offer",
  },
} as const;
