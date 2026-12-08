import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Upload, Music, Image as ImageIcon, RotateCcw, Check } from 'lucide-react';
import type { BirthdayConfig } from '../config/birthdayConfig';

interface CustomAssetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: BirthdayConfig;
  customCakeSongName: string | null;
  customMemoriesSongName: string | null;
  customPhotoNames: Record<number, string>;
  onUploadCakeSong: (file: File) => void;
  onUploadMemoriesSong: (file: File) => void;
  onUploadSinglePhoto: (slideId: number, file: File) => void;
  onUploadBatchPhotos: (files: FileList) => void;
  onUpdateText: (updates: Partial<Pick<BirthdayConfig, 'recipientName' | 'senderName' | 'personalMessage'>>) => void;
  onResetCustomAssets: () => void;
}

export const CustomAssetsModal: React.FC<CustomAssetsModalProps> = ({
  isOpen,
  onClose,
  config,
  customCakeSongName,
  customMemoriesSongName,
  customPhotoNames,
  onUploadCakeSong,
  onUploadMemoriesSong,
  onUploadSinglePhoto,
  onUploadBatchPhotos,
  onUpdateText,
  onResetCustomAssets,
}) => {
  const cakeSongInputRef = useRef<HTMLInputElement | null>(null);
  const memoriesSongInputRef = useRef<HTMLInputElement | null>(null);
  const batchPhotoInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="customize-modal-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          {/* Modal container */}
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="glass-card relative z-10 w-full sm:max-w-2xl max-h-[88dvh] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-7 sm:py-5 border-b border-[#d4af37]/20">
              <div>
                <h2
                  id="customize-modal-title"
                  className="font-serif text-xl sm:text-2xl font-semibold text-[#faf3e7]"
                >
                  Upload Custom Song &amp; Photos
                </h2>
                <p className="text-xs sm:text-sm text-[#b9ab94] mt-0.5">
                  Preview both music tracks, photos, and your personal note right in the browser.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close customization modal"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#d5c7b0] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 space-y-7">
              {/* Dual Audio Track Uploaders */}
              <section className="space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#f1d37a]">
                  <Music className="w-4 h-4" aria-hidden="true" />
                  <span>Background Music Tracks</span>
                </div>

                {/* Track 1: cake-music.mp3 */}
                <div className="p-3.5 rounded-xl bg-black/35 border border-white/10 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#f3e3bd]">
                      Track 1 · Cake &amp; Note Music
                    </span>
                    <span className="text-xs text-[#a99b84] truncate max-w-[230px]">
                      {customCakeSongName ?? 'Default (public/assets/cake-music.mp3)'}
                    </span>
                  </div>
                  <input
                    ref={cakeSongInputRef}
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onUploadCakeSong(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => cakeSongInputRef.current?.click()}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-dashed border-[#d4af37]/40 bg-[#d4af37]/5 hover:bg-[#d4af37]/12 text-xs sm:text-sm font-medium text-[#f3e3bd] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
                    <span>
                      {customCakeSongName ? 'Replace cake-music.mp3' : 'Upload cake-music.mp3 (Stages 1–3)'}
                    </span>
                  </button>
                </div>

                {/* Track 2: memories-music.mp3 */}
                <div className="p-3.5 rounded-xl bg-black/35 border border-white/10 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#f3e3bd]">
                      Track 2 · Memories Slideshow Music
                    </span>
                    <span className="text-xs text-[#a99b84] truncate max-w-[230px]">
                      {customMemoriesSongName ?? 'Default (public/assets/memories-music.mp3)'}
                    </span>
                  </div>
                  <input
                    ref={memoriesSongInputRef}
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onUploadMemoriesSong(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => memoriesSongInputRef.current?.click()}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-dashed border-[#d4af37]/40 bg-[#d4af37]/5 hover:bg-[#d4af37]/12 text-xs sm:text-sm font-medium text-[#f3e3bd] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
                    <span>
                      {customMemoriesSongName
                        ? 'Replace memories-music.mp3'
                        : 'Upload memories-music.mp3 (Stage 4)'}
                    </span>
                  </button>
                </div>
              </section>

              {/* Photos Upload (Batch + Per Slide) */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-[#f1d37a] flex items-center gap-2">
                    <ImageIcon className="w-4 h-4" aria-hidden="true" />
                    <span>Memory Slideshow ({config.slides.length} Photos)</span>
                  </label>
                  <input
                    ref={batchPhotoInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        onUploadBatchPhotos(e.target.files);
                      }
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => batchPhotoInputRef.current?.click()}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#d4af37]/35 bg-[#d4af37]/10 hover:bg-[#d4af37]/20 text-xs font-medium text-[#f3e3bd] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Select up to 8 Photos
                  </button>
                </div>

                {config.slides.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => batchPhotoInputRef.current?.click()}
                    className="w-full min-h-[76px] px-4 py-4 rounded-xl border border-dashed border-[#d4af37]/35 bg-[#d4af37]/5 hover:bg-[#d4af37]/10 text-xs sm:text-sm font-medium text-[#f3e3bd] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
                    <span>Choose 1 to 8 Photos to Preview Slideshow</span>
                  </button>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {config.slides.map((slide, idx) => (
                      <div
                        key={slide.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/35 border border-white/10"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-lg overflow-hidden bg-white/5 border border-[#d4af37]/25 shrink-0 flex items-center justify-center">
                            <img
                              src={slide.src}
                              alt={`Slide ${idx + 1} preview`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#f3e3bd]">
                              Slide {idx + 1}
                            </p>
                            <p className="text-[11px] text-[#a99b84] truncate max-w-[140px]">
                              {customPhotoNames[slide.id] ?? `Photo ${idx + 1}`}
                            </p>
                          </div>
                        </div>
                        <label className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-medium text-[#e9decb] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0">
                          <Upload className="w-3.5 h-3.5 text-[#d4af37]" aria-hidden="true" />
                          <span>Replace</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) onUploadSinglePhoto(slide.id, file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Names & Letter Customization */}
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-[#f1d37a]">
                  Personalize Names &amp; Birthday Note
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="recipient-input" className="block text-xs text-[#b9ab94] mb-1">
                      Recipient Name
                    </label>
                    <input
                      id="recipient-input"
                      type="text"
                      value={config.recipientName}
                      onChange={(e) => onUpdateText({ recipientName: e.target.value })}
                      placeholder="Recipient Name"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#d4af37]/60 focus:outline-none text-sm text-[#f5efe6]"
                    />
                  </div>
                  <div>
                    <label htmlFor="sender-input" className="block text-xs text-[#b9ab94] mb-1">
                      Your Name (Signature)
                    </label>
                    <input
                      id="sender-input"
                      type="text"
                      value={config.senderName}
                      onChange={(e) => onUpdateText({ senderName: e.target.value })}
                      placeholder="Your Name"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#d4af37]/60 focus:outline-none text-sm text-[#f5efe6]"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="message-input" className="block text-xs text-[#b9ab94] mb-1">
                    Personal Birthday Message
                  </label>
                  <textarea
                    id="message-input"
                    rows={3}
                    value={config.personalMessage}
                    onChange={(e) => onUpdateText({ personalMessage: e.target.value })}
                    placeholder="Write your birthday wish..."
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/10 focus:border-[#d4af37]/60 focus:outline-none text-sm text-[#f5efe6] leading-relaxed"
                  />
                </div>
              </section>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-7 border-t border-[#d4af37]/20 bg-black/30">
              <button
                type="button"
                onClick={onResetCustomAssets}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-white/15 hover:bg-white/5 text-xs sm:text-sm font-medium text-[#cfc3b0] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Reset Defaults</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="gold-shimmer-btn min-h-[44px] px-6 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Apply &amp; Close</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
