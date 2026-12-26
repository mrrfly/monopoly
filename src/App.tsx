import { useState } from "react";
import {
  ArrowLeftRight,
  BookOpen,
  Building2,
  Dices,
  Download,
  Gauge,
  KeyRound,
  Languages,
  LogOut,
  Moon,
  Music,
  RotateCcw,
  SkipForward,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";
import { JAIL_FINE } from "@/data/board";
import { DICE_SKINS, getDiceSkin } from "@/data/diceSkins";
import { getMapTiles } from "@/data/maps";
import { MonopolyBoard } from "@/components/board/MonopolyBoard";
import { GameLog } from "@/components/hud/GameLog";
import { PlayerSidebar } from "@/components/hud/PlayerSidebar";
import { Lobby } from "@/components/Lobby";
import { AuctionModal } from "@/components/modals/AuctionModal";
import { CardModal } from "@/components/modals/CardModal";
import { EventConfirmModal } from "@/components/modals/EventConfirmModal";
import { GameOverModal } from "@/components/modals/GameOverModal";
import { HelpModal } from "@/components/modals/HelpModal";
import { ManageModal } from "@/components/modals/ManageModal";
import { PropertyModal } from "@/components/modals/PropertyModal";
import { TradeModal } from "@/components/modals/TradeModal";
import {
  canBuildOnTile,
  getCurrentPlayer,
  getPlayerTileIds,
} from "@/engine/rules";
import { useMonopolyGame } from "@/hooks/useMonopolyGame";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import { UI_TEXT } from "@/i18n/translations";
import { rollControlledDice, type DiceParity } from "@/utils/diceControl";
import { sfx } from "@/utils/sound";

export function App() {
  const {
    gameState,
    visualPositions,
    trailTileIds,
    movingPlayerId,
    isDiceRolling,
    rollingDiceFace,
    rollCount,
    isAnimating,
    floatingNotice,
    pendingConfirm,
    dismissConfirm,
    soundMuted,
    toggleSound,
    bgmOn,
    toggleBgm,
    locale,
    toggleLocale,
    theme,
    toggleTheme,
    hasSavedGame,
    botSpeedMs,
    setBotSpeedMs,
    dispatch,
    startNewGame,
    resumeSavedGame,
    exitToLobby,
    resetSavedGame,
  } = useMonopolyGame();

  const { canInstall, promptInstall } = usePwaInstall();
  const [inspectTileId, setInspectTileId] = useState<number | null>(null);
  const [showManage, setShowManage] = useState<boolean>(false);
  const [showTrade, setShowTrade] = useState<boolean>(false);
  const [showHelp, setShowHelp] = useState<boolean>(false);
  const [mobileParity, setMobileParity] = useState<DiceParity>("any");

  const t = UI_TEXT[locale];
  const isLight = theme === "light";

  if (!gameState) {
    return (
      <Lobby
        hasSavedGame={hasSavedGame}
        locale={locale}
        theme={theme}
        canInstallPwa={canInstall}
        onInstallPwa={promptInstall}
        onToggleLocale={toggleLocale}
        onToggleTheme={toggleTheme}
        onStartGame={startNewGame}
        onResumeGame={resumeSavedGame}
        onClearSaved={resetSavedGame}
      />
    );
  }

  const current = getCurrentPlayer(gameState);
  const activeManagePlayerId =
    gameState.phase === "DEBT_RESOLUTION" && gameState.debt
      ? gameState.debt.debtorId
      : current.id;

  const canHumanOpenTools =
    !isAnimating &&
    !pendingConfirm &&
    !current.isBot &&
    (gameState.phase === "ROLL" ||
      gameState.phase === "END_TURN" ||
      gameState.phase === "DEBT_RESOLUTION");

  const showBuyModal =
    !isAnimating &&
    !pendingConfirm &&
    gameState.phase === "BUY_OR_AUCTION" &&
    !current.isBot;

  // Check if current human player has any properties currently eligible to build House/Hotel
  const mapTiles = getMapTiles(gameState.mapId);
  const buildableTileIds =
    !current.isBot && !current.bankrupt
      ? getPlayerTileIds(gameState, current.id).filter(
          (tid) => canBuildOnTile(gameState, current.id, tid).ok,
        )
      : [];
  const hasHotelUpgrade = buildableTileIds.some(
    (tid) => (gameState.properties[tid]?.houses ?? 0) === 4,
  );

  const headerBtnClass = isLight
    ? "bg-stone-200/70 hover:bg-stone-300/80 border-stone-300 text-stone-800"
    : "bg-white/5 hover:bg-white/10 border-white/10 text-white";

  return (
    <div
      className="min-h-[100dvh] flex flex-col pb-32 lg:pb-0 transition-colors duration-250"
      style={{ backgroundColor: "var(--bg-app)", color: "var(--text-main)" }}
    >
      {/* Top Bar */}
      <header
        className="px-3 sm:px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 transition-colors duration-250"
        style={{
          backgroundColor: "var(--bg-header)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="flex items-center gap-2.5">
          <h1
            className="text-base sm:text-lg font-extrabold tracking-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {t.appTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {canInstall && (
            <button
              type="button"
              onClick={promptInstall}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition shadow-xs"
              title="Install Monopoli Dunia App"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Install</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowHelp(true)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition ${headerBtnClass}`}
            title={locale === "id" ? "Panduan & Legenda Papan" : "Guide & Board Legend"}
          >
            <BookOpen
              className={`w-3.5 h-3.5 ${
                isLight ? "text-emerald-700" : "text-emerald-300"
              }`}
            />
            <span className="hidden sm:inline">
              {locale === "id" ? "Panduan" : "Guide"}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition ${headerBtnClass}`}
            title={isLight ? "Ganti ke Dark Mode" : "Ganti ke Light Mode"}
          >
            {isLight ? (
              <Moon className="w-3.5 h-3.5 text-indigo-600" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-300" />
            )}
            <span className="hidden sm:inline">
              {isLight ? "Dark" : "Light"}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleLocale}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition ${headerBtnClass}`}
            title="Switch Language (ID / EN)"
          >
            <Languages
              className={`w-3.5 h-3.5 ${
                isLight ? "text-sky-700" : "text-sky-300"
              }`}
            />
            {locale.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={toggleBgm}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition ${
              !bgmOn
                ? headerBtnClass
                : isLight
                  ? "bg-violet-100 border-violet-400 text-violet-900 hover:bg-violet-200"
                  : "bg-violet-500/20 border-violet-400/40 text-violet-200 hover:bg-violet-500/30"
            }`}
            title={bgmOn ? "Matikan Musik Latar (BGM)" : "Aktifkan Musik Latar (BGM)"}
          >
            <Music className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {bgmOn ? "BGM" : "BGM Off"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              const currIdx = DICE_SKINS.findIndex(
                (s) => s.id === (gameState.diceSkinId ?? "classic"),
              );
              const nextSkin = DICE_SKINS[(currIdx + 1) % DICE_SKINS.length];
              dispatch({ type: "SET_DICE_SKIN", skinId: nextSkin.id });
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition ${headerBtnClass}`}
            title={
              locale === "id"
                ? `Ganti Jenis Dadu (${getDiceSkin(gameState.diceSkinId).effectDescId})`
                : `Switch Dice Skin (${getDiceSkin(gameState.diceSkinId).effectDescEn})`
            }
          >
            <span>{getDiceSkin(gameState.diceSkinId).icon}</span>
            <span className="hidden md:inline">
              {locale === "id"
                ? getDiceSkin(gameState.diceSkinId).nameId
                : getDiceSkin(gameState.diceSkinId).nameEn}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleSound}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition ${
              soundMuted
                ? headerBtnClass
                : isLight
                  ? "bg-emerald-100 border-emerald-400 text-emerald-900 hover:bg-emerald-200"
                  : "bg-emerald-500/15 border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/25"
            }`}
            title={soundMuted ? t.soundOn : t.soundOff}
          >
            {soundMuted ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">
              {soundMuted ? t.soundOff : t.soundOn}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              setBotSpeedMs((ms) => (ms === 950 ? 450 : ms === 450 ? 1500 : 950))
            }
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition ${headerBtnClass}`}
            title="Ubah kecepatan giliran AI Bot"
          >
            <Gauge
              className={`w-3.5 h-3.5 ${
                isLight ? "text-amber-700" : "text-amber-300"
              }`}
            />
            <span className="hidden sm:inline">Bot:</span>{" "}
            {botSpeedMs === 450
              ? t.botFast
              : botSpeedMs === 950
                ? t.botNormal
                : t.botSlow}
          </button>

          <button
            type="button"
            onClick={exitToLobby}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition ${headerBtnClass}`}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.lobby}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (window.confirm(t.resetConfirm)) {
                resetSavedGame();
              }
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition ${
              isLight
                ? "bg-rose-100 hover:bg-rose-200 border-rose-300 text-rose-800"
                : "bg-rose-500/10 hover:bg-rose-500/20 border-rose-400/20 text-rose-200"
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.reset}</span>
          </button>
        </div>
      </header>

      {/* Main Arena */}
      <main className="flex-1 p-2 sm:p-4 max-w-[1440px] w-full mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_330px] gap-4 items-start">
        {/* Board */}
        <section className="w-full">
          <MonopolyBoard
            state={gameState}
            visualPositions={visualPositions}
            trailTileIds={trailTileIds}
            movingPlayerId={movingPlayerId}
            isDiceRolling={isDiceRolling}
            rollingDiceFace={rollingDiceFace}
            rollCount={rollCount}
            isAnimating={isAnimating}
            floatingNotice={floatingNotice}
            locale={locale}
            onDispatch={dispatch}
            onSelectTile={(tid) => setInspectTileId(tid)}
            onOpenManage={() => setShowManage(true)}
          />
        </section>

        {/* Right Sidebar */}
        <aside className="space-y-4">
          {/* Upgrade-Ready Info Banner when human player can build Houses / Hotel */}
          {canHumanOpenTools && buildableTileIds.length > 0 && (
            <button
              type="button"
              onClick={() => setShowManage(true)}
              className={`w-full p-3 rounded-2xl border text-left transition cursor-pointer flex items-center justify-between gap-2.5 shadow-sm ${
                isLight
                  ? "bg-amber-100 hover:bg-amber-200/80 border-amber-400 text-amber-950"
                  : "bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/50 text-amber-100"
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-extrabold">
                  {hasHotelUpgrade
                    ? locale === "id"
                      ? "Siap Upgrade ke Hotel"
                      : "Ready to Upgrade to Hotel"
                    : locale === "id"
                      ? "Siap Bangun Rumah"
                      : "Ready to Build Houses"}
                </div>
                <p className="text-[11px] opacity-80 truncate mt-0.5">
                  {buildableTileIds
                    .slice(0, 3)
                    .map((tid) => {
                      const tile = mapTiles[tid];
                      return `${tile?.flag ? `${tile.flag} ` : ""}${tile?.name ?? ""}`;
                    })
                    .join(", ")}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-xl bg-emerald-600 text-white text-[11px] font-extrabold shrink-0">
                {locale === "id" ? "Bangun" : "Build"}
              </span>
            </button>
          )}

          {/* Quick Economy Actions (Desktop) */}
          <div className="hidden lg:grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!canHumanOpenTools}
              onClick={() => setShowManage(true)}
              className={`relative inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl disabled:opacity-35 border font-bold text-xs transition cursor-pointer ${
                isLight
                  ? "bg-emerald-100 hover:bg-emerald-200 border-emerald-400 text-emerald-900"
                  : "bg-emerald-600/20 hover:bg-emerald-600/30 border-emerald-400/30 text-emerald-200"
              }`}
            >
              <Building2 className="w-4 h-4" />
              {t.manageProps}
              {canHumanOpenTools && buildableTileIds.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[10px] font-black leading-none animate-bounce">
                  {buildableTileIds.length}
                </span>
              )}
            </button>
            <button
              type="button"
              disabled={!canHumanOpenTools}
              onClick={() => setShowTrade(true)}
              className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl disabled:opacity-35 border font-bold text-xs transition cursor-pointer ${
                isLight
                  ? "bg-sky-100 hover:bg-sky-200 border-sky-400 text-sky-900"
                  : "bg-sky-600/20 hover:bg-sky-600/30 border-sky-400/30 text-sky-200"
              }`}
            >
              <ArrowLeftRight className="w-4 h-4" />
              {t.trade}
            </button>
          </div>

          <PlayerSidebar
            state={gameState}
            locale={locale}
            theme={theme}
            onSelectTile={(tid) => setInspectTileId(tid)}
          />

          <GameLog logs={gameState.logs} title={t.history} theme={theme} />
        </aside>
      </main>

      {/* Sticky Mobile Bottom Control Dock (safe-area aware) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 backdrop-blur-md border-t px-3 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] space-y-2 shadow-[0_-8px_24px_rgba(0,0,0,0.28)]"
        style={{
          backgroundColor: isLight
            ? "rgba(247, 243, 233, 0.96)"
            : "rgba(18, 28, 23, 0.96)",
          borderColor: "var(--border-subtle)",
        }}
      >
        {/* Row 1 (mobile < sm): Odd/Even + Jail quick options when on ROLL phase */}
        {!isAnimating &&
          !pendingConfirm &&
          !current.isBot &&
          gameState.phase === "ROLL" && (
            <div className="sm:hidden flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-black/15 border border-white/10">
                {(
                  [
                    { id: "any", label: locale === "id" ? "Acak" : "Any" },
                    { id: "odd", label: locale === "id" ? "Ganjil" : "Odd" },
                    { id: "even", label: locale === "id" ? "Genap" : "Even" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setMobileParity(opt.id);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition ${
                      mobileParity === opt.id
                        ? opt.id === "odd"
                          ? "bg-amber-500 text-amber-950"
                          : opt.id === "even"
                            ? "bg-sky-500 text-white"
                            : "bg-emerald-600 text-white"
                        : "opacity-65"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {current.inJail && (
                <div className="flex items-center gap-1.5">
                  {current.cash >= JAIL_FINE && (
                    <button
                      type="button"
                      onClick={() => dispatch({ type: "PAY_JAIL_FINE" })}
                      className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-bold"
                    >
                      ${JAIL_FINE}
                    </button>
                  )}
                  {current.jailCards.length > 0 && (
                    <button
                      type="button"
                      onClick={() => dispatch({ type: "USE_JAIL_CARD" })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 text-white text-[11px] font-bold"
                    >
                      <KeyRound className="w-3 h-3" />
                      Bebas
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

        {/* Row 2: Main Thumb Buttons */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={!canHumanOpenTools}
            onClick={() => setShowManage(true)}
            className={`relative flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl disabled:opacity-35 border font-bold text-xs ${
              isLight
                ? "bg-emerald-100 border-emerald-400 text-emerald-900"
                : "bg-emerald-600/20 border-emerald-400/30 text-emerald-200"
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>{locale === "id" ? "Kelola" : "Manage"}</span>
            {canHumanOpenTools && buildableTileIds.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[10px] font-black leading-none">
                {buildableTileIds.length}
              </span>
            )}
          </button>

          {!isAnimating &&
            !pendingConfirm &&
            !current.isBot &&
            gameState.phase === "ROLL" && (
              <button
                type="button"
                onClick={() => {
                  const chosen = mobileParity;
                  setMobileParity("any");
                  dispatch({
                    type: "ROLL_DICE",
                    dice: rollControlledDice(chosen, undefined, gameState.diceSkinId),
                  });
                }}
                className="flex-[1.3] inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 active:scale-95 text-white font-extrabold text-xs shadow-md transition"
              >
                <Dices className="w-4 h-4" />
                {mobileParity === "odd"
                  ? `${t.rollDice} (${locale === "id" ? "Ganjil" : "Odd"})`
                  : mobileParity === "even"
                    ? `${t.rollDice} (${locale === "id" ? "Genap" : "Even"})`
                    : t.rollDice}
              </button>
            )}

          {!isAnimating &&
            !pendingConfirm &&
            !current.isBot &&
            gameState.phase === "END_TURN" && (
              <button
                type="button"
                onClick={() => dispatch({ type: "END_TURN" })}
                className="flex-[1.3] inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-stone-900 text-white font-extrabold text-xs shadow-md"
              >
                <SkipForward className="w-4 h-4" />
                {t.endTurn}
              </button>
            )}

          {!isAnimating &&
            !pendingConfirm &&
            gameState.phase === "DEBT_RESOLUTION" && (
              <button
                type="button"
                onClick={() => dispatch({ type: "PAY_DEBT" })}
                disabled={
                  (gameState.players.find(
                    (p) => p.id === gameState.debt?.debtorId,
                  )?.cash ?? 0) < (gameState.debt?.amount ?? 0)
                }
                className="flex-[1.3] inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-rose-600 disabled:opacity-40 text-white font-extrabold text-xs shadow-md"
              >
                Bayar ${gameState.debt?.amount ?? 0}
              </button>
            )}

          <button
            type="button"
            disabled={!canHumanOpenTools}
            onClick={() => setShowTrade(true)}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl disabled:opacity-35 border font-bold text-xs ${
              isLight
                ? "bg-sky-100 border-sky-400 text-sky-900"
                : "bg-sky-600/20 border-sky-400/30 text-sky-200"
            }`}
          >
            <ArrowLeftRight className="w-4 h-4" />
            {t.trade}
          </button>
        </div>
      </nav>

      {/* Modals */}
      {showBuyModal && (
        <PropertyModal
          state={gameState}
          tileId={current.position}
          mode="buy"
          onDispatch={dispatch}
          onClose={() => {}}
        />
      )}

      {!showBuyModal && inspectTileId !== null && (
        <PropertyModal
          state={gameState}
          tileId={inspectTileId}
          mode="inspect"
          onDispatch={dispatch}
          onClose={() => setInspectTileId(null)}
        />
      )}

      {!isAnimating && pendingConfirm && (
        <EventConfirmModal
          event={pendingConfirm}
          onConfirm={dismissConfirm}
          onAction={
            pendingConfirm.actionType === "open_manage"
              ? () => {
                  dismissConfirm();
                  setShowManage(true);
                }
              : undefined
          }
        />
      )}

      {!isAnimating && !pendingConfirm && gameState.phase === "AUCTION" && (
        <AuctionModal state={gameState} onDispatch={dispatch} />
      )}

      {!isAnimating && !pendingConfirm && gameState.phase === "CARD_PREVIEW" && (
        <CardModal state={gameState} onDispatch={dispatch} />
      )}

      {showManage && (
        <ManageModal
          state={gameState}
          playerId={activeManagePlayerId}
          onDispatch={dispatch}
          onClose={() => setShowManage(false)}
        />
      )}

      {showTrade && (
        <TradeModal
          state={gameState}
          fromPlayerId={current.id}
          locale={locale}
          onDispatch={dispatch}
          onClose={() => setShowTrade(false)}
        />
      )}

      {showHelp && (
        <HelpModal
          locale={locale}
          theme={theme}
          onClose={() => setShowHelp(false)}
        />
      )}

      {gameState.phase === "GAME_OVER" && (
        <GameOverModal state={gameState} onBackToLobby={exitToLobby} />
      )}
    </div>
  );
}
