import { useState } from "react";
import {
  BookOpen,
  Compass,
  Gamepad2,
  HelpCircle,
  Plane,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { COLOR_GROUP_META, type ColorGroup } from "@/data/board";
import type { Locale } from "@/i18n/translations";
import type { ThemeMode } from "@/utils/theme";

interface HelpModalProps {
  locale: Locale;
  theme: ThemeMode;
  onClose: () => void;
}

type HelpTab = "legend" | "rules" | "controls";

const COLOR_ORDER: ColorGroup[] = [
  "brown",
  "lightblue",
  "pink",
  "orange",
  "red",
  "yellow",
  "green",
  "darkblue",
];

export function HelpModal({ locale, theme, onClose }: HelpModalProps) {
  const [tab, setTab] = useState<HelpTab>("legend");
  const isLight = theme === "light";
  const isId = locale === "id";

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div
        className="animate-modal-pop w-full max-w-2xl max-h-[88vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
          color: "var(--text-main)",
        }}
      >
        {/* Header */}
        <div
          className="px-5 py-4 border-b flex items-center justify-between gap-3"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                isLight
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-emerald-500/20 text-emerald-300"
              }`}
            >
              <BookOpen className="w-5 h-5" />
            </div>
            <h3
              className="text-lg font-extrabold leading-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {isId
                ? "Panduan & Legenda Monopoli Dunia"
                : "World Monopoly Guide & Legend"}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`p-2 rounded-xl cursor-pointer transition ${
              isLight
                ? "bg-stone-200/80 hover:bg-stone-300 text-stone-800"
                : "bg-white/5 hover:bg-white/15 text-white"
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div
          className="px-5 pt-3 pb-2 border-b flex gap-2 overflow-x-auto"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          {(
            [
              {
                id: "legend",
                icon: Compass,
                label: isId ? "Legenda Papan" : "Board Legend",
              },
              {
                id: "rules",
                icon: BookOpen,
                label: isId ? "Aturan Resmi" : "Official Rules",
              },
              {
                id: "controls",
                icon: Gamepad2,
                label: isId ? "Kontrol & Tips" : "Controls & Tips",
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
                  active
                    ? "bg-emerald-600 text-white shadow-sm"
                    : isLight
                      ? "bg-stone-200/70 text-stone-700 hover:bg-stone-300/70"
                      : "bg-white/5 text-white/65 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs sm:text-sm leading-relaxed">
          {tab === "legend" && (
            <>
              {/* Indicators */}
              <section className="space-y-2.5">
                <h4 className="font-extrabold text-xs uppercase tracking-wider opacity-65">
                  {isId ? "Simbol & Indikator Petak" : "Tile Symbols & Indicators"}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div
                    className="p-3 rounded-2xl border flex items-start gap-3"
                    style={{
                      backgroundColor: "var(--bg-surface-inner)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <span className="w-7 h-7 rounded-lg bg-amber-500 text-amber-950 font-black flex items-center justify-center shrink-0">
                      ★
                    </span>
                    <div>
                      <p className="font-bold text-xs">
                        {isId ? "Monopoli Penuh" : "Full Monopoly"}
                      </p>
                      <p className="text-[11px] opacity-75">
                        {isId
                          ? "Semua negara dalam 1 grup warna dikuasai. Sewa dasar jadi 2× lipat & sudah boleh membangun."
                          : "All countries in a color group owned. Base rent doubles & building is unlocked."}
                      </p>
                    </div>
                  </div>

                  <div
                    className="p-3 rounded-2xl border flex items-start gap-3"
                    style={{
                      backgroundColor: "var(--bg-surface-inner)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="flex items-center gap-1 pt-1 shrink-0">
                      <span className="w-3 h-3 rounded-[2px] bg-emerald-400 border border-emerald-950" />
                      <span className="px-1.5 py-0.5 rounded-[3px] bg-red-600 text-[9px] font-black text-white leading-none">
                        H
                      </span>
                    </div>
                    <div>
                      <p className="font-bold text-xs">
                        {isId ? "Rumah & Hotel" : "Houses & Hotel"}
                      </p>
                      <p className="text-[11px] opacity-75">
                        {isId
                          ? "Kotak hijau = 1–4 Rumah. Huruf H merah = 1 Hotel. Stok Bank global: 32 Rumah & 12 Hotel."
                          : "Green squares = 1–4 Houses. Red H = 1 Hotel. Global bank stock: 32 Houses & 12 Hotels."}
                      </p>
                    </div>
                  </div>

                  <div
                    className="p-3 rounded-2xl border flex items-start gap-3"
                    style={{
                      backgroundColor: "var(--bg-surface-inner)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <span className="w-7 h-2 rounded-full bg-rose-500 mt-2.5 shrink-0" />
                    <div>
                      <p className="font-bold text-xs">
                        {isId ? "Garis Warna Pemilik" : "Owner Color Bar"}
                      </p>
                      <p className="text-[11px] opacity-75">
                        {isId
                          ? "Garis di sisi bawah petak menunjukkan warna pemain yang memiliki negara tersebut."
                          : "Colored strip at the bottom of a tile shows which player owns it."}
                      </p>
                    </div>
                  </div>

                  <div
                    className="p-3 rounded-2xl border flex items-start gap-3"
                    style={{
                      backgroundColor: "var(--bg-surface-inner)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <span className="px-1.5 py-0.5 rounded bg-red-700 text-[9px] font-bold text-white uppercase mt-1 shrink-0">
                      {isId ? "Gadai" : "Mortg"}
                    </span>
                    <div>
                      <p className="font-bold text-xs">
                        {isId ? "Status Digadai" : "Mortgaged Property"}
                      </p>
                      <p className="text-[11px] opacity-75">
                        {isId
                          ? "Properti sedang digadai ke Bank dan tidak memungut sewa sampai ditebus (+10% bunga)."
                          : "Property is mortgaged to the Bank and collects $0 rent until unmortgaged (+10% interest)."}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Special Tiles */}
              <section className="space-y-2.5">
                <h4 className="font-extrabold text-xs uppercase tracking-wider opacity-65">
                  {isId ? "Petak Khusus & 4 Sudut" : "Special Tiles & 4 Corners"}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div
                    className="p-2.5 rounded-xl border flex items-center gap-2.5"
                    style={{
                      backgroundColor: "var(--bg-surface-inner)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <span className="text-base">🏁</span>
                    <span>
                      <strong>{isId ? "MULAI (GO)" : "GO"}:</strong>{" "}
                      {isId
                        ? "Lewat atau berhenti di sini dapat gaji +$200."
                        : "Pass or land here to collect +$200."}
                    </span>
                  </div>
                  <div
                    className="p-2.5 rounded-xl border flex items-center gap-2.5"
                    style={{
                      backgroundColor: "var(--bg-surface-inner)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <span className="text-base">⛓️</span>
                    <span>
                      <strong>{isId ? "Penjara" : "Jail"}:</strong>{" "}
                      {isId
                        ? "Aman jika hanya lewat; bayar $50 / kartu / kembar jika ditahan."
                        : "Safe when just visiting; pay $50 / card / roll doubles if jailed."}
                    </span>
                  </div>
                  <div
                    className="p-2.5 rounded-xl border flex items-center gap-2.5"
                    style={{
                      backgroundColor: "var(--bg-surface-inner)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <span className="text-base">🅿️</span>
                    <span>
                      <strong>{isId ? "Parkir Bebas" : "Free Parking"}:</strong>{" "}
                      {isId
                        ? "Area istirahat aman (tanpa denda & tanpa jackpot)."
                        : "Safe resting space (no fine, no jackpot)."}
                    </span>
                  </div>
                  <div
                    className="p-2.5 rounded-xl border flex items-center gap-2.5"
                    style={{
                      backgroundColor: "var(--bg-surface-inner)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <span className="text-base">🚔</span>
                    <span>
                      <strong>{isId ? "Masuk Penjara" : "Go To Jail"}:</strong>{" "}
                      {isId
                        ? "Langsung masuk Penjara tanpa mengambil $200."
                        : "Go straight to Jail without collecting $200."}
                    </span>
                  </div>
                  <div
                    className="p-2.5 rounded-xl border flex items-center gap-2.5"
                    style={{
                      backgroundColor: "var(--bg-surface-inner)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <Plane className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>
                      <strong>{isId ? "Bandara (4×)" : "Airports (4×)"}:</strong>{" "}
                      {isId
                        ? "Sewa $25 / $50 / $100 / $200 sesuai jumlah yang dimiliki."
                        : "Rent $25 / $50 / $100 / $200 by count owned."}
                    </span>
                  </div>
                  <div
                    className="p-2.5 rounded-xl border flex items-center gap-2.5"
                    style={{
                      backgroundColor: "var(--bg-surface-inner)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      <strong>{isId ? "Utilitas (2×)" : "Utilities (2×)"}:</strong>{" "}
                      {isId
                        ? "Sewa 4× hasil dadu (1 utilitas) atau 10× (2 utilitas)."
                        : "Rent is 4× dice roll (1 owned) or 10× (both owned)."}
                    </span>
                  </div>
                  <div
                    className="p-2.5 rounded-xl border flex items-center gap-2.5"
                    style={{
                      backgroundColor: "var(--bg-surface-inner)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <HelpCircle className="w-4 h-4 text-orange-400 shrink-0" />
                    <span>
                      <strong>{isId ? "Kesempatan" : "Chance"}:</strong>{" "}
                      {isId
                        ? "Ambil kartu aksi acak (pindah, bonus, atau denda)."
                        : "Draw a random action card (move, bonus, or fee)."}
                    </span>
                  </div>
                  <div
                    className="p-2.5 rounded-xl border flex items-center gap-2.5"
                    style={{
                      backgroundColor: "var(--bg-surface-inner)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>
                      <strong>{isId ? "Dana Umum" : "Community Chest"}:</strong>{" "}
                      {isId
                        ? "Kartu hadiah bank, pajak, atau Kartu Bebas Penjara."
                        : "Bank rewards, medical fees, or Get Out of Jail Free."}
                    </span>
                  </div>
                </div>
              </section>

              {/* 8 Color Groups Sitemap */}
              <section className="space-y-2">
                <h4 className="font-extrabold text-xs uppercase tracking-wider opacity-65">
                  {isId
                    ? "Peta 8 Grup Warna Negara (Termurah → Termahal)"
                    : "8 Country Color Groups (Cheapest → Most Expensive)"}
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {COLOR_ORDER.map((group) => {
                    const meta = COLOR_GROUP_META[group];
                    return (
                      <span
                        key={group}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold text-white shadow-xs"
                        style={{ backgroundColor: meta.hex }}
                      >
                        {meta.label}
                      </span>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {tab === "rules" && (
            <div className="space-y-3 text-xs sm:text-sm">
              {[
                {
                  title: isId
                    ? "1. Modal Awal & Giliran"
                    : "1. Starting Cash & Turns",
                  body: isId
                    ? "Mode Standar dimulai dengan $1.500 (Mode Cepat: $1.200 + 2 properti acak). Lempar 2 dadu dan maju searah jarum jam. Jika keluar angka kembar (double), Anda mendapat giliran lempar lagi, namun 3× kembar berturut-turut langsung masuk Penjara."
                    : "Standard starts with $1,500 (Quick Mode: $1,200 + 2 random properties). Roll 2 dice and move clockwise. Doubles grant another roll, but 3 consecutive doubles send you straight to Jail.",
                },
                {
                  title: isId
                    ? "2. Pembelian & Lelang Wajib"
                    : "2. Buying & Mandatory Auctions",
                  body: isId
                    ? "Saat mendarat di negara/bandara/utilitas yang belum dimiliki, Anda boleh membelinya sesuai harga papan atau menolaknya. Jika menolak, properti WAJIB dilelang ke semua pemain (penawar tertinggi menang)."
                    : "Landing on an unowned property lets you buy it at list price or decline. Declining triggers a mandatory auction among all active players.",
                },
                {
                  title: isId
                    ? "3. Membangun Merata (Even Building)"
                    : "3. Even Building & Bank Stock",
                  body: isId
                    ? "Anda hanya bisa membangun Rumah/Hotel jika menguasai seluruh grup warna dan tidak ada properti grup tersebut yang sedang digadai. Jumlah rumah dalam 1 grup tidak boleh berselisih lebih dari 1. Menjual bangunan ke Bank bernilai 50% harga beli."
                    : "You must own the full color group with no mortgaged tiles to build. Houses must be built and sold evenly across the group. Selling buildings refunds 50%.",
                },
                {
                  title: isId
                    ? "4. Gadai (+10%) & Perdagangan"
                    : "4. Mortgages (+10%) & Trading",
                  body: isId
                    ? "Properti tanpa bangunan di grupnya dapat digadai untuk 50% harga beli, dan ditebus kembali dengan bunga 10%. Anda dapat berdagang uang, properti, dan Kartu Bebas Penjara dengan pemain lain atau AI Bot (AI menilai kewajaran tawaran)."
                    : "Undeveloped properties can be mortgaged for 50% value and unmortgaged with 10% interest. Trade cash, properties, and Jail cards anytime; AI Bots evaluate fairness and offer counters.",
                },
                {
                  title: isId
                    ? "5. Penyelesaian Utang & Kemenangan"
                    : "5. Debt Resolution & Victory",
                  body: isId
                    ? "Jika saldo tidak cukup membayar sewa/pajak, Anda bisa menjual bangunan atau menggadai aset. Jika tetap tidak mampu, deklarasikan Bangkrut (aset berpindah ke kreditur atau dilelang Bank). Pemain terakhir yang bertahan menang!"
                    : "If you cannot afford a payment, sell buildings or mortgage assets to raise cash. Otherwise declare bankruptcy. The last solvent player wins!",
                },
              ].map((rule) => (
                <div
                  key={rule.title}
                  className="p-3.5 rounded-2xl border"
                  style={{
                    backgroundColor: "var(--bg-surface-inner)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <h4 className="font-extrabold text-emerald-500 mb-1">
                    {rule.title}
                  </h4>
                  <p className="opacity-85">{rule.body}</p>
                </div>
              ))}
            </div>
          )}

          {tab === "controls" && (
            <div className="space-y-3 text-xs sm:text-sm">
              <div
                className="p-3.5 rounded-2xl border"
                style={{
                  backgroundColor: "var(--bg-surface-inner)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <h4 className="font-extrabold text-amber-500 mb-1">
                  {isId
                    ? "Kontrol Dadu Ganjil/Genap & Power Gauge"
                    : "Odd/Even Selector & Power Gauge"}
                </h4>
                <p className="opacity-85">
                  {isId
                    ? "Sebelum melempar, pilih Acak, Ganjil, atau Genap. Klik cepat untuk lempar biasa, atau tekan & tahan tombol Lempar Dadu untuk mengisi bar kekuatan (2–5 Dekat, 6–8 Sedang, 9–12 Jauh) lalu lepaskan di zona target Anda!"
                    : "Choose Any, Odd, or Even before rolling. Tap for a quick roll, or press & hold the Roll button to charge the power gauge (2–5 Low, 6–8 Mid, 9–12 High) and release in your target zone!"}
                </p>
              </div>

              <div
                className="p-3.5 rounded-2xl border"
                style={{
                  backgroundColor: "var(--bg-surface-inner)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <h4 className="font-extrabold text-sky-500 mb-1">
                  {isId ? "Inspeksi Kartu Negara" : "Inspect Any Country Tile"}
                </h4>
                <p className="opacity-85">
                  {isId
                    ? "Klik petak mana saja di papan (atau lencana properti di sidebar pemain) untuk melihat detail harga, tabel sewa lengkap, nilai gadai, dan status pemiliknya."
                    : "Click any tile on the board (or any property badge in the player sidebar) to inspect its Title Deed, full rent table, mortgage value, and owner."}
                </p>
              </div>

              <div
                className="p-3.5 rounded-2xl border"
                style={{
                  backgroundColor: "var(--bg-surface-inner)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <h4 className="font-extrabold text-emerald-500 mb-1">
                  {isId ? "Pintasan & Pengaturan" : "Shortcuts & Settings"}
                </h4>
                <ul className="list-disc pl-4 space-y-1 opacity-85">
                  <li>
                    {isId
                      ? "Tekan Enter atau Spasi untuk menutup popup konfirmasi & menjalankan kartu."
                      : "Press Enter or Space to confirm event popups and execute drawn cards."}
                  </li>
                  <li>
                    {isId
                      ? "Gunakan tombol header untuk ganti Tema (Light/Dark), Bahasa (ID/EN), Suara, dan Kecepatan AI Bot."
                      : "Use header buttons to toggle Theme (Light/Dark), Language (ID/EN), Sound, and AI Bot speed."}
                  </li>
                  <li>
                    {isId
                      ? "Progres otomatis tersimpan di browser setiap aksi. Aman jika halaman di-refresh."
                      : "Progress auto-saves in your browser after every action."}
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="px-5 py-3.5 border-t flex justify-end"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer"
          >
            {isId ? "Mengerti, Tutup" : "Got it, Close"}
          </button>
        </div>
      </div>
    </div>
  );
}
