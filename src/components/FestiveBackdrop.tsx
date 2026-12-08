import React, { useEffect, useRef } from 'react';

interface FestiveBackdropProps {
  celebrationBoost?: boolean;
}

const BOKEH_ORBS = [
  { left: '7%', top: '16%', size: 110, duration: '9.5s', delay: '0s' },
  { left: '80%', top: '14%', size: 132, duration: '11s', delay: '-3s' },
  { left: '14%', top: '70%', size: 118, duration: '10.5s', delay: '-1.5s' },
  { left: '84%', top: '66%', size: 96, duration: '8.5s', delay: '-4s' },
  { left: '46%', top: '8%', size: 84, duration: '12s', delay: '-2s' },
  { left: '28%', top: '84%', size: 90, duration: '9s', delay: '-5s' },
  { left: '66%', top: '80%', size: 108, duration: '10s', delay: '-6s' },
];

const SPARKLES = [
  { left: '12%', top: '24%', size: 14, duration: '3.2s', delay: '0s' },
  { left: '24%', top: '15%', size: 10, duration: '4.1s', delay: '0.8s' },
  { left: '78%', top: '20%', size: 16, duration: '3.6s', delay: '1.2s' },
  { left: '88%', top: '34%', size: 11, duration: '4.4s', delay: '0.4s' },
  { left: '10%', top: '58%', size: 12, duration: '3.8s', delay: '1.6s' },
  { left: '90%', top: '56%', size: 14, duration: '3.4s', delay: '2.1s' },
  { left: '20%', top: '80%', size: 15, duration: '4.0s', delay: '0.7s' },
  { left: '74%', top: '82%', size: 12, duration: '3.5s', delay: '1.9s' },
  { left: '38%', top: '12%', size: 10, duration: '4.2s', delay: '2.5s' },
  { left: '62%', top: '88%', size: 13, duration: '3.9s', delay: '1.1s' },
  { left: '5%', top: '42%', size: 9, duration: '4.6s', delay: '2.8s' },
  { left: '94%', top: '76%', size: 10, duration: '3.7s', delay: '0.3s' },
];

const CONFETTI_SPECKS = [
  { left: '11%', w: 6, h: 10, color: '#e6c27a', duration: '17s', delay: '-2s' },
  { left: '23%', w: 5, h: 5, color: '#e8b4b8', duration: '21s', delay: '-9s' },
  { left: '34%', w: 7, h: 4, color: '#f7e6bd', duration: '19s', delay: '-5s' },
  { left: '47%', w: 5, h: 9, color: '#d4af37', duration: '22s', delay: '-14s' },
  { left: '58%', w: 6, h: 6, color: '#f4d38c', duration: '18s', delay: '-7s' },
  { left: '71%', w: 5, h: 9, color: '#e8b4b8', duration: '20s', delay: '-12s' },
  { left: '83%', w: 7, h: 4, color: '#f7e6bd', duration: '16s', delay: '-3s' },
  { left: '91%', w: 5, h: 8, color: '#d4af37', duration: '23s', delay: '-16s' },
];

type BalloonTint = 'gold' | 'rose-gold' | 'pearl';

const BALLOONS: Array<{
  left: string;
  scale: number;
  duration: string;
  delay: string;
  tint: BalloonTint;
}> = [
  { left: '6%', scale: 0.95, duration: '22s', delay: '-4s', tint: 'gold' },
  { left: '17%', scale: 0.72, duration: '26s', delay: '-15s', tint: 'rose-gold' },
  { left: '29%', scale: 0.64, duration: '29s', delay: '-9s', tint: 'pearl' },
  { left: '53%', scale: 0.68, duration: '27s', delay: '-21s', tint: 'gold' },
  { left: '72%', scale: 0.88, duration: '24s', delay: '-11s', tint: 'rose-gold' },
  { left: '84%', scale: 0.78, duration: '25s', delay: '-18s', tint: 'pearl' },
  { left: '92%', scale: 0.66, duration: '28s', delay: '-6s', tint: 'gold' },
];

export const FestiveBackdrop: React.FC<FestiveBackdropProps> = ({
  celebrationBoost = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Smoothly accelerate/decelerate rising balloons & confetti specks on celebrationBoost without restarting phase
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const rate = celebrationBoost ? 2.15 : 1;
    const animatedEls = root.querySelectorAll('.boostable-anim');
    animatedEls.forEach((el) => {
      el.getAnimations().forEach((anim) => {
        anim.playbackRate = rate;
      });
    });
  }, [celebrationBoost]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {/* Midnight-Velvet Gradient Canvas (#120e1c to #09070d) */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          background:
            'radial-gradient(circle at 50% 28%, rgba(44, 30, 62, 0.55) 0%, rgba(18, 14, 28, 0.92) 45%, #09070d 100%)',
        }}
      />

      {/* Ambient Atmospheric Glows (intensify warmly on celebrationBoost) */}
      <div
        className={`absolute -top-32 left-1/2 -translate-x-1/2 w-[580px] h-[580px] rounded-full blur-[130px] transition-all duration-700 ${
          celebrationBoost ? 'bg-[#d4af37]/20 opacity-100' : 'bg-[#d4af37]/10 opacity-85'
        }`}
      />
      <div
        className={`absolute bottom-[-160px] right-[-80px] w-[460px] h-[460px] rounded-full blur-[125px] transition-all duration-700 ${
          celebrationBoost ? 'bg-[#e0a27a]/15 opacity-100' : 'bg-[#c69320]/8 opacity-80'
        }`}
      />

      {/* Festive Top Corner Bunting / Pennant Banners + Fairy Light Bulbs */}
      <TopCornerBunting side="left" boost={celebrationBoost} />
      <TopCornerBunting side="right" boost={celebrationBoost} />

      {/* Warm Out-of-Focus Golden Bokeh Orbs */}
      {BOKEH_ORBS.map((orb, idx) => (
        <div
          key={`bokeh-${idx}`}
          style={
            {
              left: orb.left,
              top: orb.top,
              width: `${orb.size}px`,
              height: `${orb.size}px`,
              '--bokeh-duration': orb.duration,
              '--bokeh-delay': orb.delay,
            } as React.CSSProperties
          }
          className={`absolute rounded-full bg-radial from-[#f6d982]/26 via-[#d4af37]/10 to-transparent blur-xl animate-bokeh transition-all duration-700 ${
            celebrationBoost ? 'brightness-135 scale-110' : 'brightness-100'
          }`}
        />
      ))}

      {/* Subtle Floating Confetti Specks */}
      {CONFETTI_SPECKS.map((speck, idx) => (
        <div
          key={`speck-${idx}`}
          style={
            {
              left: speck.left,
              top: 0,
              width: `${speck.w}px`,
              height: `${speck.h}px`,
              backgroundColor: speck.color,
              '--confetti-duration': speck.duration,
              '--confetti-delay': speck.delay,
            } as React.CSSProperties
          }
          className={`boostable-anim absolute rounded-[2px] animate-confetti-float transition-opacity duration-500 ${
            celebrationBoost ? 'opacity-80' : 'opacity-45'
          }`}
        />
      ))}

      {/* 7 Glossy Metallic Gold, Rose-Gold & Pearl-White Floating Balloons */}
      {BALLOONS.map((balloon, idx) => {
        const gradientStops =
          balloon.tint === 'gold'
            ? {
                spec: 'rgba(255, 249, 224, 0.52)',
                mid: 'rgba(212, 175, 55, 0.28)',
                edge: 'rgba(130, 96, 20, 0.16)',
                stroke: 'rgba(243, 215, 138, 0.36)',
              }
            : balloon.tint === 'rose-gold'
              ? {
                  spec: 'rgba(255, 238, 234, 0.48)',
                  mid: 'rgba(222, 152, 142, 0.25)',
                  edge: 'rgba(135, 76, 76, 0.14)',
                  stroke: 'rgba(240, 186, 176, 0.34)',
                }
              : {
                  spec: 'rgba(255, 255, 255, 0.52)',
                  mid: 'rgba(235, 230, 242, 0.2)',
                  edge: 'rgba(155, 148, 168, 0.12)',
                  stroke: 'rgba(245, 240, 252, 0.32)',
                };

        return (
          <div
            key={`balloon-${idx}`}
            style={
              {
                left: balloon.left,
                top: 0,
                transform: `scale(${balloon.scale})`,
                '--balloon-duration': balloon.duration,
                '--balloon-delay': balloon.delay,
              } as React.CSSProperties
            }
            className={`boostable-anim absolute animate-balloon transition-all duration-700 ${
              celebrationBoost ? 'brightness-125' : 'brightness-100'
            }`}
          >
            <svg
              width="68"
              height="138"
              viewBox="0 0 68 138"
              fill="none"
              className="overflow-visible"
            >
              <defs>
                <radialGradient id={`balloonGloss-${idx}`} cx="32%" cy="28%" r="68%">
                  <stop offset="0%" stopColor={gradientStops.spec} />
                  <stop offset="45%" stopColor={gradientStops.mid} />
                  <stop offset="100%" stopColor={gradientStops.edge} />
                </radialGradient>
              </defs>
              {/* Balloon Body */}
              <path
                d="M34 6C18.5 6 8 18.8 8 36C8 52.8 20.5 67.5 34 73C47.5 67.5 60 52.8 60 36C60 18.8 49.5 6 34 6Z"
                fill={`url(#balloonGloss-${idx})`}
                stroke={gradientStops.stroke}
                strokeWidth="1"
              />
              {/* Glossy Specular Highlight */}
              <ellipse
                cx="22"
                cy="24"
                rx="4.5"
                ry="10"
                transform="rotate(-20 22 24)"
                fill="rgba(255, 252, 245, 0.34)"
              />
              <circle cx="26" cy="14" r="2" fill="rgba(255, 255, 255, 0.42)" />
              {/* Knot */}
              <path d="M31 73L37 73L35 77L33 77Z" fill={gradientStops.stroke} />
              {/* Thin Curling String */}
              <path
                d="M34 77C37 88 29 98 34 111C37 120 31 128 34 135"
                stroke={gradientStops.stroke}
                strokeWidth="0.9"
                strokeLinecap="round"
                opacity="0.7"
              />
            </svg>
          </div>
        );
      })}

      {/* Twinkling 4-Point Golden Star Sparkles */}
      {SPARKLES.map((star, idx) => (
        <svg
          key={`sparkle-${idx}`}
          viewBox="0 0 24 24"
          width={star.size}
          height={star.size}
          style={
            {
              left: star.left,
              top: star.top,
              '--twinkle-duration': star.duration,
              '--twinkle-delay': star.delay,
            } as React.CSSProperties
          }
          className={`absolute animate-twinkle transition-all duration-700 ${
            celebrationBoost ? 'text-[#fff0bd] drop-shadow-[0_0_8px_rgba(247,226,160,0.9)]' : 'text-[#f5dc93]'
          }`}
          fill="currentColor"
        >
          <path d="M12 1L14.4 9.6L23 12L14.4 14.4L12 23L9.6 14.4L1 12L9.6 9.6L12 1Z" />
        </svg>
      ))}
    </div>
  );
};

const TopCornerBunting: React.FC<{ side: 'left' | 'right'; boost: boolean }> = ({
  side,
  boost,
}) => {
  const isRight = side === 'right';
  const flagColors = ['#d4af37', '#f5dca8', '#c68b3e', '#ebd089', '#d4af37', '#f7e6bd'];
  const flags = [
    { x: 18, y: 18, angle: -24 },
    { x: 56, y: 31, angle: -22 },
    { x: 96, y: 40, angle: -18 },
    { x: 138, y: 45, angle: -13 },
    { x: 180, y: 44, angle: -7 },
    { x: 222, y: 38, angle: -2 },
  ];

  const bulbs = [
    { x: 37, y: 24, delay: '0s', duration: '2.6s' },
    { x: 76, y: 36, delay: '0.6s', duration: '3.1s' },
    { x: 117, y: 43, delay: '1.2s', duration: '2.4s' },
    { x: 159, y: 45, delay: '0.3s', duration: '2.9s' },
    { x: 201, y: 41, delay: '0.9s', duration: '3.3s' },
    { x: 244, y: 31, delay: '1.5s', duration: '2.7s' },
  ];

  return (
    <svg
      viewBox="0 0 280 96"
      className={`absolute top-0 ${
        isRight ? 'right-0 -scale-x-100' : 'left-0'
      } w-44 sm:w-64 md:w-80 h-auto transition-all duration-700 ${
        boost ? 'opacity-95 brightness-125' : 'opacity-70'
      }`}
      fill="none"
    >
      <defs>
        <radialGradient id={`fairyBulb-${side}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff8dc" stopOpacity="1" />
          <stop offset="45%" stopColor="#f5c95c" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#d4af37" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Delicate draped gold string */}
      <path
        d="M-6 8 Q 130 62 278 14"
        stroke="rgba(235, 204, 128, 0.45)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Triangular Party Bunting Pennants */}
      {flags.map((flag, i) => (
        <polygon
          key={`flag-${i}`}
          points="-11,0 11,0 0,24"
          transform={`translate(${flag.x}, ${flag.y}) rotate(${flag.angle})`}
          fill={flagColors[i % flagColors.length]}
          fillOpacity="0.42"
          stroke="rgba(247, 226, 160, 0.55)"
          strokeWidth="0.75"
        />
      ))}

      {/* Subtle Warm Fairy-Light Bulbs along the string */}
      {bulbs.map((bulb, i) => (
        <g key={`bulb-${i}`}>
          <circle
            cx={bulb.x}
            cy={bulb.y}
            r="9"
            fill={`url(#fairyBulb-${side})`}
            style={
              {
                '--bulb-duration': bulb.duration,
                '--bulb-delay': bulb.delay,
              } as React.CSSProperties
            }
            className="animate-bulb"
          />
          <circle cx={bulb.x} cy={bulb.y} r="2.2" fill="#fff5cc" />
        </g>
      ))}
    </svg>
  );
};
