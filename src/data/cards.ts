export type CardDeck = "chance" | "community";

export type CardEffect =
  | { kind: "move_to"; tileId: number; collectGo: boolean }
  | { kind: "move_nearest"; target: "airport" | "utility"; multiplier?: number }
  | { kind: "move_relative"; steps: number }
  | { kind: "gain_cash"; amount: number }
  | { kind: "pay_cash"; amount: number }
  | { kind: "pay_each_player"; amount: number }
  | { kind: "collect_each_player"; amount: number }
  | { kind: "repairs"; perHouse: number; perHotel: number }
  | { kind: "go_to_jail" }
  | { kind: "get_out_of_jail" };

export interface GameCard {
  id: string;
  deck: CardDeck;
  title: string;
  description: string;
  effect: CardEffect;
}

export const CHANCE_CARDS: GameCard[] = [
  {
    id: "ch-1",
    deck: "chance",
    title: "Terbang ke MULAI",
    description: "Maju langsung ke petak MULAI dan terima $200.",
    effect: { kind: "move_to", tileId: 0, collectGo: true },
  },
  {
    id: "ch-2",
    deck: "chance",
    title: "Kunjungan ke Prancis",
    description: "Maju ke Prancis. Jika melewati MULAI, terima $200.",
    effect: { kind: "move_to", tileId: 24, collectGo: true },
  },
  {
    id: "ch-3",
    deck: "chance",
    title: "Ekspedisi ke Mesir",
    description: "Maju ke Mesir. Jika melewati MULAI, terima $200.",
    effect: { kind: "move_to", tileId: 11, collectGo: true },
  },
  {
    id: "ch-4",
    deck: "chance",
    title: "Utilitas Terdekat",
    description:
      "Maju ke Utilitas terdekat. Jika sudah dimiliki, lempar dadu dan bayar 10× hasil dadu.",
    effect: { kind: "move_nearest", target: "utility", multiplier: 10 },
  },
  {
    id: "ch-5",
    deck: "chance",
    title: "Bandara Terdekat",
    description:
      "Maju ke Bandara terdekat. Jika sudah dimiliki, bayar 2× sewa normal.",
    effect: { kind: "move_nearest", target: "airport", multiplier: 2 },
  },
  {
    id: "ch-6",
    deck: "chance",
    title: "Penerbangan Express",
    description:
      "Maju ke Bandara terdekat. Jika sudah dimiliki, bayar 2× sewa normal.",
    effect: { kind: "move_nearest", target: "airport", multiplier: 2 },
  },
  {
    id: "ch-7",
    deck: "chance",
    title: "Dividen Bank Dunia",
    description: "Bank membayar dividen sebesar $50 kepada Anda.",
    effect: { kind: "gain_cash", amount: 50 },
  },
  {
    id: "ch-8",
    deck: "chance",
    title: "Kartu Bebas Penjara",
    description:
      "Kartu ini dapat disimpan hingga digunakan atau diperdagangkan.",
    effect: { kind: "get_out_of_jail" },
  },
  {
    id: "ch-9",
    deck: "chance",
    title: "Mundur 3 Langkah",
    description: "Penerbangan tertunda, mundur 3 petak dari posisi sekarang.",
    effect: { kind: "move_relative", steps: -3 },
  },
  {
    id: "ch-10",
    deck: "chance",
    title: "Masuk Penjara",
    description:
      "Masuk penjara secara langsung. Jangan melewati MULAI dan jangan ambil $200.",
    effect: { kind: "go_to_jail" },
  },
  {
    id: "ch-11",
    deck: "chance",
    title: "Renovasi Infrastruktur",
    description:
      "Perbaikan umum seluruh properti: bayar $25 per Rumah dan $100 per Hotel.",
    effect: { kind: "repairs", perHouse: 25, perHotel: 100 },
  },
  {
    id: "ch-12",
    deck: "chance",
    title: "Denda Kecepatan",
    description: "Bayar denda lalu lintas internasional sebesar $15.",
    effect: { kind: "pay_cash", amount: 15 },
  },
  {
    id: "ch-13",
    deck: "chance",
    title: "Transit Bandara Changi",
    description:
      "Terbang ke Bandara Changi. Jika melewati MULAI, terima $200.",
    effect: { kind: "move_to", tileId: 5, collectGo: true },
  },
  {
    id: "ch-14",
    deck: "chance",
    title: "Misi Diplomatik ke AS",
    description: "Maju langsung ke Amerika Serikat.",
    effect: { kind: "move_to", tileId: 39, collectGo: true },
  },
  {
    id: "ch-15",
    deck: "chance",
    title: "Ketua Dewan Direksi",
    description:
      "Anda terpilih sebagai Ketua Dewan. Bayar $50 kepada setiap pemain lain.",
    effect: { kind: "pay_each_player", amount: 50 },
  },
  {
    id: "ch-16",
    deck: "chance",
    title: "Pinjaman Jatuh Tempo",
    description: "Investasi properti Anda jatuh tempo. Terima $150.",
    effect: { kind: "gain_cash", amount: 150 },
  },
];

export const COMMUNITY_CARDS: GameCard[] = [
  {
    id: "cc-1",
    deck: "community",
    title: "Maju ke MULAI",
    description: "Maju langsung ke petak MULAI dan terima $200.",
    effect: { kind: "move_to", tileId: 0, collectGo: true },
  },
  {
    id: "cc-2",
    deck: "community",
    title: "Kesalahan Bank",
    description: "Kesalahan pencatatan bank menguntungkan Anda. Terima $200.",
    effect: { kind: "gain_cash", amount: 200 },
  },
  {
    id: "cc-3",
    deck: "community",
    title: "Biaya Dokter",
    description: "Bayar biaya pemeriksaan kesehatan sebesar $50.",
    effect: { kind: "pay_cash", amount: 50 },
  },
  {
    id: "cc-4",
    deck: "community",
    title: "Penjualan Saham",
    description: "Dari penjualan saham global, Anda menerima $50.",
    effect: { kind: "gain_cash", amount: 50 },
  },
  {
    id: "cc-5",
    deck: "community",
    title: "Kartu Bebas Penjara",
    description:
      "Kartu ini dapat disimpan hingga digunakan atau diperdagangkan.",
    effect: { kind: "get_out_of_jail" },
  },
  {
    id: "cc-6",
    deck: "community",
    title: "Masuk Penjara",
    description:
      "Masuk penjara secara langsung. Jangan melewati MULAI dan jangan ambil $200.",
    effect: { kind: "go_to_jail" },
  },
  {
    id: "cc-7",
    deck: "community",
    title: "Dana Liburan Cair",
    description: "Tabungan dana liburan jatuh tempo. Terima $100.",
    effect: { kind: "gain_cash", amount: 100 },
  },
  {
    id: "cc-8",
    deck: "community",
    title: "Pengembalian Pajak",
    description: "Anda menerima restitusi pajak penghasilan sebesar $20.",
    effect: { kind: "gain_cash", amount: 20 },
  },
  {
    id: "cc-9",
    deck: "community",
    title: "Selamat Ulang Tahun!",
    description: "Terima hadiah $10 dari setiap pemain lain.",
    effect: { kind: "collect_each_player", amount: 10 },
  },
  {
    id: "cc-10",
    deck: "community",
    title: "Asuransi Jiwa Cair",
    description: "Polis asuransi Anda jatuh tempo. Terima $100.",
    effect: { kind: "gain_cash", amount: 100 },
  },
  {
    id: "cc-11",
    deck: "community",
    title: "Biaya Rumah Sakit",
    description: "Bayar tagihan rumah sakit sebesar $100.",
    effect: { kind: "pay_cash", amount: 100 },
  },
  {
    id: "cc-12",
    deck: "community",
    title: "Biaya Pendidikan",
    description: "Bayar iuran pendidikan internasional sebesar $50.",
    effect: { kind: "pay_cash", amount: 50 },
  },
  {
    id: "cc-13",
    deck: "community",
    title: "Honor Konsultasi",
    description: "Anda menerima honor konsultasi sebesar $25.",
    effect: { kind: "gain_cash", amount: 25 },
  },
  {
    id: "cc-14",
    deck: "community",
    title: "Pajak Perbaikan Jalan",
    description:
      "Iuran perbaikan jalan kota: bayar $40 per Rumah dan $115 per Hotel.",
    effect: { kind: "repairs", perHouse: 40, perHotel: 115 },
  },
  {
    id: "cc-15",
    deck: "community",
    title: "Juara 2 Festival Budaya",
    description: "Anda meraih juara kedua festival budaya dunia. Terima $10.",
    effect: { kind: "gain_cash", amount: 10 },
  },
  {
    id: "cc-16",
    deck: "community",
    title: "Warisan Keluarga",
    description: "Anda menerima warisan sebesar $100.",
    effect: { kind: "gain_cash", amount: 100 },
  },
];

export const ALL_CARDS_BY_ID: Record<string, GameCard> = Object.fromEntries(
  [...CHANCE_CARDS, ...COMMUNITY_CARDS].map((c) => [c.id, c]),
);
