import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Upload,
  Music,
  Image as ImageIcon,
  RotateCcw,
  Check,
  Loader2,
  Sparkles,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import type { BirthdayConfig } from '../config/birthdayConfig';
import { createCelebration, uploadMediaFile } from '../lib/supabase';

interface CustomAssetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: BirthdayConfig;
  customCakeSongName: string | null;
  customMemoriesSongName: string | null;
  customPhotoNames: Record<number, string>;
  customCakeSongFile: File | null;
  customMemoriesSongFile: File | null;
  customPhotoFiles: Record<number, File>;
  onUploadCakeSong: (file: File) => void;
  onUploadMemoriesSong: (file: File) => void;
  onUploadBatchPhotos: (files: FileList) => void;
  onRemovePhoto: (slideId: number) => void;
  onUpdateText: (
    updates: Partial<Pick<BirthdayConfig, 'recipientName' | 'senderName' | 'personalMessage'>>
  ) => void;
  onResetCustomAssets: () => void;
  onPublishedCelebration: (slug: string) => void;
}

const MAX_PHOTOS = 8;

function slugifyName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const CustomAssetsModal: React.FC<CustomAssetsModalProps> = ({
  isOpen,
  onClose,
  config,
  customCakeSongName,
  customMemoriesSongName,
  customPhotoNames,
  customCakeSongFile,
  customMemoriesSongFile,
  customPhotoFiles,
  onUploadCakeSong,
  onUploadMemoriesSong,
  onUploadBatchPhotos,
  onRemovePhoto,
  onUpdateText,
  onResetCustomAssets,
  onPublishedCelebration,
}) => {
  const cakeSongInputRef = useRef<HTMLInputElement | null>(null);
  const memoriesSongInputRef = useRef<HTMLInputElement | null>(null);
  const photoUploadInputRef = useRef<HTMLInputElement | null>(null);
  const randomSuffixRef = useRef<number>(Math.floor(100 + Math.random() * 900));

  const [slug, setSlug] = useState(`celebration-${randomSuffixRef.current}`);
  const [isSlugEdited, setIsSlugEdited] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishProgress, setPublishProgress] = useState('');
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishedSlug, setPublishedSlug] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Sync auto-generated slug when recipientName updates unless manually edited
  useEffect(() => {
    if (!isSlugEdited) {
      const base = slugifyName(config.recipientName) || 'celebration';
      setSlug(`${base}-${randomSuffixRef.current}`);
    }
  }, [config.recipientName, isSlugEdited]);

  const handleSlugChange = (value: string) => {
    setIsSlugEdited(true);
    const cleaned = value
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/-+/g, '-');
    setSlug(cleaned);
  };

  const handlePublishCelebration = async () => {
    setPublishError(null);

    const trimmedRecipient = config.recipientName.trim();
    const trimmedSender = config.senderName.trim();
    const trimmedMessage = config.personalMessage.trim();
    const cleanedSlug = slug.replace(/^-+|-+$/g, '').trim();

    if (!trimmedRecipient) {
      setPublishError('Please enter the recipient’s name before publishing.');
      return;
    }
    if (!cleanedSlug) {
      setPublishError('Please enter a valid custom URL slug.');
      return;
    }
    if (!trimmedMessage) {
      setPublishError('Please enter a personal birthday message.');
      return;
    }

    setIsPublishing(true);
    setPublishProgress('Preparing celebration assets...');

    try {
      const uploadedPhotoUrls: string[] = [];
      for (let i = 0; i < config.slides.length; i += 1) {
        const slide = config.slides[i];
        const file = customPhotoFiles[slide.id];
        if (file) {
          setPublishProgress(`Uploading photo ${i + 1} of ${config.slides.length}...`);
          const url = await uploadMediaFile(cleanedSlug, file);
          uploadedPhotoUrls.push(url);
        } else if (slide.src && !slide.src.startsWith('blob:')) {
          uploadedPhotoUrls.push(slide.src);
        }
      }

      let cakeMusicUrl: string | null = null;
      if (customCakeSongFile) {
        setPublishProgress('Uploading Cake & Note song...');
        cakeMusicUrl = await uploadMediaFile(cleanedSlug, customCakeSongFile);
      } else if (config.cakeMusicSrc && !config.cakeMusicSrc.startsWith('blob:')) {
        cakeMusicUrl = config.cakeMusicSrc;
      }

      let memoriesMusicUrl: string | null = null;
      if (customMemoriesSongFile) {
        setPublishProgress('Uploading Memories slideshow song...');
        memoriesMusicUrl = await uploadMediaFile(cleanedSlug, customMemoriesSongFile);
      } else if (config.memoriesMusicSrc && !config.memoriesMusicSrc.startsWith('blob:')) {
        memoriesMusicUrl = config.memoriesMusicSrc;
      }

      setPublishProgress('Publishing celebration page...');
      await createCelebration({
        id: cleanedSlug,
        recipient_name: trimmedRecipient,
        sender_name: trimmedSender || null,
        birthday_note: trimmedMessage,
        photos: uploadedPhotoUrls,
        cake_music_url: cakeMusicUrl,
        memories_music_url: memoriesMusicUrl,
      });

      setPublishedSlug(cleanedSlug);
    } catch (err) {
      setPublishError(
        err instanceof Error ? err.message : 'Unable to publish celebration. Please try again.'
      );
    } finally {
      setIsPublishing(false);
      setPublishProgress('');
    }
  };

  const shareUrl =
    publishedSlug && typeof window !== 'undefined'
      ? `${window.location.origin}/?id=${encodeURIComponent(publishedSlug)}`
      : '';

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setPublishError('Unable to copy automatically — please select and copy the link above.');
    }
  };

  const handleReset = () => {
    randomSuffixRef.current = Math.floor(100 + Math.random() * 900);
    setIsSlugEdited(false);
    setPublishedSlug(null);
    setPublishError(null);
    setCopied(false);
    onResetCustomAssets();
  };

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
            onClick={isPublishing ? undefined : onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          {/* Modal container */}
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="glass-card relative z-10 w-full sm:max-w-2xl max-h-[90dvh] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden"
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
                  Customize your music, photos, and birthday note, then preview or publish a shareable link.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={isPublishing}
                aria-label="Close customization modal"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#d5c7b0] hover:text-white hover:bg-white/5 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 space-y-6">
              {publishedSlug ? (
                /* Published Share Link Success View */
                <div className="py-4 space-y-5 text-center">
                  <div className="p-5 sm:p-6 rounded-2xl bg-black/40 border border-[#d4af37]/30 space-y-4">
                    <div className="mx-auto w-11 h-11 rounded-full border border-[#d4af37]/40 bg-[#d4af37]/10 flex items-center justify-center">
                      <Sparkles className="w-5 h-5 text-[#f5da88]" aria-hidden="true" />
                    </div>
                    <p className="text-xs uppercase tracking-[0.18em] text-[#c9ae74] font-medium">
                      Published Celebration Ready for {config.recipientName}
                    </p>
                    <div className="p-3.5 rounded-xl bg-[#0e0b14] border border-white/10 text-sm text-[#f5e4bc] break-all select-all font-medium">
                      {shareUrl}
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={handleCopyLink}
                        className="min-h-[46px] px-6 py-2.5 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/12 hover:bg-[#d4af37]/22 text-sm font-semibold text-[#f5e4bc] flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {copied ? (
                          <>
                            <Check className="w-4 h-4 text-[#f5da88]" aria-hidden="true" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <span>Copy Share Link</span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onPublishedCelebration(publishedSlug)}
                        className="gold-shimmer-btn min-h-[46px] px-6 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
                      >
                        <span>Open Published Celebration</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPublishedSlug(null)}
                    className="min-h-[44px] px-4 py-2 text-xs sm:text-sm font-medium text-[#c9ae74] hover:text-[#f5e4bc] transition-colors cursor-pointer"
                  >
                    Back to Editor
                  </button>
                </div>
              ) : (
                <>
                  {/* Names, Slug & Letter Customization */}
                  <section className="space-y-3.5">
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
                          disabled={isPublishing}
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
                          disabled={isPublishing}
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#d4af37]/60 focus:outline-none text-sm text-[#f5efe6]"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="modal-slug-input" className="block text-xs text-[#b9ab94] mb-1">
                        Custom Share URL Slug
                      </label>
                      <div className="flex items-center rounded-xl bg-black/40 border border-white/10 focus-within:border-[#d4af37]/60 overflow-hidden">
                        <span className="pl-3 pr-1 text-xs text-[#8f8474] select-none shrink-0">
                          ?id=
                        </span>
                        <input
                          id="modal-slug-input"
                          type="text"
                          value={slug}
                          onChange={(e) => handleSlugChange(e.target.value)}
                          placeholder="maya-482"
                          disabled={isPublishing}
                          className="w-full min-h-[42px] pr-3 py-2 bg-transparent focus:outline-none text-sm text-[#f5efe6]"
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
                        disabled={isPublishing}
                        className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/10 focus:border-[#d4af37]/60 focus:outline-none text-sm text-[#f5efe6] leading-relaxed"
                      />
                    </div>
                  </section>

                  {/* Unified Photo Uploader (ONLY ONE Upload button + preview list) */}
                  <section className="space-y-3">
                    <label className="text-sm font-semibold text-[#f1d37a] flex items-center gap-2">
                      <ImageIcon className="w-4 h-4" aria-hidden="true" />
                      <span>
                        Memory Slideshow ({config.slides.length} / {MAX_PHOTOS} Photos)
                      </span>
                    </label>

                    <input
                      ref={photoUploadInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={isPublishing}
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          onUploadBatchPhotos(e.target.files);
                        }
                        e.target.value = '';
                      }}
                    />

                    {config.slides.length < MAX_PHOTOS && (
                      <button
                        type="button"
                        onClick={() => photoUploadInputRef.current?.click()}
                        disabled={isPublishing}
                        className="w-full min-h-[68px] px-4 py-3.5 rounded-xl border border-dashed border-[#d4af37]/40 bg-[#d4af37]/5 hover:bg-[#d4af37]/12 text-xs sm:text-sm font-medium text-[#f3e3bd] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Upload className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
                        <span>
                          {config.slides.length === 0
                            ? `Upload Memory Photos (Up to ${MAX_PHOTOS})`
                            : `Upload More Photos (${config.slides.length}/${MAX_PHOTOS})`}
                        </span>
                      </button>
                    )}

                    {config.slides.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {config.slides.map((slide, idx) => (
                          <div
                            key={slide.id}
                            className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-black/35 border border-white/10"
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
                                  Photo {idx + 1}
                                </p>
                                <p className="text-[11px] text-[#a99b84] truncate max-w-[160px]">
                                  {customPhotoNames[slide.id] ?? `Photo ${idx + 1}`}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemovePhoto(slide.id)}
                              disabled={isPublishing}
                              aria-label={`Remove photo ${idx + 1}`}
                              className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-white/10 text-[#b9ab94] hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Dual Audio Track Uploaders */}
                  <section className="space-y-3.5">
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
                          {customCakeSongName ?? 'Optional custom audio'}
                        </span>
                      </div>
                      <input
                        ref={cakeSongInputRef}
                        type="file"
                        accept="audio/*"
                        disabled={isPublishing}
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
                        disabled={isPublishing}
                        className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-dashed border-[#d4af37]/40 bg-[#d4af37]/5 hover:bg-[#d4af37]/12 text-xs sm:text-sm font-medium text-[#f3e3bd] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Upload className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
                        <span>
                          {customCakeSongName ? 'Replace Track 1 Song' : 'Upload Track 1 Song (Stages 0–3)'}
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
                          {customMemoriesSongName ?? 'Optional custom audio'}
                        </span>
                      </div>
                      <input
                        ref={memoriesSongInputRef}
                        type="file"
                        accept="audio/*"
                        disabled={isPublishing}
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
                        disabled={isPublishing}
                        className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-dashed border-[#d4af37]/40 bg-[#d4af37]/5 hover:bg-[#d4af37]/12 text-xs sm:text-sm font-medium text-[#f3e3bd] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Upload className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
                        <span>
                          {customMemoriesSongName
                            ? 'Replace Track 2 Song'
                            : 'Upload Track 2 Song (Stage 4)'}
                        </span>
                      </button>
                    </div>
                  </section>

                  {publishError && (
                    <div
                      role="alert"
                      className="px-4 py-3 rounded-xl bg-red-950/60 border border-red-400/40 text-sm text-red-200"
                    >
                      {publishError}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            {!publishedSlug && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 py-4 sm:px-7 border-t border-[#d4af37]/20 bg-black/30">
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={isPublishing}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-white/15 hover:bg-white/5 disabled:opacity-50 text-xs sm:text-sm font-medium text-[#cfc3b0] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Reset</span>
                </button>

                <div className="flex items-center gap-2.5 ml-auto">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isPublishing}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/10 hover:bg-[#d4af37]/20 disabled:opacity-50 text-xs sm:text-sm font-medium text-[#f3dfb2] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Preview</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePublishCelebration}
                    disabled={isPublishing}
                    className="gold-shimmer-btn min-h-[44px] px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all disabled:opacity-75 cursor-pointer whitespace-nowrap"
                  >
                    {isPublishing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>{publishProgress || 'Publishing...'}</span>
                      </>
                    ) : (
                      <span>Publish &amp; Get Link ✨</span>
                    )}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
