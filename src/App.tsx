import { useState, useRef, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { DEFAULT_BIRTHDAY_CONFIG, type BirthdayConfig } from './config/birthdayConfig';
import { fetchCelebrationById } from './lib/supabase';
import { SynthMelodyFallback } from './utils/audioPlayer';
import { FestiveBackdrop } from './components/FestiveBackdrop';
import { StageWelcome } from './components/StageWelcome';
import { StageCake } from './components/StageCake';
import { StageNote } from './components/StageNote';
import { StageMemories } from './components/StageMemories';
import { CustomAssetsModal } from './components/CustomAssetsModal';
import { CreatorMode } from './components/CreatorMode';

type Stage = 0 | 1 | 2 | 3 | 4;
type AppMode = 'celebrate' | 'create';

function parseUrlParams(): { mode: AppMode; slug: string | null } {
  if (typeof window === 'undefined') {
    return { mode: 'celebrate', slug: null };
  }
  const params = new URLSearchParams(window.location.search);
  const hasId = params.has('id');
  const createFlag = params.get('create') === 'true';
  const idSlug = params.get('id')?.trim() || null;

  if (createFlag && !hasId) {
    return { mode: 'create', slug: null };
  }
  return { mode: 'celebrate', slug: idSlug };
}

export default function App() {
  const initialParams = parseUrlParams();

  const [mode, setMode] = useState<AppMode>(initialParams.mode);
  const [activeSlug, setActiveSlug] = useState<string | null>(initialParams.slug);
  const [isLoadingCelebration, setIsLoadingCelebration] = useState<boolean>(
    initialParams.mode === 'celebrate' && Boolean(initialParams.slug)
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isNotFound, setIsNotFound] = useState(false);

  const [stage, setStage] = useState<Stage>(0);
  const [config, setConfig] = useState<BirthdayConfig>(DEFAULT_BIRTHDAY_CONFIG);
  const [isMuted, setIsMuted] = useState(false);
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [customCakeSongName, setCustomCakeSongName] = useState<string | null>(null);
  const [customMemoriesSongName, setCustomMemoriesSongName] = useState<string | null>(null);
  const [customPhotoNames, setCustomPhotoNames] = useState<Record<number, string>>({});
  const [customCakeSongFile, setCustomCakeSongFile] = useState<File | null>(null);
  const [customMemoriesSongFile, setCustomMemoriesSongFile] = useState<File | null>(null);
  const [customPhotoFiles, setCustomPhotoFiles] = useState<Record<number, File>>({});
  const [celebrationRunId, setCelebrationRunId] = useState(0);
  const [isBoxRevealBoosting, setIsBoxRevealBoosting] = useState(false);
  const [isCakeCutBoosting, setIsCakeCutBoosting] = useState(false);

  // Persistent Audio instances across stages
  const track1Ref = useRef<HTMLAudioElement | null>(null);
  const track2Ref = useRef<HTMLAudioElement | null>(null);
  const synthFallbackRef = useRef<SynthMelodyFallback | null>(null);
  const createdObjectUrlsRef = useRef<string[]>([]);
  const preloadedImagesRef = useRef<HTMLImageElement[]>([]);
  const boxBoostTimerRef = useRef<number | null>(null);
  const nextSlideIdRef = useRef<number>(1);

  if (!synthFallbackRef.current) {
    synthFallbackRef.current = new SynthMelodyFallback();
  }

  const stopAllAudio = useCallback(() => {
    synthFallbackRef.current?.stop();

    const track1 = track1Ref.current;
    if (track1) {
      track1.pause();
      if (track1.readyState >= 1) {
        track1.currentTime = 0;
      }
      track1.volume = 1;
    }

    const track2 = track2Ref.current;
    if (track2) {
      track2.pause();
      if (track2.readyState >= 1) {
        track2.currentTime = 0;
      }
      track2.volume = 1;
    }
  }, []);

  useEffect(() => {
    const urls = createdObjectUrlsRef.current;
    return () => {
      if (boxBoostTimerRef.current !== null) {
        window.clearTimeout(boxBoostTimerRef.current);
      }
      stopAllAudio();
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
    };
  }, [stopAllAudio]);

  // Preload all celebration photos whenever slides update (Stages 1–3)
  useEffect(() => {
    const preloaded: HTMLImageElement[] = [];
    for (const slide of config.slides) {
      if (slide.src) {
        const img = new Image();
        img.referrerPolicy = 'no-referrer';
        img.src = slide.src;
        preloaded.push(img);
      }
    }
    preloadedImagesRef.current = preloaded;
  }, [config.slides]);

  // Sync browser back/forward navigation with URL query params
  useEffect(() => {
    const handlePopState = () => {
      const next = parseUrlParams();
      stopAllAudio();
      setIsBoxRevealBoosting(false);
      setIsCakeCutBoosting(false);
      setStage(0);
      setMode(next.mode);
      setActiveSlug(next.slug);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [stopAllAudio]);

  // Fetch celebration data from Supabase whenever in celebrate mode with ?id=<slug>
  useEffect(() => {
    if (mode !== 'celebrate') return;

    if (!activeSlug) {
      setIsLoadingCelebration(false);
      setLoadError(null);
      setIsNotFound(false);
      setConfig(DEFAULT_BIRTHDAY_CONFIG);
      return;
    }

    let isCancelled = false;
    setIsLoadingCelebration(true);
    setLoadError(null);
    setIsNotFound(false);

    fetchCelebrationById(activeSlug)
      .then((record) => {
        if (isCancelled) return;
        if (!record) {
          setIsNotFound(true);
          setIsLoadingCelebration(false);
          return;
        }

        // Preload every photo URL in celebrationData.photos immediately
        const preloaded: HTMLImageElement[] = [];
        for (const photoUrl of record.photos) {
          if (photoUrl) {
            const img = new Image();
            img.referrerPolicy = 'no-referrer';
            img.src = photoUrl;
            preloaded.push(img);
          }
        }
        preloadedImagesRef.current = preloaded;

        // Build slideshow array strictly from celebrationData.photos (no hardcoded 5-slide fallback)
        const nextSlides = record.photos.map((url, index) => ({
          id: index + 1,
          src: url,
        }));

        // Pre-initialize Audio instances if URLs exist so buffering starts right away
        if (record.cake_music_url) {
          track1Ref.current?.pause();
          const preTrack1 = new Audio(record.cake_music_url);
          preTrack1.loop = true;
          preTrack1.preload = 'auto';
          track1Ref.current = preTrack1;
        } else {
          track1Ref.current?.pause();
          track1Ref.current = null;
        }

        if (record.memories_music_url) {
          track2Ref.current?.pause();
          const preTrack2 = new Audio(record.memories_music_url);
          preTrack2.loop = true;
          preTrack2.preload = 'auto';
          track2Ref.current = preTrack2;
        } else {
          track2Ref.current?.pause();
          track2Ref.current = null;
        }

        setConfig({
          recipientName: record.recipient_name || 'Friend',
          senderName: record.sender_name ?? '',
          personalMessage: record.birthday_note || DEFAULT_BIRTHDAY_CONFIG.personalMessage,
          cakeMusicSrc: record.cake_music_url,
          memoriesMusicSrc: record.memories_music_url,
          slides: nextSlides,
        });

        setIsLoadingCelebration(false);
      })
      .catch((err) => {
        if (isCancelled) return;
        setLoadError(
          err instanceof Error ? err.message : 'Unable to load this birthday celebration.'
        );
        setIsLoadingCelebration(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [mode, activeSlug]);

  const navigateUrl = useCallback((nextSearch: string) => {
    if (typeof window === 'undefined') return;
    const nextUrl = `${window.location.pathname}${nextSearch}`;
    window.history.pushState({}, '', nextUrl);
  }, []);

  const handleBackToCelebration = useCallback(() => {
    setMode('celebrate');
    setStage(0);
    setCelebrationRunId((id) => id + 1);
    if (activeSlug) {
      navigateUrl(`?id=${encodeURIComponent(activeSlug)}`);
    } else {
      navigateUrl('');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeSlug, navigateUrl]);

  const handlePreviewCreatedCelebration = useCallback(
    (createdSlug: string) => {
      stopAllAudio();
      setIsMuted(false);
      setIsBoxRevealBoosting(false);
      setIsCakeCutBoosting(false);
      setStage(0);
      setCelebrationRunId((id) => id + 1);
      setActiveSlug(createdSlug);
      setMode('celebrate');
      navigateUrl(`?id=${encodeURIComponent(createdSlug)}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [navigateUrl, stopAllAudio]
  );

  const handleOpenDemoCelebration = useCallback(() => {
    stopAllAudio();
    setIsMuted(false);
    setIsBoxRevealBoosting(false);
    setIsCakeCutBoosting(false);
    setStage(0);
    setCelebrationRunId((id) => id + 1);
    setActiveSlug(null);
    setMode('celebrate');
    navigateUrl('');
  }, [navigateUrl, stopAllAudio]);

  // Inside Gift Box click event (Stage 0 -> Stage 1): start Track 1 synchronously
  const handleOpenGiftBox = useCallback(() => {
    synthFallbackRef.current?.stop();
    setIsMuted(false);
    setIsCakeCutBoosting(false);
    setIsBoxRevealBoosting(true);

    if (boxBoostTimerRef.current !== null) {
      window.clearTimeout(boxBoostTimerRef.current);
    }
    boxBoostTimerRef.current = window.setTimeout(() => {
      setIsBoxRevealBoosting(false);
    }, 1500);

    const cakeUrl = config.cakeMusicSrc;
    if (cakeUrl) {
      if (!track1Ref.current || track1Ref.current.src !== cakeUrl) {
        track1Ref.current?.pause();
        track1Ref.current = new Audio(cakeUrl);
      }
      track1Ref.current.loop = true;
      track1Ref.current.muted = false;
      track1Ref.current.volume = 1;
      if (track1Ref.current.readyState >= 1) {
        track1Ref.current.currentTime = 0;
      }
      track1Ref.current.play().catch((err) => {
        console.error('Audio play failed:', err);
        synthFallbackRef.current?.start('cake', false);
      });
    } else {
      synthFallbackRef.current?.start('cake', false);
    }
  }, [config.cakeMusicSrc]);

  const handleRevealWelcome = useCallback(() => {
    setStage(1);
  }, []);

  // Stage 1 -> Stage 2 (Cake): Keep Track 1 playing uninterrupted
  const handleStartCelebration = useCallback(() => {
    setIsCakeCutBoosting(false);
    const cakeUrl = config.cakeMusicSrc;

    if (cakeUrl) {
      if (!track1Ref.current || track1Ref.current.src !== cakeUrl) {
        synthFallbackRef.current?.stop();
        track1Ref.current?.pause();
        track1Ref.current = new Audio(cakeUrl);
        track1Ref.current.loop = true;
        track1Ref.current.muted = isMuted;
        track1Ref.current.volume = 1;
        track1Ref.current.play().catch((err) => {
          console.error('Audio play failed:', err);
          synthFallbackRef.current?.start('cake', isMuted);
        });
      } else if (track1Ref.current.paused) {
        synthFallbackRef.current?.stop();
        track1Ref.current.loop = true;
        track1Ref.current.muted = isMuted;
        track1Ref.current.volume = 1;
        track1Ref.current.play().catch((err) => {
          console.error('Audio play failed:', err);
          synthFallbackRef.current?.start('cake', isMuted);
        });
      }
    }

    setStage(2);
  }, [config.cakeMusicSrc, isMuted]);

  const handleCakeCutStart = useCallback(() => {
    setIsCakeCutBoosting(true);
  }, []);

  const handleAutoAdvanceToNote = useCallback(() => {
    setIsCakeCutBoosting(false);
    setStage(3);
  }, []);

  // Pause Track 1 and start new Audio(memories_music_url) when clicking "Watch Your Memories ->"
  const handleEnterMemories = useCallback(() => {
    setIsBoxRevealBoosting(false);
    setIsCakeCutBoosting(false);
    synthFallbackRef.current?.stop();

    if (track1Ref.current) {
      track1Ref.current.pause();
      if (track1Ref.current.readyState >= 1) {
        track1Ref.current.currentTime = 0;
      }
    }

    const memoriesUrl = config.memoriesMusicSrc;
    if (memoriesUrl) {
      if (!track2Ref.current || track2Ref.current.src !== memoriesUrl) {
        track2Ref.current?.pause();
        track2Ref.current = new Audio(memoriesUrl);
      }
      const memAudio = track2Ref.current;
      memAudio.loop = true;
      memAudio.muted = isMuted;
      memAudio.volume = 1;
      if (memAudio.readyState >= 1) {
        memAudio.currentTime = 0;
      }
      memAudio.play().catch((err) => {
        console.error('Audio play failed:', err);
        synthFallbackRef.current?.start('memories', isMuted);
      });
    } else {
      synthFallbackRef.current?.start('memories', isMuted);
    }

    setStage(4);
  }, [config.memoriesMusicSrc, isMuted]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (track1Ref.current) track1Ref.current.muted = next;
      if (track2Ref.current) track2Ref.current.muted = next;
      synthFallbackRef.current?.setMuted(next);
      return next;
    });
  }, []);

  // Pause Track 2 & Track 1, reset all stages to Stage 0 (Gift Box Cover)
  const handleReplay = useCallback(() => {
    stopAllAudio();
    setIsMuted(false);
    setIsBoxRevealBoosting(false);
    setIsCakeCutBoosting(false);
    if (track1Ref.current) track1Ref.current.muted = false;
    if (track2Ref.current) track2Ref.current.muted = false;
    synthFallbackRef.current?.setMuted(false);
    setCelebrationRunId((id) => id + 1);
    setStage(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [stopAllAudio]);

  const handleUploadCakeSong = useCallback((file: File) => {
    const objectUrl = URL.createObjectURL(file);
    createdObjectUrlsRef.current.push(objectUrl);
    setCustomCakeSongName(file.name);
    setCustomCakeSongFile(file);
    track1Ref.current?.pause();
    track1Ref.current = new Audio(objectUrl);
    track1Ref.current.loop = true;
    setConfig((prev) => ({ ...prev, cakeMusicSrc: objectUrl }));
  }, []);

  const handleUploadMemoriesSong = useCallback((file: File) => {
    const objectUrl = URL.createObjectURL(file);
    createdObjectUrlsRef.current.push(objectUrl);
    setCustomMemoriesSongName(file.name);
    setCustomMemoriesSongFile(file);
    track2Ref.current?.pause();
    track2Ref.current = new Audio(objectUrl);
    track2Ref.current.loop = true;
    setConfig((prev) => ({ ...prev, memoriesMusicSrc: objectUrl }));
  }, []);

  const handleUploadBatchPhotos = useCallback(
    (files: FileList) => {
      const remaining = Math.max(0, 8 - config.slides.length);
      const picked = Array.from(files).slice(0, remaining);
      if (picked.length === 0) return;

      const addedNames: Record<number, string> = {};
      const addedFiles: Record<number, File> = {};
      const addedSlides = picked.map((file) => {
        const url = URL.createObjectURL(file);
        createdObjectUrlsRef.current.push(url);
        const id = nextSlideIdRef.current++;
        addedNames[id] = file.name;
        addedFiles[id] = file;
        return {
          id,
          src: url,
        };
      });

      setCustomPhotoNames((prev) => ({ ...prev, ...addedNames }));
      setCustomPhotoFiles((prev) => ({ ...prev, ...addedFiles }));
      setConfig((prev) => ({
        ...prev,
        slides: [...prev.slides, ...addedSlides].slice(0, 8),
      }));
    },
    [config.slides.length]
  );

  const handleRemovePhoto = useCallback((slideId: number) => {
    setConfig((prev) => ({
      ...prev,
      slides: prev.slides.filter((slide) => slide.id !== slideId),
    }));
    setCustomPhotoNames((prev) => {
      const next = { ...prev };
      delete next[slideId];
      return next;
    });
    setCustomPhotoFiles((prev) => {
      const next = { ...prev };
      delete next[slideId];
      return next;
    });
  }, []);

  const handleUpdateText = useCallback(
    (updates: Partial<Pick<BirthdayConfig, 'recipientName' | 'senderName' | 'personalMessage'>>) => {
      setConfig((prev) => ({ ...prev, ...updates }));
    },
    []
  );

  const handleResetCustomAssets = useCallback(() => {
    setCustomCakeSongName(null);
    setCustomMemoriesSongName(null);
    setCustomCakeSongFile(null);
    setCustomMemoriesSongFile(null);
    setCustomPhotoNames({});
    setCustomPhotoFiles({});
    track1Ref.current?.pause();
    track1Ref.current = null;
    track2Ref.current?.pause();
    track2Ref.current = null;
    setConfig(DEFAULT_BIRTHDAY_CONFIG);
  }, []);

  const handlePublishedFromModal = useCallback(
    (publishedSlug: string) => {
      setIsCustomizeOpen(false);
      handlePreviewCreatedCelebration(publishedSlug);
    },
    [handlePreviewCreatedCelebration]
  );

  const celebrationBoost =
    mode === 'celebrate' && (isBoxRevealBoosting || isCakeCutBoosting || stage === 4);

  const hasIdParam =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('id');
  const isPublishedView = mode === 'celebrate' && (Boolean(activeSlug) || hasIdParam);

  return (
    <main className="relative min-h-dvh w-full bg-[#09070d] text-[#f5efe6] overflow-x-hidden">
      {/* Global Festive Background across all modes & stages */}
      <FestiveBackdrop celebrationBoost={celebrationBoost} />

      {/* Persistent Floating Mute/Unmute Button in Top-Right Corner (Celebration Stages 1, 2, 3 & 4) */}
      <AnimatePresence>
        {mode === 'celebrate' && !isLoadingCelebration && !isNotFound && !loadError && stage > 0 && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.25 }}
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Unmute background music' : 'Mute background music'}
            className="fixed top-4 right-4 sm:top-6 sm:right-6 z-40 min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-full bg-[#15121d]/85 hover:bg-[#221c2e] border border-[#d4af37]/35 hover:border-[#d4af37]/65 backdrop-blur-md text-lg flex items-center justify-center shadow-lg shadow-black/50 transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]"
          >
            <span role="img" aria-hidden="true">
              {isMuted ? '🔇' : '🔊'}
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Active Mode / Stage Content */}
      <div className="relative z-10">
        <AnimatePresence mode="wait">
          {mode === 'create' ? (
            <CreatorMode
              key="creator-mode"
              onBackToCelebration={handleBackToCelebration}
              onPreviewCreated={handlePreviewCreatedCelebration}
            />
          ) : isLoadingCelebration ? (
            <motion.section
              key="celebration-loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="min-h-dvh w-full flex flex-col items-center justify-center px-5 text-center"
            >
              <div className="glass-card rounded-3xl px-8 py-10 flex flex-col items-center gap-4 max-w-sm w-full">
                <div className="w-12 h-12 rounded-full border border-[#d4af37]/35 bg-[#d4af37]/10 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 text-[#f5da88] animate-spin" aria-hidden="true" />
                </div>
                <p className="font-serif text-xl text-[#faf3e7]">
                  Preparing Your Celebration
                </p>
                <p className="text-xs sm:text-sm text-[#bfb19b]">
                  Loading photos, music, and wishes...
                </p>
              </div>
            </motion.section>
          ) : isNotFound || loadError ? (
            <motion.section
              key="celebration-error"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="min-h-dvh w-full flex flex-col items-center justify-center px-5 text-center"
            >
              <div className="glass-card rounded-3xl px-7 py-10 max-w-md w-full space-y-5">
                <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#faf3e7]">
                  {isNotFound ? 'Celebration Not Found' : 'Could Not Load Celebration'}
                </h1>
                <p className="text-sm text-[#cfc3b0] leading-relaxed">
                  {isNotFound
                    ? `We couldn't find a birthday page matching "${activeSlug}".`
                    : loadError}
                </p>
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleOpenDemoCelebration}
                    className="min-h-[44px] flex-1 px-4 py-2.5 rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/10 hover:bg-[#d4af37]/20 text-sm font-medium text-[#f3dfb2] transition-colors cursor-pointer"
                  >
                    Open Demo
                  </button>
                </div>
              </div>
            </motion.section>
          ) : null}

          {mode === 'celebrate' &&
            !isLoadingCelebration &&
            !isNotFound &&
            !loadError &&
            (stage === 0 || stage === 1) && (
              <StageWelcome
                key={`welcome-${celebrationRunId}`}
                stage={stage}
                recipientName={config.recipientName || 'Friend'}
                isReadOnly={isPublishedView}
                onOpenGiftBox={handleOpenGiftBox}
                onRevealWelcome={handleRevealWelcome}
                onCelebrate={handleStartCelebration}
                onOpenCustomize={() => setIsCustomizeOpen(true)}
              />
            )}

          {mode === 'celebrate' && !isLoadingCelebration && !isNotFound && !loadError && stage === 2 && (
            <StageCake
              key={`cake-${celebrationRunId}`}
              recipientName={config.recipientName || 'Friend'}
              onCakeCutStart={handleCakeCutStart}
              onContinueToNote={handleAutoAdvanceToNote}
            />
          )}

          {mode === 'celebrate' && !isLoadingCelebration && !isNotFound && !loadError && stage === 3 && (
            <StageNote
              key={`note-${celebrationRunId}`}
              recipientName={config.recipientName || 'Friend'}
              senderName={config.senderName}
              personalMessage={config.personalMessage}
              onContinueToSlideshow={handleEnterMemories}
            />
          )}

          {mode === 'celebrate' && !isLoadingCelebration && !isNotFound && !loadError && stage === 4 && (
            <StageMemories
              key={`memories-${celebrationRunId}`}
              config={config}
              isReadOnly={isPublishedView}
              onReplay={handleReplay}
              onOpenCustomize={() => setIsCustomizeOpen(true)}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Custom Songs, Photos & Text Modal (only available in non-published demo mode) */}
      {!isPublishedView && (
        <CustomAssetsModal
          isOpen={isCustomizeOpen}
          onClose={() => setIsCustomizeOpen(false)}
          config={config}
          customCakeSongName={customCakeSongName}
          customMemoriesSongName={customMemoriesSongName}
          customPhotoNames={customPhotoNames}
          customCakeSongFile={customCakeSongFile}
          customMemoriesSongFile={customMemoriesSongFile}
          customPhotoFiles={customPhotoFiles}
          onUploadCakeSong={handleUploadCakeSong}
          onUploadMemoriesSong={handleUploadMemoriesSong}
          onUploadBatchPhotos={handleUploadBatchPhotos}
          onRemovePhoto={handleRemovePhoto}
          onUpdateText={handleUpdateText}
          onResetCustomAssets={handleResetCustomAssets}
          onPublishedCelebration={handlePublishedFromModal}
        />
      )}
    </main>
  );
}
