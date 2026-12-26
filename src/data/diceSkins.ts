export type DiceSkinId = "classic" | "gold" | "frost" | "dragon" | "cyber";

export interface DiceSkin {
  id: DiceSkinId;
  nameId: string;
  nameEn: string;
  icon: string;
  badgeId: string;
  badgeEn: string;
  effectDescId: string;
  effectDescEn: string;
  /** Visual styling for 3D cube faces */
  faceBackground: string;
  faceBorder: string;
  faceGlow: string;
  pipColor: string;
  pipOneColor: string;
  previewBg: string;
  /** Shockwave ring color on throw */
  ringColor: string;
}

export const DICE_SKINS: DiceSkin[] = [
  {
    id: "classic",
    nameId: "Gading Klasik",
    nameEn: "Classic Ivory",
    icon: "🎲",
    badgeId: "Efek Kilau",
    badgeEn: "Sparkle FX",
    effectDescId: "Desain gading klasik • Efek debu & kilau • Suara kayu hangat.",
    effectDescEn: "Classic ivory • Soft dust & sparkle FX • Warm wood sound.",
    faceBackground:
      "radial-gradient(circle at 30% 25%, #ffffff 0%, #f6f1e6 68%, #e4dccb 100%)",
    faceBorder: "#cfc5b2",
    faceGlow: "rgba(0, 0, 0, 0.12)",
    pipColor: "radial-gradient(circle at 35% 35%, #3f3b36 0%, #171513 75%)",
    pipOneColor: "radial-gradient(circle at 35% 35%, #ef4444 0%, #b91c1c 80%)",
    previewBg: "linear-gradient(135deg, #ffffff, #dfd6c3)",
    ringColor: "rgba(180, 168, 145, 0.7)",
  },
  {
    id: "gold",
    nameId: "Emas Sultan",
    nameEn: "Golden Sultan",
    icon: "👑",
    badgeId: "Efek Koin Emas",
    badgeEn: "Gold Coin FX",
    effectDescId: "Desain emas metalik • Efek ledakan koin & kilau emas • Denting koin.",
    effectDescEn: "Metallic gold • Bursting gold coins & shimmer FX • Coin chime.",
    faceBackground:
      "radial-gradient(circle at 28% 22%, #fef08a 0%, #eab308 55%, #a16207 100%)",
    faceBorder: "#fde047",
    faceGlow: "rgba(234, 179, 8, 0.55)",
    pipColor: "radial-gradient(circle at 35% 35%, #451a03 0%, #1c0a00 80%)",
    pipOneColor: "radial-gradient(circle at 35% 35%, #f43f5e 0%, #9f1239 80%)",
    previewBg: "linear-gradient(135deg, #fef08a, #ca8a04)",
    ringColor: "rgba(245, 158, 11, 0.85)",
  },
  {
    id: "frost",
    nameId: "Kristal Es",
    nameEn: "Frost Crystal",
    icon: "❄️",
    badgeId: "Efek Salju & Es",
    badgeEn: "Snow & Ice FX",
    effectDescId: "Desain kristal biru • Efek badai salju & gelombang es • Lonceng kristal.",
    effectDescEn: "Ice crystal • Falling snow & frost wave FX • Crystal chime.",
    faceBackground:
      "radial-gradient(circle at 30% 25%, #e0f2fe 0%, #7dd3fc 58%, #0284c7 100%)",
    faceBorder: "#bae6fd",
    faceGlow: "rgba(56, 189, 248, 0.55)",
    pipColor: "radial-gradient(circle at 35% 35%, #0c4a6e 0%, #082f49 80%)",
    pipOneColor: "radial-gradient(circle at 35% 35%, #ffffff 0%, #e0f2fe 80%)",
    previewBg: "linear-gradient(135deg, #e0f2fe, #0284c7)",
    ringColor: "rgba(56, 189, 248, 0.85)",
  },
  {
    id: "dragon",
    nameId: "Naga Api",
    nameEn: "Dragon Flame",
    icon: "🔥",
    badgeId: "Efek Api & Bara",
    badgeEn: "Fire Burst FX",
    effectDescId: "Desain obsidian bara • Efek ledakan api & percikan bara • Hentakan api.",
    effectDescEn: "Ember obsidian • Fire burst & rising embers FX • Fiery impact.",
    faceBackground:
      "radial-gradient(circle at 30% 25%, #f87171 0%, #b91c1c 58%, #450a0a 100%)",
    faceBorder: "#fb923c",
    faceGlow: "rgba(239, 68, 68, 0.55)",
    pipColor: "radial-gradient(circle at 35% 35%, #fef08a 0%, #f59e0b 80%)",
    pipOneColor: "radial-gradient(circle at 35% 35%, #ffffff 0%, #fde047 80%)",
    previewBg: "linear-gradient(135deg, #ef4444, #7f1d1d)",
    ringColor: "rgba(249, 115, 22, 0.9)",
  },
  {
    id: "cyber",
    nameId: "Neon Cyber",
    nameEn: "Cyber Neon",
    icon: "⚡",
    badgeId: "Efek Petir",
    badgeEn: "Lightning FX",
    effectDescId: "Desain neon gelap • Efek sambaran petir & kilat listrik • Suara synth.",
    effectDescEn: "Dark neon • Electric lightning strike FX • Sci-fi synth sound.",
    faceBackground:
      "radial-gradient(circle at 30% 25%, #1e1b4b 0%, #0f172a 65%, #020617 100%)",
    faceBorder: "#22d3ee",
    faceGlow: "rgba(34, 211, 238, 0.65)",
    pipColor: "radial-gradient(circle at 35% 35%, #67e8f9 0%, #06b6d4 80%)",
    pipOneColor: "radial-gradient(circle at 35% 35%, #f472b6 0%, #db2777 80%)",
    previewBg: "linear-gradient(135deg, #0f172a, #06b6d4)",
    ringColor: "rgba(34, 211, 238, 0.9)",
  },
];

export const DICE_SKINS_BY_ID: Record<DiceSkinId, DiceSkin> = Object.fromEntries(
  DICE_SKINS.map((s) => [s.id, s]),
) as Record<DiceSkinId, DiceSkin>;

export function getDiceSkin(id?: DiceSkinId): DiceSkin {
  return (id && DICE_SKINS_BY_ID[id]) || DICE_SKINS[0];
}
