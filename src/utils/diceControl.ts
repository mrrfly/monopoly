import type { DiceSkinId } from "@/data/diceSkins";

export type DiceParity = "any" | "odd" | "even";

const ALL_PAIRS: Array<[number, number]> = [];
for (let d1 = 1; d1 <= 6; d1++) {
  for (let d2 = 1; d2 <= 6; d2++) {
    ALL_PAIRS.push([d1, d2]);
  }
}

export function getGaugeZone(power: number): {
  labelId: string;
  labelEn: string;
  minSum: number;
  maxSum: number;
} {
  if (power < 34) {
    return { labelId: "Dekat (2–5)", labelEn: "Low (2–5)", minSum: 2, maxSum: 5 };
  }
  if (power < 68) {
    return { labelId: "Sedang (6–8)", labelEn: "Mid (6–8)", minSum: 6, maxSum: 8 };
  }
  return { labelId: "Jauh (9–12)", labelEn: "High (9–12)", minSum: 9, maxSum: 12 };
}

/**
 * Generates a fair 2-dice roll respecting optional Odd/Even parity and hold gauge power (0..100).
 * Dice skins are purely cosmetic (visual + sound FX) so gameplay stays fair for everyone.
 */
export function rollControlledDice(
  parity: DiceParity = "any",
  gaugePower?: number,
  _skinId?: DiceSkinId,
): [number, number] {
  const parityPool = ALL_PAIRS.filter(([a, b]) => {
    const sum = a + b;
    if (parity === "odd") return sum % 2 === 1;
    if (parity === "even") return sum % 2 === 0;
    return true;
  });

  const pool = parityPool.length > 0 ? parityPool : ALL_PAIRS;

  if (gaugePower !== undefined && Math.random() < 0.85) {
    const zone = getGaugeZone(gaugePower);
    const zonedPool = pool.filter(([a, b]) => {
      const sum = a + b;
      return sum >= zone.minSum && sum <= zone.maxSum;
    });
    if (zonedPool.length > 0) {
      return zonedPool[Math.floor(Math.random() * zonedPool.length)];
    }
  }

  return pool[Math.floor(Math.random() * pool.length)];
}
