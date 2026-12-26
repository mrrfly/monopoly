# Monopoli Dunia

A browser-based Monopoly-inspired board game built with **Bun**, **React 19**, **TypeScript**, and **Tailwind CSS v4**. Play locally with 2–6 players or take on AI opponents. The game is installable as a Progressive Web App (PWA) and supports offline play.

![Monopoli Dunia game board](docs/screenshots/board.png)

## Features

- **Classic board-game rules:** 40 spaces, including 22 properties across 8 color groups, 4 airports, 2 utilities, taxes, Chance, Community Chest, and the four corner spaces. Includes $200 for passing Start, three doubles sending a player to Jail, mandatory auctions for declined properties, double base rent for a complete color group, even building and selling, limited Bank supplies (32 houses and 12 hotels), mortgages with 10% interest, trading, debt resolution, and bankruptcy.
- **Three themed maps:**
  - **World Map:** 22 iconic countries and 4 international airports.
  - **Archipelago & Asia:** Indonesian destinations and major Asian cities, including Yogyakarta, Bandung, Lombok, Bali, Raja Ampat, Jakarta, Singapore, Seoul, and Tokyo.
  - **Future Galaxy:** Planetary colonies, moons, nebulae, and 4 starports.
- **Five 3D dice skins:** Classic Ivory, Sultan Gold, Ice Crystal, Fire Dragon, and Cyber Neon, each with its own visual effects and audio.
- **Dice controls:** Choose any, odd, or even results, and use the press-and-hold power gauge to influence a roll.
- **AI opponents and trading:** Bots can buy, bid, build, mortgage, and manage Jail turns. Trade offers are evaluated, with counteroffers when appropriate.
- **Sound and music:** Action sound effects and map-themed background music are synthesized with the Web Audio API; no external audio files are required.
- **PWA and mobile support:** Installable to your home screen, offline caching through a service worker, responsive mobile controls, light and dark themes, Indonesian and English UI, an in-game guide, and automatic game saving in `localStorage`.

<details>
<summary>Lobby and mobile screenshots</summary>

![New game lobby](docs/screenshots/lobby.png)

![Mobile gameplay](docs/screenshots/mobile.png)

</details>

## Requirements

- [Bun](https://bun.sh/) v1.2 or later (developed with Bun v1.5.0)

## Getting started

Install dependencies and start the development server:

```bash
bun install
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Start the Bun development server with hot reload on port 3000. |
| `bun run start` | Start the server in production mode. |
| `bun run build` | Build the production bundle into `dist/`. |
| `bun test` | Run the game-engine unit tests. |
| `bun run typecheck` | Check TypeScript types without emitting files. |

## Project structure

```text
├── public/                 # PWA assets: manifest, service worker, and icon
├── src/
│   ├── data/               # Board spaces, maps, cards, and dice skins
│   ├── engine/             # Game state, rules, AI, and unit tests
│   ├── components/
│   │   ├── board/          # Board, spaces, dice, and roll effects
│   │   ├── hud/            # Player sidebar and game history
│   │   └── modals/         # Property, auction, card, trade, and help dialogs
│   ├── hooks/              # Game state and PWA installation hooks
│   ├── i18n/               # Indonesian and English translations
│   ├── utils/              # Sound, music, dice controls, and theme utilities
│   └── server.ts           # Bun HTTP server
├── scripts/                # Production build script
└── .github/workflows/      # CI: typecheck, tests, and production build
```

## License

This project is licensed under the [MIT License](LICENSE).
