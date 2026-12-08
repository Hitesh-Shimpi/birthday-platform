import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';

interface StageCakeProps {
  recipientName: string;
  onCakeCutStart?: () => void;
  onContinueToNote: () => void;
}

type CakeStep = 'candle' | 'swipe' | 'celebrate';

export const StageCake: React.FC<StageCakeProps> = ({
  recipientName,
  onCakeCutStart,
  onContinueToNote,
}) => {
  const [step, setStep] = useState<CakeStep>('candle');
  const [showSmoke, setShowSmoke] = useState(false);
  const [swipeProgress, setSwipeProgress] = useState(0); // 0 to 1
  const [isDragging, setIsDragging] = useState(false);

  const dragStartYRef = useRef<number | null>(null);
  const dragStartXRef = useRef<number | null>(null);
  const hasTriggeredCutRef = useRef(false);

  // Automatically transition straight into Stage 3 ("Birthday Wish") 2 seconds after cutting the cake
  useEffect(() => {
    if (step !== 'celebrate') return;
    const timer = window.setTimeout(() => {
      onContinueToNote();
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [step, onContinueToNote]);

  const fireConfetti = useCallback(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const palette = ['#d4af37', '#f7e2a0', '#fff4d2', '#c89b2b', '#ffffff'];

    confetti({
      particleCount: prefersReducedMotion ? 25 : 85,
      spread: 75,
      origin: { y: 0.56 },
      colors: palette,
    });

    if (!prefersReducedMotion) {
      window.setTimeout(() => {
        confetti({
          particleCount: 45,
          angle: 60,
          spread: 58,
          origin: { x: 0.12, y: 0.62 },
          colors: palette,
        });
        confetti({
          particleCount: 45,
          angle: 120,
          spread: 58,
          origin: { x: 0.88, y: 0.62 },
          colors: palette,
        });
      }, 220);
    }
  }, []);

  const handleBlowCandle = () => {
    if (step !== 'candle') return;
    setShowSmoke(true);
    setStep('swipe');
  };

  const triggerCakeCut = useCallback(() => {
    if (hasTriggeredCutRef.current) return;
    hasTriggeredCutRef.current = true;
    setSwipeProgress(1);
    setIsDragging(false);
    setStep('celebrate');
    onCakeCutStart?.();
    fireConfetti();
  }, [fireConfetti, onCakeCutStart]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (step !== 'swipe') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartYRef.current = e.clientY;
    dragStartXRef.current = e.clientX;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (step !== 'swipe' || !isDragging || dragStartYRef.current === null) return;
    const deltaY = Math.max(0, e.clientY - dragStartYRef.current);
    const progress = Math.min(1, deltaY / 68);
    setSwipeProgress(progress);

    if (deltaY >= 56) {
      triggerCakeCut();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (step !== 'swipe') return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (!hasTriggeredCutRef.current) {
      setSwipeProgress(0);
    }
    dragStartYRef.current = null;
    dragStartXRef.current = null;
    setIsDragging(false);
  };

  const headingText =
    step === 'candle'
      ? 'Tap the candle to blow it out!'
      : step === 'swipe'
        ? 'Swipe down across the cake to cut it!'
        : `Happy Birthday, ${recipientName}! 🎉`;

  const subText =
    step === 'candle'
      ? 'Make a quiet wish before tapping the glowing flame.'
      : step === 'swipe'
        ? 'Drag straight down along the golden line — or tap the knife to slice.'
        : 'Your wish is set and the celebration has begun.';

  return (
    <motion.section
      key="stage-2"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -18 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="relative min-h-dvh w-full flex flex-col items-center justify-center px-4 py-16 sm:px-8"
    >
      <div className="w-full max-w-xl lg:max-w-2xl flex flex-col items-center">
        {/* Dynamic Stage Heading */}
        <div className="text-center mb-5 sm:mb-7 min-h-[92px] flex flex-col justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            >
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#faf3e7] text-balance leading-tight">
                {headingText}
              </h1>
              <p className="text-sm sm:text-base text-[#bfb19b] mt-2 max-w-md mx-auto">
                {subText}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Interactive Cake Card */}
        <div className="glass-card relative w-full rounded-3xl px-4 py-8 sm:px-10 sm:py-10 flex flex-col items-center justify-center overflow-hidden">
          {/* Ambient radial glow behind the cake */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full bg-[#d4af37]/12 blur-3xl"
          />

          {/* Interactive Gesture Zone */}
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`relative w-full max-w-[340px] sm:max-w-[380px] aspect-square flex items-center justify-center select-none ${
              step === 'swipe' ? 'touch-none cursor-grab active:cursor-grabbing' : ''
            }`}
          >
            {/* Illustrated 3-Tier Luxury Dark & Gold Cake SVG */}
            <svg
              viewBox="0 0 360 360"
              className="w-full h-full drop-shadow-[0_24px_38px_rgba(0,0,0,0.65)] overflow-visible"
              aria-label="Interactive birthday cake"
            >
              <defs>
                <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fbe5a2" />
                  <stop offset="50%" stopColor="#d4af37" />
                  <stop offset="100%" stopColor="#9e7818" />
                </linearGradient>
                <linearGradient id="cakeSponge" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#1e1712" />
                  <stop offset="45%" stopColor="#2c221b" />
                  <stop offset="100%" stopColor="#15100c" />
                </linearGradient>
                <linearGradient id="spongeInterior" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#5c3d28" />
                  <stop offset="50%" stopColor="#452b1a" />
                  <stop offset="100%" stopColor="#5c3d28" />
                </linearGradient>
                <linearGradient id="frostingDrip" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#f5db8c" />
                  <stop offset="65%" stopColor="#d4af37" />
                  <stop offset="100%" stopColor="#a88019" />
                </linearGradient>
                <radialGradient id="flameGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#fff7d6" stopOpacity="0.95" />
                  <stop offset="45%" stopColor="#f5c042" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#d4af37" stopOpacity="0" />
                </radialGradient>

                <clipPath id="leftHalfClip">
                  <rect x="0" y="0" width="180" height="310" />
                </clipPath>
                <clipPath id="rightHalfClip">
                  <rect x="180" y="0" width="180" height="310" />
                </clipPath>
              </defs>

              {/* Ornate Gold Cake Pedestal Stand (stationary beneath cake) */}
              <g>
                <ellipse cx="180" cy="338" rx="76" ry="10" fill="url(#goldGrad)" opacity="0.9" />
                <path
                  d="M164 294 L196 294 L204 336 L156 336 Z"
                  fill="url(#goldGrad)"
                  opacity="0.88"
                />
                <ellipse cx="180" cy="292" rx="134" ry="16" fill="url(#goldGrad)" />
                <ellipse cx="180" cy="289" rx="126" ry="12" fill="#211b15" />
                <ellipse cx="180" cy="289" rx="122" ry="10" fill="url(#goldGrad)" opacity="0.22" />
              </g>

              {/* Revealed Interior Sponge Slice when split */}
              {step === 'celebrate' && (
                <motion.g
                  initial={{ opacity: 0, scaleX: 0.2 }}
                  animate={{ opacity: 1, scaleX: 1 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  style={{ transformOrigin: '180px 210px' }}
                >
                  <rect x="166" y="138" width="28" height="148" rx="3" fill="url(#spongeInterior)" />
                  {/* Cream filling stripes */}
                  <rect x="166" y="158" width="28" height="4" fill="#f3dfb2" opacity="0.85" />
                  <rect x="166" y="198" width="28" height="5" fill="#f3dfb2" opacity="0.85" />
                  <rect x="166" y="252" width="28" height="5" fill="#f3dfb2" opacity="0.85" />
                </motion.g>
              )}

              {/* LEFT HALF OF THE CAKE */}
              <motion.g
                clipPath="url(#leftHalfClip)"
                animate={
                  step === 'celebrate'
                    ? { x: -26, rotate: -2.5 }
                    : { x: 0, rotate: 0 }
                }
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: '180px 286px' }}
              >
                <CakeTiersAndDetails />
              </motion.g>

              {/* RIGHT HALF OF THE CAKE */}
              <motion.g
                clipPath="url(#rightHalfClip)"
                animate={
                  step === 'celebrate'
                    ? { x: 26, rotate: 2.5 }
                    : { x: 0, rotate: 0 }
                }
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: '180px 286px' }}
              >
                <CakeTiersAndDetails />
              </motion.g>

              {/* CANDLE ON TOP (slides slightly right with right half when cut so it stays intact) */}
              <motion.g
                animate={
                  step === 'celebrate'
                    ? { x: 26, y: 1, rotate: 2.5 }
                    : { x: 0, y: 0, rotate: 0 }
                }
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: '180px 286px' }}
              >
                {/* Candle body */}
                <rect x="173" y="84" width="14" height="48" rx="3" fill="#faf1df" />
                {/* Diagonal gold stripe */}
                <path d="M173 96 L187 88 L187 94 L173 102 Z" fill="#d4af37" />
                <path d="M173 112 L187 104 L187 110 L173 118 Z" fill="#d4af37" />
                <ellipse cx="180" cy="84" rx="7" ry="2.2" fill="#e6d6b8" />
                {/* Wick */}
                <line x1="180" y1="84" x2="180" y2="75" stroke="#3a2f24" strokeWidth="2" strokeLinecap="round" />

                {/* Lit Flickering Flame */}
                {step === 'candle' && (
                  <g>
                    <circle cx="180" cy="62" r="32" fill="url(#flameGlow)" />
                    <g className="animate-candle-flicker">
                      <path
                        d="M180 42 C188 53, 190 66, 180 73 C170 66, 172 53, 180 42 Z"
                        fill="#ff9e2c"
                      />
                      <path
                        d="M180 49 C185 57, 186 66, 180 71 C174 66, 175 57, 180 49 Z"
                        fill="#fff5bd"
                      />
                    </g>
                  </g>
                )}

                {/* Rising Puff-of-Smoke Animation after blowing out candle */}
                {showSmoke && (
                  <g>
                    <circle
                      cx="180"
                      cy="70"
                      r="6"
                      fill="#d8cfc2"
                      className="animate-smoke-1"
                    />
                    <circle
                      cx="176"
                      cy="66"
                      r="8"
                      fill="#e5ded3"
                      className="animate-smoke-2"
                    />
                    <circle
                      cx="184"
                      cy="64"
                      r="5"
                      fill="#cfc4b4"
                      className="animate-smoke-3"
                    />
                  </g>
                )}
              </motion.g>
            </svg>

            {/* Step 1: Generous Accessible Tap Target over the Candle Flame */}
            {step === 'candle' && (
              <button
                type="button"
                onClick={handleBlowCandle}
                aria-label="Tap the candle to blow it out"
                className="absolute top-[6%] left-1/2 -translate-x-1/2 w-24 h-28 rounded-full bg-transparent hover:bg-[#d4af37]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5dca8] transition-colors cursor-pointer flex items-center justify-center"
              >
                <span className="sr-only">Tap the candle to blow it out</span>
              </button>
            )}

            {/* Step 2: Glowing Vertical Dashed Cut Line + Knife Icon Overlay */}
            {step === 'swipe' && (
              <button
                type="button"
                onClick={() => {
                  if (!isDragging && swipeProgress < 0.15) {
                    triggerCakeCut();
                  }
                }}
                aria-label="Swipe down across the cake or tap here to cut the cake"
                className="absolute top-[28%] bottom-[16%] left-1/2 -translate-x-1/2 w-20 flex flex-col items-center justify-start cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5dca8] rounded-xl"
              >
                {/* Dashed Vertical Cut Line */}
                <div className="relative h-full w-0.5 flex flex-col items-center">
                  <div
                    className="w-0.5 h-full border-l-2 border-dashed border-[#f7df94] shadow-[0_0_14px_rgba(247,223,148,0.85)]"
                  />
                  {/* Golden active slice trail */}
                  <div
                    style={{ height: `${Math.round(swipeProgress * 100)}%` }}
                    className="absolute top-0 w-1 rounded-full bg-gradient-to-b from-[#fff2c2] to-[#d4af37] shadow-[0_0_16px_rgba(245,215,120,0.95)]"
                  />
                </div>

                {/* Knife Icon gliding down the cut line */}
                <div
                  style={{
                    transform: `translateY(${Math.round(swipeProgress * 115)}px)`,
                  }}
                  className={`absolute -top-5 flex items-center justify-center w-11 h-11 rounded-full bg-[#1a150f]/95 border border-[#f5d77f]/70 shadow-[0_0_20px_rgba(212,175,55,0.55)] ${
                    !isDragging ? 'animate-knife-bob' : ''
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-5 h-5 text-[#f7e2a0]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 2v12" />
                    <path d="M12 14c-2.5 0-4 2-4 5.5 0 .8.7 1.5 1.5 1.5h5c.8 0 1.5-.7 1.5-1.5C16 16 14.5 14 12 14z" />
                    <path d="M9 6l3-4 3 4" />
                  </svg>
                </div>
              </button>
            )}
          </div>

          {/* Step 2 Tap Fallback Hint or Step 3 Continue Button */}
          <div className="mt-4 min-h-[56px] flex items-center justify-center w-full">
            {step === 'candle' && (
              <button
                type="button"
                onClick={handleBlowCandle}
                className="min-h-[44px] px-6 py-2.5 rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/10 hover:bg-[#d4af37]/20 text-sm font-medium text-[#f3dfb2] transition-colors cursor-pointer whitespace-nowrap"
              >
                Blow Out Candle
              </button>
            )}

            {step === 'swipe' && (
              <button
                type="button"
                onClick={triggerCakeCut}
                className="min-h-[44px] px-6 py-2.5 rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/10 hover:bg-[#d4af37]/20 text-sm font-medium text-[#f3dfb2] transition-colors cursor-pointer whitespace-nowrap"
              >
                Tap to Cut Cake
              </button>
            )}

            {step === 'celebrate' && (
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25, duration: 0.35 }}
                className="text-sm font-medium tracking-wide text-[#e9d5a1]"
              >
                Opening your birthday note...
              </motion.p>
            )}
          </div>
        </div>
      </div>
    </motion.section>
  );
};

// Reusable SVG cake geometry rendered inside left & right clipped halves
const CakeTiersAndDetails: React.FC = () => (
  <g>
    {/* Bottom Tier */}
    <rect x="64" y="218" width="232" height="68" rx="12" fill="url(#cakeSponge)" />
    <rect x="64" y="218" width="232" height="68" rx="12" fill="none" stroke="url(#goldGrad)" strokeWidth="1.5" opacity="0.55" />
    {/* Bottom Tier Gold Trim & Pearls */}
    <line x1="68" y1="278" x2="292" y2="278" stroke="url(#goldGrad)" strokeWidth="3" />
    {[80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280].map((cx) => (
      <circle key={`b-${cx}`} cx={cx} cy="281" r="3" fill="#f5db8c" />
    ))}
    {/* Bottom Tier Frosting Drips */}
    <path
      d="M64 218 L296 218 L296 232 C286 244, 276 230, 266 240 C256 250, 246 232, 234 244 C222 256, 212 232, 198 242 C188 250, 174 232, 162 246 C150 258, 138 232, 124 242 C112 250, 100 232, 88 244 C78 252, 70 238, 64 234 Z"
      fill="url(#frostingDrip)"
    />

    {/* Middle Tier */}
    <rect x="88" y="168" width="184" height="54" rx="11" fill="url(#cakeSponge)" />
    <rect x="88" y="168" width="184" height="54" rx="11" fill="none" stroke="url(#goldGrad)" strokeWidth="1.4" opacity="0.55" />
    {/* Middle Tier Pearls */}
    {[100, 118, 136, 154, 172, 190, 208, 226, 244, 260].map((cx) => (
      <circle key={`m-${cx}`} cx={cx} cy="216" r="2.6" fill="#f5db8c" />
    ))}
    {/* Middle Tier Frosting Drips */}
    <path
      d="M88 168 L272 168 L272 180 C262 192, 250 178, 240 188 C228 198, 216 178, 204 190 C192 200, 178 178, 166 190 C154 202, 140 178, 128 188 C114 198, 102 180, 88 186 Z"
      fill="url(#frostingDrip)"
    />

    {/* Top Tier */}
    <rect x="114" y="128" width="132" height="44" rx="10" fill="url(#cakeSponge)" />
    <rect x="114" y="128" width="132" height="44" rx="10" fill="none" stroke="url(#goldGrad)" strokeWidth="1.4" opacity="0.6" />
    {/* Top Tier Frosting Cap & Drips */}
    <path
      d="M114 128 L246 128 L246 140 C236 150, 226 138, 214 148 C202 156, 190 138, 180 148 C170 156, 156 138, 144 148 C134 156, 122 140, 114 144 Z"
      fill="url(#frostingDrip)"
    />
    {/* Subtle Gold Accent Stars on Cake Body */}
    <circle cx="110" cy="256" r="2" fill="#f7e2a0" opacity="0.8" />
    <circle cx="152" cy="260" r="2.2" fill="#f7e2a0" opacity="0.8" />
    <circle cx="208" cy="258" r="2" fill="#f7e2a0" opacity="0.8" />
    <circle cx="248" cy="255" r="2.2" fill="#f7e2a0" opacity="0.8" />
    <circle cx="132" cy="202" r="1.8" fill="#f7e2a0" opacity="0.8" />
    <circle cx="228" cy="200" r="1.8" fill="#f7e2a0" opacity="0.8" />
  </g>
);
