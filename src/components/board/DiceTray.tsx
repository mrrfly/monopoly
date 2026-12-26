import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import { getDiceSkin, type DiceSkinId } from "@/data/diceSkins";

interface DiceTrayProps {
  dice: [number, number] | null;
  isDouble: boolean;
  isRolling?: boolean;
  rollCount: number;
  skinId?: DiceSkinId;
}

const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [26, 26],
    [50, 50],
    [74, 74],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [26, 26],
    [74, 26],
    [50, 50],
    [26, 74],
    [74, 74],
  ],
  6: [
    [28, 23],
    [72, 23],
    [28, 50],
    [72, 50],
    [28, 77],
    [72, 77],
  ],
};

/** Exact (rotateX, rotateY) to show each face directly towards the viewer */
const FACE_ROTATION: Record<number, [number, number]> = {
  1: [0, 0],
  2: [0, -90],
  3: [-90, 0],
  4: [90, 0],
  5: [0, 90],
  6: [0, 180],
};

const SIZE = 52;
const HALF = SIZE / 2;

const CUBE_FACES: Array<{ value: number; transform: string }> = [
  { value: 1, transform: `rotateY(0deg) translateZ(${HALF}px)` },
  { value: 6, transform: `rotateY(180deg) translateZ(${HALF}px)` },
  { value: 2, transform: `rotateY(90deg) translateZ(${HALF}px)` },
  { value: 5, transform: `rotateY(-90deg) translateZ(${HALF}px)` },
  { value: 3, transform: `rotateX(90deg) translateZ(${HALF}px)` },
  { value: 4, transform: `rotateX(-90deg) translateZ(${HALF}px)` },
];

function Die3D({
  value,
  rollCount,
  variant,
  isDouble,
  isRolling,
  skinId,
}: {
  value: number;
  rollCount: number;
  variant: "a" | "b";
  isDouble: boolean;
  isRolling?: boolean;
  skinId?: DiceSkinId;
}) {
  const skin = getDiceSkin(skinId);
  const spinCyclesRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const prevRollRef = useRef<number>(rollCount);
  const [rot, setRot] = useState<[number, number]>(
    () => FACE_ROTATION[value] ?? [0, 0],
  );

  useEffect(() => {
    const [baseX, baseY] = FACE_ROTATION[value] ?? [0, 0];
    if (rollCount !== prevRollRef.current) {
      prevRollRef.current = rollCount;
      const addX = variant === "a" ? 2 : -2;
      const addY = variant === "a" ? 3 : -2;
      spinCyclesRef.current = {
        x: spinCyclesRef.current.x + addX,
        y: spinCyclesRef.current.y + addY,
      };
    }
    setRot([
      baseX + spinCyclesRef.current.x * 360,
      baseY + spinCyclesRef.current.y * 360,
    ]);
  }, [value, rollCount, variant]);

  const tiltZ = variant === "a" ? -4 : 5;

  return (
    <div className="relative flex flex-col items-center">
      {/* Static 3D perspective stage */}
      <div style={{ perspective: "560px", width: SIZE, height: SIZE }}>
        {/* Parabolic toss + double bounce wrapper */}
        <div
          key={`toss-${rollCount}`}
          className={
            rollCount > 0
              ? variant === "a"
                ? "animate-die-toss-a"
                : "animate-die-toss-b"
              : ""
          }
          style={{
            width: SIZE,
            height: SIZE,
            transformStyle: "preserve-3d",
          }}
        >
          {/* Multi-axis rotating 3D cube */}
          <div
            className="die-cube"
            style={{
              position: "relative",
              width: SIZE,
              height: SIZE,
              transformStyle: "preserve-3d",
              transition: "transform 0.86s cubic-bezier(0.16, 0.88, 0.26, 1)",
              transform: `rotateZ(${tiltZ}deg) rotateX(${rot[0]}deg) rotateY(${rot[1]}deg)`,
            }}
          >
            {CUBE_FACES.map((face) => {
              const highlightDouble =
                !isRolling && isDouble && face.value === value;
              return (
                <div
                  key={face.value}
                  className="die-face"
                  style={{
                    position: "absolute",
                    inset: 0,
                    borderRadius: 11,
                    background: skin.faceBackground,
                    border: highlightDouble
                      ? "2px solid #f59e0b"
                      : `1.5px solid ${skin.faceBorder}`,
                    boxShadow: highlightDouble
                      ? "0 0 14px rgba(245, 158, 11, 0.65), inset 0 0 8px rgba(0, 0, 0, 0.12)"
                      : `0 0 10px ${skin.faceGlow}, inset 0 0 8px rgba(0, 0, 0, 0.14), inset 0 1px 1px rgba(255, 255, 255, 0.45)`,
                    backfaceVisibility: "hidden",
                    transform: face.transform,
                  }}
                >
                  {(PIP_POSITIONS[face.value] ?? []).map(([x, y], idx) => (
                    <span
                      key={idx}
                      style={{
                        position: "absolute",
                        left: `${x}%`,
                        top: `${y}%`,
                        width: face.value === 1 ? 12 : 9.5,
                        height: face.value === 1 ? 12 : 9.5,
                        borderRadius: "999px",
                        transform: "translate(-50%, -50%)",
                        background:
                          face.value === 1 ? skin.pipOneColor : skin.pipColor,
                        boxShadow:
                          skin.id === "cyber"
                            ? "0 0 6px rgba(34, 211, 238, 0.85)"
                            : "inset 0 1.5px 2px rgba(0,0,0,0.6), 0 1px 0 rgba(255,255,255,0.45)",
                      }}
                    />
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dynamic ground shadow */}
      <div
        key={`shadow-${rollCount}`}
        className={`mt-2 w-11 h-2.5 rounded-full bg-emerald-950/35 ${
          rollCount > 0 ? "animate-die-shadow" : ""
        }`}
        style={{ filter: "blur(3px)" }}
      />
    </div>
  );
}

const VFX_BURST_VECTORS: Array<{ tx: string; ty: string; rot: string; delay: string }> = [
  { tx: "-105px", ty: "-64px", rot: "-55deg", delay: "0ms" },
  { tx: "105px", ty: "-62px", rot: "60deg", delay: "30ms" },
  { tx: "-118px", ty: "8px", rot: "-110deg", delay: "60ms" },
  { tx: "118px", ty: "12px", rot: "105deg", delay: "50ms" },
  { tx: "-84px", ty: "64px", rot: "-135deg", delay: "85ms" },
  { tx: "86px", ty: "66px", rot: "125deg", delay: "70ms" },
  { tx: "0px", ty: "-88px", rot: "25deg", delay: "20ms" },
  { tx: "0px", ty: "78px", rot: "-30deg", delay: "95ms" },
  { tx: "-52px", ty: "-78px", rot: "-75deg", delay: "110ms" },
  { tx: "54px", ty: "-76px", rot: "85deg", delay: "120ms" },
  { tx: "-96px", ty: "-28px", rot: "-40deg", delay: "150ms" },
  { tx: "98px", ty: "-26px", rot: "45deg", delay: "140ms" },
  { tx: "-44px", ty: "72px", rot: "-95deg", delay: "160ms" },
  { tx: "46px", ty: "74px", rot: "90deg", delay: "170ms" },
];

const SNOW_FLAKES: Array<{ sx: string; tx: string; delay: string; glyph: string }> = [
  { sx: "-104px", tx: "-82px", delay: "0ms", glyph: "❄️" },
  { sx: "-74px", tx: "-90px", delay: "60ms", glyph: "❅" },
  { sx: "-46px", tx: "-32px", delay: "30ms", glyph: "❄️" },
  { sx: "-16px", tx: "-28px", delay: "100ms", glyph: "💎" },
  { sx: "14px", tx: "28px", delay: "50ms", glyph: "❄️" },
  { sx: "44px", tx: "32px", delay: "120ms", glyph: "❅" },
  { sx: "76px", tx: "92px", delay: "80ms", glyph: "❄️" },
  { sx: "104px", tx: "86px", delay: "140ms", glyph: "✦" },
  { sx: "-60px", tx: "-42px", delay: "170ms", glyph: "✦" },
  { sx: "58px", tx: "74px", delay: "190ms", glyph: "❄️" },
];

const AURA_GRADIENTS: Record<DiceSkinId, string> = {
  classic:
    "radial-gradient(circle, rgba(251,191,36,0.32) 0%, rgba(214,200,175,0.22) 45%, transparent 72%)",
  gold:
    "radial-gradient(circle, rgba(250,204,21,0.68) 0%, rgba(245,158,11,0.35) 42%, transparent 72%)",
  frost:
    "radial-gradient(circle, rgba(125,211,252,0.72) 0%, rgba(14,165,233,0.35) 44%, transparent 72%)",
  dragon:
    "radial-gradient(circle, rgba(251,146,60,0.75) 0%, rgba(220,38,38,0.42) 45%, transparent 72%)",
  cyber:
    "radial-gradient(circle, rgba(34,211,238,0.7) 0%, rgba(217,70,239,0.38) 44%, transparent 72%)",
};

function DiceThrowVfx({
  skinId,
  rollCount,
}: {
  skinId: DiceSkinId;
  rollCount: number;
}) {
  if (rollCount <= 0) return null;
  const skin = getDiceSkin(skinId);

  const particleGlyphs: Record<DiceSkinId, string[]> = {
    classic: ["✦", "✧", "★", "✦", "✧"],
    gold: ["🪙", "✨", "👑", "💰", "✨"],
    frost: ["❄️", "❅", "💎", "✦", "❄️"],
    dragon: ["🔥", "💥", "🔥", "☄️", "🔥"],
    cyber: ["⚡", "💠", "⚡", "✦", "⚡"],
  };

  const glyphs = particleGlyphs[skinId];

  return (
    <div
      key={`vfx-${skinId}-${rollCount}`}
      className="pointer-events-none absolute inset-0 overflow-visible z-30"
    >
      {/* Massive Elemental Energy Bloom behind dice */}
      <div
        className="animate-vfx-aura absolute left-1/2 top-1/2 w-64 h-64 rounded-full"
        style={{ background: AURA_GRADIENTS[skinId] }}
      />

      {/* Rotating Sunburst Rays for Gold / Frost Crystal Starburst */}
      {(skinId === "gold" || skinId === "frost") && (
        <div
          className="animate-vfx-rays absolute left-1/2 top-1/2 w-60 h-60 rounded-full"
          style={{
            background:
              skinId === "gold"
                ? "repeating-conic-gradient(from 0deg, rgba(253,224,71,0.5) 0deg 14deg, transparent 14deg 36deg)"
                : "repeating-conic-gradient(from 0deg, rgba(186,230,253,0.55) 0deg 10deg, transparent 10deg 30deg)",
            maskImage:
              "radial-gradient(circle, black 10%, transparent 70%)",
            WebkitMaskImage:
              "radial-gradient(circle, black 10%, transparent 70%)",
          }}
        />
      )}

      {/* Triple Expanding Elemental Shockwave Rings */}
      <div
        className="animate-vfx-ring absolute left-1/2 top-1/2 w-28 h-28 rounded-full border-[4px]"
        style={{
          borderColor: skin.ringColor,
          boxShadow: `0 0 24px ${skin.ringColor}`,
        }}
      />
      <div
        className="animate-vfx-ring absolute left-1/2 top-1/2 w-20 h-20 rounded-full border-[3px]"
        style={{
          borderColor: skin.ringColor,
          animationDelay: "120ms",
        }}
      />
      <div
        className="animate-vfx-ring absolute left-1/2 top-1/2 w-14 h-14 rounded-full border-2"
        style={{
          borderColor: "#ffffff",
          animationDelay: "260ms",
        }}
      />

      {/* 5-Branch Electric Lightning Strike SVG for Cyber Neon */}
      {skinId === "cyber" && (
        <svg
          viewBox="0 0 280 160"
          className="animate-vfx-lightning absolute left-1/2 top-1/2 w-72 h-40 overflow-visible"
        >
          <polyline
            points="4,14 58,48 42,64 108,82"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ filter: "drop-shadow(0 0 10px #22d3ee)" }}
          />
          <polyline
            points="276,12 214,50 230,66 168,84"
            fill="none"
            stroke="#f472b6"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ filter: "drop-shadow(0 0 10px #f472b6)" }}
          />
          <polyline
            points="140,0 124,42 150,52 134,88"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ filter: "drop-shadow(0 0 12px #67e8f9)" }}
          />
          <polyline
            points="22,148 76,114 66,100 116,92"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ filter: "drop-shadow(0 0 8px #38bdf8)" }}
          />
          <polyline
            points="258,150 202,112 212,98 164,90"
            fill="none"
            stroke="#e879f9"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ filter: "drop-shadow(0 0 8px #e879f9)" }}
          />
        </svg>
      )}

      {/* Roaring Flame Pillar SVG for Dragon Flame */}
      {skinId === "dragon" && (
        <svg
          viewBox="0 0 240 150"
          className="animate-vfx-flame absolute left-1/2 top-1/2 w-64 h-40 overflow-visible"
        >
          <path
            d="M40,130 Q30,75 72,58 Q58,92 85,84 Q95,25 122,10 Q145,42 138,76 Q168,48 186,62 Q178,94 202,128 Q160,145 120,142 Q76,145 40,130 Z"
            fill="url(#dragonFlameGrad)"
            opacity="0.78"
            style={{ filter: "blur(1px) drop-shadow(0 0 14px #f97316)" }}
          />
          <defs>
            <linearGradient id="dragonFlameGrad" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#dc2626" />
              <stop offset="55%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#fef08a" />
            </linearGradient>
          </defs>
        </svg>
      )}

      {/* Drifting Snowflakes & Ice Shards for Frost Crystal */}
      {skinId === "frost" &&
        SNOW_FLAKES.map((flake, i) => (
          <span
            key={`snow-${i}`}
            className="animate-vfx-snow absolute left-1/2 top-1/2 text-lg sm:text-xl select-none"
            style={
              {
                "--sx": flake.sx,
                "--tx": flake.tx,
                animationDelay: flake.delay,
                color: "#38bdf8",
                textShadow: "0 0 10px rgba(56,189,248,0.95)",
              } as CSSProperties
            }
          >
            {flake.glyph}
          </span>
        ))}

      {/* 14 Radial Particle Burst */}
      {VFX_BURST_VECTORS.map((vec, i) => (
        <span
          key={`p-${i}`}
          className={`animate-vfx-particle absolute left-1/2 top-1/2 select-none ${
            skinId === "classic"
              ? "text-base text-amber-700/80"
              : "text-lg sm:text-xl"
          }`}
          style={
            {
              "--tx": vec.tx,
              "--ty": vec.ty,
              "--rot": vec.rot,
              animationDelay: vec.delay,
              filter:
                skinId === "dragon"
                  ? "drop-shadow(0 0 8px rgba(249,115,22,0.95))"
                  : skinId === "cyber"
                    ? "drop-shadow(0 0 8px rgba(34,211,238,0.95))"
                    : skinId === "gold"
                      ? "drop-shadow(0 0 8px rgba(234,179,8,0.95))"
                      : skinId === "frost"
                        ? "drop-shadow(0 0 8px rgba(56,189,248,0.95))"
                        : "none",
            } as CSSProperties
          }
        >
          {glyphs[i % glyphs.length]}
        </span>
      ))}
    </div>
  );
}

export function DiceTray({
  dice,
  isDouble,
  isRolling,
  rollCount,
  skinId,
}: DiceTrayProps) {
  const [d1, d2] = dice ?? [1, 6];
  const skin = getDiceSkin(skinId);

  return (
    <div
      key={`tray-shake-${rollCount}`}
      className={`relative flex flex-col items-center gap-1 pt-1 ${
        rollCount > 0 ? "animate-vfx-shake" : ""
      }`}
    >
      <div className="relative flex items-center gap-6">
        <DiceThrowVfx skinId={skin.id} rollCount={rollCount} />
        <Die3D
          value={d1}
          rollCount={rollCount}
          variant="a"
          isDouble={isDouble}
          isRolling={isRolling}
          skinId={skin.id}
        />
        <Die3D
          value={d2}
          rollCount={rollCount}
          variant="b"
          isDouble={isDouble}
          isRolling={isRolling}
          skinId={skin.id}
        />
      </div>
      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-950/85 mt-0.5">
        {dice ? (
          <>
            <span>{isRolling ? "Melempar dadu..." : `Total: ${d1 + d2}`}</span>
            {!isRolling && isDouble && (
              <span className="px-2 py-0.5 rounded-full bg-amber-400/30 text-amber-950 border border-amber-500/50 text-[10px] font-extrabold uppercase tracking-wider animate-pulse">
                Kembar!
              </span>
            )}
          </>
        ) : (
          <span className="text-[11px] opacity-75">
            {skin.icon} {skin.nameId} • {skin.badgeId}
          </span>
        )}
      </div>
    </div>
  );
}
