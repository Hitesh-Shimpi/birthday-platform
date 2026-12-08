import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Image as ImageIcon, Pause, Play, RotateCcw, Upload } from 'lucide-react';
import type { BirthdayConfig } from '../config/birthdayConfig';

interface StageMemoriesProps {
  config: BirthdayConfig;
  isReadOnly?: boolean;
  onReplay: () => void;
  onOpenCustomize: () => void;
}

const SLIDE_DURATION_MS = 7000;

export const StageMemories: React.FC<StageMemoriesProps> = ({
  config,
  isReadOnly = false,
  onReplay,
  onOpenCustomize,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0); // 0 to 1

  const elapsedRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);

  const totalSlides = config.slides.length;
  const safeIndex = totalSlides > 0 ? Math.min(currentIndex, totalSlides - 1) : 0;

  // Reset slide index whenever slides array updates
  useEffect(() => {
    setCurrentIndex(0);
    setPrevIndex(null);
    elapsedRef.current = 0;
    lastFrameRef.current = null;
    setProgress(0);
  }, [config.slides]);

  // Smooth 7-second auto-advance loop synced with Pause/Play state
  useEffect(() => {
    if (!isPlaying || totalSlides === 0) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;

    const tick = (timestamp: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = timestamp;
      }
      const delta = timestamp - lastFrameRef.current;
      lastFrameRef.current = timestamp;

      elapsedRef.current += delta;

      if (elapsedRef.current >= SLIDE_DURATION_MS) {
        if (totalSlides > 1) {
          elapsedRef.current = 0;
          setProgress(0);
          setCurrentIndex((prev) => {
            setPrevIndex(prev);
            return (prev + 1) % totalSlides;
          });
        } else {
          elapsedRef.current = SLIDE_DURATION_MS;
          setProgress(1);
          return;
        }
      } else {
        setProgress(elapsedRef.current / SLIDE_DURATION_MS);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isPlaying, safeIndex, totalSlides]);

  const goToSlide = (nextIdx: number) => {
    if (totalSlides === 0) return;
    const normalized = (nextIdx + totalSlides) % totalSlides;
    if (normalized === safeIndex) return;
    elapsedRef.current = 0;
    lastFrameRef.current = null;
    setProgress(0);
    setPrevIndex(safeIndex);
    setCurrentIndex(normalized);
  };

  return (
    <motion.section
      key="stage-4-slideshow"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className="relative min-h-dvh w-full max-w-2xl mx-auto px-4 pt-16 pb-12 sm:px-8 flex flex-col items-center justify-center"
    >
      {/* Top-left Upload Custom Song & Photos button (hidden in read-only published mode) */}
      {!isReadOnly && (
        <div className="fixed top-4 left-4 sm:top-6 sm:left-6 z-30">
          <button
            type="button"
            onClick={onOpenCustomize}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#15121d]/85 hover:bg-[#221c2e] border border-[#d4af37]/30 hover:border-[#d4af37]/55 backdrop-blur-md text-xs sm:text-sm font-medium text-[#e9d5a1] flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-lg shadow-black/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]"
          >
            <Upload className="w-4 h-4 text-[#d4af37] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Upload Custom Song &amp; Photos</span>
            <span className="sm:hidden">Custom Photos</span>
          </button>
        </div>
      )}

      {/* Centered Section Title */}
      <div className="text-center mb-5 sm:mb-6">
        <p className="text-xs sm:text-sm font-medium tracking-[0.2em] uppercase text-[#c9ae74] mb-1.5">
          Captured Moments
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#faf3e7] text-balance">
          Memories with {config.recipientName}
        </h1>
      </div>

      {/* Clean Photo Slideshow Container (strictly photos.length slides, zero captions or overlays) */}
      <div className="w-full max-w-[440px] flex flex-col items-center">
        <div className="glass-card w-full rounded-3xl p-3 sm:p-4 overflow-hidden">
          <div className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden bg-[#120f0b]">
            {totalSlides === 0 ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                <div className="w-16 h-16 rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 flex items-center justify-center mb-4">
                  <ImageIcon className="w-7 h-7 text-[#e6c87a]" aria-hidden="true" />
                </div>
                <p className="font-serif text-xl text-[#faf3e7] mb-2">
                  No Photos Added Yet
                </p>
                <p className="text-xs sm:text-sm text-[#bfb19b] max-w-[240px] mb-5">
                  {isReadOnly
                    ? 'No photos were included in this celebration.'
                    : 'Upload photos using the button below to view your slideshow.'}
                </p>
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={onOpenCustomize}
                    className="gold-shimmer-btn min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                  >
                    Upload Photos
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Segmented Stories Progress Bars (exact count = slides.length) */}
                <div
                  className="absolute top-3 left-3 right-3 z-20 flex items-center gap-1.5"
                  role="tablist"
                  aria-label="Slideshow progress"
                >
                  {config.slides.map((slide, idx) => {
                    const fillPercent =
                      idx < safeIndex
                        ? 100
                        : idx === safeIndex
                          ? Math.round(progress * 1000) / 10
                          : 0;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => goToSlide(idx)}
                        aria-label={`Go to slide ${idx + 1}`}
                        className="flex-1 py-2 -my-2 cursor-pointer focus-visible:outline-none"
                      >
                        <div className="h-1 w-full rounded-full bg-white/30 overflow-hidden shadow-sm">
                          <div
                            style={{ width: `${fillPercent}%` }}
                            className="h-full bg-gradient-to-r from-[#f7e2a0] to-[#d4af37] rounded-full transition-none"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Zero-Blackout Stacked Slides: clean unobstructed full-bleed photos */}
                {config.slides.map((slide, idx) => {
                  const isActive = idx === safeIndex;
                  const isPrevious = idx === prevIndex;
                  const shouldAnimateZoom = isActive || isPrevious;

                  return (
                    <div
                      key={`${slide.id}-${slide.src}`}
                      aria-hidden={!isActive}
                      className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                        isActive
                          ? 'opacity-100 z-[2]'
                          : isPrevious
                            ? 'opacity-0 z-[1] pointer-events-none'
                            : 'opacity-0 z-0 pointer-events-none'
                      }`}
                    >
                      <img
                        src={slide.src}
                        alt={`Birthday memory ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className={`object-cover w-full h-full ${
                          shouldAnimateZoom ? 'animate-ken-burns' : ''
                        } ${!isPlaying ? 'ken-burns-paused' : ''}`}
                      />
                    </div>
                  );
                })}

                {/* Tap Left / Right Invisible Zones (Instagram Stories Style) */}
                {totalSlides > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => goToSlide(safeIndex - 1)}
                      aria-label="Previous photo"
                      className="absolute inset-y-10 left-0 w-1/3 z-20 cursor-pointer focus-visible:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => goToSlide(safeIndex + 1)}
                      aria-label="Next photo"
                      className="absolute inset-y-10 right-0 w-1/3 z-20 cursor-pointer focus-visible:outline-none"
                    />
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Previous, Pause/Play, Next Controls Below the Frame */}
        {totalSlides > 0 && (
          <div className="mt-4 flex items-center justify-center gap-3 w-full">
            <button
              type="button"
              onClick={() => goToSlide(safeIndex - 1)}
              disabled={totalSlides <= 1}
              className="min-h-[44px] flex-1 px-4 py-2.5 rounded-xl bg-[#18140f]/90 hover:bg-[#241e16] disabled:opacity-45 disabled:cursor-not-allowed border border-[#d4af37]/25 text-sm font-medium text-[#ede2cf] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]"
            >
              <ChevronLeft className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPlaying((prev) => !prev)}
              aria-label={isPlaying ? 'Pause slideshow' : 'Play slideshow'}
              className="min-h-[44px] px-5 py-2.5 rounded-xl gold-shimmer-btn text-sm font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-[0.97] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5dca8]"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>Play</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => goToSlide(safeIndex + 1)}
              disabled={totalSlides <= 1}
              className="min-h-[44px] flex-1 px-4 py-2.5 rounded-xl bg-[#18140f]/90 hover:bg-[#241e16] disabled:opacity-45 disabled:cursor-not-allowed border border-[#d4af37]/25 text-sm font-medium text-[#ede2cf] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Replay Celebration Button Below Controls */}
        <div className="mt-5 w-full flex justify-center">
          <button
            type="button"
            onClick={onReplay}
            className="min-h-[48px] w-full px-7 py-3 rounded-2xl border border-[#d4af37]/35 bg-[#16120d]/85 hover:bg-[#221c14] text-base font-semibold text-[#f3dfb2] flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5dca8]"
          >
            <RotateCcw className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
            <span>↻ Replay Celebration</span>
          </button>
        </div>
      </div>
    </motion.section>
  );
};
