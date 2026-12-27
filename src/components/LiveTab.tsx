import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Heart,
  Radio,
  Send,
  Gift,
  Users,
  Square,
  Play,
  ArrowLeft,
  Globe,
  ExternalLink,
  Share2,
  Copy,
  Check,
  KeyRound,
  Eye,
  EyeOff,
  Camera,
  CameraOff,
  Mic,
  MicOff,
  SwitchCamera,
  CircleDot,
  AlertCircle,
} from 'lucide-react';
import {
  INITIAL_PLATFORMS,
  formatRupiah,
  type CreatorProfile,
  type LiveChatMessage,
  type SocialPlatform,
} from '../types/studio';
import {
  buildWebShareUrl,
  getPlatformLiveUrl,
  getPlatformRegion,
  getPlatformUploadUrl,
  sanitizeHttpsUrl,
  shareViaDevice,
} from '../utils/socialPlatforms';

interface LiveTabProps {
  profile: CreatorProfile;
  isLive: boolean;
  messages: LiveChatMessage[];
  platforms: SocialPlatform[];
  onToggleLive: (next: boolean) => void;
  onToggleLivePlatform: (id: string) => void;
  onAddChatMessage: (msg: LiveChatMessage) => void;
  onReceiveGift: (giftName: string, amount: number) => void;
  onBackToPublish: () => void;
}

interface FloatingHeart {
  id: number;
  rightOffset: number;
  color: string;
}

const GIFT_PRESETS = [
  {name: 'Kopi Hangat', amount: 15000},
  {name: 'Lampu Studio', amount: 50000},
  {name: 'Mic Emas', amount: 100000},
];

const AUTO_COMMENTS = [
  {sender: 'Fajar S.', text: 'Penjelasannya gampang diikuti banget!'},
  {sender: 'Sari M.', text: 'Kapan buka kelas slide berikutnya kak?'},
  {sender: 'Alif K.', text: 'Boleh spil aplikasi rekam suara favoritnya?'},
  {sender: 'Nia R.', text: 'Halo dari Surabaya, ikut nyimak live!'},
];

export const LiveTab: React.FC<LiveTabProps> = ({
  profile,
  isLive,
  messages,
  platforms,
  onToggleLive,
  onToggleLivePlatform,
  onAddChatMessage,
  onReceiveGift,
  onBackToPublish,
}) => {
  const [seconds, setSeconds] = useState(0);
  const [viewers, setViewers] = useState(142);
  const [likes, setLikes] = useState(328);
  const [sessionGiftTotal, setSessionGiftTotal] = useState(0);
  const [hearts, setHearts] = useState<FloatingHeart[]>([]);
  const [draft, setDraft] = useState('');
  const [liveTopic, setLiveTopic] = useState('Bedah Slide Edukasi & Tips Suara Jernih');
  const [liveShareUrl, setLiveShareUrl] = useState(profile.portfolioUrl || '');
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');
  const [showRelayConfig, setShowRelayConfig] = useState(false);
  const [rtmpUrl, setRtmpUrl] = useState('');
  const [streamKey, setStreamKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [copiedRtmp, setCopiedRtmp] = useState(false);
  const chatListRef = useRef<HTMLDivElement | null>(null);

  // Real camera & microphone state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<BlobPart[]>([]);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [cameraError, setCameraError] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordNotice, setRecordNotice] = useState('');

  const defaultsMap = useMemo(
    () => new Map(INITIAL_PLATFORMS.map((p) => [p.id, p])),
    [],
  );

  const livePlatforms = useMemo(
    () => platforms.filter((p) => p.supportsLive || p.liveUrl || p.category === 'Live & Hiburan'),
    [platforms],
  );

  const activeLivePlatforms = useMemo(
    () => livePlatforms.filter((p) => p.liveEnabled ?? p.connected),
    [livePlatforms],
  );

  const inviteText = useMemo(() => {
    const channelList =
      activeLivePlatforms.length > 0
        ? `Platform: ${activeLivePlatforms.slice(0, 6).map((p) => p.name).join(', ')}${activeLivePlatforms.length > 6 ? ` (+${activeLivePlatforms.length - 6} lainnya)` : ''}`
        : '';
    return [
      `${isLive ? 'LIVE SEKARANG' : 'JADWAL LIVE'} — ${profile.name} (${profile.handle})`,
      liveTopic.trim(),
      channelList,
      '#SlidePulse #LiveStreaming #CreatorGlobal',
    ]
      .filter(Boolean)
      .join('\n');
  }, [isLive, profile.name, profile.handle, liveTopic, activeLivePlatforms]);

  useEffect(() => {
    if (!isLive) return;
    const timer = window.setInterval(() => {
      setSeconds((s) => s + 1);
      setViewers((v) => Math.max(80, v + (Math.random() > 0.45 ? 3 : -1)));
    }, 1000);

    const commentTimer = window.setInterval(() => {
      const sample = AUTO_COMMENTS[Math.floor(Math.random() * AUTO_COMMENTS.length)];
      onAddChatMessage({
        id: `auto-${Date.now()}`,
        sender: sample.sender,
        text: sample.text,
        timestamp: 'Baru saja',
      });
    }, 6500);

    return () => {
      window.clearInterval(timer);
      window.clearInterval(commentTimer);
    };
  }, [isLive, onAddChatMessage]);

  const stopCameraStream = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setCameraLoading(false);
    setIsRecording(false);
  };

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  // Ensure active stream stays attached when video element mounts/updates
  useEffect(() => {
    if (videoRef.current && streamRef.current && cameraActive) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
      }
      void videoRef.current.play().catch(() => undefined);
    }
  }, [cameraActive, videoEnabled, facingMode]);

  const startCamera = async (requestedFacing: 'user' | 'environment' = facingMode) => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Browser ini tidak mendukung akses kamera langsung. Pastikan halaman dibuka melalui HTTPS di Chrome, Safari, atau browser HP terbaru.',
      );
      return false;
    }

    setCameraLoading(true);
    setCameraError('');
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {facingMode: {ideal: requestedFacing}, width: {ideal: 1280}, height: {ideal: 720}},
          audio: true,
        });
      } catch {
        // Fallback jika mikrofon ditolak atau tidak ada: coba video saja
        stream = await navigator.mediaDevices.getUserMedia({
          video: {facingMode: {ideal: requestedFacing}},
          audio: false,
        });
      }

      streamRef.current = stream;
      setFacingMode(requestedFacing);
      setVideoEnabled(stream.getVideoTracks().length > 0);
      setMicEnabled(stream.getAudioTracks().length > 0);
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        void videoRef.current.play().catch(() => undefined);
      }
      return true;
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraError(
          'Izin kamera/mikrofon ditolak. Aktifkan izin kamera pada pengaturan browser lalu coba lagi.',
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError('Kamera tidak terdeteksi di perangkat ini. Anda tetap bisa live dengan tampilan avatar.');
      } else if (name === 'NotReadableError') {
        setCameraError('Kamera sedang digunakan aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.');
      } else {
        setCameraError('Gagal mengaktifkan kamera. Pastikan izin perangkat sudah diaktifkan.');
      }
      setCameraActive(false);
      return false;
    } finally {
      setCameraLoading(false);
    }
  };

  const handleToggleVideoTrack = () => {
    if (!streamRef.current) {
      void startCamera(facingMode);
      return;
    }
    const next = !videoEnabled;
    streamRef.current.getVideoTracks().forEach((track) => {
      track.enabled = next;
    });
    setVideoEnabled(next);
  };

  const handleToggleMicTrack = () => {
    if (!streamRef.current) return;
    const tracks = streamRef.current.getAudioTracks();
    if (tracks.length === 0) {
      setCameraError('Mikrofon belum tersedia atau izin audio belum diberikan.');
      return;
    }
    const next = !micEnabled;
    tracks.forEach((track) => {
      track.enabled = next;
    });
    setMicEnabled(next);
  };

  const handleFlipCamera = () => {
    const nextFacing = facingMode === 'user' ? 'environment' : 'user';
    if (cameraActive) {
      void startCamera(nextFacing);
    } else {
      setFacingMode(nextFacing);
    }
  };

  const handleToggleRecording = () => {
    if (!streamRef.current) {
      setCameraError('Aktifkan kamera terlebih dahulu sebelum merekam siaran.');
      return;
    }
    if (isRecording && recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
      setIsRecording(false);
      return;
    }
    if (typeof MediaRecorder === 'undefined') {
      setCameraError('Browser ini belum mendukung perekaman video live secara langsung.');
      return;
    }

    try {
      recordedChunksRef.current = [];
      const candidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
      const mimeType = candidates.find((t) => MediaRecorder.isTypeSupported(t));
      const recorder = mimeType
        ? new MediaRecorder(streamRef.current, {mimeType})
        : new MediaRecorder(streamRef.current);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, {
          type: recorder.mimeType || mimeType || 'video/webm',
        });
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `slidepulse-live-${Date.now()}.webm`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          window.setTimeout(() => URL.revokeObjectURL(url), 4000);
          setRecordNotice('Rekaman live (.webm) berhasil diunduh ke perangkat Anda.');
          window.setTimeout(() => setRecordNotice(''), 4000);
        }
        setIsRecording(false);
      };

      recorder.start(250);
      recorderRef.current = recorder;
      setIsRecording(true);
      setRecordNotice('');
    } catch {
      setCameraError('Gagal memulai perekaman video live.');
    }
  };

  const spawnHeart = () => {
    setLikes((l) => l + 1);
    const id = Date.now() + Math.random();
    const palette = ['#5B8DEF', '#38BDF8', '#F5B951', '#F3F5FA'];
    setHearts((prev) => [
      ...prev.slice(-10),
      {
        id,
        rightOffset: 12 + Math.floor(Math.random() * 48),
        color: palette[Math.floor(Math.random() * palette.length)],
      },
    ]);
    window.setTimeout(() => {
      setHearts((prev) => prev.filter((h) => h.id !== id));
    }, 2200);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onAddChatMessage({
      id: `host-${Date.now()}`,
      sender: profile.name,
      text: trimmed,
      isHost: true,
      timestamp: 'Baru saja',
    });
    setDraft('');
    // Scroll only inside the comments box when the host sends a reply (never scroll the page).
    window.requestAnimationFrame(() => {
      if (chatListRef.current) {
        chatListRef.current.scrollTop = chatListRef.current.scrollHeight;
      }
    });
  };

  const handleGift = (giftName: string, amount: number) => {
    setSessionGiftTotal((t) => t + amount);
    onReceiveGift(giftName, amount);
    spawnHeart();
    spawnHeart();
  };

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleToggle = () => {
    if (!isLive) {
      setSeconds(0);
      setSessionGiftTotal(0);
      onToggleLive(true);
      if (!cameraActive) {
        void startCamera(facingMode);
      }
    } else {
      if (isRecording && recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      onToggleLive(false);
    }
  };

  const handleCopyInvite = async () => {
    try {
      const safeLink = sanitizeHttpsUrl(liveShareUrl);
      const fullText = safeLink ? `${inviteText}\n${safeLink}` : inviteText;
      await navigator.clipboard.writeText(fullText);
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 2200);
    } catch {
      setCopiedInvite(false);
    }
  };

  const handleDeviceShareLive = async () => {
    const res = await shareViaDevice({
      title: `${profile.name} — Live Studio`,
      text: inviteText,
      url: liveShareUrl,
    });
    if (res === 'shared') {
      setShareFeedback('Undangan live berhasil dibagikan lewat menu perangkat.');
    } else if (res === 'unsupported') {
      await handleCopyInvite();
      setShareFeedback('Browser belum mendukung menu berbagi langsung. Teks undangan sudah disalin.');
    }
    window.setTimeout(() => setShareFeedback(''), 3200);
  };

  const handleCopyRtmp = async () => {
    if (!rtmpUrl.trim()) return;
    try {
      await navigator.clipboard.writeText(rtmpUrl.trim());
      setCopiedRtmp(true);
      window.setTimeout(() => setCopiedRtmp(false), 2000);
    } catch {
      setCopiedRtmp(false);
    }
  };

  const quickShareTargets = ['whatsapp', 'telegram', 'x-twitter', 'threads', 'fb-reels', 'linkedin'];

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBackToPublish}
        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#A6AFC4] hover:text-white bg-transparent border-none p-0 cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Distribusi Multi-Platform
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Panggung Live */}
        <section className="lg:col-span-7 space-y-4">
          <div className="relative overflow-hidden rounded-[20px] border-2 border-[#5B8DEF] bg-gradient-to-br from-[#1C2340] via-[#181D30] to-[#0F1117] p-4 min-h-[380px] flex flex-col justify-between">
            {/* Live Camera Feed Background */}
            {cameraActive && videoEnabled && (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`absolute inset-0 h-full w-full object-cover ${
                    facingMode === 'user' ? '-scale-x-100' : ''
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/75 pointer-events-none" />
              </>
            )}

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${
                    isLive
                      ? 'bg-[#3B6FE0] text-white'
                      : 'bg-[#0F1117]/80 text-[#A6AFC4] border border-[#2E3446]'
                  }`}
                >
                  <Radio className="h-3.5 w-3.5" />
                  {isLive ? 'LIVE' : 'SIAGA'}
                </span>
                {cameraActive && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#0F1117]/80 px-2.5 py-1 text-[11px] font-extrabold text-[#34D399]">
                    <Camera className="h-3.5 w-3.5" />
                    Kamera Aktif
                  </span>
                )}
                {isRecording && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FF4D4F] px-2.5 py-1 text-[11px] font-extrabold text-white">
                    <CircleDot className="h-3.5 w-3.5 animate-pulse" />
                    REC
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-[#0F1117]/80 px-3 py-1 text-xs font-extrabold text-white tabular-nums">
                  <Users className="h-3.5 w-3.5 text-[#38BDF8]" />
                  {isLive ? viewers : 0}
                </span>
                {isLive && (
                  <span className="rounded-full bg-[#0F1117]/80 px-3 py-1 text-xs font-extrabold text-[#38BDF8] font-mono-num">
                    {formatTimer(seconds)}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={spawnHeart}
                aria-label="Kirim reaksi hati"
                className="inline-flex items-center gap-1.5 min-h-[40px] rounded-full bg-[#0F1117]/85 border border-[#5B8DEF]/60 px-3 text-xs font-extrabold text-white cursor-pointer hover:bg-[#202431] active:scale-95 transition tabular-nums"
              >
                <Heart className="h-4 w-4 text-[#5B8DEF] fill-[#5B8DEF]" />
                {likes}
              </button>
            </div>

            {cameraActive && videoEnabled ? (
              <div className="relative z-10 my-auto pt-24 pb-2 flex flex-col items-start text-left">
                <span className="rounded-full bg-black/60 px-3 py-1 text-xs font-extrabold text-white">
                  {profile.name} · {profile.handle}
                </span>
                <p className="text-sm font-bold text-white drop-shadow mt-1.5 max-w-md">
                  {liveTopic}
                </p>
                <p className="text-xs font-extrabold text-[#F5B951] font-mono-num mt-1">
                  Gift sesi ini: {formatRupiah(sessionGiftTotal)}
                </p>
              </div>
            ) : (
              <div className="relative z-10 my-6 flex flex-col items-center text-center">
                <div className="h-24 w-24 rounded-full border-4 border-[#38BDF8] bg-[#202431] overflow-hidden shadow-[0_0_0_4px_#5B8DEF]">
                  <img
                    src={profile.avatarUrl}
                    alt={profile.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <h2 className="text-lg font-extrabold text-white mt-3">{profile.name}</h2>
                <p className="text-sm font-semibold text-[#A6AFC4] max-w-sm mt-1 text-balance">
                  {liveTopic}
                </p>
                {activeLivePlatforms.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-1.5 mt-2.5 max-w-md">
                    {activeLivePlatforms.slice(0, 6).map((p) => (
                      <span
                        key={p.id}
                        className="rounded-full border border-white/15 bg-[#0F1117]/75 px-2.5 py-0.5 text-[10px] font-extrabold text-white inline-flex items-center gap-1"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{backgroundColor: isLive ? '#38BDF8' : p.color}}
                        />
                        {p.name}
                      </span>
                    ))}
                    {activeLivePlatforms.length > 6 && (
                      <span className="rounded-full bg-[#0F1117]/75 px-2 py-0.5 text-[10px] font-extrabold text-[#A6AFC4]">
                        +{activeLivePlatforms.length - 6}
                      </span>
                    )}
                  </div>
                )}
                <p className="text-xs font-extrabold text-[#F5B951] font-mono-num mt-2">
                  Gift sesi ini: {formatRupiah(sessionGiftTotal)}
                </p>
              </div>
            )}

            <div className="relative z-10 space-y-2">
              {/* Camera & Mic Controls */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  disabled={cameraLoading}
                  onClick={() => (cameraActive ? stopCameraStream() : void startCamera(facingMode))}
                  className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-[12px] border px-3 text-xs font-extrabold cursor-pointer transition disabled:opacity-60 ${
                    cameraActive
                      ? 'border-[#34D399]/70 bg-[#0F1117]/85 text-[#34D399]'
                      : 'border-[#38BDF8] bg-[#38BDF8] text-[#0F1117]'
                  }`}
                >
                  {cameraActive ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
                  {cameraLoading ? 'Membuka...' : cameraActive ? 'Matikan Kamera' : 'Aktifkan Kamera'}
                </button>

                {cameraActive && (
                  <>
                    <button
                      type="button"
                      onClick={handleToggleVideoTrack}
                      className="min-h-[42px] inline-flex items-center gap-1.5 rounded-[12px] border border-[#2E3446] bg-[#0F1117]/85 px-3 text-xs font-extrabold text-white cursor-pointer hover:border-[#38BDF8]"
                    >
                      {videoEnabled ? <Camera className="h-4 w-4 text-[#38BDF8]" /> : <CameraOff className="h-4 w-4 text-[#FF8587]" />}
                      {videoEnabled ? 'Video On' : 'Video Off'}
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleMicTrack}
                      className="min-h-[42px] inline-flex items-center gap-1.5 rounded-[12px] border border-[#2E3446] bg-[#0F1117]/85 px-3 text-xs font-extrabold text-white cursor-pointer hover:border-[#38BDF8]"
                    >
                      {micEnabled ? <Mic className="h-4 w-4 text-[#38BDF8]" /> : <MicOff className="h-4 w-4 text-[#FF8587]" />}
                      {micEnabled ? 'Mic On' : 'Mic Off'}
                    </button>
                    <button
                      type="button"
                      onClick={handleFlipCamera}
                      className="min-h-[42px] inline-flex items-center gap-1.5 rounded-[12px] border border-[#2E3446] bg-[#0F1117]/85 px-3 text-xs font-extrabold text-white cursor-pointer hover:border-[#38BDF8]"
                    >
                      <SwitchCamera className="h-4 w-4 text-[#38BDF8]" />
                      Balik
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleRecording}
                      className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-[12px] border px-3 text-xs font-extrabold cursor-pointer ${
                        isRecording
                          ? 'border-[#FF4D4F] bg-[#FF4D4F] text-white'
                          : 'border-[#2E3446] bg-[#0F1117]/85 text-white hover:border-[#F5B951]'
                      }`}
                    >
                      <CircleDot className="h-4 w-4" />
                      {isRecording ? 'Stop Rekam' : 'Rekam'}
                    </button>
                  </>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleToggle}
                  className={`flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-[14px] px-5 text-[15px] font-extrabold cursor-pointer transition ${
                    isLive
                      ? 'bg-[#FF4D4F] text-white'
                      : 'bg-[#3B6FE0] text-white hover:bg-[#4D80EC]'
                  }`}
                >
                  {isLive ? <Square className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
                  {isLive ? 'Akhiri Live' : 'Mulai Siaran Live'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeviceShareLive()}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#38BDF8] px-4 text-sm font-extrabold text-[#0F1117] cursor-pointer hover:opacity-90"
                >
                  <Share2 className="h-4 w-4" />
                  Bagikan Live
                </button>
                <button
                  type="button"
                  onClick={spawnHeart}
                  className="min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-[14px] border border-[#38BDF8] bg-[#0F1117]/80 px-3.5 text-sm font-extrabold text-[#38BDF8] cursor-pointer hover:bg-[#171A23]"
                >
                  <Heart className="h-4 w-4 fill-current" />
                  Suka
                </button>
              </div>
            </div>

            <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
              {hearts.map((h) => (
                <span
                  key={h.id}
                  className="heart-float absolute bottom-12 text-2xl"
                  style={{right: `${h.rightOffset}px`, color: h.color}}
                >
                  ♥
                </span>
              ))}
            </div>
          </div>

          {cameraError && (
            <div className="flex items-start gap-2 rounded-[14px] border border-[#FF4D4F]/60 bg-[#FF4D4F]/15 px-3.5 py-2.5 text-xs font-bold text-[#FF999A]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{cameraError}</span>
            </div>
          )}

          {recordNotice && (
            <div className="rounded-[14px] border border-[#38BDF8]/60 bg-[#38BDF8]/10 px-3.5 py-2.5 text-xs font-bold text-[#38BDF8]">
              {recordNotice}
            </div>
          )}

          <p className="text-[11px] font-medium text-[#A6AFC4] leading-relaxed px-1">
            Kamera &amp; mikrofon berjalan langsung di perangkat Anda (pratinjau lokal + opsi rekam `.webm`). Agar penonton di seluruh dunia dapat menonton siaran video Anda secara bersamaan, buka studio live resmi platform di bawah (YouTube Live, TikTok Live, Instagram, Twitch, Kick) atau gunakan encoder RTMP (OBS / Prism Live / Restream).
          </p>

          <div className="rounded-[20px] border border-[#2E3446] bg-[#171A23] p-4 space-y-3">
            <div>
              <label htmlFor="live-topic" className="block text-[13px] font-extrabold text-[#38BDF8] mb-1">
                Topik Sesi Live
              </label>
              <input
                id="live-topic"
                type="text"
                value={liveTopic}
                onChange={(e) => setLiveTopic(e.target.value)}
                className="w-full min-h-[48px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3.5 text-[14px] font-bold text-white focus:border-[#38BDF8]"
              />
            </div>

            <div>
              <p className="text-[13px] font-extrabold text-white mb-2 flex items-center gap-1.5">
                <Gift className="h-4 w-4 text-[#F5B951]" />
                Simulasi Terima Gift (Masuk Dompet PJP)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {GIFT_PRESETS.map((g) => (
                  <button
                    key={g.name}
                    type="button"
                    onClick={() => handleGift(g.name, g.amount)}
                    className="min-h-[56px] rounded-[14px] border border-[#2E3446] bg-[#202431] p-2 text-center cursor-pointer hover:border-[#F5B951] active:scale-[0.98] transition"
                  >
                    <p className="text-xs font-extrabold text-white">{g.name}</p>
                    <p className="text-xs font-extrabold text-[#F5B951] font-mono-num mt-0.5">
                      +{formatRupiah(g.amount)}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Kolom Chat Interaktif */}
        <section className="lg:col-span-5 rounded-[20px] border border-[#2E3446] bg-[#171A23] p-4 flex flex-col h-[480px]">
          <div className="flex items-center justify-between pb-3 border-b border-[#2E3446]">
            <h2 className="text-base font-extrabold text-white">Komentar Live</h2>
            <span className="text-xs font-semibold text-[#A6AFC4] tabular-nums">
              {messages.length} pesan
            </span>
          </div>

          <div ref={chatListRef} className="flex-1 overflow-y-auto py-3 space-y-2.5 pr-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-[14px] px-3.5 py-2.5 text-[13px] ${
                  msg.isGift
                    ? 'bg-[#38BDF8] text-[#0F1117]'
                    : msg.isHost
                      ? 'bg-[#3B6FE0] text-white'
                      : 'bg-[#202431] text-white'
                }`}
              >
                <p className="font-extrabold text-xs mb-0.5">
                  {msg.sender}
                  {msg.isHost ? ' · Host' : ''}
                </p>
                <p className="font-semibold leading-snug">{msg.text}</p>
              </div>
            ))}
          </div>

          <form onSubmit={handleSendChat} className="pt-3 border-t border-[#2E3446] flex gap-2">
            <input
              type="text"
              aria-label="Tulis komentar host"
              placeholder="Balas penonton..."
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="flex-1 min-h-[48px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3.5 text-[14px] font-bold text-white focus:border-[#38BDF8]"
            />
            <button
              type="submit"
              aria-label="Kirim pesan"
              className="grid h-12 w-12 shrink-0 place-items-center rounded-[12px] bg-[#38BDF8] text-[#0F1117] cursor-pointer hover:opacity-90"
            >
              <Send className="h-5 w-5" />
            </button>
          </form>
        </section>
      </div>

      {/* Panel Hubungkan Live ke Sosial Media Seluruh Dunia */}
      <section className="rounded-[20px] border border-[#5B8DEF]/50 bg-[#171A23] p-4 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <Globe className="h-5 w-5 text-[#38BDF8]" />
              Sambungkan Live ke Platform Sosial Media Dunia ({activeLivePlatforms.length}/{livePlatforms.length} aktif)
            </h2>
            <p className="text-xs font-medium text-[#A6AFC4] mt-1 max-w-2xl">
              Aktifkan platform yang ingin dituju saat live, bagikan tautan siaran ke seluruh dunia dalam sekali klik, dan buka Live Studio resmi masing-masing platform.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowRelayConfig((v) => !v)}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-[10px] border border-[#2E3446] bg-[#202431] px-3 text-xs font-extrabold text-[#E2DCFF] cursor-pointer hover:border-[#8B7CF6]"
          >
            <KeyRound className="h-4 w-4 text-[#8B7CF6]" />
            {showRelayConfig ? 'Tutup RTMP' : 'Pengaturan RTMP'}
          </button>
        </div>

        {/* Share URL & quick global share */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
          <div className="md:col-span-7">
            <label htmlFor="live-share-url" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
              Tautan Siaran / Room Live (https://)
            </label>
            <input
              id="live-share-url"
              type="url"
              placeholder="https://youtube.com/live/... atau link room Anda"
              value={liveShareUrl}
              onChange={(e) => setLiveShareUrl(e.target.value)}
              className="w-full min-h-[44px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-xs font-bold text-white focus:border-[#38BDF8]"
            />
          </div>
          <div className="md:col-span-5 flex gap-2">
            <button
              type="button"
              onClick={() => void handleCopyInvite()}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[12px] border border-[#2E3446] bg-[#202431] px-3 text-xs font-extrabold text-white cursor-pointer hover:border-[#38BDF8]"
            >
              {copiedInvite ? <Check className="h-4 w-4 text-[#38BDF8]" /> : <Copy className="h-4 w-4" />}
              {copiedInvite ? 'Disalin' : 'Salin Undangan'}
            </button>
            <button
              type="button"
              onClick={() => void handleDeviceShareLive()}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[12px] bg-[#3B6FE0] px-3 text-xs font-extrabold text-white cursor-pointer hover:bg-[#4D80EC]"
            >
              <Share2 className="h-4 w-4" />
              Share HP
            </button>
          </div>
        </div>

        {shareFeedback && (
          <p className="text-xs font-bold text-[#38BDF8]">{shareFeedback}</p>
        )}

        {/* Quick 1-click official global share links */}
        <div className="flex flex-wrap gap-1.5">
          {quickShareTargets.map((id) => {
            const p = platforms.find((item) => item.id === id);
            if (!p) return null;
            const shareHref = buildWebShareUrl(id, inviteText, liveShareUrl);
            if (!shareHref) return null;
            return (
              <a
                key={id}
                href={shareHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-[10px] border border-[#2E3446] bg-[#0F1117] px-3 text-[11px] font-extrabold text-white no-underline hover:border-[#38BDF8] transition"
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{backgroundColor: p.color}} />
                Sebar ke {p.name}
                <ExternalLink className="h-3 w-3 text-[#A6AFC4]" />
              </a>
            );
          })}
        </div>

        {/* Optional RTMP Relay helper (session memory only, never persisted) */}
        {showRelayConfig && (
          <div className="rounded-[14px] border border-[#8B7CF6]/50 bg-[#0F1117] p-3.5 space-y-3">
            <p className="text-xs font-bold text-[#E2DCFF]">
              Bantu Catatan RTMP Encoder (OBS / Restream / Prism Live)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="rtmp-url" className="block text-[11px] font-bold text-[#A6AFC4] mb-1">
                  Server RTMP URL
                </label>
                <div className="flex gap-1.5">
                  <input
                    id="rtmp-url"
                    type="text"
                    placeholder="rtmp://a.rtmp.youtube.com/live2"
                    value={rtmpUrl}
                    onChange={(e) => setRtmpUrl(e.target.value)}
                    className="flex-1 min-w-0 min-h-[40px] rounded-[10px] border border-[#2E3446] bg-[#171A23] px-3 text-xs font-bold text-white"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCopyRtmp()}
                    className="min-h-[40px] rounded-[10px] border border-[#2E3446] bg-[#202431] px-2.5 text-xs font-extrabold text-white cursor-pointer"
                    aria-label="Salin URL RTMP"
                  >
                    {copiedRtmp ? <Check className="h-4 w-4 text-[#38BDF8]" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label htmlFor="rtmp-key" className="block text-[11px] font-bold text-[#A6AFC4] mb-1">
                  Stream Key (hanya di memori sesi ini)
                </label>
                <div className="flex gap-1.5">
                  <input
                    id="rtmp-key"
                    type={showKey ? 'text' : 'password'}
                    placeholder="Tempel stream key sementara"
                    value={streamKey}
                    onChange={(e) => setStreamKey(e.target.value)}
                    autoComplete="off"
                    className="flex-1 min-w-0 min-h-[40px] rounded-[10px] border border-[#2E3446] bg-[#171A23] px-3 text-xs font-bold text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    className="min-h-[40px] rounded-[10px] border border-[#2E3446] bg-[#202431] px-2.5 text-white cursor-pointer"
                    aria-label={showKey ? 'Sembunyikan stream key' : 'Tampilkan stream key'}
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>
            <p className="text-[11px] font-medium text-[#A6AFC4]">
              Untuk keamanan, stream key tidak disimpan ke penyimpanan browser dan tidak dikirim ke server. Untuk siaran RTMP serentak ke banyak platform sekaligus, gunakan encoder seperti OBS Studio, Prism Live, atau layanan relay resmi.
            </p>
          </div>
        )}

        {/* List of live-capable platforms worldwide */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {livePlatforms.map((platform) => {
            const enabled = platform.liveEnabled ?? platform.connected;
            const liveHref =
              getPlatformLiveUrl(platform, defaultsMap) ||
              getPlatformUploadUrl(platform, defaultsMap);
            const region = getPlatformRegion(platform);

            return (
              <div
                key={platform.id}
                className={`rounded-[14px] border p-3 transition ${
                  enabled
                    ? isLive
                      ? 'border-[#38BDF8] bg-[#38BDF8]/10'
                      : 'border-[#5B8DEF]/60 bg-[#0F1117]'
                    : 'border-[#2E3446] bg-[#13161E]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-8 w-8 shrink-0 rounded-[10px] grid place-items-center text-[10px] font-extrabold text-white"
                      style={{backgroundColor: platform.color}}
                    >
                      {platform.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-white truncate">{platform.name}</p>
                      <p className="text-[10px] font-semibold text-[#A6AFC4] truncate">
                        {region} · {platform.handle}
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-block h-[24px] w-[42px] shrink-0 cursor-pointer">
                    <input
                      type="checkbox"
                      aria-label={`Aktifkan live di ${platform.name}`}
                      checked={enabled}
                      onChange={() => onToggleLivePlatform(platform.id)}
                      className="peer sr-only"
                    />
                    <span className="absolute inset-0 rounded-full border border-[#2E3446] bg-[#202431] transition-colors peer-checked:bg-[#38BDF8] peer-checked:border-[#38BDF8]" />
                    <span className="absolute left-[3px] top-[3px] h-[16px] w-[16px] rounded-full bg-white transition-transform peer-checked:translate-x-[18px] peer-checked:bg-[#0F1117]" />
                  </label>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span
                    className={`text-[10px] font-extrabold ${
                      enabled
                        ? isLive
                          ? 'text-[#38BDF8]'
                          : 'text-[#8B7CF6]'
                        : 'text-[#667085]'
                    }`}
                  >
                    {enabled ? (isLive ? 'Siap / Buka Studio Live' : 'Terpilih untuk Live') : 'Nonaktif'}
                  </span>
                  {liveHref && (
                    <a
                      href={liveHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-[8px] border border-[#2E3446] bg-[#202431] px-2.5 py-1 text-[10px] font-extrabold text-white no-underline hover:border-[#38BDF8]"
                    >
                      Buka Live
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
