import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Image as ImageIcon,
  Loader2,
  Music,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { createCelebration, uploadMediaFile } from '../lib/supabase';

interface CreatorModeProps {
  onBackToCelebration: () => void;
  onPreviewCreated: (slug: string) => void;
}

interface PhotoDraft {
  id: string;
  file: File;
  previewUrl: string;
}

const MAX_PHOTOS = 8;

function slugifyName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const CreatorMode: React.FC<CreatorModeProps> = ({
  onBackToCelebration,
  onPreviewCreated,
}) => {
  const randomSuffixRef = useRef<number>(Math.floor(100 + Math.random() * 900));

  const [recipientName, setRecipientName] = useState('');
  const [senderName, setSenderName] = useState('');
  const [slug, setSlug] = useState(`celebration-${randomSuffixRef.current}`);
  const [isSlugEdited, setIsSlugEdited] = useState(false);
  const [birthdayNote, setBirthdayNote] = useState('');
  const [photos, setPhotos] = useState<PhotoDraft[]>([]);
  const [cakeSongFile, setCakeSongFile] = useState<File | null>(null);
  const [memoriesSongFile, setMemoriesSongFile] = useState<File | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [progressMessage, setProgressMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [createdSlug, setCreatedSlug] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const cakeSongInputRef = useRef<HTMLInputElement | null>(null);
  const memoriesSongInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  const handleRecipientNameChange = (value: string) => {
    setRecipientName(value);
    if (!isSlugEdited) {
      const base = slugifyName(value) || 'celebration';
      setSlug(`${base}-${randomSuffixRef.current}`);
    }
  };

  const handleSlugChange = (value: string) => {
    setIsSlugEdited(true);
    const cleaned = value
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/-+/g, '-');
    setSlug(cleaned);
  };

  const handleAddPhotos = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMessage(null);

    const remainingSlots = MAX_PHOTOS - photos.length;
    if (remainingSlots <= 0) {
      setErrorMessage(`You can upload up to ${MAX_PHOTOS} photos.`);
      return;
    }

    const picked = Array.from(fileList).slice(0, remainingSlots);
    const nextDrafts: PhotoDraft[] = picked.map((file, idx) => {
      const previewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.push(previewUrl);
      return {
        id: `${Date.now()}-${idx}-${file.name}`,
        file,
        previewUrl,
      };
    });

    setPhotos((prev) => [...prev, ...nextDrafts]);
  };

  const handleRemovePhoto = (id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = recipientName.trim();
    const trimmedSender = senderName.trim();
    const cleanedSlug = slug.replace(/^-+|-+$/g, '').trim();
    const trimmedNote = birthdayNote.trim();

    if (!trimmedName) {
      setErrorMessage('Please enter the recipient’s name.');
      return;
    }
    if (!cleanedSlug) {
      setErrorMessage('Please enter a valid custom URL slug.');
      return;
    }
    if (!trimmedNote) {
      setErrorMessage('Please write a birthday note.');
      return;
    }

    setIsSubmitting(true);
    setProgressMessage('Uploading photos & music...');

    try {
      const uploadedPhotoUrls: string[] = [];
      for (let i = 0; i < photos.length; i += 1) {
        setProgressMessage(`Uploading photos & music... (Photo ${i + 1} of ${photos.length})`);
        const url = await uploadMediaFile(cleanedSlug, photos[i].file);
        uploadedPhotoUrls.push(url);
      }

      let cakeMusicUrl: string | null = null;
      if (cakeSongFile) {
        setProgressMessage('Uploading photos & music... (Cake & Note Song)');
        cakeMusicUrl = await uploadMediaFile(cleanedSlug, cakeSongFile);
      }

      let memoriesMusicUrl: string | null = null;
      if (memoriesSongFile) {
        setProgressMessage('Uploading photos & music... (Memories Song)');
        memoriesMusicUrl = await uploadMediaFile(cleanedSlug, memoriesSongFile);
      }

      setProgressMessage('Saving celebration page...');
      await createCelebration({
        id: cleanedSlug,
        recipient_name: trimmedName,
        sender_name: trimmedSender || null,
        birthday_note: trimmedNote,
        photos: uploadedPhotoUrls,
        cake_music_url: cakeMusicUrl,
        memories_music_url: memoriesMusicUrl,
      });

      setCreatedSlug(cleanedSlug);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Something went wrong while creating the celebration.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
      setProgressMessage('');
    }
  };

  const shareUrl =
    createdSlug && typeof window !== 'undefined'
      ? `${window.location.origin}/?id=${encodeURIComponent(createdSlug)}`
      : '';

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setErrorMessage('Unable to copy automatically — please select and copy the link above.');
    }
  };

  const handleCreateAnother = () => {
    randomSuffixRef.current = Math.floor(100 + Math.random() * 900);
    setRecipientName('');
    setSenderName('');
    setIsSlugEdited(false);
    setSlug(`celebration-${randomSuffixRef.current}`);
    setBirthdayNote('');
    for (const p of photos) {
      URL.revokeObjectURL(p.previewUrl);
    }
    setPhotos([]);
    setCakeSongFile(null);
    setMemoriesSongFile(null);
    setCreatedSlug(null);
    setErrorMessage(null);
    setCopied(false);
  };

  return (
    <motion.section
      key="creator-mode"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="relative min-h-dvh w-full max-w-3xl mx-auto px-4 pt-16 pb-16 sm:px-8 flex flex-col items-center justify-center"
    >
      {/* Top-left Back to Celebration button */}
      <div className="fixed top-4 left-4 sm:top-6 sm:left-6 z-30">
        <button
          type="button"
          onClick={onBackToCelebration}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#15121d]/85 hover:bg-[#221c2e] border border-[#d4af37]/30 hover:border-[#d4af37]/55 backdrop-blur-md text-xs sm:text-sm font-medium text-[#e9d5a1] flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-lg shadow-black/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]"
        >
          <ArrowLeft className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
          <span>Back to Celebration</span>
        </button>
      </div>

      <div className="w-full glass-card rounded-3xl px-5 py-8 sm:px-10 sm:py-10 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-2xl border border-[#d4af37]/15"
        />

        <div className="relative z-10">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="mx-auto mb-4 w-12 h-12 rounded-full border border-[#d4af37]/40 bg-[#d4af37]/10 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-[#f5da88]" aria-hidden="true" />
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#faf3e7] text-balance">
              Create a Birthday Page
            </h1>
            <p className="text-sm sm:text-base text-[#bfb19b] mt-2 max-w-lg mx-auto">
              Craft a personalized dark-and-gold birthday experience with photos, music, and a heartfelt letter.
            </p>
          </div>

          {createdSlug ? (
            /* Shareable Link Success View */
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="space-y-6 text-center py-4"
            >
              <div className="p-5 sm:p-6 rounded-2xl bg-black/40 border border-[#d4af37]/30 space-y-4">
                <p className="text-xs uppercase tracking-[0.18em] text-[#c9ae74] font-medium">
                  Celebration Ready for {recipientName}
                </p>
                <div className="p-3.5 rounded-xl bg-[#0e0b14] border border-white/10 text-sm sm:text-base text-[#f5e4bc] break-all select-all font-medium">
                  {shareUrl}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="min-h-[48px] px-6 py-3 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/12 hover:bg-[#d4af37]/22 text-sm sm:text-base font-semibold text-[#f5e4bc] flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-[#f5da88]" aria-hidden="true" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <span>Copy Link 📋</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onPreviewCreated(createdSlug)}
                    className="gold-shimmer-btn min-h-[48px] px-7 py-3 rounded-xl text-sm sm:text-base font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
                  >
                    <span>Preview Celebration</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCreateAnother}
                className="min-h-[44px] px-5 py-2 text-sm font-medium text-[#c9ae74] hover:text-[#f5e4bc] transition-colors cursor-pointer"
              >
                Create Another Birthday Page
              </button>
            </motion.div>
          ) : (
            /* Creator Form */
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Recipient Name, Sender Name & Custom URL Slug */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="creator-recipient-name"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#d4af37] mb-2"
                    >
                      Recipient Name
                    </label>
                    <input
                      id="creator-recipient-name"
                      type="text"
                      value={recipientName}
                      onChange={(e) => handleRecipientNameChange(e.target.value)}
                      placeholder="Maya"
                      disabled={isSubmitting}
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-black/45 border border-white/15 focus:border-[#d4af37]/70 focus:outline-none text-sm sm:text-base text-[#faf3e7] placeholder:text-[#766c5f]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="creator-sender-name"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#d4af37] mb-2"
                    >
                      Sender Name (Your Name)
                    </label>
                    <input
                      id="creator-sender-name"
                      type="text"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="e.g., Alex"
                      disabled={isSubmitting}
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-black/45 border border-white/15 focus:border-[#d4af37]/70 focus:outline-none text-sm sm:text-base text-[#faf3e7] placeholder:text-[#766c5f]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="creator-slug"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#d4af37] mb-2"
                  >
                    Custom URL Slug
                  </label>
                  <div className="flex items-center rounded-xl bg-black/45 border border-white/15 focus-within:border-[#d4af37]/70 overflow-hidden">
                    <span className="pl-3.5 pr-1 text-xs text-[#8f8474] select-none shrink-0">
                      ?id=
                    </span>
                    <input
                      id="creator-slug"
                      type="text"
                      value={slug}
                      onChange={(e) => handleSlugChange(e.target.value)}
                      placeholder="maya-482"
                      disabled={isSubmitting}
                      className="w-full min-h-[46px] pr-4 py-2.5 bg-transparent focus:outline-none text-sm sm:text-base text-[#faf3e7] placeholder:text-[#766c5f]"
                    />
                  </div>
                </div>
              </div>

              {/* Birthday Note */}
              <div>
                <label
                  htmlFor="creator-birthday-note"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#d4af37] mb-2"
                >
                  Birthday Note
                </label>
                <textarea
                  id="creator-birthday-note"
                  rows={4}
                  value={birthdayNote}
                  onChange={(e) => setBirthdayNote(e.target.value)}
                  placeholder="Write your heartfelt birthday message for Stage 3..."
                  disabled={isSubmitting}
                  className="w-full px-4 py-3 rounded-xl bg-black/45 border border-white/15 focus:border-[#d4af37]/70 focus:outline-none text-sm sm:text-base text-[#faf3e7] placeholder:text-[#766c5f] leading-relaxed"
                />
              </div>

              {/* Photos Uploader (up to 8 photos with thumbnail previews) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#d4af37] flex items-center gap-2">
                    <ImageIcon className="w-4 h-4" aria-hidden="true" />
                    <span>Photos ({photos.length} / {MAX_PHOTOS})</span>
                  </label>
                  {photos.length > 0 && photos.length < MAX_PHOTOS && (
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      disabled={isSubmitting}
                      className="text-xs font-medium text-[#e9d5a1] hover:text-white underline underline-offset-4 cursor-pointer"
                    >
                      Add More Photos
                    </button>
                  )}
                </div>

                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={isSubmitting}
                  className="hidden"
                  onChange={(e) => {
                    handleAddPhotos(e.target.files);
                    e.target.value = '';
                  }}
                />

                {photos.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    disabled={isSubmitting}
                    className="w-full min-h-[96px] px-4 py-5 rounded-2xl border border-dashed border-[#d4af37]/40 bg-[#d4af37]/5 hover:bg-[#d4af37]/10 text-sm font-medium text-[#f3e3bd] flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Upload className="w-5 h-5 text-[#d4af37]" aria-hidden="true" />
                    <span>Select up to {MAX_PHOTOS} Memory Photos</span>
                  </button>
                ) : (
                  <div className="grid grid-cols-4 sm:grid-cols-4 gap-2.5">
                    {photos.map((photo, index) => (
                      <div
                        key={photo.id}
                        className="relative aspect-square rounded-xl overflow-hidden border border-[#d4af37]/30 bg-black/50 group"
                      >
                        <img
                          src={photo.previewUrl}
                          alt={`Selected memory ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(photo.id)}
                          disabled={isSubmitting}
                          aria-label={`Remove photo ${index + 1}`}
                          className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/75 hover:bg-black text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    {photos.length < MAX_PHOTOS && (
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        disabled={isSubmitting}
                        aria-label="Add more photos"
                        className="aspect-square rounded-xl border border-dashed border-[#d4af37]/35 bg-[#d4af37]/5 hover:bg-[#d4af37]/12 flex flex-col items-center justify-center gap-1 text-xs text-[#e9d5a1] transition-colors cursor-pointer"
                      >
                        <Upload className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
                        <span>Add</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Track 1 & Track 2 Audio Uploaders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Track 1: Cake & Note Song */}
                <div className="p-4 rounded-2xl bg-black/35 border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#d4af37] flex items-center gap-1.5">
                      <Music className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Cake &amp; Note Song</span>
                    </span>
                    {cakeSongFile && (
                      <button
                        type="button"
                        onClick={() => setCakeSongFile(null)}
                        disabled={isSubmitting}
                        aria-label="Remove Cake & Note song"
                        className="text-[#a99b84] hover:text-white p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <input
                    ref={cakeSongInputRef}
                    type="file"
                    accept="audio/*"
                    disabled={isSubmitting}
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setCakeSongFile(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => cakeSongInputRef.current?.click()}
                    disabled={isSubmitting}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-dashed border-[#d4af37]/35 bg-[#d4af37]/5 hover:bg-[#d4af37]/12 text-xs font-medium text-[#f3e3bd] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#d4af37] shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {cakeSongFile ? cakeSongFile.name : 'Choose Track 1 (Optional)'}
                    </span>
                  </button>
                </div>

                {/* Track 2: Memories Slideshow Song */}
                <div className="p-4 rounded-2xl bg-black/35 border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#d4af37] flex items-center gap-1.5">
                      <Music className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Memories Song</span>
                    </span>
                    {memoriesSongFile && (
                      <button
                        type="button"
                        onClick={() => setMemoriesSongFile(null)}
                        disabled={isSubmitting}
                        aria-label="Remove Memories song"
                        className="text-[#a99b84] hover:text-white p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <input
                    ref={memoriesSongInputRef}
                    type="file"
                    accept="audio/*"
                    disabled={isSubmitting}
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setMemoriesSongFile(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => memoriesSongInputRef.current?.click()}
                    disabled={isSubmitting}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-dashed border-[#d4af37]/35 bg-[#d4af37]/5 hover:bg-[#d4af37]/12 text-xs font-medium text-[#f3e3bd] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#d4af37] shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {memoriesSongFile ? memoriesSongFile.name : 'Choose Track 2 (Optional)'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Inline Error Banner */}
              {errorMessage && (
                <div
                  role="alert"
                  className="px-4 py-3 rounded-xl bg-red-950/60 border border-red-400/40 text-sm text-red-200"
                >
                  {errorMessage}
                </div>
              )}

              {/* Submit Button & Upload Progress */}
              <div className="pt-2 space-y-3">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="gold-shimmer-btn w-full min-h-[52px] px-8 py-3.5 rounded-2xl text-base font-semibold flex items-center justify-center gap-2.5 transition-all active:scale-[0.99] disabled:opacity-75 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                      <span>{progressMessage || 'Uploading photos & music...'}</span>
                    </>
                  ) : (
                    <span>Generate Shareable Link ✨</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </motion.section>
  );
};
