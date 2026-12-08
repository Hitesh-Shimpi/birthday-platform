import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { Music, Sparkles } from 'lucide-react';

interface StageWelcomeProps {
  stage: 0 | 1;
  recipientName: string;
  isReadOnly?: boolean;
  onOpenGiftBox: () => void;
  onRevealWelcome: () => void;
  onCelebrate: () => void;
  onOpenCustomize: () => void;
}

const REVEAL_SPARKLES = [
  { x: '-44%', y: '-36%', size: 16, delay: 0.05 },
  { x: '46%', y: '-34%', size: 18, delay: 0.1 },
  { x: '-50%', y: '14%', size: 12, delay: 0.14 },
  { x: '50%', y: '18%', size: 14, delay: 0.08 },
  { x: '-26%', y: '-48%', size: 12, delay: 0.18 },
  { x: '28%', y: '-46%', size: 13, delay: 0.12 },
];

export const StageWelcome: React.FC<StageWelcomeProps> = ({
  stage,
  recipientName,
  isReadOnly = false,
  onOpenGiftBox,
  onRevealWelcome,
  onCelebrate,
  onOpenCustomize,
}) => {
  const [boxPhase, setBoxPhase] = useState<'idle' | 'popping' | 'revealed'>(
    stage === 1 ? 'revealed' : 'idle'
  );
  const [showBoxLayer, setShowBoxLayer] = useState(stage === 0);

  const revealTimerRef = useRef<number | null>(null);
  const cleanupBoxTimerRef = useRef<number | null>(null);
  const secondaryConfettiTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (revealTimerRef.current !== null) window.clearTimeout(revealTimerRef.current);
      if (cleanupBoxTimerRef.current !== null) window.clearTimeout(cleanupBoxTimerRef.current);
      if (secondaryConfettiTimerRef.current !== null)
        window.clearTimeout(secondaryConfettiTimerRef.current);
    };
  }, []);

  const handleGiftBoxClick = () => {
    if (boxPhase !== 'idle') return;

    // 1. Start Track 1 synchronously inside the user's click handler
    onOpenGiftBox();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 2. Celebratory gold & champagne confetti burst originating from the center of the box
    confetti({
      particleCount: prefersReducedMotion ? 18 : 76,
      spread: 82,
      startVelocity: 40,
      scalar: 1.0,
      origin: { x: 0.5, y: 0.55 },
      colors: ['#f7e2a0', '#d4af37', '#fff4d2', '#f3e5ab', '#e6c27a', '#c89b2b'],
    });

    if (!prefersReducedMotion) {
      secondaryConfettiTimerRef.current = window.setTimeout(() => {
        confetti({
          particleCount: 38,
          spread: 105,
          startVelocity: 26,
          scalar: 0.85,
          origin: { x: 0.5, y: 0.52 },
          colors: ['#fff8e1', '#f5d98a', '#d4af37', '#fae8b4'],
        });
      }, 130);
    }

    // 3. Begin Popping Wrap animation (0ms–450ms)
    setBoxPhase('popping');

    // 4. At 350ms, fade down the open box and spring-pop the Welcome Card upward (350ms–950ms)
    revealTimerRef.current = window.setTimeout(() => {
      setBoxPhase('revealed');
      onRevealWelcome();

      cleanupBoxTimerRef.current = window.setTimeout(() => {
        setShowBoxLayer(false);
      }, 380);
    }, prefersReducedMotion ? 120 : 350);
  };

  const handleCelebrateClick = () => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    confetti({
      particleCount: prefersReducedMotion ? 16 : 48,
      spread: 68,
      startVelocity: 32,
      scalar: 0.9,
      origin: { y: 0.62 },
      colors: ['#f7e2a0', '#d4af37', '#fff4d2', '#c89b2b'],
    });

    onCelebrate();
  };

  const isWrapPopping = boxPhase !== 'idle';
  const showWelcomeCard = boxPhase === 'revealed';

  return (
    <motion.section
      key="stage-welcome-flow"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.98 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="relative min-h-dvh w-full flex flex-col items-center justify-center px-5 py-16 sm:px-8 overflow-hidden"
    >
      {/* Top-left corner trigger for Upload Custom Song & Photos (hidden in read-only published mode) */}
      {!isReadOnly && (
        <div className="fixed top-4 left-4 sm:top-6 sm:left-6 z-30">
          <button
            type="button"
            onClick={onOpenCustomize}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#15121d]/85 hover:bg-[#221c2e] border border-[#d4af37]/30 hover:border-[#d4af37]/55 backdrop-blur-md text-xs sm:text-sm font-medium text-[#e9d5a1] flex items-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap shadow-lg shadow-black/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]"
          >
            <Music className="w-4 h-4 text-[#d4af37] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Upload Custom Song &amp; Photos</span>
            <span className="sm:hidden">Custom Song &amp; Photos</span>
          </button>
        </div>
      )}

      {/* STAGE 0: Gift Box Cover & Popping Wrap Layer */}
      {showBoxLayer && (
        <motion.div
          initial={{ opacity: 1, y: 0, scale: 1 }}
          animate={
            boxPhase === 'revealed'
              ? { opacity: 0, y: 44, scale: 0.84 }
              : { opacity: 1, y: 0, scale: 1 }
          }
          transition={{ duration: 0.34, ease: [0.4, 0, 0.2, 1] }}
          className={`${
            showWelcomeCard
              ? 'pointer-events-none absolute inset-0 z-10'
              : 'relative z-20'
          } flex flex-col items-center justify-center px-4 text-center`}
        >
          {/* Clean Delivery Header above the Gift Box (fades softly when popping) */}
          <motion.p
            animate={
              isWrapPopping
                ? { opacity: 0, y: -12 }
                : { opacity: 1, y: 0 }
            }
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="text-xs sm:text-sm font-medium tracking-[0.22em] uppercase text-[#e7ca7b] mb-8 sm:mb-10 max-w-md text-balance"
          >
            A SPECIAL DELIVERY FOR {recipientName.toUpperCase()}
          </motion.p>

          {/* Interactive Dark-and-Gold Gift Box (NO "Tap to open" text) */}
          <button
            type="button"
            onClick={handleGiftBoxClick}
            disabled={isWrapPopping}
            aria-label={`Open birthday delivery for ${recipientName}`}
            className="group relative flex items-center justify-center p-4 rounded-3xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5dca8] focus-visible:ring-offset-4 focus-visible:ring-offset-[#09070d]"
          >
            {/* Subtle breathing gold aura behind the gift box */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-6 rounded-full bg-radial from-[#d4af37]/30 via-[#d4af37]/10 to-transparent blur-2xl transition-all duration-300 ${
                isWrapPopping
                  ? 'scale-150 opacity-90'
                  : 'group-hover:scale-110 opacity-75'
              }`}
            />

            {/* Gift Box Vector Assembly with Separable Popping Ribbons & Lid */}
            <div
              className={`relative w-52 h-52 sm:w-64 sm:h-64 flex items-center justify-center ${
                boxPhase === 'idle' ? 'animate-gift-breathe' : ''
              }`}
            >
              <svg
                viewBox="0 0 260 260"
                className="w-full h-full overflow-visible"
                fill="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="giftBoxBodyGrad" x1="40" y1="95" x2="220" y2="230" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#231b32" />
                    <stop offset="55%" stopColor="#151020" />
                    <stop offset="100%" stopColor="#0c0913" />
                  </linearGradient>
                  <linearGradient id="giftBoxLidGrad" x1="30" y1="68" x2="230" y2="112" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#2d2340" />
                    <stop offset="50%" stopColor="#1b1428" />
                    <stop offset="100%" stopColor="#110c1b" />
                  </linearGradient>
                  <linearGradient id="giftGoldRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fff2c2" />
                    <stop offset="38%" stopColor="#e5be53" />
                    <stop offset="72%" stopColor="#c59426" />
                    <stop offset="100%" stopColor="#f5da88" />
                  </linearGradient>
                  <linearGradient id="giftGoldTrim" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#b88922" />
                    <stop offset="50%" stopColor="#fae29c" />
                    <stop offset="100%" stopColor="#b88922" />
                  </linearGradient>
                  <radialGradient id="boxInnerGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#fff8d6" stopOpacity="0.95" />
                    <stop offset="50%" stopColor="#f3cf6c" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#d4af37" stopOpacity="0" />
                  </radialGradient>
                  <clipPath id="giftBoxClip">
                    <rect x="44" y="106" width="172" height="122" rx="14" />
                  </clipPath>
                </defs>

                {/* Ground Shadow */}
                <ellipse
                  cx="130"
                  cy="236"
                  rx="76"
                  ry="11"
                  fill="rgba(0, 0, 0, 0.58)"
                />

                {/* Golden Inner Light Bloom (appears as lid pops open) */}
                <motion.ellipse
                  cx="130"
                  cy="104"
                  rx="74"
                  ry="32"
                  fill="url(#boxInnerGlow)"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={
                    isWrapPopping
                      ? { opacity: 1, scale: 1.35 }
                      : { opacity: 0, scale: 0.5 }
                  }
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  style={{ transformOrigin: '130px 104px' }}
                />

                {/* Gift Box Main Body */}
                <g>
                  <rect
                    x="44"
                    y="106"
                    width="172"
                    height="122"
                    rx="14"
                    fill="url(#giftBoxBodyGrad)"
                    stroke="url(#giftGoldTrim)"
                    strokeWidth="2"
                  />
                  {/* Subtle Interior Lip Shadow under Lid */}
                  <rect
                    x="46"
                    y="106"
                    width="168"
                    height="14"
                    fill="rgba(0, 0, 0, 0.42)"
                  />
                  {/* Breathing Gold Diagonal Shimmer Sweep inside Box Body */}
                  <g clipPath="url(#giftBoxClip)">
                    <rect
                      x="0"
                      y="96"
                      width="75"
                      height="150"
                      fill="rgba(247, 226, 160, 0.1)"
                      className="animate-shimmer-sweep"
                    />
                  </g>
                </g>

                {/* Vertical Gold Ribbon on Box Body (snaps outward & flies off on tap) */}
                <motion.g
                  initial={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
                  animate={
                    isWrapPopping
                      ? { x: -16, y: 44, rotate: -18, scale: 1.22, opacity: 0 }
                      : { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }
                  }
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: '130px 167px' }}
                >
                  <rect
                    x="114"
                    y="107"
                    width="32"
                    height="120"
                    fill="url(#giftGoldRibbon)"
                  />
                  <line
                    x1="119"
                    y1="108"
                    x2="119"
                    y2="226"
                    stroke="rgba(255, 250, 225, 0.55)"
                    strokeWidth="1"
                  />
                  <line
                    x1="141"
                    y1="108"
                    x2="141"
                    y2="226"
                    stroke="rgba(120, 82, 14, 0.45)"
                    strokeWidth="1"
                  />
                </motion.g>

                {/* Gift Box Lid (pops upward: translateY(-60px) rotate(-12deg) scale(1.1)) */}
                <motion.g
                  initial={{ y: 0, rotate: 0, scale: 1, opacity: 1 }}
                  animate={
                    isWrapPopping
                      ? { y: -60, rotate: -12, scale: 1.1, opacity: 0.9 }
                      : { y: 0, rotate: 0, scale: 1, opacity: 1 }
                  }
                  transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: '130px 92px' }}
                >
                  <rect
                    x="34"
                    y="74"
                    width="192"
                    height="36"
                    rx="10"
                    fill="url(#giftBoxLidGrad)"
                    stroke="url(#giftGoldTrim)"
                    strokeWidth="2"
                  />
                  {/* Lid top highlight */}
                  <line
                    x1="46"
                    y1="78"
                    x2="214"
                    y2="78"
                    stroke="rgba(255, 244, 204, 0.25)"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                  {/* Center Lid Ribbon Band */}
                  <rect
                    x="112"
                    y="75"
                    width="36"
                    height="34"
                    fill="url(#giftGoldRibbon)"
                  />
                </motion.g>

                {/* Horizontal Cross Ribbon Snap (flies outward & fades) */}
                <motion.g
                  initial={{ x: 0, y: 0, rotate: 0, scaleX: 1, opacity: 1 }}
                  animate={
                    isWrapPopping
                      ? { x: 26, y: -38, rotate: 16, scaleX: 1.38, opacity: 0 }
                      : { x: 0, y: 0, rotate: 0, scaleX: 1, opacity: 1 }
                  }
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: '130px 92px' }}
                >
                  <rect
                    x="35"
                    y="87"
                    width="190"
                    height="10"
                    rx="2"
                    fill="url(#giftGoldRibbon)"
                    opacity="0.92"
                  />
                </motion.g>

                {/* Gold Bow: Left Loop & Tail (snaps off to top-left) */}
                <motion.g
                  initial={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
                  animate={
                    isWrapPopping
                      ? { x: -82, y: -74, rotate: -48, scale: 1.25, opacity: 0 }
                      : { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }
                  }
                  transition={{ duration: 0.43, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: '122px 64px' }}
                >
                  <path
                    d="M126 72 C106 42, 66 38, 72 62 C76 76, 106 76, 126 72 Z"
                    fill="url(#giftGoldRibbon)"
                    stroke="#fff3c4"
                    strokeWidth="1"
                  />
                  <path
                    d="M114 70 C98 54, 82 52, 84 62 C86 68, 102 70, 114 70 Z"
                    fill="rgba(78, 52, 8, 0.38)"
                  />
                  <path
                    d="M120 75 L96 98 L108 100 L125 78 Z"
                    fill="url(#giftGoldRibbon)"
                  />
                </motion.g>

                {/* Gold Bow: Right Loop & Tail (snaps off to top-right) */}
                <motion.g
                  initial={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
                  animate={
                    isWrapPopping
                      ? { x: 82, y: -76, rotate: 48, scale: 1.25, opacity: 0 }
                      : { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }
                  }
                  transition={{ duration: 0.43, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: '138px 64px' }}
                >
                  <path
                    d="M134 72 C154 42, 194 38, 188 62 C184 76, 154 76, 134 72 Z"
                    fill="url(#giftGoldRibbon)"
                    stroke="#fff3c4"
                    strokeWidth="1"
                  />
                  <path
                    d="M146 70 C162 54, 178 52, 176 62 C174 68, 158 70, 146 70 Z"
                    fill="rgba(78, 52, 8, 0.38)"
                  />
                  <path
                    d="M140 75 L164 98 L152 100 L135 78 Z"
                    fill="url(#giftGoldRibbon)"
                  />
                </motion.g>

                {/* Gold Bow: Center Knot (pops upward & fades out) */}
                <motion.g
                  initial={{ y: 0, rotate: 0, scale: 1, opacity: 1 }}
                  animate={
                    isWrapPopping
                      ? { y: -88, rotate: 18, scale: 1.35, opacity: 0 }
                      : { y: 0, rotate: 0, scale: 1, opacity: 1 }
                  }
                  transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: '130px 71px' }}
                >
                  <rect
                    x="119"
                    y="61"
                    width="22"
                    height="18"
                    rx="7"
                    fill="url(#giftGoldRibbon)"
                    stroke="#fff6d6"
                    strokeWidth="1.2"
                  />
                </motion.g>
              </svg>
            </div>
          </button>
        </motion.div>
      )}

      {/* STAGE 1: Centered Luxury Glassmorphism Welcome Card (Spring-Pop out of the box 350ms–950ms) */}
      {showWelcomeCard && (
        <motion.div
          initial={{ opacity: 0, scale: 0.3, y: 60 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{
            duration: 0.6,
            ease: [0.34, 1.56, 0.64, 1],
          }}
          className="relative z-20 w-full max-w-xl lg:max-w-2xl"
        >
          {/* Celebratory Golden Sparkles radiating around the Welcome Card as it pops out */}
          {REVEAL_SPARKLES.map((spark, idx) => (
            <motion.svg
              key={`reveal-sparkle-${idx}`}
              viewBox="0 0 24 24"
              width={spark.size}
              height={spark.size}
              initial={{ opacity: 0, scale: 0.2 }}
              animate={{ opacity: [0, 1, 0.75], scale: [0.2, 1.25, 1] }}
              transition={{ duration: 0.75, delay: spark.delay, ease: 'easeOut' }}
              style={{
                left: `calc(50% + ${spark.x})`,
                top: `calc(50% + ${spark.y})`,
              }}
              className="pointer-events-none absolute text-[#fae29c] drop-shadow-[0_0_8px_rgba(247,226,160,0.85)] animate-twinkle"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 1L14.4 9.6L23 12L14.4 14.4L12 23L9.6 14.4L1 12L9.6 9.6L12 1Z" />
            </motion.svg>
          ))}

          {/* Soft ambient radial gold glow behind the card */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-8 sm:-inset-12 rounded-full bg-radial from-[#d4af37]/24 via-[#d4af37]/7 to-transparent blur-3xl"
          />

          <div className="glass-card relative rounded-3xl px-6 py-12 sm:px-12 sm:py-16 text-center overflow-hidden">
            {/* Subtle border shimmer sweep */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
            >
              <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-[#f7e2a0]/[0.08] to-transparent animate-shimmer-sweep" />
            </div>

            {/* Fine gold hairline inner frame */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-3 sm:inset-4 rounded-2xl border border-[#d4af37]/18"
            />

            {/* Delicate corner flourishes */}
            <CornerFlourish position="top-left" />
            <CornerFlourish position="top-right" />
            <CornerFlourish position="bottom-left" />
            <CornerFlourish position="bottom-right" />

            {/* Gently floating & glowing top sparkle emblem */}
            <div className="relative z-10 mx-auto mb-7 w-14 h-14 rounded-full border border-[#d4af37]/45 bg-[#d4af37]/12 flex items-center justify-center shadow-[0_0_24px_rgba(212,175,55,0.28)] animate-float-gentle">
              <Sparkles className="w-6 h-6 text-[#f5da88]" aria-hidden="true" />
            </div>

            <p className="relative z-10 text-sm sm:text-base font-medium tracking-[0.18em] uppercase text-[#c9ae74] mb-4">
              A Little Surprise For
            </p>

            <h1 className="relative z-10 font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-[#faf3e7] leading-[1.15] text-balance mb-6">
              Happy Birthday,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#f7e2a0] via-[#d4af37] to-[#f1cf70]">
                {recipientName}
              </span>
            </h1>

            <div
              aria-hidden="true"
              className="relative z-10 mx-auto w-20 h-px bg-gradient-to-r from-transparent via-[#d4af37]/60 to-transparent mb-8"
            />

            <p className="relative z-10 text-sm sm:text-base text-[#cfc3b0] max-w-md mx-auto leading-relaxed mb-10">
              Turn your sound up, make a wish, and step inside a celebration crafted just for you.
            </p>

            <div className="relative z-10 flex justify-center">
              <button
                type="button"
                onClick={handleCelebrateClick}
                className="gold-shimmer-btn animate-pulse-glow min-h-[52px] px-8 py-3.5 rounded-2xl text-base font-semibold tracking-wide transition-transform duration-200 hover:scale-[1.02] active:scale-[0.97] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5dca8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f0d0a]"
              >
                Birthday Surprise 🎁
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </motion.section>
  );
};

const CornerFlourish: React.FC<{
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
}> = ({ position }) => {
  const posClasses =
    position === 'top-left'
      ? 'top-3 left-3 sm:top-4 sm:left-4'
      : position === 'top-right'
        ? 'top-3 right-3 sm:top-4 sm:right-4 rotate-90'
        : position === 'bottom-right'
          ? 'bottom-3 right-3 sm:bottom-4 sm:right-4 rotate-180'
          : 'bottom-3 left-3 sm:bottom-4 sm:left-4 -rotate-90';

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 28 28"
      className={`pointer-events-none absolute w-6 h-6 text-[#d4af37]/50 ${posClasses}`}
      fill="none"
    >
      <path
        d="M2 16V6C2 3.8 3.8 2 6 2H16"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="6" cy="6" r="1.4" fill="currentColor" />
    </svg>
  );
};
