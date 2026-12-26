# Monopoli Dunia

Permainan papan Monopoli berbasis web yang mengikuti aturan standar resmi, dibangun dengan **Bun**, **React 19**, **TypeScript**, dan **Tailwind CSS v4**. Bisa dimainkan lokal (2–6 pemain) maupun solo melawan AI Bot, serta dapat di-install sebagai PWA dan dimainkan secara offline.

![Tampilan Papan Monopoli Dunia](docs/screenshots/board.png)

## Fitur Utama

- **Aturan Standar Resmi**: 40 petak (22 properti dalam 8 grup warna, 4 transportasi, 2 utilitas, pajak, Kesempatan, Dana Umum, 4 sudut), gaji MULAI $200, 3× kembar masuk Penjara, lelang wajib, sewa monopoli 2×, bangun & jual merata (*even building*), batas stok Bank (32 Rumah & 12 Hotel), gadai +10% bunga, perdagangan aset, penyelesaian utang, dan kebangkrutan.
- **3 Pilihan Peta**:
  - **Peta Dunia**: 22 negara ikonik dunia & 4 bandara internasional.
  - **Nusantara & Asia**: Destinasi Indonesia & kota besar Asia (Jogja, Bandung, Lombok, Bali, Raja Ampat, Jakarta, Singapura, Seoul, Tokyo).
  - **Galaksi Masa Depan**: Koloni planet, bulan, nebula, dan 4 Starport.
- **5 Jenis Dadu 3D (Kosmetik, VFX & Audio Khusus)**: Gading Klasik, Emas Sultan (efek koin emas), Kristal Es (badai salju & es), Naga Api (ledakan api & bara), dan Neon Cyber (sambaran petir).
- **Kontrol Dadu**: Pilihan **Acak / Ganjil / Genap** serta **Power Gauge** (tekan & tahan tombol lempar dadu untuk mengarahkan zona lemparan).
- **AI Bot & Negosiasi Trade**: Bot bermain otomatis (beli, lelang, bangun, gadai, penjara) serta mengevaluasi kewajaran penawaran trade dan memberikan *counter-offer*.
- **Audio & Musik Latar (Web Audio API)**: Efek suara untuk tiap aksi + musik latar otomatis sesuai tema peta, tanpa file audio eksternal.
- **PWA & Mobile-Friendly**: Mendukung *Add to Home Screen*, cache offline via Service Worker, tema **Light / Dark**, bahasa **ID / EN**, modal **Panduan & Legenda**, serta *auto-save* `localStorage`.

<details>
<summary>Lihat cuplikan Lobby & Tampilan Mobile</summary>

![Lobby Setup](docs/screenshots/lobby.png)

![Tampilan Mobile](docs/screenshots/mobile.png)

</details>

## Prasyarat

- [Bun](https://bun.sh) v1.2+ (dikembangkan pada Bun v1.5.0)

## Cara Menjalankan

```bash
# 1. Pasang dependensi
bun install

# 2. Jalankan server development (hot reload)
bun run dev
```

Buka **`http://localhost:3000`** di browser.

## Skrip Tersedia

| Perintah | Keterangan |
| :--- | :--- |
| `bun run dev` | Menjalankan server development Bun (`--hot`) di port `3000` |
| `bun run start` | Menjalankan server dalam mode produksi |
| `bun run build` | Mem-build bundle produksi ke folder `dist/` |
| `bun test` | Menjalankan 17 unit test engine aturan Monopoli |
| `bun run typecheck` | Pengecekan tipe TypeScript (`tsc --noEmit`) |

## Struktur Proyek

```text
├── public/                 # Aset PWA (manifest.webmanifest, sw.js, icon.svg)
├── src/
│   ├── data/               # Data 40 petak, 3 peta, 32 kartu, dan 5 desain dadu 3D
│   ├── engine/             # Pure TypeScript state machine, aturan resmi, AI Bot & unit test
│   ├── components/
│   │   ├── board/          # Papan 11×11, petak, dadu 3D + VFX lemparan
│   │   ├── hud/            # Sidebar pemain & riwayat permainan
│   │   └── modals/         # Title Deed, Lelang, Kartu, Kelola, Trade, Konfirmasi, Panduan
│   ├── hooks/              # State game, animasi langkah, feedback aksi, & PWA install prompt
│   ├── i18n/               # Terjemahan ID / EN
│   ├── utils/              # Synthesizer SFX, BGM, kontrol dadu, & tema Light/Dark
│   └── server.ts           # HTTP server Bun.serve
└── .github/workflows/      # CI (typecheck, test, build) & deploy GitHub Pages
```

## Lisensi

[MIT](LICENSE)
