import { useCallback, useEffect, useRef, useState } from "react";
import type { ConfirmEvent } from "@/components/modals/EventConfirmModal";
import { BOARD_SIZE } from "@/data/board";
import { ALL_CARDS_BY_ID } from "@/data/cards";
import type { DiceSkinId } from "@/data/diceSkins";
import { getMapConfig, getMapTiles, type MapId } from "@/data/maps";
import { getNextBotAction } from "@/engine/ai";
import { createInitialGameState, gameReducer } from "@/engine/reducer";
import { getCurrentPlayer } from "@/engine/rules";
import type { GameAction, GameState, PlayerConfig } from "@/engine/types";
import { runActionFeedback } from "@/hooks/actionFeedback";
import { loadLocale, saveLocale, type Locale } from "@/i18n/translations";
import { isBgmEnabled, setBgmEnabled, startBgm, stopBgm } from "@/utils/music";
import { isSoundMuted, setSoundMuted, sfx } from "@/utils/sound";
import { applyTheme, loadTheme, type ThemeMode } from "@/utils/theme";

const STORAGE_KEY = "monopoli-dunia:save:v1";

export interface FloatingNotice {
  id: number;
  text: string;
  tone: "success" | "danger" | "money" | "card" | "info";
}

export function loadSavedGame(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (
      parsed &&
      parsed.version === 1 &&
      Array.isArray(parsed.players) &&
      parsed.players.length >= 2
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

function randomDice(): [number, number] {
  return [
    Math.floor(Math.random() * 6) + 1,
    Math.floor(Math.random() * 6) + 1,
  ];
}

function extractPositions(state: GameState): Record<string, number> {
  const map: Record<string, number> = {};
  for (const p of state.players) {
    map[p.id] = p.position;
  }
  return map;
}

export function useMonopolyGame() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [visualPositions, setVisualPositions] = useState<Record<string, number>>({});
  const [trailTileIds, setTrailTileIds] = useState<number[]>([]);
  const [movingPlayerId, setMovingPlayerId] = useState<string | null>(null);
  const [isDiceRolling, setIsDiceRolling] = useState<boolean>(false);
  const [rollingDiceFace, setRollingDiceFace] = useState<[number, number] | null>(null);
  const [rollCount, setRollCount] = useState<number>(0);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [floatingNotice, setFloatingNotice] = useState<FloatingNotice | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<ConfirmEvent | null>(null);
  const [soundMuted, setSoundMutedState] = useState<boolean>(() => isSoundMuted());
  const [bgmOn, setBgmOnState] = useState<boolean>(() => isBgmEnabled());
  const [locale, setLocaleState] = useState<Locale>(() => loadLocale());
  const [theme, setThemeState] = useState<ThemeMode>(() => loadTheme());
  const [hasSavedGame, setHasSavedGame] = useState<boolean>(false);
  const [botSpeedMs, setBotSpeedMs] = useState<number>(950);

  const timersRef = useRef<number[]>([]);
  const noticeIdRef = useRef<number>(1);
  const gameStateRef = useRef<GameState | null>(null);
  gameStateRef.current = gameState;

  const pushNotice = useCallback(
    (text: string, tone: FloatingNotice["tone"] = "info") => {
      const id = noticeIdRef.current++;
      setFloatingNotice({ id, text, tone });
      const t = window.setTimeout(() => {
        setFloatingNotice((curr) => (curr?.id === id ? null : curr));
      }, 1600);
      timersRef.current.push(t);
    },
    [],
  );

  const toggleSound = useCallback(() => {
    setSoundMutedState((prev) => {
      const next = !prev;
      setSoundMuted(next);
      if (!next) sfx.click();
      return next;
    });
  }, []);

  const toggleBgm = useCallback(() => {
    setBgmOnState((prev) => {
      const next = !prev;
      setBgmEnabled(next);
      if (next && gameStateRef.current) {
        startBgm(getMapConfig(gameStateRef.current.mapId).bgmStyle);
      } else {
        stopBgm();
      }
      return next;
    });
  }, []);

  const toggleLocale = useCallback(() => {
    sfx.click();
    setLocaleState((prev) => {
      const next: Locale = prev === "id" ? "en" : "id";
      saveLocale(next);
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    sfx.click();
    setThemeState((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      applyTheme(next);
      return next;
    });
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const dismissConfirm = useCallback(() => {
    sfx.click();
    setPendingConfirm(null);
  }, []);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
      window.clearInterval(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    setHasSavedGame(loadSavedGame() !== null);
    return () => {
      clearAllTimers();
      stopBgm();
    };
  }, [clearAllTimers]);

  // Start / stop background music automatically based on game active state & map vibe
  useEffect(() => {
    if (gameState && bgmOn) {
      startBgm(getMapConfig(gameState.mapId).bgmStyle);
    } else {
      stopBgm();
    }
  }, [gameState?.mapId, Boolean(gameState), bgmOn]);

  // Auto-save whenever state changes
  useEffect(() => {
    if (!gameState) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(gameState));
      setHasSavedGame(true);
    } catch {
      // ignore quota errors
    }
  }, [gameState]);

  // Keep visualPositions synced when not actively stepping
  useEffect(() => {
    if (!gameState || isAnimating) return;
    setVisualPositions(extractPositions(gameState));
  }, [gameState, isAnimating]);

  const animateSteps = useCallback(
    (
      playerId: string,
      steps: number[],
      options: {
        stepInterval: number;
        pauseAfterLanding: number;
        wentToJailDirectly?: boolean;
        collectGoOnZero?: boolean;
        onDone: () => void;
      },
    ) => {
      setMovingPlayerId(playerId);
      setTrailTileIds([]);

      steps.forEach((tilePos, idx) => {
        const t = window.setTimeout(() => {
          setVisualPositions((prev) => ({
            ...prev,
            [playerId]: tilePos,
          }));
          setTrailTileIds((prev) => [...prev.slice(-4), tilePos]);

          if (options.wentToJailDirectly) {
            sfx.jail();
          } else {
            sfx.step(idx);
            if (options.collectGoOnZero && tilePos === 0) {
              sfx.passGo();
              pushNotice("+$200 MULAI!", "success");
            }
          }

          if (idx === steps.length - 1) {
            const finishTimer = window.setTimeout(() => {
              setTrailTileIds([]);
              options.onDone();
            }, options.pauseAfterLanding);
            timersRef.current.push(finishTimer);
          }
        }, idx * options.stepInterval);
        timersRef.current.push(t);
      });
    },
    [pushNotice],
  );

  const dispatch = useCallback(
    (action: GameAction) => {
      const current = gameStateRef.current;
      if (!current) return;

      // 1. Animate ROLL_DICE: 3D dice toss -> pause -> step-by-step pawn hop -> landing pause -> commit state
      if (action.type === "ROLL_DICE" && current.phase === "ROLL") {
        if (isAnimating) return;

        const player = getCurrentPlayer(current);
        if (!player || player.bankrupt) {
          setGameState((prev) => (prev ? gameReducer(prev, action) : prev));
          return;
        }

        const dice = action.dice ?? randomDice();
        const isDouble = dice[0] === dice[1];
        const nextState = gameReducer(current, { type: "ROLL_DICE", dice });
        const nextPlayer = nextState.players.find((p) => p.id === player.id);

        setIsAnimating(true);
        setIsDiceRolling(true);
        setRollingDiceFace(dice);
        setRollCount((c) => c + 1);
        sfx.diceToss(isDouble, current.diceSkinId ?? "classic");

        const diceDuration = 880;
        const pauseAfterDice = 420;
        const stepInterval = 320;
        const pauseAfterLanding = 450;

        const afterDiceTimer = window.setTimeout(() => {
          setIsDiceRolling(false);

          const startPos = player.position;
          const endPos = nextPlayer?.position ?? startPos;
          const wentToJailDirectly =
            (nextPlayer?.inJail ?? false) && !player.inJail;

          const steps: number[] = [];
          if (wentToJailDirectly) {
            steps.push(endPos);
          } else if (startPos !== endPos) {
            const totalSteps =
              (endPos - startPos + BOARD_SIZE) % BOARD_SIZE;
            for (let s = 1; s <= totalSteps; s++) {
              steps.push((startPos + s) % BOARD_SIZE);
            }
          }

          const finishLanding = () => {
            const landedTile = getMapTiles(current.mapId)[endPos];

            if (wentToJailDirectly) {
              sfx.jail();
              pushNotice("🚔 Masuk Penjara!", "danger");
              setPendingConfirm({
                badge: "Penjara",
                title: `${player.token} ${player.name} Masuk Penjara!`,
                description:
                  nextState.logs[0]?.text ??
                  `${player.name} langsung masuk Penjara tanpa melewati MULAI.`,
                tone: "danger",
              });
            } else if (nextState.phase === "CARD_PREVIEW") {
              sfx.cardFlip();
              pushNotice("🃏 Ambil Kartu!", "card");
            } else if (nextState.phase === "DEBT_RESOLUTION") {
              sfx.payMoney();
              pushNotice(`⚠️ Utang $${nextState.debt?.amount ?? 0}`, "danger");
              setPendingConfirm({
                badge: "Saldo Kurang",
                title: `${player.token} ${player.name} Harus Melunasi Utang`,
                subtitle: `Tagihan $${nextState.debt?.amount ?? 0}`,
                description: `Alasan: ${nextState.debt?.reason ?? "Pembayaran"}. Jual bangunan, gadai properti, atau deklarasikan bangkrut.`,
                tone: "danger",
              });
            } else if (nextPlayer && nextPlayer.cash < player.cash) {
              const diff = player.cash - nextPlayer.cash;
              sfx.payMoney();
              pushNotice(`-$${diff}`, "money");
              setPendingConfirm({
                badge: landedTile?.type === "tax" ? "Pajak" : "Sewa Properti",
                title: `${player.token} ${player.name} Membayar $${diff}`,
                subtitle: landedTile
                  ? `${landedTile.flag ? `${landedTile.flag} ` : ""}${landedTile.name}`
                  : undefined,
                description:
                  nextState.logs[0]?.text ??
                  `${player.name} membayar $${diff}.`,
                tone: "money",
              });
            } else if (nextState.phase === "BUY_OR_AUCTION") {
              sfx.click();
            }

            setGameState(nextState);
            setMovingPlayerId(null);
            setRollingDiceFace(null);
            setIsAnimating(false);
          };

          if (steps.length === 0) {
            const finishTimer = window.setTimeout(finishLanding, pauseAfterDice);
            timersRef.current.push(finishTimer);
            return;
          }

          const startWalkTimer = window.setTimeout(() => {
            animateSteps(player.id, steps, {
              stepInterval,
              pauseAfterLanding,
              wentToJailDirectly,
              collectGoOnZero: !wentToJailDirectly,
              onDone: finishLanding,
            });
          }, pauseAfterDice);
          timersRef.current.push(startWalkTimer);
        }, diceDuration);
        timersRef.current.push(afterDiceTimer);
        return;
      }

      // 2. Animate RESOLVE_CARD when the card moves the player (forward, backward, or to jail)
      if (action.type === "RESOLVE_CARD" && current.phase === "CARD_PREVIEW") {
        if (isAnimating) return;
        const player = getCurrentPlayer(current);
        const card = current.pendingCard
          ? ALL_CARDS_BY_ID[current.pendingCard.cardId]
          : null;
        const nextState = gameReducer(current, action);
        const nextPlayer = nextState.players.find((p) => p.id === player.id);

        const startPos = player.position;
        const endPos = nextPlayer?.position ?? startPos;
        const wentToJail = (nextPlayer?.inJail ?? false) && !player.inJail;

        if (startPos !== endPos) {
          setIsAnimating(true);
          // Hide card modal immediately by clearing pendingCard visually via animation state
          const steps: number[] = [];
          if (wentToJail) {
            steps.push(endPos);
          } else if (card?.effect.kind === "move_relative" && card.effect.steps < 0) {
            const count = Math.abs(card.effect.steps);
            for (let s = 1; s <= count; s++) {
              steps.push((startPos - s + BOARD_SIZE) % BOARD_SIZE);
            }
          } else {
            const totalForward =
              (endPos - startPos + BOARD_SIZE) % BOARD_SIZE;
            if (totalForward <= 12) {
              for (let s = 1; s <= totalForward; s++) {
                steps.push((startPos + s) % BOARD_SIZE);
              }
            } else {
              // Long flight across board: hop in smooth 3-tile leaps + final landing
              for (let s = 3; s < totalForward; s += 3) {
                steps.push((startPos + s) % BOARD_SIZE);
              }
              steps.push(endPos);
            }
          }

          animateSteps(player.id, steps, {
            stepInterval: steps.length > 6 ? 190 : 260,
            pauseAfterLanding: 380,
            wentToJailDirectly: wentToJail,
            collectGoOnZero: !wentToJail && card?.effect.kind !== "move_relative",
            onDone: () => {
              if (wentToJail) {
                sfx.jail();
                pushNotice("🚔 Masuk Penjara!", "danger");
              } else if (nextPlayer && nextPlayer.cash < player.cash) {
                sfx.payMoney();
                pushNotice(`-$${player.cash - nextPlayer.cash}`, "money");
              }
              setGameState(nextState);
              setMovingPlayerId(null);
              setIsAnimating(false);
            },
          });
          return;
        }
      }

      // 3. All other actions apply immediately with SFX + visual confirmation
      const next = gameReducer(current, action);
      if (next === current) return;

      const feedback = runActionFeedback(current, next, action);
      if (feedback.notice) {
        pushNotice(feedback.notice.text, feedback.notice.tone);
      }
      if (feedback.confirm) {
        setPendingConfirm(feedback.confirm);
      }

      setGameState(next);
    },
    [isAnimating, pushNotice, animateSteps],
  );

  const startNewGame = useCallback(
    (
      players: PlayerConfig[],
      options?: {
        quickStart?: boolean;
        mapId?: MapId;
        diceSkinId?: DiceSkinId;
      },
    ) => {
      clearAllTimers();
      sfx.passGo();
      setIsAnimating(false);
      setIsDiceRolling(false);
      setMovingPlayerId(null);
      setTrailTileIds([]);
      setRollingDiceFace(null);
      setFloatingNotice(null);
      setPendingConfirm(null);
      const fresh = createInitialGameState(players, {
        quickStart: options?.quickStart,
        mapId: options?.mapId,
        diceSkinId: options?.diceSkinId,
      });
      setGameState(fresh);
      setVisualPositions(extractPositions(fresh));
      if (isBgmEnabled()) {
        startBgm(getMapConfig(fresh.mapId).bgmStyle);
      }
    },
    [clearAllTimers],
  );

  const resumeSavedGame = useCallback(() => {
    clearAllTimers();
    sfx.click();
    setIsAnimating(false);
    setIsDiceRolling(false);
    setMovingPlayerId(null);
    setTrailTileIds([]);
    setRollingDiceFace(null);
    setFloatingNotice(null);
    setPendingConfirm(null);
    const saved = loadSavedGame();
    if (saved) {
      setGameState(saved);
      setVisualPositions(extractPositions(saved));
    }
  }, [clearAllTimers]);

  const exitToLobby = useCallback(() => {
    clearAllTimers();
    sfx.click();
    setIsAnimating(false);
    setIsDiceRolling(false);
    setMovingPlayerId(null);
    setTrailTileIds([]);
    setRollingDiceFace(null);
    setFloatingNotice(null);
    setPendingConfirm(null);
    setGameState(null);
    setHasSavedGame(loadSavedGame() !== null);
  }, [clearAllTimers]);

  const resetSavedGame = useCallback(() => {
    clearAllTimers();
    sfx.click();
    clearSavedGame();
    setIsAnimating(false);
    setIsDiceRolling(false);
    setMovingPlayerId(null);
    setTrailTileIds([]);
    setRollingDiceFace(null);
    setFloatingNotice(null);
    setPendingConfirm(null);
    setHasSavedGame(false);
    setGameState(null);
  }, [clearAllTimers]);

  // Drive AI bots automatically with a natural delay (paused while animating, confirming, or reading a card)
  useEffect(() => {
    if (
      !gameState ||
      gameState.phase === "GAME_OVER" ||
      gameState.phase === "CARD_PREVIEW" ||
      isAnimating ||
      pendingConfirm !== null
    ) {
      return;
    }
    const nextAction = getNextBotAction(gameState);
    if (!nextAction) return;

    const timer = window.setTimeout(() => {
      dispatch(nextAction);
    }, botSpeedMs);

    return () => window.clearTimeout(timer);
  }, [gameState, botSpeedMs, isAnimating, pendingConfirm, dispatch]);

  return {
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
  };
}
