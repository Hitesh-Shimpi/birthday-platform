import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Sparkles } from 'lucide-react';

interface StageNoteProps {
  recipientName: string;
  senderName?: string;
  personalMessage: string;
  onContinueToSlideshow: () => void;
}

export const StageNote: React.FC<StageNoteProps> = ({
  recipientName,
  senderName,
  personalMessage,
  onContinueToSlideshow,
}) => {
  return (
    <motion.section
      key="stage-3-note"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -18, scale: 0.98 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className="relative min-h-dvh w-full flex flex-col items-center justify-center px-5 py-20 sm:px-8 overflow-hidden"
    >
      <div className="relative z-10 w-full max-w-xl lg:max-w-2xl flex flex-col items-center">
        {/* Soft ambient radial gold glow behind the note card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full bg-radial from-[#d4af37]/16 via-[#d4af37]/5 to-transparent blur-3xl"
        />

        {/* Centered "Birthday Wish" Card */}
        <div className="glass-card relative w-full rounded-3xl px-6 py-9 sm:px-11 sm:py-12 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 sm:inset-4 rounded-2xl border border-[#d4af37]/15"
          />

          <div className="relative z-10">
            <div className="flex items-center justify-center sm:justify-start gap-2.5 mb-4">
              <Sparkles className="w-5 h-5 text-[#f1d37a]" aria-hidden="true" />
              <p className="text-xs sm:text-sm font-medium tracking-[0.2em] uppercase text-[#c9ae74]">
                For {recipientName}
              </p>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#faf3e7] text-center sm:text-left mb-5">
              Written Just For You
            </h1>

            <div
              aria-hidden="true"
              className="w-20 h-px bg-gradient-to-r from-[#d4af37]/75 to-transparent mx-auto sm:mx-0 mb-6"
            />

            <p className="text-base sm:text-lg text-[#e3d8c6] leading-[1.85] whitespace-pre-line text-center sm:text-left">
              {personalMessage}
            </p>

            {senderName && senderName.trim().length > 0 && (
              <div className="mt-8 pt-6 border-t border-[#d4af37]/15 flex flex-col items-center sm:items-start">
                <p className="font-handwriting text-3xl sm:text-4xl text-[#f5d787]">
                  &mdash; {senderName.trim()}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Watch Your Memories Button Below the Card */}
        <div className="mt-7 flex justify-center w-full">
          <button
            type="button"
            onClick={onContinueToSlideshow}
            className="gold-shimmer-btn animate-pulse-glow min-h-[52px] px-8 py-3.5 rounded-2xl text-base font-semibold flex items-center justify-center gap-2 transition-transform duration-200 hover:scale-[1.02] active:scale-[0.97] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5dca8]"
          >
            <span>Watch Your Memories</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </motion.section>
  );
};
