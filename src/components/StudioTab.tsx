import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Plus,
  Trash2,
  Download,
  Save,
  Rocket,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Upload,
  Film,
  Volume2,
  VolumeX,
  Sparkles,
  Image as ImageIcon,
  Palette,
  FolderOpen,
  Pencil,
  Video,
  ArrowLeft,
  ArrowRight,
  ListVideo,
  AlertTriangle,
  X,
  Loader2,
  Mic,
  Square,
  AudioLines,
  User,
  Wand2,
} from 'lucide-react';
import type {
  AspectRatio,
  PresenterPosition,
  SlideAnimation,
  SlideItem,
  SlideTheme,
  VideoProject,
  VoiceNarrationMode,
} from '../types/studio';
import {
  compressImageFile,
  deleteMediaBlob,
  getMediaBlob,
  saveMediaBlob,
  slideAudioMediaKey,
  videoMediaKey,
} from '../utils/indexedDb';
import {
  drawSlideToCanvas,
  exportProjectToVideo,
  getDimensionsForRatio,
  getThemeDefaults,
  loadImageElement,
} from '../utils/videoExport';
import {AiSlideModal} from './AiSlideModal';

interface StudioTabProps {
  projects: VideoProject[];
  activeProjectId: string;
  autoKaraoke: boolean;
  showWatermark: boolean;
  ownerAvatarUrl?: string;
  autoOpenAiToken?: number;
  onSelectProject: (id: string) => void;
  onUpdateProject: (project: VideoProject) => void;
  onExplicitSaveProject: (project: VideoProject) => Promise<void> | void;
  onOpenCreateProject: () => void;
  onOpenEditProject: (project: VideoProject) => void;
  onDeleteProject: (id: string) => void;
  onGoPublish: () => void;
  onNotify: (title: string, body: string) => void;
}

const RATIO_OPTIONS: {id: AspectRatio; label: string}[] = [
  {id: '9:16', label: '9:16'},
  {id: '16:9', label: '16:9'},
  {id: '1:1', label: '1:1'},
];

const THEME_OPTIONS: {id: SlideTheme; label: string}[] = [
  {id: 'modern', label: 'Modern'},
  {id: 'edukasi', label: 'Edukasi'},
  {id: 'darkgold', label: 'Dark Gold'},
];

const ANIMATION_OPTIONS: {id: SlideAnimation; label: string}[] = [
  {id: 'none', label: 'Diam'},
  {id: 'fade', label: 'Fade'},
  {id: 'slide-left', label: 'Geser Kiri'},
  {id: 'slide-up', label: 'Geser Atas'},
  {id: 'zoom', label: 'Zoom'},
  {id: 'bounce', label: 'Memantul'},
];

const ANIM_CLASS_MAP: Record<SlideAnimation, string> = {
  none: '',
  fade: 'slide-anim-fade',
  'slide-left': 'slide-anim-slide-left',
  'slide-up': 'slide-anim-slide-up',
  zoom: 'slide-anim-zoom',
  bounce: 'slide-anim-bounce',
};

const VOICE_MODE_OPTIONS: {id: VoiceNarrationMode; label: string}[] = [
  {id: 'ai', label: 'Suara AI'},
  {id: 'recording', label: 'Rekaman Pemilik'},
  {id: 'mute', label: 'Senyap'},
];

const PRESENTER_POS_OPTIONS: {id: PresenterPosition; label: string}[] = [
  {id: 'bottom-right', label: 'Kanan Bawah'},
  {id: 'bottom-left', label: 'Kiri Bawah'},
  {id: 'top-right', label: 'Kanan Atas'},
  {id: 'center', label: 'Tengah'},
];

const COLOR_PRESETS: {label: string; bg: string; text: string; accent: string}[] = [
  {label: 'Graphite AI', bg: '#131620', text: '#F3F5FA', accent: '#38BDF8'},
  {label: 'Violet Iris', bg: '#1D1838', text: '#F6F4FF', accent: '#A78BFA'},
  {label: 'Emerald', bg: '#0E2420', text: '#ECFDF5', accent: '#34D399'},
  {label: 'Krem Bersih', bg: '#F4F6FB', text: '#0F1117', accent: '#3B6FE0'},
];

const DEFAULT_VOICE_RATE = 0.78;
const DEFAULT_VOICE_PITCH = 0.80;

const VOICE_PERSONA_PRESETS: {id: string; label: string; rate: number; pitch: number}[] = [
  {id: 'berwibawa', label: 'Berwibawa', rate: 0.78, pitch: 0.80},
  {id: 'sepuh', label: 'Sangat Tenang', rate: 0.68, pitch: 0.72},
  {id: 'hangat', label: 'Hangat Jelas', rate: 0.86, pitch: 0.88},
];

function buildCalmSpeechText(raw: string): string {
  const cleaned = raw
    .replace(/\r?\n+/g, '. ')
    .replace(/[;•]+/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  return /[.!?]$/.test(cleaned) ? cleaned : `${cleaned}.`;
}

function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function pickAudioRecorderMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.56;
}

function nowTimeLabel(): string {
  return `Tersimpan · ${new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date())}`;
}

export const StudioTab: React.FC<StudioTabProps> = ({
  projects,
  activeProjectId,
  autoKaraoke,
  showWatermark,
  ownerAvatarUrl,
  autoOpenAiToken = 0,
  onSelectProject,
  onUpdateProject,
  onExplicitSaveProject,
  onOpenCreateProject,
  onOpenEditProject,
  onDeleteProject,
  onGoPublish,
  onNotify,
}) => {
  const project = projects.find((p) => p.id === activeProjectId) ?? projects[0];
  const [slideIdx, setSlideIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playAllMode, setPlayAllMode] = useState(false);
  const [playRunId, setPlayRunId] = useState(0);
  const [animReplayKey, setAnimReplayKey] = useState(0);
  const [shownBullets, setShownBullets] = useState<number>(3);
  const [activeWordIdx, setActiveWordIdx] = useState<number>(-1);
  const [saveFeedback, setSaveFeedback] = useState<string>('');
  const [errorFeedback, setErrorFeedback] = useState<string>('');

  // Modals
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [projectListOpen, setProjectListOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<VideoProject | null>(null);

  // Export state
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportLabel, setExportLabel] = useState('');

  // Slide image & presenter photo upload state
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingPresenter, setUploadingPresenter] = useState(false);
  const slideImageInputRef = useRef<HTMLInputElement | null>(null);
  const presenterInputRef = useRef<HTMLInputElement | null>(null);

  // AI Voice reader (Web Speech API) state
  const [availableVoices, setAvailableVoices] = useState<{id: string; voice: SpeechSynthesisVoice}[]>([]);
  const [selectedVoiceKey, setSelectedVoiceKey] = useState<string>('');
  const [isTestingVoice, setIsTestingVoice] = useState(false);

  // Owner voice recording / audio upload state (persisted in IndexedDB per slide)
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [voiceAudioUrl, setVoiceAudioUrl] = useState<string | null>(null);
  const [voiceAudioSlideKey, setVoiceAudioSlideKey] = useState<string>('');
  const currentVoiceAudioUrlRef = useRef<string | null>(null);
  const playbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const voiceRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceStreamRef = useRef<MediaStream | null>(null);
  const voiceChunksRef = useRef<BlobPart[]>([]);
  const voiceUploadInputRef = useRef<HTMLInputElement | null>(null);
  const recordingTimerRef = useRef<number | null>(null);
  const voiceSessionRef = useRef(0);
  const handledPlayKeyRef = useRef('');
  const voiceControlledRef = useRef(false);

  // Gallery video upload & basic editor state (persisted in IndexedDB)
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string | null>(null);
  const [uploadedVideoName, setUploadedVideoName] = useState<string>('');
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(0);
  const [videoPlaybackRate, setVideoPlaybackRate] = useState<number>(1);
  const [videoMuted, setVideoMuted] = useState<boolean>(false);
  const [videoFilter, setVideoFilter] = useState<'normal' | 'cinematic' | 'vibrant' | 'bw'>('normal');
  const [videoCaption, setVideoCaption] = useState<string>('');
  const [savingVideo, setSavingVideo] = useState(false);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const videoElementRef = useRef<HTMLVideoElement | null>(null);
  const currentVideoUrlRef = useRef<string | null>(null);

  const safeIdx = Math.min(slideIdx, Math.max(0, project.slides.length - 1));
  const currentSlide = project.slides[safeIdx];
  const currentVoiceMode: VoiceNarrationMode = currentSlide.voiceMode ?? 'ai';
  const currentVoiceRate = currentSlide.voiceRate ?? DEFAULT_VOICE_RATE;
  const currentVoicePitch = currentSlide.voicePitch ?? DEFAULT_VOICE_PITCH;
  const currentAnimation: SlideAnimation = currentSlide.animation ?? 'none';
  const currentPresenterPos: PresenterPosition = currentSlide.presenterPosition ?? 'bottom-right';
  const currentAudioKey = slideAudioMediaKey(project.id, currentSlide.id);

  const words = useMemo(
    () => currentSlide.narration.trim().split(/\s+/).filter(Boolean),
    [currentSlide.narration],
  );

  const playbackMetaRef = useRef({
    isPlaying,
    playAllMode,
    safeIdx,
    totalSlides: project.slides.length,
  });
  playbackMetaRef.current = {
    isPlaying,
    playAllMode,
    safeIdx,
    totalSlides: project.slides.length,
  };

  // Revoke helpers to prevent memory leaks on Android/iOS browsers
  const replaceVideoObjectUrl = (nextUrl: string | null) => {
    if (currentVideoUrlRef.current && currentVideoUrlRef.current !== nextUrl) {
      URL.revokeObjectURL(currentVideoUrlRef.current);
    }
    currentVideoUrlRef.current = nextUrl;
    setUploadedVideoUrl(nextUrl);
  };

  const replaceVoiceAudioObjectUrl = (nextUrl: string | null, slideKey = '') => {
    if (currentVoiceAudioUrlRef.current && currentVoiceAudioUrlRef.current !== nextUrl) {
      URL.revokeObjectURL(currentVoiceAudioUrlRef.current);
    }
    currentVoiceAudioUrlRef.current = nextUrl;
    setVoiceAudioUrl(nextUrl);
    setVoiceAudioSlideKey(nextUrl ? slideKey : '');
  };

  const stopAllVoicePlayback = () => {
    voiceSessionRef.current += 1;
    voiceControlledRef.current = false;
    setIsTestingVoice(false);
    if (isSpeechSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Abaikan jika browser membatasi cancel
      }
    }
    if (playbackAudioRef.current) {
      try {
        playbackAudioRef.current.onended = null;
        playbackAudioRef.current.onerror = null;
        playbackAudioRef.current.pause();
        playbackAudioRef.current.currentTime = 0;
      } catch {
        // Abaikan
      }
    }
  };

  const stopMicTracks = () => {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (voiceRecorderRef.current && voiceRecorderRef.current.state !== 'inactive') {
      try {
        voiceRecorderRef.current.stop();
      } catch {
        // Abaikan
      }
    }
    voiceRecorderRef.current = null;
    if (voiceStreamRef.current) {
      voiceStreamRef.current.getTracks().forEach((t) => t.stop());
      voiceStreamRef.current = null;
    }
    setIsRecordingVoice(false);
    setRecordingSeconds(0);
  };

  useEffect(() => {
    return () => {
      stopAllVoicePlayback();
      stopMicTracks();
      if (currentVideoUrlRef.current) {
        URL.revokeObjectURL(currentVideoUrlRef.current);
        currentVideoUrlRef.current = null;
      }
      if (currentVoiceAudioUrlRef.current) {
        URL.revokeObjectURL(currentVoiceAudioUrlRef.current);
        currentVoiceAudioUrlRef.current = null;
      }
    };
  }, []);

  // Load available browser SpeechSynthesis voices (Indonesian prioritized)
  useEffect(() => {
    if (!isSpeechSupported()) return;
    const loadVoices = () => {
      const all = window.speechSynthesis.getVoices();
      const sorted = [...all].sort((a, b) => {
        const aId = a.lang.toLowerCase().startsWith('id') ? 0 : 1;
        const bId = b.lang.toLowerCase().startsWith('id') ? 0 : 1;
        if (aId !== bId) return aId - bId;
        return a.name.localeCompare(b.name);
      });
      const seen = new Set<string>();
      const uniqueItems: {id: string; voice: SpeechSynthesisVoice}[] = [];
      for (const v of sorted) {
        const baseKey = `${v.voiceURI}::${v.lang}::${v.name}`;
        if (seen.has(baseKey)) continue;
        seen.add(baseKey);
        uniqueItems.push({id: baseKey, voice: v});
      }
      setAvailableVoices(uniqueItems);
      setSelectedVoiceKey((prev) => {
        if (prev && uniqueItems.some((item) => item.id === prev)) return prev;
        return uniqueItems[0]?.id ?? '';
      });
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, []);

  // Load persisted owner voice recording blob from IndexedDB for current slide
  useEffect(() => {
    let cancelled = false;
    const loadVoice = async () => {
      try {
        const entry = await getMediaBlob(currentAudioKey);
        if (cancelled) return;
        if (entry?.blob) {
          const url = URL.createObjectURL(entry.blob);
          replaceVoiceAudioObjectUrl(url, currentAudioKey);
        } else {
          replaceVoiceAudioObjectUrl(null);
        }
      } catch {
        if (!cancelled) {
          replaceVoiceAudioObjectUrl(null);
        }
      }
    };
    void loadVoice();
    return () => {
      cancelled = true;
    };
  }, [currentAudioKey]);

  // Load persisted video blob from IndexedDB when active project changes
  useEffect(() => {
    let cancelled = false;
    setSlideIdx(0);
    setIsPlaying(false);
    setPlayAllMode(false);
    setActiveWordIdx(-1);
    setTrimStart(0);
    setTrimEnd(0);
    setVideoDuration(0);

    const loadVideo = async () => {
      try {
        const entry = await getMediaBlob(videoMediaKey(project.id));
        if (cancelled) return;
        if (entry?.blob) {
          const url = URL.createObjectURL(entry.blob);
          replaceVideoObjectUrl(url);
          const name = entry.name || project.videoName || 'Video Galeri HP';
          setUploadedVideoName(name);
          setVideoCaption(name.replace(/\.[^/.]+$/, ''));
        } else {
          replaceVideoObjectUrl(null);
          setUploadedVideoName('');
          setVideoCaption('');
        }
      } catch {
        if (!cancelled) {
          replaceVideoObjectUrl(null);
          setUploadedVideoName('');
        }
      }
    };

    void loadVideo();
    return () => {
      cancelled = true;
    };
  }, [project.id]);

  // Open AI modal automatically when requested after creating a project
  useEffect(() => {
    if (autoOpenAiToken > 0) {
      setAiModalOpen(true);
    }
  }, [autoOpenAiToken]);

  useEffect(() => {
    if (videoElementRef.current) {
      videoElementRef.current.playbackRate = videoPlaybackRate;
    }
  }, [videoPlaybackRate, uploadedVideoUrl]);

  const advanceOrFinishFromVoice = (sessionId: number) => {
    if (sessionId !== voiceSessionRef.current) return;
    voiceControlledRef.current = false;
    const meta = playbackMetaRef.current;
    if (!meta.isPlaying) return;
    if (meta.playAllMode && meta.safeIdx < meta.totalSlides - 1) {
      setSlideIdx(meta.safeIdx + 1);
      setShownBullets(1);
      setActiveWordIdx(0);
      setAnimReplayKey((k) => k + 1);
      return;
    }
    setIsPlaying(false);
    setPlayAllMode(false);
    setActiveWordIdx(-1);
  };

  const boundarySyncedRef = useRef(false);

  const speakUtteranceForSlide = (slide: SlideItem, onFinish?: (sessionId: number) => void): boolean => {
    if (!isSpeechSupported()) return false;
    const rawText = slide.narration.trim() || slide.title.trim();
    const spokenText = buildCalmSpeechText(rawText);
    if (!spokenText) return false;
    try {
      window.speechSynthesis.cancel();
      boundarySyncedRef.current = false;
      const sessionId = ++voiceSessionRef.current;
      const utter = new SpeechSynthesisUtterance(spokenText);
      const chosen = availableVoices.find((item) => item.id === selectedVoiceKey)?.voice;
      utter.lang = chosen?.lang || 'id-ID';
      if (chosen) utter.voice = chosen;
      // Calm, mature, unhurried platform-owner delivery
      utter.rate = Math.min(1.15, Math.max(0.6, slide.voiceRate ?? DEFAULT_VOICE_RATE));
      utter.pitch = Math.min(1.15, Math.max(0.6, slide.voicePitch ?? DEFAULT_VOICE_PITCH));
      utter.volume = 1;

      const slideWords = rawText.split(/\s+/).filter(Boolean);
      utter.onboundary = (event) => {
        if (sessionId !== voiceSessionRef.current) return;
        if (typeof event.charIndex === 'number' && slideWords.length > 0) {
          boundarySyncedRef.current = true;
          const upTo = spokenText.slice(0, event.charIndex + 1).trim();
          const idx = Math.max(0, Math.min(slideWords.length - 1, upTo.split(/\s+/).filter(Boolean).length - 1));
          setActiveWordIdx(idx);
          const ratio = (idx + 1) / slideWords.length;
          setShownBullets(Math.max(1, Math.min(slide.bullets.length, Math.ceil(ratio * slide.bullets.length * 1.15))));
        }
      };

      utter.onend = () => {
        if (sessionId !== voiceSessionRef.current) return;
        boundarySyncedRef.current = false;
        // Brief dignified pause before advancing to the next slide
        window.setTimeout(() => onFinish?.(sessionId), 450);
      };
      utter.onerror = () => {
        if (sessionId !== voiceSessionRef.current) return;
        boundarySyncedRef.current = false;
        onFinish?.(sessionId);
      };
      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      boundarySyncedRef.current = false;
      return false;
    }
  };

  // Start slide narration (AI or recorded owner voice) when playing slides
  useEffect(() => {
    if (!isPlaying) {
      handledPlayKeyRef.current = '';
      return;
    }
    const runKey = `${playRunId}-${project.id}-${currentSlide.id}-${safeIdx}`;
    if (handledPlayKeyRef.current === runKey) return;
    handledPlayKeyRef.current = runKey;

    const mode: VoiceNarrationMode = currentSlide.voiceMode ?? 'ai';
    if (mode === 'mute') {
      stopAllVoicePlayback();
      return;
    }

    if (mode === 'ai') {
      const started = speakUtteranceForSlide(currentSlide, advanceOrFinishFromVoice);
      voiceControlledRef.current = started;
      return;
    }

    // Recording mode: load blob directly so multi-slide auto-advance never misses audio
    let cancelled = false;
    const sessionId = ++voiceSessionRef.current;
    const playRecorded = async () => {
      try {
        const entry = await getMediaBlob(slideAudioMediaKey(project.id, currentSlide.id));
        if (cancelled || sessionId !== voiceSessionRef.current) return;
        if (!entry?.blob || !playbackAudioRef.current) {
          voiceControlledRef.current = false;
          return;
        }
        const key = slideAudioMediaKey(project.id, currentSlide.id);
        let url = currentVoiceAudioUrlRef.current;
        if (voiceAudioSlideKey !== key || !url) {
          url = URL.createObjectURL(entry.blob);
          replaceVoiceAudioObjectUrl(url, key);
        }
        const audio = playbackAudioRef.current;
        audio.src = url;
        audio.currentTime = 0;
        audio.onended = () => advanceOrFinishFromVoice(sessionId);
        audio.onerror = () => advanceOrFinishFromVoice(sessionId);
        voiceControlledRef.current = true;
        await audio.play();
      } catch {
        if (!cancelled && sessionId === voiceSessionRef.current) {
          voiceControlledRef.current = false;
        }
      }
    };
    void playRecorded();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, playRunId, project.id, currentSlide.id, safeIdx]);

  // Playback timer (syncs gentle bullet reveal & karaoke words; drives advance when voice isn't controlling)
  useEffect(() => {
    if (!isPlaying) return;

    const msPerWord = Math.round(560 / Math.max(0.55, currentVoiceRate));
    const timer = window.setInterval(() => {
      if (boundarySyncedRef.current) {
        return;
      }
      setActiveWordIdx((w) => {
        const maxSteps = Math.max(words.length, 4);
        const nextWord = w + 1;
        const progress = Math.min(1, (nextWord + 1) / maxSteps);
        setShownBullets(
          Math.max(1, Math.min(currentSlide.bullets.length, Math.ceil(progress * currentSlide.bullets.length))),
        );
        if (nextWord >= maxSteps) {
          if (voiceControlledRef.current) {
            return maxSteps - 1;
          }
          if (playAllMode && safeIdx < project.slides.length - 1) {
            setSlideIdx(safeIdx + 1);
            setShownBullets(1);
            setAnimReplayKey((k) => k + 1);
            return 0;
          }
          setIsPlaying(false);
          setPlayAllMode(false);
          return -1;
        }
        return nextWord;
      });
    }, msPerWord);

    return () => window.clearInterval(timer);
  }, [isPlaying, playAllMode, safeIdx, project.slides.length, currentSlide.bullets.length, words.length, currentVoiceRate]);

  const showTempFeedback = (msg: string) => {
    setErrorFeedback('');
    setSaveFeedback(msg);
    window.setTimeout(() => setSaveFeedback((prev) => (prev === msg ? '' : prev)), 3200);
  };

  const showTempError = (msg: string) => {
    setSaveFeedback('');
    setErrorFeedback(msg);
    window.setTimeout(() => setErrorFeedback((prev) => (prev === msg ? '' : prev)), 5000);
  };

  const handlePlayToggle = () => {
    if (isPlaying && !playAllMode) {
      stopAllVoicePlayback();
      setIsPlaying(false);
    } else {
      stopAllVoicePlayback();
      const nextRunId = playRunId + 1;
      setPlayAllMode(false);
      setShownBullets(1);
      setActiveWordIdx(0);
      setAnimReplayKey((k) => k + 1);
      setPlayRunId(nextRunId);
      setIsPlaying(true);

      // Call SpeechSynthesis directly inside the user gesture for mobile browser compatibility
      if (currentVoiceMode === 'ai') {
        handledPlayKeyRef.current = `${nextRunId}-${project.id}-${currentSlide.id}-${safeIdx}`;
        const started = speakUtteranceForSlide(currentSlide, advanceOrFinishFromVoice);
        voiceControlledRef.current = started;
      } else if (currentVoiceMode === 'recording' && voiceAudioUrl && voiceAudioSlideKey === currentAudioKey && playbackAudioRef.current) {
        handledPlayKeyRef.current = `${nextRunId}-${project.id}-${currentSlide.id}-${safeIdx}`;
        const sessionId = ++voiceSessionRef.current;
        const audio = playbackAudioRef.current;
        audio.src = voiceAudioUrl;
        audio.currentTime = 0;
        audio.onended = () => advanceOrFinishFromVoice(sessionId);
        audio.onerror = () => advanceOrFinishFromVoice(sessionId);
        voiceControlledRef.current = true;
        void audio.play().catch(() => {
          voiceControlledRef.current = false;
        });
      }
    }
  };

  const startFromSlideOne = () => {
    stopAllVoicePlayback();
    boundarySyncedRef.current = false;
    const firstSlide = project.slides[0];
    const nextRunId = playRunId + 1;
    setSlideIdx(0);
    setShownBullets(1);
    setActiveWordIdx(0);
    setAnimReplayKey((k) => k + 1);
    setPlayAllMode(true);
    setPlayRunId(nextRunId);
    setIsPlaying(true);

    const firstMode: VoiceNarrationMode = firstSlide.voiceMode ?? 'ai';
    const firstKey = slideAudioMediaKey(project.id, firstSlide.id);
    if (firstMode === 'ai') {
      handledPlayKeyRef.current = `${nextRunId}-${project.id}-${firstSlide.id}-0`;
      const started = speakUtteranceForSlide(firstSlide, advanceOrFinishFromVoice);
      voiceControlledRef.current = started;
    } else if (firstMode === 'recording' && voiceAudioUrl && voiceAudioSlideKey === firstKey && playbackAudioRef.current) {
      handledPlayKeyRef.current = `${nextRunId}-${project.id}-${firstSlide.id}-0`;
      const sessionId = ++voiceSessionRef.current;
      const audio = playbackAudioRef.current;
      audio.src = voiceAudioUrl;
      audio.currentTime = 0;
      audio.onended = () => advanceOrFinishFromVoice(sessionId);
      audio.onerror = () => advanceOrFinishFromVoice(sessionId);
      voiceControlledRef.current = true;
      void audio.play().catch(() => {
        voiceControlledRef.current = false;
      });
    }
  };

  const handlePlayAllToggle = () => {
    if (isPlaying && playAllMode) {
      stopAllVoicePlayback();
      setIsPlaying(false);
      setPlayAllMode(false);
    } else {
      startFromSlideOne();
    }
  };

  const handleReset = () => {
    // Immediately restart video playback cleanly from Slide 1
    startFromSlideOne();
  };

  const handleReplayUploadedVideo = () => {
    const el = videoElementRef.current;
    if (!el) return;
    try {
      const targetStart = trimStart > 0 && trimStart < (el.duration || Infinity) ? trimStart : 0;
      el.currentTime = targetStart;
      el.playbackRate = videoPlaybackRate;
      void el.play().catch(() => {
        showTempError('Tekan tombol Play pada pemutar video untuk memulai ulang.');
      });
    } catch {
      showTempError('Tidak dapat memutar ulang video saat ini.');
    }
  };

  const handleTestAiVoice = () => {
    if (isTestingVoice) {
      stopAllVoicePlayback();
      return;
    }
    if (!isSpeechSupported()) {
      showTempError('Browser ini belum mendukung pembaca suara AI otomatis.');
      return;
    }
    setIsPlaying(false);
    setPlayAllMode(false);
    setIsTestingVoice(true);
    const ok = speakUtteranceForSlide(currentSlide, (sessionId) => {
      if (sessionId === voiceSessionRef.current) {
        setIsTestingVoice(false);
      }
    });
    if (!ok) {
      setIsTestingVoice(false);
      showTempError('Tulis naskah narasi terlebih dahulu untuk dites.');
    }
  };

  const handleStartVoiceRecording = async () => {
    if (isRecordingVoice) {
      if (voiceRecorderRef.current && voiceRecorderRef.current.state !== 'inactive') {
        voiceRecorderRef.current.stop();
      }
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      showTempError('Perekam mikrofon tidak tersedia di browser ini. Gunakan tombol Upload Audio.');
      return;
    }
    stopAllVoicePlayback();
    setIsPlaying(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      voiceStreamRef.current = stream;
      voiceChunksRef.current = [];
      const mimeType = pickAudioRecorderMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, {mimeType})
        : new MediaRecorder(stream);
      voiceRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          voiceChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(voiceChunksRef.current, {type: finalMime});
        voiceChunksRef.current = [];
        stopMicTracks();

        if (blob.size < 200) {
          showTempError('Rekaman terlalu pendek, silakan coba lagi.');
          return;
        }
        const ext = finalMime.includes('mp4') ? 'm4a' : finalMime.includes('ogg') ? 'ogg' : 'webm';
        const fileName = `rekaman-${currentSlide.label.toLowerCase().replace(/\s+/g, '-')}.${ext}`;
        const key = slideAudioMediaKey(project.id, currentSlide.id);

        void (async () => {
          try {
            await saveMediaBlob(key, blob, fileName);
            const url = URL.createObjectURL(blob);
            replaceVoiceAudioObjectUrl(url, key);
            updateSlideField({
              voiceMode: 'recording',
              hasVoiceRecording: true,
              voiceRecordingName: fileName,
            });
            showTempFeedback(`Rekaman suara tersimpan untuk ${currentSlide.label}.`);
            onNotify('Rekaman suara tersimpan', `Suara pemilik siap diputar & diekspor bersama ${currentSlide.label}.`);
          } catch (err) {
            showTempError(err instanceof Error ? err.message : 'Gagal menyimpan rekaman suara.');
          }
        })();
      };

      recorder.start(250);
      setIsRecordingVoice(true);
      setRecordingSeconds(0);
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      stopMicTracks();
      showTempError('Izin mikrofon ditolak atau tidak tersedia. Periksa pengaturan izin browser.');
    }
  };

  const handleVoiceFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      showTempError('Pilih file audio yang valid (MP3, WAV, M4A, WebM, atau OGG).');
      return;
    }
    try {
      const key = slideAudioMediaKey(project.id, currentSlide.id);
      await saveMediaBlob(key, file, file.name);
      const url = URL.createObjectURL(file);
      replaceVoiceAudioObjectUrl(url, key);
      updateSlideField({
        voiceMode: 'recording',
        hasVoiceRecording: true,
        voiceRecordingName: file.name,
      });
      showTempFeedback(`Audio "${file.name}" terpasang pada ${currentSlide.label}.`);
    } catch (err) {
      showTempError(err instanceof Error ? err.message : 'Gagal menyimpan file audio.');
    }
  };

  const handleDeleteVoiceRecording = async () => {
    stopAllVoicePlayback();
    const key = slideAudioMediaKey(project.id, currentSlide.id);
    try {
      await deleteMediaBlob(key);
    } catch {
      // Lanjutkan pembersihan UI
    }
    replaceVoiceAudioObjectUrl(null);
    updateSlideField({
      hasVoiceRecording: false,
      voiceRecordingName: undefined,
      voiceMode: 'ai',
    });
    showTempFeedback(`Rekaman suara ${currentSlide.label} dihapus.`);
  };

  const handlePresenterImageSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showTempError('Pilih file gambar foto pemilik (JPG, PNG, atau WebP).');
      return;
    }
    setUploadingPresenter(true);
    try {
      const compressed = await compressImageFile(file, 480, 0.82);
      updateSlideField({
        presenterImageUrl: compressed,
        presenterPosition: currentSlide.presenterPosition ?? 'bottom-right',
      });
      showTempFeedback(`Foto pemilik ditambahkan ke ${currentSlide.label}.`);
    } catch (err) {
      showTempError(err instanceof Error ? err.message : 'Gagal memuat foto pemilik.');
    } finally {
      setUploadingPresenter(false);
    }
  };

  const updateSlideField = (patch: Partial<SlideItem>) => {
    const nextSlides = project.slides.map((s, idx) =>
      idx === safeIdx ? {...s, ...patch} : s,
    );
    onUpdateProject({
      ...project,
      slides: nextSlides,
      updatedAt: 'Diubah · Belum disimpan',
    });
  };

  const updateBullet = (bIdx: number, value: string) => {
    const nextBullets = [...currentSlide.bullets];
    nextBullets[bIdx] = value;
    updateSlideField({bullets: nextBullets});
  };

  const handleAddBullet = () => {
    if (currentSlide.bullets.length >= 5) return;
    updateSlideField({bullets: [...currentSlide.bullets, 'Poin tambahan baru']});
  };

  const handleRemoveBullet = (bIdx: number) => {
    if (currentSlide.bullets.length <= 1) return;
    updateSlideField({bullets: currentSlide.bullets.filter((_, idx) => idx !== bIdx)});
  };

  const handleAddSlide = () => {
    const nextNum = project.slides.length + 1;
    const newSlide: SlideItem = {
      id: `s-${Date.now()}`,
      label: `Slide ${nextNum}`,
      title: `Poin Utama ${nextNum}`,
      bullets: ['Tulis inti pesan pertama', 'Tambahkan contoh nyata', 'Tutup dengan ajakan singkat'],
      narration: 'Ini adalah contoh narasi suara untuk slide baru Anda.',
    };
    onUpdateProject({
      ...project,
      slides: [...project.slides, newSlide],
      updatedAt: nowTimeLabel(),
    });
    setSlideIdx(project.slides.length);
    setIsPlaying(false);
    showTempFeedback(`Slide ${nextNum} ditambahkan.`);
  };

  const handleRemoveSlide = () => {
    if (project.slides.length <= 1) return;
    stopAllVoicePlayback();
    void deleteMediaBlob(slideAudioMediaKey(project.id, currentSlide.id)).catch(() => undefined);
    const nextSlides = project.slides
      .filter((_, idx) => idx !== safeIdx)
      .map((s, idx) => ({...s, label: `Slide ${idx + 1}`}));
    onUpdateProject({
      ...project,
      slides: nextSlides,
      updatedAt: nowTimeLabel(),
    });
    setSlideIdx(Math.max(0, safeIdx - 1));
    setIsPlaying(false);
    showTempFeedback('Slide berhasil dihapus.');
  };

  const handleMoveSlide = (fromIdx: number, direction: -1 | 1) => {
    const toIdx = fromIdx + direction;
    if (toIdx < 0 || toIdx >= project.slides.length) return;
    const nextSlides = [...project.slides];
    const [moved] = nextSlides.splice(fromIdx, 1);
    nextSlides.splice(toIdx, 0, moved);
    const relabeled = nextSlides.map((s, idx) => ({...s, label: `Slide ${idx + 1}`}));
    onUpdateProject({
      ...project,
      slides: relabeled,
      updatedAt: nowTimeLabel(),
    });
    setSlideIdx(toIdx);
    showTempFeedback(`Urutan slide diperbarui (${toIdx + 1}/${relabeled.length}).`);
  };

  const handleSlideImageSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showTempError('Pilih file gambar (JPG, PNG, atau WebP).');
      return;
    }

    setUploadingImage(true);
    try {
      const compressed = await compressImageFile(file, 1080, 0.78);
      updateSlideField({imageUrl: compressed});
      showTempFeedback(`Gambar "${file.name}" ditambahkan ke ${currentSlide.label}.`);
    } catch (err) {
      showTempError(err instanceof Error ? err.message : 'Gagal memuat gambar slide.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleVideoFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      showTempError('Pilih file video yang valid dari galeri HP.');
      return;
    }

    setSavingVideo(true);
    try {
      await saveMediaBlob(videoMediaKey(project.id), file, file.name);
      const url = URL.createObjectURL(file);
      replaceVideoObjectUrl(url);
      setUploadedVideoName(file.name);
      setVideoCaption(file.name.replace(/\.[^/.]+$/, ''));
      setTrimStart(0);
      setTrimEnd(0);
      onUpdateProject({
        ...project,
        hasVideoBlob: true,
        videoName: file.name,
        updatedAt: nowTimeLabel(),
      });
      showTempFeedback(`Video "${file.name}" tersimpan permanen di perangkat.`);
      onNotify('Video galeri tersimpan', `"${file.name}" siap diedit di Studio.`);
    } catch (err) {
      showTempError(err instanceof Error ? err.message : 'Gagal menyimpan video ke perangkat.');
    } finally {
      setSavingVideo(false);
    }
  };

  const handleRemoveVideo = async () => {
    try {
      await deleteMediaBlob(videoMediaKey(project.id));
    } catch {
      // Lanjutkan pembersihan UI
    }
    replaceVideoObjectUrl(null);
    setUploadedVideoName('');
    setVideoCaption('');
    setTrimStart(0);
    setTrimEnd(0);
    setVideoDuration(0);
    onUpdateProject({
      ...project,
      hasVideoBlob: false,
      videoName: undefined,
      updatedAt: nowTimeLabel(),
    });
    showTempFeedback('Video galeri dihapus dari proyek.');
  };

  const handleSaveSnapshot = async () => {
    const saved: VideoProject = {...project, updatedAt: nowTimeLabel()};
    await onExplicitSaveProject(saved);
    showTempFeedback('Proyek tersimpan permanen di IndexedDB perangkat.');
    onNotify('Proyek studio tersimpan', `"${project.title}" berhasil disimpan (${project.slides.length} slide).`);
  };

  const handleApplyAiSlides = (payload: {
    projectTitle: string;
    slides: SlideItem[];
    mode: 'replace' | 'append';
    updateTitle: boolean;
  }) => {
    const combined =
      payload.mode === 'replace'
        ? payload.slides
        : [...project.slides, ...payload.slides];
    const relabeled = combined.map((s, idx) => ({
      ...s,
      label: `Slide ${idx + 1}`,
    }));
    const updated: VideoProject = {
      ...project,
      title: payload.updateTitle ? payload.projectTitle : project.title,
      slides: relabeled,
      updatedAt: nowTimeLabel(),
    };
    onUpdateProject(updated);
    setSlideIdx(payload.mode === 'replace' ? 0 : project.slides.length);
    setIsPlaying(false);
    setPlayAllMode(false);
    showTempFeedback(`${payload.slides.length} slide otomatis dari Gemini AI diterapkan.`);
    onNotify('Slide AI siap digunakan', `${payload.slides.length} slide berhasil dibuat untuk "${updated.title}".`);
  };

  const handleDownloadFrame = async () => {
    try {
      const [w, h] = getDimensionsForRatio(project.ratio);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        showTempError('Kanvas tidak tersedia di browser ini.');
        return;
      }

      const [loadedImage, loadedPresenterImage] = await Promise.all([
        loadImageElement(currentSlide.imageUrl),
        loadImageElement(currentSlide.presenterImageUrl),
      ]);
      drawSlideToCanvas(ctx, w, h, project, currentSlide, {
        autoKaraoke,
        showWatermark,
        loadedImage,
        loadedPresenterImage,
        slideProgress: 1,
      });

      const link = document.createElement('a');
      const slug = project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'slide';
      link.download = `${slug}-${currentSlide.label.toLowerCase().replace(/\s+/g, '')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      showTempFeedback(`Frame PNG ${currentSlide.label} berhasil diunduh.`);
    } catch {
      showTempError('Gagal membuat file gambar PNG.');
    }
  };

  const handleExportVideo = async () => {
    if (isExporting) return;
    stopAllVoicePlayback();
    setIsPlaying(false);
    setPlayAllMode(false);
    setIsExporting(true);
    setExportProgress(0);
    setExportLabel('Menyiapkan ekspor video...');
    setErrorFeedback('');

    try {
      const result = await exportProjectToVideo(
        project,
        {
          autoKaraoke,
          showWatermark,
          secondsPerSlide: 5,
          getSlideAudioBlob: async (slide) => {
            if ((slide.voiceMode ?? 'ai') !== 'recording') return null;
            const entry = await getMediaBlob(slideAudioMediaKey(project.id, slide.id));
            return entry?.blob ?? null;
          },
        },
        (percent, label) => {
          setExportProgress(percent);
          setExportLabel(label);
        },
      );

      const url = URL.createObjectURL(result.blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = result.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);

      showTempFeedback(`Video "${result.filename}" berhasil diekspor!`);
      onNotify('Ekspor video selesai', `"${result.filename}" (${project.slides.length} slide) siap diunggah.`);
    } catch (err) {
      showTempError(
        err instanceof Error
          ? err.message
          : 'Gagal mengekspor video. Coba gunakan tombol Unduh PNG sebagai alternatif.',
      );
    } finally {
      setIsExporting(false);
      setExportLabel('');
    }
  };

  const stageRatioClass =
    project.ratio === '9:16'
      ? 'w-full max-w-[260px] aspect-[9/16]'
      : project.ratio === '16:9'
        ? 'w-full max-w-[460px] aspect-[16/9]'
        : 'w-full max-w-[300px] aspect-square';

  const defaults = getThemeDefaults(project.theme);
  const customBg = currentSlide.bgColor?.trim();
  const customText = currentSlide.textColor?.trim();
  const customAccent = currentSlide.accentColor?.trim();
  const hasImage = Boolean(currentSlide.imageUrl);
  const effectiveAccent = customAccent || defaults.accentColor;
  const effectiveAccentText = isDarkHex(effectiveAccent) ? '#FFFFFF' : '#0F1117';
  const effectiveText =
    customText || (hasImage ? '#F3F5FA' : defaults.textColor);
  const isLightStage =
    !hasImage && (customBg ? !isDarkHex(customBg) : defaults.isLight);

  const stageStyle: React.CSSProperties = {
    background: customBg || undefined,
    color: effectiveText,
    borderColor: effectiveAccent,
  };

  const filterStyleMap = {
    normal: 'none',
    cinematic: 'contrast(1.155) saturate(1.1) brightness(0.96)',
    vibrant: 'saturate(1.35) brightness(1.05)',
    bw: 'grayscale(1) contrast(1.1)',
  };

  return (
    <div className="space-y-4">
      {/* Top action toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <select
            aria-label="Pilih proyek video"
            value={project.id}
            onChange={(e) => {
              stopAllVoicePlayback();
              onSelectProject(e.target.value);
              setSlideIdx(0);
              setIsPlaying(false);
              setPlayAllMode(false);
              setActiveWordIdx(-1);
            }}
            className="min-h-[48px] flex-1 min-w-[160px] rounded-[12px] border border-[#2E3446] bg-[#171A23] px-3.5 text-[15px] font-bold text-white focus:border-[#38BDF8]"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setProjectListOpen(true)}
            className="min-h-[48px] inline-flex items-center gap-1.5 rounded-[12px] border border-[#2E3446] bg-[#202431] px-3.5 text-xs font-extrabold text-white cursor-pointer hover:border-[#38BDF8] whitespace-nowrap"
          >
            <FolderOpen className="h-4 w-4 text-[#38BDF8]" />
            <span className="hidden sm:inline">Daftar</span> ({projects.length})
          </button>

          <button
            type="button"
            onClick={() => onOpenEditProject(project)}
            aria-label="Edit info proyek aktif"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-[12px] border border-[#2E3446] bg-[#202431] text-white cursor-pointer hover:border-[#38BDF8]"
          >
            <Pencil className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={handleVideoFileSelected}
          />
          <button
            type="button"
            disabled={savingVideo}
            onClick={() => videoInputRef.current?.click()}
            className="min-h-[48px] inline-flex items-center gap-1.5 rounded-[12px] border border-[#38BDF8] bg-[#202431] px-3.5 text-xs sm:text-sm font-extrabold text-[#38BDF8] cursor-pointer hover:bg-[#38BDF8] hover:text-[#0F1117] transition whitespace-nowrap disabled:opacity-60"
          >
            {savingVideo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Upload Video HP
          </button>

          <button
            type="button"
            onClick={() => setAiModalOpen(true)}
            className="min-h-[48px] inline-flex items-center gap-1.5 rounded-[12px] border border-[#8B7CF6] bg-[#8B7CF6]/20 px-3.5 text-xs sm:text-sm font-extrabold text-[#E2DCFF] cursor-pointer hover:bg-[#8B7CF6] hover:text-[#0F1117] transition whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4" />
            Buat Slide AI
          </button>

          <button
            type="button"
            onClick={onOpenCreateProject}
            className="min-h-[48px] inline-flex items-center gap-1.5 rounded-[12px] bg-[#3B6FE0] px-4 text-xs sm:text-sm font-extrabold text-white cursor-pointer hover:bg-[#4D80EC] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Proyek Baru
          </button>

          {projects.length > 1 && (
            <button
              type="button"
              onClick={() => setDeleteTarget(project)}
              aria-label="Hapus proyek ini"
              className="grid h-12 w-12 place-items-center rounded-[12px] border border-[#FF4D4F]/60 bg-[#FF4D4F]/20 text-[#FF8587] cursor-pointer hover:bg-[#FF4D4F] hover:text-white transition"
            >
              <Trash2 className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {/* Inline feedback banner */}
      {(saveFeedback || errorFeedback) && (
        <div
          className={`flex items-center gap-2 rounded-[14px] border px-3.5 py-2.5 text-xs font-extrabold ${
            errorFeedback
              ? 'border-[#FF4D4F]/60 bg-[#FF4D4F]/15 text-[#FF999A]'
              : 'border-[#38BDF8]/60 bg-[#38BDF8]/10 text-[#38BDF8]'
          }`}
        >
          {errorFeedback ? (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span className="flex-1">{errorFeedback || saveFeedback}</span>
        </div>
      )}

      {/* Uploaded Video Editor Section */}
      {uploadedVideoUrl && (
        <section className="rounded-[20px] border border-[#38BDF8] bg-[#171A23] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2 min-w-0">
              <Film className="h-5 w-5 text-[#38BDF8] shrink-0" />
              <span className="truncate">Editor Video Galeri: {uploadedVideoName}</span>
            </h3>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-[11px] font-bold text-[#38BDF8]">Tersimpan di HP</span>
              <button
                type="button"
                onClick={() => void handleRemoveVideo()}
                className="text-xs font-bold text-[#FF8587] bg-transparent border-none cursor-pointer hover:underline"
              >
                Hapus Video
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-6 flex justify-center bg-[#0F1117] rounded-[16px] p-3 border border-[#2E3446]">
              <div className="relative w-full max-w-[280px] aspect-[9/16] rounded-[14px] overflow-hidden bg-black flex items-center justify-center">
                <video
                  ref={videoElementRef}
                  src={uploadedVideoUrl}
                  controls
                  playsInline
                  muted={videoMuted}
                  onLoadedMetadata={(e) => {
                    const dur = e.currentTarget.duration || 0;
                    e.currentTarget.playbackRate = videoPlaybackRate;
                    setVideoDuration(dur);
                    setTrimStart(0);
                    setTrimEnd(dur);
                  }}
                  onTimeUpdate={(e) => {
                    const el = e.currentTarget;
                    if (trimEnd > 0 && trimEnd < (el.duration || 0) - 0.05 && el.currentTime >= trimEnd) {
                      el.pause();
                      el.currentTime = trimStart;
                    }
                  }}
                  onEnded={(e) => {
                    e.currentTarget.currentTime = trimStart || 0;
                  }}
                  onPlay={(e) => {
                    const el = e.currentTarget;
                    el.playbackRate = videoPlaybackRate;
                    const maxEdge = trimEnd > 0 ? trimEnd : el.duration || 0;
                    if (maxEdge > 0 && (el.currentTime < trimStart || el.currentTime >= maxEdge - 0.05)) {
                      el.currentTime = trimStart;
                    }
                  }}
                  style={{filter: filterStyleMap[videoFilter]}}
                  className="w-full h-full object-cover"
                />
                {videoCaption && (
                  <div className="absolute bottom-12 left-3 right-3 rounded-[10px] bg-black/75 px-3 py-1.5 text-center text-xs font-extrabold text-white pointer-events-none">
                    {videoCaption}
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div>
                <label htmlFor="vid-caption" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
                  Teks Caption / Watermark Video
                </label>
                <input
                  id="vid-caption"
                  type="text"
                  value={videoCaption}
                  onChange={(e) => setVideoCaption(e.target.value)}
                  className="w-full min-h-[44px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-xs font-bold text-white"
                />
              </div>

              {videoDuration > 1 && (
                <div className="rounded-[12px] border border-[#2E3446] bg-[#0F1117] p-3 space-y-2">
                  <div className="flex justify-between text-xs font-extrabold text-[#38BDF8]">
                    <span>Potong Durasi Pratinjau</span>
                    <span className="tabular-nums text-white">
                      {trimStart.toFixed(1)}d – {trimEnd.toFixed(1)}d
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="text-[11px] font-bold text-[#A6AFC4]">
                      Mulai ({trimStart.toFixed(1)}d)
                      <input
                        type="range"
                        min={0}
                        max={Math.max(0, trimEnd - 0.5)}
                        step={0.1}
                        value={trimStart}
                        onChange={(e) => {
                          const next = Number(e.target.value);
                          setTrimStart(next);
                          if (videoElementRef.current) {
                            videoElementRef.current.currentTime = next;
                          }
                        }}
                        className="w-full accent-[#38BDF8] mt-1"
                      />
                    </label>
                    <label className="text-[11px] font-bold text-[#A6AFC4]">
                      Akhir ({trimEnd.toFixed(1)}d)
                      <input
                        type="range"
                        min={Math.min(videoDuration, trimStart + 0.5)}
                        max={videoDuration}
                        step={0.1}
                        value={trimEnd}
                        onChange={(e) => setTrimEnd(Number(e.target.value))}
                        className="w-full accent-[#8B7CF6] mt-1"
                      />
                    </label>
                  </div>
                </div>
              )}

              <div>
                <span className="block text-xs font-extrabold text-[#38BDF8] mb-1">
                  Kecepatan Putar ({videoPlaybackRate}x)
                </span>
                <div className="flex gap-1.5">
                  {[0.5, 1, 1.5, 2].map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setVideoPlaybackRate(spd)}
                      className={`flex-1 min-h-[38px] rounded-[10px] border text-xs font-extrabold cursor-pointer ${
                        videoPlaybackRate === spd
                          ? 'bg-[#38BDF8] border-[#38BDF8] text-[#0F1117]'
                          : 'bg-[#0F1117] border-[#2E3446] text-white hover:border-[#38BDF8]'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-extrabold text-[#38BDF8] mb-1">Filter Warna</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {([
                    {id: 'normal', label: 'Normal'},
                    {id: 'cinematic', label: 'Sinematik'},
                    {id: 'vibrant', label: 'Tajam'},
                    {id: 'bw', label: 'B&W'},
                  ] as const).map((flt) => (
                    <button
                      key={flt.id}
                      type="button"
                      onClick={() => setVideoFilter(flt.id)}
                      className={`min-h-[38px] rounded-[10px] border text-[11px] font-extrabold cursor-pointer ${
                        videoFilter === flt.id
                          ? 'bg-[#3B6FE0] border-[#5B8DEF] text-white'
                          : 'bg-[#0F1117] border-[#2E3446] text-[#A6AFC4]'
                      }`}
                    >
                      {flt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleReplayUploadedVideo}
                    className="min-h-[42px] inline-flex items-center gap-1.5 rounded-[10px] border border-[#38BDF8] bg-[#202431] px-3 text-xs font-extrabold text-[#38BDF8] cursor-pointer hover:bg-[#38BDF8] hover:text-[#0F1117] transition"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Ulangi Video
                  </button>
                  <button
                    type="button"
                    onClick={() => setVideoMuted((m) => !m)}
                    className="min-h-[42px] inline-flex items-center gap-1.5 rounded-[10px] border border-[#2E3446] bg-[#202431] px-3 text-xs font-extrabold text-white cursor-pointer"
                  >
                    {videoMuted ? (
                      <VolumeX className="h-4 w-4 text-[#FF8587]" />
                    ) : (
                      <Volume2 className="h-4 w-4 text-[#38BDF8]" />
                    )}
                    {videoMuted ? 'Audio Senyap' : 'Audio Aktif'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onGoPublish}
                  className="min-h-[42px] inline-flex items-center gap-1.5 rounded-[10px] bg-[#3B6FE0] px-4 text-xs font-extrabold text-white cursor-pointer hover:bg-[#4D80EC]"
                >
                  <Rocket className="h-4 w-4" />
                  Lanjut Upload 1-Klik
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Slide Order Strip */}
      <section className="rounded-[18px] border border-[#2E3446] bg-[#171A23] p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-extrabold text-[#38BDF8] flex items-center gap-1.5">
            <ListVideo className="h-4 w-4" />
            Urutan Slide ({project.slides.length})
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => handleMoveSlide(safeIdx, -1)}
              aria-label="Geser slide ke kiri"
              className="min-h-[34px] inline-flex items-center gap-1 rounded-[10px] border border-[#2E3446] bg-[#202431] px-2.5 text-[11px] font-extrabold text-white cursor-pointer disabled:opacity-40 hover:border-[#38BDF8]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Geser
            </button>
            <button
              type="button"
              disabled={safeIdx >= project.slides.length - 1}
              onClick={() => handleMoveSlide(safeIdx, 1)}
              aria-label="Geser slide ke kanan"
              className="min-h-[34px] inline-flex items-center gap-1 rounded-[10px] border border-[#2E3446] bg-[#202431] px-2.5 text-[11px] font-extrabold text-white cursor-pointer disabled:opacity-40 hover:border-[#38BDF8]"
            >
              Geser
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleAddSlide}
              className="min-h-[34px] inline-flex items-center gap-1 rounded-[10px] bg-[#3B6FE0] px-2.5 text-[11px] font-extrabold text-white cursor-pointer hover:bg-[#4D80EC]"
            >
              <Plus className="h-3.5 w-3.5" />
              Slide
            </button>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {project.slides.map((s, idx) => {
            const active = idx === safeIdx;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  stopAllVoicePlayback();
                  setSlideIdx(idx);
                  setIsPlaying(false);
                  setPlayAllMode(false);
                  setActiveWordIdx(-1);
                  setAnimReplayKey((k) => k + 1);
                }}
                className={`shrink-0 w-[136px] rounded-[12px] border p-2 text-left cursor-pointer transition ${
                  active
                    ? 'border-[#38BDF8] bg-[#38BDF8]/15'
                    : 'border-[#2E3446] bg-[#0F1117] hover:border-[#5B8DEF]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span
                    className={`text-[10px] font-extrabold ${
                      active ? 'text-[#38BDF8]' : 'text-[#A6AFC4]'
                    }`}
                  >
                    {s.label}
                  </span>
                  <div className="flex items-center gap-1">
                    {s.hasVoiceRecording && <Mic className="h-3 w-3 text-[#38BDF8]" />}
                    {s.presenterImageUrl && <User className="h-3 w-3 text-[#F5B951]" />}
                    {s.imageUrl && <ImageIcon className="h-3 w-3 text-[#8B7CF6]" />}
                  </div>
                </div>
                <div className="truncate text-[11px] font-bold text-white">
                  {s.title || 'Tanpa judul'}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Live Stage Preview */}
        <section className="lg:col-span-6 rounded-[20px] border border-[#2E3446] bg-[#171A23] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-white">Pratinjau Panggung</h2>
              <p className="text-[11px] font-semibold text-[#A6AFC4]">
                {project.category} · {project.ratio} · {project.updatedAt}
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#A6AFC4] tabular-nums">
              <button
                type="button"
                aria-label="Slide sebelumnya"
                disabled={safeIdx === 0}
                onClick={() => {
                  stopAllVoicePlayback();
                  setSlideIdx((i) => Math.max(0, i - 1));
                  setIsPlaying(false);
                  setPlayAllMode(false);
                  setAnimReplayKey((k) => k + 1);
                }}
                className="grid h-9 w-9 place-items-center rounded-[10px] border border-[#2E3446] bg-[#202431] text-white cursor-pointer disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2">
                {safeIdx + 1} / {project.slides.length}
              </span>
              <button
                type="button"
                aria-label="Slide berikutnya"
                disabled={safeIdx >= project.slides.length - 1}
                onClick={() => {
                  stopAllVoicePlayback();
                  setSlideIdx((i) => Math.min(project.slides.length - 1, i + 1));
                  setIsPlaying(false);
                  setPlayAllMode(false);
                  setAnimReplayKey((k) => k + 1);
                }}
                className="grid h-9 w-9 place-items-center rounded-[10px] border border-[#2E3446] bg-[#202431] text-white cursor-pointer disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-center rounded-[18px] border border-[#2E3446] bg-[#0F1117] p-4 min-h-[300px]">
            <div
              style={stageStyle}
              className={`relative overflow-hidden rounded-[18px] border-[2.5px] flex flex-col justify-between p-4 transition-all duration-300 ${stageRatioClass} ${
                !customBg
                  ? project.theme === 'edukasi'
                    ? 'theme-edukasi'
                    : project.theme === 'darkgold'
                      ? 'theme-darkgold'
                      : 'theme-modern'
                  : ''
              }`}
            >
              {currentSlide.imageUrl && (
                <>
                  <img
                    src={currentSlide.imageUrl}
                    alt={`Latar ${currentSlide.label}`}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/60 to-black/80" />
                </>
              )}

              <div className="relative z-10 flex items-center justify-between gap-2">
                <span
                  style={{
                    backgroundColor: effectiveAccent,
                    color: effectiveAccentText,
                  }}
                  className="inline-block rounded-full px-2.5 py-1 text-[11px] font-extrabold"
                >
                  {currentSlide.label}
                </span>
                {showWatermark && (
                  <span style={{color: effectiveAccent}} className="text-[11px] font-extrabold">
                    SlidePulse Studio
                  </span>
                )}
              </div>

              <div
                key={`${currentSlide.id}-${animReplayKey}`}
                className={`relative z-10 my-auto py-2 ${ANIM_CLASS_MAP[currentAnimation]}`}
              >
                <h3 className="text-base sm:text-lg font-extrabold leading-tight mb-2.5 text-balance">
                  {currentSlide.title}
                </h3>
                <div className="space-y-1.5">
                  {currentSlide.bullets.map((b, i) => {
                    const shown = !isPlaying || i < shownBullets;
                    return (
                      <div
                        key={i}
                        style={{
                          borderLeft: `3px solid ${effectiveAccent}`,
                        }}
                        className={`rounded-[10px] px-2.5 py-1.5 text-[12px] font-bold transition-all duration-300 ${
                          isLightStage
                            ? 'bg-black/10 text-[#0F1117]'
                            : 'bg-[#0F1117]/65 text-white'
                        } ${shown ? 'opacity-100 translate-x-0' : 'opacity-25 -translate-x-2'}`}
                      >
                        {b || 'Tulis poin di panel editor'}
                      </div>
                    );
                  })}
                </div>
              </div>

              {currentSlide.presenterImageUrl && (
                <div
                  className={`absolute z-20 pointer-events-none ${
                    currentPresenterPos === 'bottom-right'
                      ? autoKaraoke
                        ? 'right-3 bottom-16'
                        : 'right-3 bottom-3'
                      : currentPresenterPos === 'bottom-left'
                        ? autoKaraoke
                          ? 'left-3 bottom-16'
                          : 'left-3 bottom-3'
                        : currentPresenterPos === 'top-right'
                          ? 'right-3 top-11'
                          : 'left-1/2 -translate-x-1/2 bottom-16'
                  }`}
                >
                  <div
                    style={{borderColor: effectiveAccent}}
                    className={`h-14 w-14 sm:h-16 sm:w-16 rounded-full border-[3px] overflow-hidden shadow-lg bg-[#0F1117] ${
                      isPlaying ? 'presenter-talking' : ''
                    }`}
                  >
                    <img
                      src={currentSlide.presenterImageUrl}
                      alt="Foto pemilik platform"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              )}

              {autoKaraoke && (
                <div className="relative z-10 rounded-[12px] border border-white/15 bg-[#0F1117]/90 px-2.5 py-2 text-center text-[11px] font-bold text-white leading-snug">
                  {words.map((word, wIdx) => (
                    <span
                      key={`${word}-${wIdx}`}
                      style={
                        wIdx === activeWordIdx
                          ? {backgroundColor: effectiveAccent, color: effectiveAccentText}
                          : undefined
                      }
                      className={`inline-block mr-1 transition-colors ${
                        wIdx === activeWordIdx ? 'rounded px-1' : ''
                      }`}
                    >
                      {word}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <audio ref={playbackAudioRef} className="hidden" />

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 py-2 text-[11px] font-bold text-[#A6AFC4]">
            <span className="inline-flex items-center gap-1.5 text-white">
              {currentVoiceMode === 'ai' ? (
                <AudioLines className="h-3.5 w-3.5 text-[#38BDF8]" />
              ) : currentVoiceMode === 'recording' ? (
                <Mic className="h-3.5 w-3.5 text-[#F5B951]" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-[#FF8587]" />
              )}
              {currentVoiceMode === 'ai'
                ? 'Suara AI Aktif'
                : currentVoiceMode === 'recording'
                  ? currentSlide.hasVoiceRecording
                    ? 'Rekaman Pemilik Siap'
                    : 'Belum Ada Rekaman'
                  : 'Mode Senyap'}
            </span>
            <span>
              Animasi: <strong className="text-[#38BDF8]">{ANIMATION_OPTIONS.find((a) => a.id === currentAnimation)?.label}</strong>
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handlePlayToggle}
              className="min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-[12px] bg-[#38BDF8] px-3 text-xs sm:text-sm font-extrabold text-[#0F1117] cursor-pointer hover:opacity-90"
            >
              {isPlaying && !playAllMode ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {isPlaying && !playAllMode ? 'Jeda' : 'Putar'}
            </button>
            <button
              type="button"
              onClick={handlePlayAllToggle}
              className="min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-[12px] border border-[#8B7CF6] bg-[#8B7CF6]/20 px-3 text-xs sm:text-sm font-extrabold text-[#E2DCFF] cursor-pointer hover:bg-[#8B7CF6] hover:text-[#0F1117]"
            >
              {isPlaying && playAllMode ? <Pause className="h-4 w-4" /> : <ListVideo className="h-4 w-4" />}
              {isPlaying && playAllMode ? 'Stop' : 'Semua'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Putar ulang semua slide dari awal"
              className="min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-[12px] border border-[#2E3446] bg-[#202431] px-3 text-xs sm:text-sm font-extrabold text-white cursor-pointer hover:border-[#38BDF8]"
            >
              <RotateCcw className="h-4 w-4" />
              Ulangi
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isExporting}
              onClick={() => void handleExportVideo()}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#3B6FE0] px-4 text-sm font-extrabold text-white cursor-pointer hover:bg-[#4D80EC] disabled:opacity-60 transition"
            >
              {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Video className="h-4 w-4" />}
              {isExporting ? `Ekspor ${exportProgress}%` : 'Ekspor Video (.webm)'}
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadFrame()}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-[14px] border border-[#2E3446] bg-[#0F1117] px-4 text-sm font-extrabold text-white cursor-pointer hover:border-[#5B8DEF]"
            >
              <Download className="h-4 w-4" />
              Unduh PNG
            </button>
          </div>

          {isExporting && (
            <div className="space-y-1.5 rounded-[12px] border border-[#3B6FE0]/50 bg-[#0F1117] p-3">
              <div className="flex justify-between text-xs font-bold text-[#38BDF8]">
                <span>{exportLabel}</span>
                <span className="tabular-nums">{exportProgress}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#202431] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#3B6FE0] via-[#8B7CF6] to-[#38BDF8] transition-all duration-150"
                  style={{width: `${exportProgress}%`}}
                />
              </div>
            </div>
          )}
        </section>

        {/* Panel Editor Slide */}
        <section className="lg:col-span-6 rounded-[20px] border border-[#2E3446] bg-[#171A23] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-white">Editor {currentSlide.label}</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAddSlide}
                className="min-h-[40px] inline-flex items-center gap-1 rounded-[12px] border border-[#2E3446] bg-[#202431] px-3 text-xs font-extrabold text-white cursor-pointer hover:border-[#38BDF8]"
              >
                <Plus className="h-4 w-4" />
                Slide
              </button>
              <button
                type="button"
                disabled={project.slides.length <= 1}
                onClick={handleRemoveSlide}
                className="min-h-[40px] inline-flex items-center gap-1 rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-xs font-extrabold text-[#FF8587] cursor-pointer disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" />
                Hapus
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <span className="block text-[13px] font-extrabold text-[#38BDF8] mb-1.5">
                Rasio Video
              </span>
              <div className="flex gap-1.5">
                {RATIO_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateProject({...project, ratio: opt.id})}
                    className={`flex-1 min-h-[44px] rounded-[12px] border text-xs font-extrabold cursor-pointer transition whitespace-nowrap ${
                      project.ratio === opt.id
                        ? 'bg-[#38BDF8] border-[#38BDF8] text-[#0F1117]'
                        : 'bg-[#0F1117] border-[#2E3446] text-white hover:border-[#38BDF8]'
                    }`}
                  >
                    {opt.id}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-[13px] font-extrabold text-[#38BDF8] mb-1.5">
                Tema Visual
              </span>
              <div className="flex gap-1.5">
                {THEME_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateProject({...project, theme: opt.id})}
                    className={`flex-1 min-h-[44px] rounded-[12px] border px-1.5 text-xs font-extrabold cursor-pointer transition whitespace-nowrap ${
                      project.theme === opt.id
                        ? 'bg-[#3B6FE0] border-[#5B8DEF] text-white'
                        : 'bg-[#0F1117] border-[#2E3446] text-[#A6AFC4] hover:border-[#5B8DEF]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="project-title" className="block text-[13px] font-extrabold text-[#38BDF8] mb-1">
              Judul Proyek
            </label>
            <input
              id="project-title"
              type="text"
              value={project.title}
              onChange={(e) => onUpdateProject({...project, title: e.target.value})}
              className="w-full min-h-[48px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3.5 text-[15px] font-bold text-white focus:border-[#38BDF8]"
            />
          </div>

          <div>
            <label htmlFor="slide-title" className="block text-[13px] font-extrabold text-[#38BDF8] mb-1">
              Judul {currentSlide.label}
            </label>
            <input
              id="slide-title"
              type="text"
              value={currentSlide.title}
              onChange={(e) => updateSlideField({title: e.target.value})}
              className="w-full min-h-[48px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3.5 text-[15px] font-bold text-white focus:border-[#38BDF8]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-extrabold text-[#38BDF8]">
                Poin Utama ({currentSlide.bullets.length}/5)
              </span>
              {currentSlide.bullets.length < 5 && (
                <button
                  type="button"
                  onClick={handleAddBullet}
                  className="text-xs font-extrabold text-[#38BDF8] bg-transparent border-none cursor-pointer hover:underline inline-flex items-center gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Poin
                </button>
              )}
            </div>
            {currentSlide.bullets.map((bullet, bIdx) => (
              <div key={bIdx} className="flex items-center gap-2">
                <input
                  type="text"
                  aria-label={`Poin ${bIdx + 1}`}
                  value={bullet}
                  onChange={(e) => updateBullet(bIdx, e.target.value)}
                  className="flex-1 min-h-[46px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3.5 text-[14px] font-bold text-white focus:border-[#38BDF8]"
                />
                {currentSlide.bullets.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Hapus poin ${bIdx + 1}`}
                    onClick={() => handleRemoveBullet(bIdx)}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] border border-[#2E3446] bg-[#0F1117] text-[#FF8587] cursor-pointer hover:border-[#FF4D4F]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div>
            <label htmlFor="slide-narration" className="block text-[13px] font-extrabold text-[#38BDF8] mb-1">
              Naskah Narasi / Teks Karaoke
            </label>
            <textarea
              id="slide-narration"
              rows={3}
              value={currentSlide.narration}
              onChange={(e) => updateSlideField({narration: e.target.value})}
              className="w-full min-h-[82px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3.5 py-2.5 text-[14px] font-bold text-white resize-y focus:border-[#38BDF8]"
            />
          </div>

          {/* Voice Narration (AI Reader or Owner Recording) */}
          <div className="rounded-[14px] border border-[#2E3446] bg-[#0F1117] p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#38BDF8] inline-flex items-center gap-1.5">
                <AudioLines className="h-4 w-4" />
                Suara Narasi Slide (AI / Rekaman Pemilik)
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {VOICE_MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    stopAllVoicePlayback();
                    updateSlideField({voiceMode: opt.id});
                  }}
                  className={`min-h-[38px] rounded-[10px] border px-2 text-[11px] font-extrabold cursor-pointer transition ${
                    currentVoiceMode === opt.id
                      ? 'border-[#38BDF8] bg-[#38BDF8] text-[#0F1117]'
                      : 'border-[#2E3446] bg-[#171A23] text-[#A6AFC4] hover:border-[#38BDF8] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {currentVoiceMode === 'ai' && (
              <div className="space-y-2.5">
                {availableVoices.length > 0 && (
                  <label className="block text-[11px] font-bold text-[#A6AFC4]">
                    Pilihan Suara Perangkat
                    <select
                      value={selectedVoiceKey}
                      onChange={(e) => setSelectedVoiceKey(e.target.value)}
                      className="mt-1 w-full min-h-[40px] rounded-[10px] border border-[#2E3446] bg-[#171A23] px-2.5 text-xs font-bold text-white"
                    >
                      {availableVoices.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.voice.name} ({item.voice.lang})
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <div className="space-y-1.5">
                  <span className="block text-[11px] font-bold text-[#A6AFC4]">
                    Karakter Suara Pemilik Platform
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {VOICE_PERSONA_PRESETS.map((preset) => {
                      const active =
                        Math.abs(currentVoiceRate - preset.rate) < 0.03 &&
                        Math.abs(currentVoicePitch - preset.pitch) < 0.03;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            updateSlideField({
                              voiceRate: preset.rate,
                              voicePitch: preset.pitch,
                            })
                          }
                          className={`min-h-[36px] rounded-[9px] border px-1.5 text-[10px] font-extrabold cursor-pointer transition ${
                            active
                              ? 'border-[#F5B951] bg-[#F5B951]/20 text-[#F5B951]'
                              : 'border-[#2E3446] bg-[#171A23] text-[#A6AFC4] hover:border-[#F5B951] hover:text-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="block text-[11px] font-bold text-[#A6AFC4]">
                  Kecepatan Baca AI ({currentVoiceRate.toFixed(2)}x · Tenang)
                  <input
                    type="range"
                    min={0.6}
                    max={1.15}
                    step={0.02}
                    value={currentVoiceRate}
                    onChange={(e) => updateSlideField({voiceRate: Number(e.target.value)})}
                    className="mt-1 w-full accent-[#38BDF8]"
                  />
                </label>

                <label className="block text-[11px] font-bold text-[#A6AFC4]">
                  Kedalaman Nada / Umur Suara ({currentVoicePitch.toFixed(2)})
                  <input
                    type="range"
                    min={0.6}
                    max={1.15}
                    step={0.02}
                    value={currentVoicePitch}
                    onChange={(e) => updateSlideField({voicePitch: Number(e.target.value)})}
                    className="mt-1 w-full accent-[#F5B951]"
                  />
                </label>

                <button
                  type="button"
                  onClick={handleTestAiVoice}
                  className="min-h-[40px] w-full inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-[#38BDF8] bg-[#202431] px-3 text-xs font-extrabold text-[#38BDF8] cursor-pointer hover:bg-[#38BDF8] hover:text-[#0F1117] transition"
                >
                  {isTestingVoice ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-4 w-4" />}
                  {isTestingVoice ? 'Hentikan Tes Suara' : 'Tes Suara AI'}
                </button>

                <p className="text-[11px] font-semibold text-[#A6AFC4] leading-relaxed">
                  Suara AI membaca langsung saat diputar; untuk suara ikut tersimpan di dalam file ekspor video <strong className="text-white">.webm</strong>, gunakan mode <strong className="text-[#F5B951]">Rekaman Pemilik</strong>.
                </p>
              </div>
            )}

            {currentVoiceMode === 'recording' && (
              <div className="space-y-2.5">
                <input
                  ref={voiceUploadInputRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => void handleVoiceFileSelected(e)}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => void handleStartVoiceRecording()}
                    className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-[10px] px-3 text-xs font-extrabold cursor-pointer transition ${
                      isRecordingVoice
                        ? 'bg-[#FF4D4F] text-white'
                        : 'bg-[#F5B951] text-[#0F1117] hover:opacity-90'
                    }`}
                  >
                    {isRecordingVoice ? (
                      <>
                        <Square className="h-3.5 w-3.5" />
                        Stop ({recordingSeconds}d)
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4" />
                        Rekam Suara
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => voiceUploadInputRef.current?.click()}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-[#2E3446] bg-[#202431] px-3 text-xs font-extrabold text-white cursor-pointer hover:border-[#38BDF8]"
                  >
                    <Upload className="h-4 w-4" />
                    Upload Audio
                  </button>
                </div>

                {voiceAudioUrl && voiceAudioSlideKey === currentAudioKey ? (
                  <div className="space-y-2 rounded-[10px] border border-[#2E3446] bg-[#171A23] p-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="truncate font-bold text-[#38BDF8]">
                        {currentSlide.voiceRecordingName || 'Rekaman pemilik tersimpan'}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleDeleteVoiceRecording()}
                        className="shrink-0 font-bold text-[#FF8587] bg-transparent border-none cursor-pointer hover:underline"
                      >
                        Hapus
                      </button>
                    </div>
                    <audio controls src={voiceAudioUrl} className="w-full h-9" />
                  </div>
                ) : (
                  <p className="text-[11px] font-semibold text-[#A6AFC4]">
                    Rekam langsung lewat mikrofon atau unggah file audio pemilik. Tersimpan permanen di perangkat dan ikut masuk ke ekspor video <strong className="text-white">.webm</strong>.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Slide Motion Animation */}
          <div className="rounded-[14px] border border-[#2E3446] bg-[#0F1117] p-3 space-y-2.5">
            <span className="text-xs font-extrabold text-[#38BDF8] inline-flex items-center gap-1.5">
              <Wand2 className="h-4 w-4" />
              Animasi Gerak Slide
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {ANIMATION_OPTIONS.map((anim) => (
                <button
                  key={anim.id}
                  type="button"
                  onClick={() => {
                    updateSlideField({animation: anim.id});
                    setAnimReplayKey((k) => k + 1);
                  }}
                  className={`min-h-[38px] rounded-[10px] border px-2 text-[11px] font-extrabold cursor-pointer transition ${
                    currentAnimation === anim.id
                      ? 'border-[#8B7CF6] bg-[#8B7CF6] text-[#0F1117]'
                      : 'border-[#2E3446] bg-[#171A23] text-[#A6AFC4] hover:border-[#8B7CF6] hover:text-white'
                  }`}
                >
                  {anim.label}
                </button>
              ))}
            </div>
          </div>

          {/* Owner Presenter Photo */}
          <div className="rounded-[14px] border border-[#2E3446] bg-[#0F1117] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#38BDF8] inline-flex items-center gap-1.5">
                <User className="h-4 w-4" />
                Foto Pemilik / Presenter
              </span>
              <input
                ref={presenterInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handlePresenterImageSelected(e)}
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {ownerAvatarUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      updateSlideField({
                        presenterImageUrl: ownerAvatarUrl,
                        presenterPosition: currentSlide.presenterPosition ?? 'bottom-right',
                      })
                    }
                    className="min-h-[34px] rounded-[9px] border border-[#F5B951]/70 bg-[#F5B951]/15 px-2.5 text-[11px] font-extrabold text-[#F5B951] cursor-pointer hover:bg-[#F5B951] hover:text-[#0F1117]"
                  >
                    Pakai Foto Profil
                  </button>
                )}
                <button
                  type="button"
                  disabled={uploadingPresenter}
                  onClick={() => presenterInputRef.current?.click()}
                  className="min-h-[34px] inline-flex items-center gap-1 rounded-[9px] border border-[#38BDF8] bg-[#202431] px-2.5 text-[11px] font-extrabold text-[#38BDF8] cursor-pointer hover:bg-[#38BDF8] hover:text-[#0F1117] disabled:opacity-60"
                >
                  {uploadingPresenter ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  Upload Foto
                </button>
              </div>
            </div>

            {currentSlide.presenterImageUrl && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={currentSlide.presenterImageUrl}
                      alt="Pratinjau foto pemilik"
                      className="h-12 w-12 rounded-full object-cover border-2 border-[#38BDF8]"
                    />
                    <p className="text-[11px] font-semibold text-[#A6AFC4]">
                      Foto tampil melingkar &amp; berdenyut halus saat slide dibaca.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateSlideField({presenterImageUrl: undefined})}
                    className="text-xs font-bold text-[#FF8587] bg-transparent border-none cursor-pointer hover:underline shrink-0"
                  >
                    Hapus
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {PRESENTER_POS_OPTIONS.map((pos) => (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => updateSlideField({presenterPosition: pos.id})}
                      className={`min-h-[34px] rounded-[9px] border px-2 text-[11px] font-extrabold cursor-pointer transition ${
                        currentPresenterPos === pos.id
                          ? 'border-[#38BDF8] bg-[#38BDF8]/20 text-[#38BDF8]'
                          : 'border-[#2E3446] bg-[#171A23] text-[#A6AFC4] hover:border-[#38BDF8]'
                      }`}
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Slide Background Image */}
          <div className="rounded-[14px] border border-[#2E3446] bg-[#0F1117] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#38BDF8] inline-flex items-center gap-1.5">
                <ImageIcon className="h-4 w-4" />
                Gambar Latar Slide
              </span>
              <input
                ref={slideImageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleSlideImageSelected(e)}
              />
              <div className="flex items-center gap-2">
                {currentSlide.imageUrl && (
                  <button
                    type="button"
                    onClick={() => updateSlideField({imageUrl: undefined})}
                    className="text-xs font-bold text-[#FF8587] bg-transparent border-none cursor-pointer hover:underline"
                  >
                    Hapus
                  </button>
                )}
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => slideImageInputRef.current?.click()}
                  className="min-h-[36px] inline-flex items-center gap-1.5 rounded-[10px] border border-[#38BDF8] bg-[#202431] px-3 text-xs font-extrabold text-[#38BDF8] cursor-pointer hover:bg-[#38BDF8] hover:text-[#0F1117] disabled:opacity-60"
                >
                  {uploadingImage ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  {currentSlide.imageUrl ? 'Ganti Gambar' : 'Upload Gambar'}
                </button>
              </div>
            </div>
            {currentSlide.imageUrl && (
              <div className="flex items-center gap-3">
                <img
                  src={currentSlide.imageUrl}
                  alt="Pratinjau gambar latar"
                  className="h-14 w-20 rounded-[10px] object-cover border border-[#2E3446]"
                />
                <p className="text-[11px] font-semibold text-[#A6AFC4]">
                  Gambar dikompresi otomatis &amp; tersimpan permanen di IndexedDB agar ringan di HP.
                </p>
              </div>
            )}
          </div>

          {/* Custom Slide Colors */}
          <div className="rounded-[14px] border border-[#2E3446] bg-[#0F1117] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#38BDF8] inline-flex items-center gap-1.5">
                <Palette className="h-4 w-4" />
                Warna Kustom Slide
              </span>
              {(customBg || customText || customAccent) && (
                <button
                  type="button"
                  onClick={() =>
                    updateSlideField({
                      bgColor: undefined,
                      textColor: undefined,
                      accentColor: undefined,
                    })
                  }
                  className="text-xs font-bold text-[#A6AFC4] bg-transparent border-none cursor-pointer hover:text-white hover:underline"
                >
                  Reset Tema
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="flex flex-col gap-1 text-[11px] font-bold text-[#A6AFC4]">
                Latar
                <input
                  type="color"
                  aria-label="Warna latar slide"
                  value={customBg || defaults.bgStart}
                  onChange={(e) => updateSlideField({bgColor: e.target.value})}
                  className="h-10 w-full cursor-pointer rounded-[10px] border border-[#2E3446] bg-transparent p-0.5"
                />
              </label>
              <label className="flex flex-col gap-1 text-[11px] font-bold text-[#A6AFC4]">
                Teks
                <input
                  type="color"
                  aria-label="Warna teks slide"
                  value={customText || defaults.textColor}
                  onChange={(e) => updateSlideField({textColor: e.target.value})}
                  className="h-10 w-full cursor-pointer rounded-[10px] border border-[#2E3446] bg-transparent p-0.5"
                />
              </label>
              <label className="flex flex-col gap-1 text-[11px] font-bold text-[#A6AFC4]">
                Aksen
                <input
                  type="color"
                  aria-label="Warna aksen slide"
                  value={customAccent || defaults.accentColor}
                  onChange={(e) => updateSlideField({accentColor: e.target.value})}
                  className="h-10 w-full cursor-pointer rounded-[10px] border border-[#2E3446] bg-transparent p-0.5"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {COLOR_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    updateSlideField({
                      bgColor: preset.bg,
                      textColor: preset.text,
                      accentColor: preset.accent,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#2E3446] bg-[#171A23] px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer hover:border-[#38BDF8]"
                >
                  <span
                    className="h-3 w-3 rounded-full border border-white/25"
                    style={{backgroundColor: preset.accent}}
                  />
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void handleSaveSnapshot()}
              className="min-h-[50px] inline-flex items-center justify-center gap-2 rounded-[14px] border border-[#38BDF8] bg-[#202431] px-4 text-sm font-extrabold text-[#38BDF8] cursor-pointer hover:bg-[#38BDF8] hover:text-[#0F1117] transition"
            >
              <Save className="h-4 w-4" />
              Simpan Proyek
            </button>

            <button
              type="button"
              onClick={onGoPublish}
              className="min-h-[50px] inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#3B6FE0] px-4 text-sm font-extrabold text-white cursor-pointer hover:bg-[#4D80EC] transition"
            >
              <Rocket className="h-4 w-4" />
              Lanjut Upload 1-Klik
            </button>
          </div>
        </section>
      </div>

      {/* Gemini AI Slide Generator Modal */}
      <AiSlideModal
        open={aiModalOpen}
        defaultTopic={project.title}
        onClose={() => setAiModalOpen(false)}
        onApplySlides={handleApplyAiSlides}
      />

      {/* Saved Projects List Modal */}
      {projectListOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-list-title"
          onClick={() => setProjectListOpen(false)}
        >
          <div
            className="w-full max-w-[540px] max-h-[85vh] flex flex-col rounded-t-[24px] sm:rounded-[24px] border border-[#2E3446] bg-[#171A23] p-5 gap-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 id="project-list-title" className="text-lg font-extrabold text-white">
                  Daftar Proyek Tersimpan ({projects.length})
                </h2>
                <p className="text-xs font-semibold text-[#A6AFC4]">
                  Semua proyek &amp; media tersimpan permanen di IndexedDB perangkat.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProjectListOpen(false)}
                aria-label="Tutup daftar proyek"
                className="grid h-10 w-10 place-items-center rounded-[12px] border border-[#2E3446] bg-[#202431] text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {projects.map((item) => {
                const isActive = item.id === project.id;
                return (
                  <div
                    key={item.id}
                    className={`rounded-[16px] border p-3.5 space-y-2 ${
                      isActive
                        ? 'border-[#38BDF8] bg-[#38BDF8]/10'
                        : 'border-[#2E3446] bg-[#0F1117]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-white truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] font-semibold text-[#A6AFC4] mt-0.5">
                          {item.category} · {item.ratio} · {item.slides.length} slide
                          {item.hasVideoBlob ? ' · Ada video HP' : ''}
                        </div>
                      </div>
                      {isActive && (
                        <span className="shrink-0 rounded-full bg-[#38BDF8] px-2 py-0.5 text-[10px] font-extrabold text-[#0F1117]">
                          Aktif
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectProject(item.id);
                          setProjectListOpen(false);
                        }}
                        className="min-h-[38px] flex-1 rounded-[10px] bg-[#3B6FE0] px-3 text-xs font-extrabold text-white cursor-pointer hover:bg-[#4D80EC]"
                      >
                        Buka
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProjectListOpen(false);
                          onOpenEditProject(item);
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1 rounded-[10px] border border-[#2E3446] bg-[#202431] px-3 text-xs font-extrabold text-white cursor-pointer hover:border-[#38BDF8]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      {projects.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setProjectListOpen(false);
                            setDeleteTarget(item);
                          }}
                          className="min-h-[38px] inline-flex items-center gap-1 rounded-[10px] border border-[#FF4D4F]/60 bg-[#FF4D4F]/15 px-3 text-xs font-extrabold text-[#FF999A] cursor-pointer hover:bg-[#FF4D4F] hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setProjectListOpen(false);
                onOpenCreateProject();
              }}
              className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#38BDF8] px-4 text-sm font-extrabold text-[#0F1117] cursor-pointer hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Buat Proyek Baru
            </button>
          </div>
        </div>
      )}

      {/* In-app Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-proj-title"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-[400px] rounded-[22px] border border-[#FF4D4F]/60 bg-[#171A23] p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-[#FF4D4F]/20 text-[#FF8587]">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h2 id="delete-proj-title" className="text-base font-extrabold text-white">
                  Hapus Proyek?
                </h2>
                <p className="text-xs font-semibold text-[#A6AFC4] mt-1">
                  Proyek <strong className="text-white">&ldquo;{deleteTarget.title}&rdquo;</strong> beserta slide dan video tersimpannya akan dihapus permanen dari perangkat ini.
                </p>
              </div>
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[44px] flex-1 rounded-[12px] border border-[#2E3446] bg-[#202431] px-4 text-sm font-extrabold text-white cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteProject(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="min-h-[44px] flex-1 rounded-[12px] bg-[#FF4D4F] px-4 text-sm font-extrabold text-white cursor-pointer hover:opacity-90"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
