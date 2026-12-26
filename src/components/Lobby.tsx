import { useState } from "react";
import {
  BookOpen,
  Bot,
  Download,
  Languages,
  Moon,
  Play,
  RotateCcw,
  Sun,
  Trash2,
  User,
  UserPlus,
  Zap,
} from "lucide-react";
import { DICE_SKINS, type DiceSkinId } from "@/data/diceSkins";
import { MAP_CONFIGS, type MapId } from "@/data/maps";
import { HelpModal } from "@/components/modals/HelpModal";
import type { PlayerConfig } from "@/engine/types";
import { UI_TEXT, type Locale } from "@/i18n/translations";
import type { ThemeMode } from "@/utils/theme";

const PRESET_COLORS = [
  "#e11d48",
  "#2563eb",
  "#059669",
  "#d97706",
  "#7c3aed",
  "#0891b2",
];

const PRESET_TOKENS = ["✈️", "🚢", "🚗", "🎩", "🧭", "🦁", "🚀", "👑"];

const DEFAULT_PLAYERS: PlayerConfig[] = [
  { name: "Pemain 1", color: PRESET_COLORS[0], token: "✈️", isBot: false },
  { name: "Bot Atlas", color: PRESET_COLORS[1], token: "🚢", isBot: true },
  { name: "Bot Marco", color: PRESET_COLORS[2], token: "🧭", isBot: true },
];

interface LobbyProps {
  hasSavedGame: boolean;
  locale: Locale;
  theme: ThemeMode;
  canInstallPwa?: boolean;
  onInstallPwa?: () => void;
  onToggleLocale: () => void;
  onToggleTheme: () => void;
  onStartGame: (
    players: PlayerConfig[],
    options?: {
      quickStart?: boolean;
      mapId?: MapId;
      diceSkinId?: DiceSkinId;
    },
  ) => void;
  onResumeGame: () => void;
  onClearSaved: () => void;
}

export function Lobby({
  hasSavedGame,
  locale,
  theme,
  canInstallPwa,
  onInstallPwa,
  onToggleLocale,
  onToggleTheme,
  onStartGame,
  onResumeGame,
  onClearSaved,
}: LobbyProps) {
  const t = UI_TEXT[locale];
  const isLight = theme === "light";
  const [players, setPlayers] = useState<PlayerConfig[]>(DEFAULT_PLAYERS);
  const [quickStart, setQuickStart] = useState<boolean>(false);
  const [mapId, setMapId] = useState<MapId>("world");
  const [diceSkinId, setDiceSkinId] = useState<DiceSkinId>("classic");
  const [showHelp, setShowHelp] = useState<boolean>(false);

  const updatePlayer = (index: number, patch: Partial<PlayerConfig>) => {
    setPlayers((prev) =>
      prev.map((p, i) => (i === index ? { ...p, ...patch } : p)),
    );
  };

  const addPlayer = () => {
    if (players.length >= 6) return;
    const idx = players.length;
    setPlayers((prev) => [
      ...prev,
      {
        name: `${locale === "id" ? "Pemain" : "Player"} ${idx + 1}`,
        color: PRESET_COLORS[idx % PRESET_COLORS.length],
        token: PRESET_TOKENS[idx % PRESET_TOKENS.length],
        isBot: true,
      },
    ]);
  };

  const removePlayer = (index: number) => {
    if (players.length <= 2) return;
    setPlayers((prev) => prev.filter((_, i) => i !== index));
  };

  const canStart =
    players.length >= 2 && players.every((p) => p.name.trim().length > 0);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-8 transition-colors duration-250"
      style={{ backgroundColor: "var(--bg-app)", color: "var(--text-main)" }}
    >
      <div className="w-full max-w-2xl">
        {/* Top Controls: Install PWA + Help + Theme + Locale */}
        <div className="flex flex-wrap justify-end gap-2 mb-4">
          {canInstallPwa && onInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {locale === "id" ? "Install App" : "Install App"}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowHelp(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
              isLight
                ? "bg-white/80 hover:bg-white border-stone-300 text-emerald-900"
                : "bg-white/5 hover:bg-white/10 border-white/10 text-emerald-200"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            {locale === "id" ? "Panduan" : "Guide"}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
              isLight
                ? "bg-white/80 hover:bg-white border-stone-300 text-stone-800"
                : "bg-white/5 hover:bg-white/10 border-white/10 text-amber-200"
            }`}
            title={isLight ? "Ganti ke Dark Mode" : "Ganti ke Light Mode"}
          >
            {isLight ? (
              <>
                <Moon className="w-3.5 h-3.5 text-indigo-600" />
                Dark
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-300" />
                Light
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleLocale}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
              isLight
                ? "bg-white/80 hover:bg-white border-stone-300 text-emerald-900"
                : "bg-white/5 hover:bg-white/10 border-white/10 text-emerald-200"
            }`}
          >
            <Languages className="w-3.5 h-3.5" />
            {locale === "id" ? "🇮🇩 Indonesia" : "🇬🇧 English"}
          </button>
        </div>

        {/* Header */}
        <div className="text-center mb-6">
          <h1
            className="text-4xl sm:text-5xl font-bold tracking-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {t.appTitle}
          </h1>
        </div>

        {/* Resume Banner */}
        {hasSavedGame && (
          <div
            className={`mb-6 p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
              isLight
                ? "bg-emerald-50 border-emerald-300 text-emerald-950"
                : "bg-emerald-950/60 border-emerald-500/30 text-emerald-200"
            }`}
          >
            <p className="font-semibold text-sm">{t.savedBannerTitle}</p>
            <div className="flex items-center gap-2">
              <button
                onClick={onResumeGame}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                {t.resume}
              </button>
              <button
                onClick={onClearSaved}
                title="Hapus simpanan"
                className={`p-2 rounded-xl transition cursor-pointer ${
                  isLight
                    ? "bg-black/5 hover:bg-red-100 text-stone-600 hover:text-red-700"
                    : "bg-white/5 hover:bg-red-500/20 text-white/60 hover:text-red-300"
                }`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Setup Card */}
        <div
          className="rounded-3xl border shadow-2xl overflow-hidden"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div
            className="px-6 py-4 border-b flex items-center justify-between"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <h2 className="font-bold text-base">
              {t.setupPlayers} ({players.length}/6)
            </h2>
            {players.length < 6 && (
              <button
                onClick={addPlayer}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  isLight
                    ? "bg-stone-200/80 hover:bg-stone-300/80 text-stone-900"
                    : "bg-white/10 hover:bg-white/15 text-white"
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                {t.addPlayer}
              </button>
            )}
          </div>

          <div className="p-4 sm:p-6 space-y-3">
            {players.map((player, index) => (
              <div
                key={index}
                className="flex flex-wrap sm:flex-nowrap items-center gap-3 p-3 rounded-2xl border"
                style={{
                  backgroundColor: "var(--bg-surface-inner)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx =
                      (PRESET_TOKENS.indexOf(player.token) + 1) %
                      PRESET_TOKENS.length;
                    updatePlayer(index, { token: PRESET_TOKENS[nextIdx] });
                  }}
                  title="Klik untuk ganti bidak"
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0 border-2 transition hover:scale-105 cursor-pointer"
                  style={{
                    backgroundColor: `${player.color}22`,
                    borderColor: player.color,
                  }}
                >
                  {player.token}
                </button>

                <input
                  type="text"
                  value={player.name}
                  maxLength={18}
                  onChange={(e) =>
                    updatePlayer(index, { name: e.target.value })
                  }
                  placeholder={`Pemain ${index + 1}`}
                  className={`flex-1 min-w-[130px] border focus:border-emerald-500 focus:outline-none rounded-xl px-3 py-2 text-sm font-semibold ${
                    isLight
                      ? "bg-white border-stone-300 text-stone-900"
                      : "bg-white/5 border-white/10 text-white"
                  }`}
                />

                <div className="flex items-center gap-1">
                  {PRESET_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => updatePlayer(index, { color: hex })}
                      className={`w-5 h-5 rounded-full transition cursor-pointer ${
                        player.color === hex
                          ? isLight
                            ? "ring-2 ring-stone-900 ring-offset-2 ring-offset-[#f1ece0] scale-110"
                            : "ring-2 ring-white ring-offset-2 ring-offset-[#0e1512] scale-110"
                          : "opacity-50 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    updatePlayer(index, { isBot: !player.isBot })
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer shrink-0 ${
                    player.isBot
                      ? isLight
                        ? "bg-amber-100 border-amber-400 text-amber-900"
                        : "bg-amber-500/15 border-amber-400/40 text-amber-300"
                      : isLight
                        ? "bg-emerald-100 border-emerald-400 text-emerald-900"
                        : "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                  }`}
                >
                  {player.isBot ? (
                    <>
                      <Bot className="w-3.5 h-3.5" />
                      {t.aiBot}
                    </>
                  ) : (
                    <>
                      <User className="w-3.5 h-3.5" />
                      {t.human}
                    </>
                  )}
                </button>

                {players.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removePlayer(index)}
                    className={`p-2 rounded-lg transition cursor-pointer ${
                      isLight
                        ? "text-stone-400 hover:text-red-600 hover:bg-red-100"
                        : "text-white/40 hover:text-red-400 hover:bg-red-500/10"
                    }`}
                    title="Hapus pemain"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}

            {/* Map Selector (3 Maps) */}
            <div className="pt-2 space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider opacity-65">
                {locale === "id" ? "Pilih Peta Permainan" : "Choose Game Map"}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {MAP_CONFIGS.map((m) => {
                  const selected = mapId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMapId(m.id)}
                      className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                        selected
                          ? isLight
                            ? "bg-emerald-100 border-emerald-500 ring-1 ring-emerald-500"
                            : "bg-emerald-500/15 border-emerald-400"
                          : isLight
                            ? "bg-stone-100 border-stone-200 hover:border-stone-400"
                            : "bg-[#0e1512]/60 border-white/8 hover:border-white/20"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold text-xs">
                        <span className="text-base">{m.icon}</span>
                        <span>{locale === "id" ? m.nameId : m.nameEn}</span>
                      </div>
                      <p
                        className="text-[10.5px] mt-1 leading-snug"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {locale === "id" ? m.descId : m.descEn}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dice Skin Selector (5 LINE Let's Get Rich–style Dice) */}
            <div className="pt-2 space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider opacity-65">
                {locale === "id"
                  ? "Pilih Jenis Dadu (Desain, Suara & Efek)"
                  : "Choose Dice Type (Design, Sound & Effect)"}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {DICE_SKINS.map((skin) => {
                  const selected = diceSkinId === skin.id;
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      onClick={() => setDiceSkinId(skin.id)}
                      title={
                        locale === "id" ? skin.effectDescId : skin.effectDescEn
                      }
                      className={`p-2.5 rounded-2xl border text-center transition cursor-pointer flex flex-col items-center gap-1 ${
                        selected
                          ? isLight
                            ? "bg-amber-100 border-amber-500 ring-1 ring-amber-500"
                            : "bg-amber-500/15 border-amber-400"
                          : isLight
                            ? "bg-stone-100 border-stone-200 hover:border-stone-400"
                            : "bg-[#0e1512]/60 border-white/8 hover:border-white/20"
                      }`}
                    >
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-base border shadow-xs"
                        style={{
                          background: skin.previewBg,
                          borderColor: skin.faceBorder,
                        }}
                      >
                        {skin.icon}
                      </span>
                      <span className="font-bold text-[11px] leading-tight">
                        {locale === "id" ? skin.nameId : skin.nameEn}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold ${
                          isLight
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-emerald-500/20 text-emerald-200"
                        }`}
                      >
                        {locale === "id" ? skin.badgeId : skin.badgeEn}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                {(() => {
                  const active = DICE_SKINS.find((s) => s.id === diceSkinId);
                  return active
                    ? `${active.icon} ${locale === "id" ? active.effectDescId : active.effectDescEn}`
                    : "";
                })()}
              </p>
            </div>

            {/* Game Mode Selector */}
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setQuickStart(false)}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                  !quickStart
                    ? isLight
                      ? "bg-emerald-100 border-emerald-500"
                      : "bg-emerald-500/15 border-emerald-400/50"
                    : isLight
                      ? "bg-stone-100 border-stone-200 hover:border-stone-400"
                      : "bg-[#0e1512]/60 border-white/8 hover:border-white/20"
                }`}
              >
                <div
                  className={`font-bold text-xs ${
                    isLight ? "text-emerald-900" : "text-emerald-200"
                  }`}
                >
                  {t.modeStandard}
                </div>
                <div
                  className="text-[11px] mt-0.5"
                  style={{ color: "var(--text-muted)" }}
                >
                  {t.modeStandardDesc}
                </div>
              </button>
              <button
                type="button"
                onClick={() => setQuickStart(true)}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                  quickStart
                    ? isLight
                      ? "bg-amber-100 border-amber-500"
                      : "bg-amber-500/15 border-amber-400/50"
                    : isLight
                      ? "bg-stone-100 border-stone-200 hover:border-stone-400"
                      : "bg-[#0e1512]/60 border-white/8 hover:border-white/20"
                }`}
              >
                <div
                  className={`font-bold text-xs flex items-center gap-1 ${
                    isLight ? "text-amber-900" : "text-amber-200"
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  {t.modeQuick}
                </div>
                <div
                  className="text-[11px] mt-0.5"
                  style={{ color: "var(--text-muted)" }}
                >
                  {t.modeQuickDesc}
                </div>
              </button>
            </div>
          </div>

          <div
            className="px-6 py-4 border-t flex items-center justify-end"
            style={{
              backgroundColor: isLight
                ? "rgba(0,0,0,0.03)"
                : "rgba(0,0,0,0.2)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <button
              type="button"
              disabled={!canStart}
              onClick={() =>
                onStartGame(
                  players.map((p) => ({ ...p, name: p.name.trim() })),
                  { quickStart, mapId, diceSkinId },
                )
              }
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-sm shadow-lg transition cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              {t.startGame}
            </button>
          </div>
        </div>
      </div>

      {showHelp && (
        <HelpModal
          locale={locale}
          theme={theme}
          onClose={() => setShowHelp(false)}
        />
      )}
    </div>
  );
}
