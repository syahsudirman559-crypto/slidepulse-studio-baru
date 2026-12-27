import React, {useMemo, useState} from 'react';
import {
  Rocket,
  CheckCircle2,
  Copy,
  Check,
  Globe,
  Radio,
  Link2,
  ExternalLink,
  Share2,
  Search,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  INITIAL_PLATFORMS,
  type PlatformRegion,
  type PublishRecord,
  type SocialPlatform,
  type VideoProject,
} from '../types/studio';
import {getMediaBlob, videoMediaKey} from '../utils/indexedDb';
import {
  buildWebShareUrl,
  getPlatformRegion,
  getPlatformUploadUrl,
  sanitizeHttpsUrl,
  shareViaDevice,
} from '../utils/socialPlatforms';

interface PublishHubTabProps {
  projects: VideoProject[];
  activeProjectId: string;
  platforms: SocialPlatform[];
  publishHistory: PublishRecord[];
  onSelectProject: (id: string) => void;
  onTogglePlatform: (id: string) => void;
  onUpdateHandle: (id: string, handle: string, profileUrl?: string) => void;
  onAddCustomPlatform: (platform: SocialPlatform) => void;
  onRemoveCustomPlatform: (id: string) => void;
  onConnectAll: () => void;
  onDisconnectAll: () => void;
  onRunPublish: (record: PublishRecord, updatedPlatforms: SocialPlatform[]) => void;
  onOpenLive: () => void;
}

const CATEGORIES = [
  'Semua',
  'Video Pendek',
  'Sosial & Viral',
  'Commerce',
  'Live & Hiburan',
  'Video Panjang',
] as const;

const REGIONS: ('Semua' | PlatformRegion)[] = [
  'Semua',
  'Global',
  'Indonesia',
  'Asia',
  'Amerika',
  'Eropa',
];

export const PublishHubTab: React.FC<PublishHubTabProps> = ({
  projects,
  activeProjectId,
  platforms,
  publishHistory,
  onSelectProject,
  onTogglePlatform,
  onUpdateHandle,
  onAddCustomPlatform,
  onRemoveCustomPlatform,
  onConnectAll,
  onDisconnectAll,
  onRunPublish,
  onOpenLive,
}) => {
  const project = projects.find((p) => p.id === activeProjectId) ?? projects[0];
  const [filterCat, setFilterCat] = useState<string>('Semua');
  const [filterRegion, setFilterRegion] = useState<'Semua' | PlatformRegion>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [caption, setCaption] = useState(
    `${project.title} — simak 3 poin praktis yang bisa langsung dicoba hari ini.`,
  );
  const [hashtags, setHashtags] = useState(
    '#SlidePulse #KontenKreator #ViralGlobal #TipsKreatif #Trending',
  );
  const [shareLinkUrl, setShareLinkUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [lastBanner, setLastBanner] = useState<string>('');
  const [editingHandleId, setEditingHandleId] = useState<string | null>(null);
  const [handleDraft, setHandleDraft] = useState('');
  const [profileUrlDraft, setProfileUrlDraft] = useState('');

  // Custom platform modal
  const [addOpen, setAddOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customHandle, setCustomHandle] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customCat, setCustomCat] = useState<SocialPlatform['category']>('Sosial & Viral');
  const [customRegion, setCustomRegion] = useState<PlatformRegion>('Global');
  const [customSupportsLive, setCustomSupportsLive] = useState(false);
  const [customError, setCustomError] = useState('');

  const defaultsMap = useMemo(
    () => new Map(INITIAL_PLATFORMS.map((p) => [p.id, p])),
    [],
  );

  const connectedPlatforms = useMemo(
    () => platforms.filter((p) => p.connected),
    [platforms],
  );

  const liveCapableCount = useMemo(
    () => platforms.filter((p) => p.supportsLive || p.liveUrl).length,
    [platforms],
  );

  const visiblePlatforms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return platforms.filter((p) => {
      const catOk = filterCat === 'Semua' || p.category === filterCat;
      const regOk = filterRegion === 'Semua' || getPlatformRegion(p) === filterRegion;
      const searchOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.handle.toLowerCase().includes(q) ||
        getPlatformRegion(p).toLowerCase().includes(q);
      return catOk && regOk && searchOk;
    });
  }, [platforms, filterCat, filterRegion, searchQuery]);

  const fullCaptionText = useMemo(
    () => [caption.trim(), hashtags.trim()].filter(Boolean).join('\n\n'),
    [caption, hashtags],
  );

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(fullCaptionText);
      setCopied(true);
      setLastBanner('Caption & hashtag berhasil disalin ke clipboard.');
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    let videoFile: File | null = null;
    try {
      const media = await getMediaBlob(videoMediaKey(project.id));
      if (media?.blob) {
        const safeName = media.name || `${project.title}.mp4`;
        videoFile = new File([media.blob], safeName, {
          type: media.blob.type || 'video/mp4',
        });
      }
    } catch {
      // Tetap lanjut berbagi teks jika file video tidak tersedia
    }

    const res = await shareViaDevice({
      title: project.title,
      text: fullCaptionText,
      url: shareLinkUrl,
      file: videoFile,
    });

    if (res === 'shared') {
      const nowTime = new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date());
      const record: PublishRecord = {
        id: `pub-${Date.now()}`,
        projectTitle: project.title,
        caption: caption.trim(),
        platformCount: Math.max(1, connectedPlatforms.length),
        totalEstimatedReach: 0,
        estimatedEarnings: 0,
        createdAt: `Hari ini · ${nowTime}`,
      };
      onRunPublish(record, platforms);
      setLastBanner(
        videoFile
          ? `Menu berbagi perangkat dibuka beserta lampiran video "${videoFile.name}".`
          : 'Menu berbagi perangkat dibuka dengan caption & hashtag proyek.',
      );
    } else if (res === 'unsupported') {
      await handleCopyCaption();
      setLastBanner(
        'Browser ini belum mendukung menu berbagi bawaan. Caption sudah disalin—klik tombol "Buka Upload" atau "Share Teks" pada kartu platform.',
      );
    }
  };

  const handleRecordDistributionChecklist = async () => {
    if (connectedPlatforms.length === 0) return;
    await handleCopyCaption();
    const nowTime = new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());

    const updatedPlatforms = platforms.map((p) =>
      p.connected
        ? {
            ...p,
            status: 'terkirim' as const,
            lastPostedAt: `Disiapkan · ${nowTime}`,
          }
        : p,
    );

    const record: PublishRecord = {
      id: `pub-${Date.now()}`,
      projectTitle: project.title,
      caption: caption.trim(),
      platformCount: connectedPlatforms.length,
      totalEstimatedReach: 0,
      estimatedEarnings: 0,
      createdAt: `Hari ini · ${nowTime}`,
    };

    onRunPublish(record, updatedPlatforms);
    setLastBanner(
      `Paket distribusi untuk ${connectedPlatforms.length} platform dicatat & caption sudah disalin. Gunakan tombol "Share HP", "Buka Upload", atau "Share Teks" untuk mengunggah ke akun resmi Anda.`,
    );
  };

  const handleSaveHandle = (id: string) => {
    const cleanHandle = handleDraft.trim();
    const cleanUrl = profileUrlDraft.trim() ? sanitizeHttpsUrl(profileUrlDraft) : undefined;
    if (cleanHandle) {
      onUpdateHandle(id, cleanHandle, cleanUrl ?? undefined);
    }
    setEditingHandleId(null);
  };

  const handleCreateCustomPlatform = (e: React.FormEvent) => {
    e.preventDefault();
    const name = customName.trim();
    if (name.length < 2) {
      setCustomError('Nama platform minimal 2 karakter.');
      return;
    }
    const rawUrl = customUrl.trim();
    let validUrl: string | undefined;
    if (rawUrl) {
      const checked = sanitizeHttpsUrl(rawUrl);
      if (!checked) {
        setCustomError('URL platform harus diawali https:// yang valid.');
        return;
      }
      validUrl = checked;
    }

    const newPlatform: SocialPlatform = {
      id: `custom-${Date.now()}`,
      name,
      category: customCat,
      region: customRegion,
      handle: customHandle.trim() || `@${name.toLowerCase().replace(/\s+/g, '')}`,
      connected: true,
      bestRatio: project.ratio,
      color: '#3B6FE0',
      estimatedReach: 0,
      rpmEstimate: 0,
      status: 'siap',
      uploadUrl: validUrl,
      liveUrl: customSupportsLive ? validUrl : undefined,
      supportsLive: customSupportsLive,
      liveEnabled: customSupportsLive,
      isCustom: true,
    };
    onAddCustomPlatform(newPlatform);
    setCustomName('');
    setCustomHandle('');
    setCustomUrl('');
    setCustomSupportsLive(false);
    setCustomError('');
    setAddOpen(false);
    setLastBanner(`Platform global "${name}" berhasil ditambahkan dan diaktifkan.`);
  };

  return (
    <div className="space-y-4">
      {/* Hero Banner Distribusi Global */}
      <section className="rounded-[20px] border border-[#5B8DEF]/60 bg-gradient-to-br from-[#1C2340] via-[#191E32] to-[#171A23] p-5 text-[#F3F5FA] shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-xs font-extrabold text-[#38BDF8]">
              Direktori Global · {connectedPlatforms.length} dari {platforms.length} platform aktif
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold leading-tight mt-1 text-balance">
              Sambungkan ke Sosial Media Seluruh Dunia
            </h2>
            <p className="text-[13px] font-medium text-[#A6AFC4] mt-1.5 leading-relaxed">
              Kelola akun kreator dari Indonesia, Asia, Amerika, dan Eropa—baik untuk upload video maupun siaran langsung (Live). Bagikan langsung lewat HP atau buka studio resmi tiap platform.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenLive}
            className="min-h-[46px] inline-flex items-center gap-2 rounded-[14px] border border-[#38BDF8] bg-[#0F1117]/70 px-4 text-xs font-extrabold text-[#38BDF8] cursor-pointer hover:bg-[#202431] whitespace-nowrap"
          >
            <Radio className="h-4 w-4" />
            Buka Live Multi-Platform
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5 mt-4">
          <div className="rounded-[14px] border border-[#2E3446] bg-[#0F1117]/70 p-3">
            <p className="text-[11px] font-bold text-[#A6AFC4] flex items-center gap-1">
              <Globe className="h-3.5 w-3.5 text-[#5B8DEF] shrink-0" />
              Total Dunia
            </p>
            <p className="text-lg sm:text-xl font-extrabold font-mono-num text-white mt-0.5">
              {platforms.length}
            </p>
          </div>
          <div className="rounded-[14px] border border-[#2E3446] bg-[#0F1117]/70 p-3">
            <p className="text-[11px] font-bold text-[#A6AFC4] flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" />
              Terhubung
            </p>
            <p className="text-lg sm:text-xl font-extrabold font-mono-num text-[#38BDF8] mt-0.5">
              {connectedPlatforms.length}
            </p>
          </div>
          <div className="rounded-[14px] border border-[#2E3446] bg-[#0F1117]/70 p-3">
            <p className="text-[11px] font-bold text-[#A6AFC4] flex items-center gap-1">
              <Radio className="h-3.5 w-3.5 text-[#8B7CF6] shrink-0" />
              Dukung Live
            </p>
            <p className="text-lg sm:text-xl font-extrabold font-mono-num text-[#E2DCFF] mt-0.5">
              {liveCapableCount}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Panel Caption & Aksi Berbagi */}
        <section className="lg:col-span-5 rounded-[20px] border border-[#2E3446] bg-[#171A23] p-4 space-y-3.5">
          <div>
            <label htmlFor="pub-project" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
              Proyek Video yang Akan Dibagikan
            </label>
            <select
              id="pub-project"
              value={project.id}
              onChange={(e) => {
                onSelectProject(e.target.value);
                const nextP = projects.find((p) => p.id === e.target.value);
                if (nextP) {
                  setCaption(`${nextP.title} — simak poin pentingnya di video ini.`);
                }
              }}
              className="w-full min-h-[46px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-sm font-bold text-white focus:border-[#38BDF8]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.ratio})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="pub-caption" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
              Caption Siap Tayang
            </label>
            <textarea
              id="pub-caption"
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 py-2.5 text-sm font-medium text-white focus:border-[#38BDF8]"
            />
          </div>

          <div>
            <label htmlFor="pub-tags" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
              Hashtag Global
            </label>
            <input
              id="pub-tags"
              type="text"
              value={hashtags}
              onChange={(e) => setHashtags(e.target.value)}
              className="w-full min-h-[46px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-sm font-semibold text-[#A6AFC4] focus:border-[#38BDF8]"
            />
          </div>

          <div>
            <label htmlFor="pub-url" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
              Tautan Tambahan / Promo (opsional, https://)
            </label>
            <input
              id="pub-url"
              type="url"
              placeholder="https://..."
              value={shareLinkUrl}
              onChange={(e) => setShareLinkUrl(e.target.value)}
              className="w-full min-h-[44px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-sm font-medium text-white focus:border-[#38BDF8]"
            />
          </div>

          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#38BDF8] px-4 text-sm font-extrabold text-[#0F1117] cursor-pointer hover:opacity-90 transition"
          >
            <Share2 className="h-4 w-4" />
            Bagikan Langsung lewat HP (Web Share)
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void handleCopyCaption()}
              className="min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-[12px] border border-[#2E3446] bg-[#202431] px-3.5 text-xs font-extrabold text-white cursor-pointer hover:border-[#38BDF8] whitespace-nowrap"
            >
              {copied ? <Check className="h-4 w-4 text-[#38BDF8]" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Disalin' : 'Salin Teks'}
            </button>

            <button
              type="button"
              disabled={connectedPlatforms.length === 0}
              onClick={() => void handleRecordDistributionChecklist()}
              className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#3B6FE0] px-4 text-xs sm:text-sm font-extrabold text-white cursor-pointer hover:bg-[#4D80EC] disabled:opacity-45 disabled:cursor-not-allowed transition"
            >
              <Rocket className="h-4 w-4" />
              Siapkan Paket ({connectedPlatforms.length})
            </button>
          </div>

          {lastBanner && (
            <div className="rounded-[12px] border border-[#38BDF8]/60 bg-[#38BDF8]/10 p-3 text-xs font-bold text-[#38BDF8] leading-relaxed flex gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{lastBanner}</span>
            </div>
          )}

          <p className="text-[11px] font-medium text-[#A6AFC4] leading-relaxed pt-1">
            Catatan jujur: Unggah otomatis lewat API server memerlukan izin &amp; kredensial OAuth developer resmi dari masing-masing platform (TikTok, Meta, YouTube, X, dll.). Di sini akun Anda tersimpan di perangkat agar siap dibagikan instan via <strong>Share HP</strong> (termasuk lampiran video dari Studio), tombol <strong>Share Teks</strong> resmi, dan pintasan <strong>Buka Upload</strong>.
          </p>
        </section>

        {/* Grid Semua Platform Global */}
        <section className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-extrabold text-white">
              Platform Global ({visiblePlatforms.length}/{platforms.length})
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="min-h-[38px] inline-flex items-center gap-1 rounded-[10px] bg-[#8B7CF6]/20 border border-[#8B7CF6] px-3 text-xs font-extrabold text-[#E2DCFF] cursor-pointer hover:bg-[#8B7CF6] hover:text-[#0F1117] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah
              </button>
              <button
                type="button"
                onClick={onConnectAll}
                className="min-h-[38px] rounded-[10px] border border-[#38BDF8]/60 bg-[#171A23] px-3 text-xs font-extrabold text-[#38BDF8] cursor-pointer hover:bg-[#202431] whitespace-nowrap"
              >
                Aktifkan Semua
              </button>
              <button
                type="button"
                onClick={onDisconnectAll}
                className="min-h-[38px] rounded-[10px] border border-[#2E3446] bg-[#171A23] px-3 text-xs font-bold text-[#A6AFC4] cursor-pointer hover:text-white whitespace-nowrap"
              >
                Reset
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="h-4 w-4 text-[#A6AFC4] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              placeholder="Cari platform (TikTok, YouTube, WhatsApp, Douyin, Reddit...)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[44px] rounded-[12px] border border-[#2E3446] bg-[#171A23] pl-10 pr-3 text-xs sm:text-sm font-semibold text-white placeholder:text-[#667085] focus:border-[#38BDF8]"
            />
          </div>

          {/* Filter Wilayah */}
          <div className="flex gap-1.5 overflow-x-auto subtabs-scroll pb-0.5">
            {REGIONS.map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => setFilterRegion(reg)}
                className={`shrink-0 min-h-[34px] rounded-[10px] px-3 text-[11px] font-extrabold cursor-pointer transition whitespace-nowrap ${
                  filterRegion === reg
                    ? 'bg-[#3B6FE0] text-white'
                    : 'bg-[#0F1117] text-[#A6AFC4] border border-[#2E3446] hover:text-white'
                }`}
              >
                {reg}
              </button>
            ))}
          </div>

          {/* Filter Kategori */}
          <div className="flex gap-1.5 overflow-x-auto subtabs-scroll pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`shrink-0 min-h-[36px] rounded-[10px] px-3 text-xs font-extrabold cursor-pointer transition whitespace-nowrap ${
                  filterCat === cat
                    ? 'bg-[#38BDF8] text-[#0F1117]'
                    : 'bg-[#171A23] text-[#A6AFC4] border border-[#2E3446] hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {visiblePlatforms.length === 0 ? (
            <div className="rounded-[16px] border border-[#2E3446] bg-[#171A23] p-6 text-center text-sm font-semibold text-[#A6AFC4]">
              Tidak ada platform yang cocok dengan filter pencarian.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {visiblePlatforms.map((platform) => {
                const isEditing = editingHandleId === platform.id;
                const region = getPlatformRegion(platform);
                const uploadUrl = getPlatformUploadUrl(platform, defaultsMap);
                const shareIntentUrl = buildWebShareUrl(
                  platform.id,
                  fullCaptionText,
                  shareLinkUrl,
                );
                const safeProfileUrl = sanitizeHttpsUrl(platform.profileUrl);

                return (
                  <div
                    key={platform.id}
                    className={`rounded-[16px] border p-3.5 transition ${
                      platform.connected
                        ? 'border-[#38BDF8]/50 bg-[#171A23]'
                        : 'border-[#2E3446] bg-[#13161E]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-9 w-9 shrink-0 rounded-[11px] grid place-items-center text-[11px] font-extrabold text-white"
                          style={{backgroundColor: platform.color}}
                        >
                          {platform.name.slice(0, 2).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-white truncate">
                            {platform.name}
                          </p>
                          <p className="text-[11px] font-semibold text-[#A6AFC4] truncate">
                            {region} · {platform.bestRatio}
                            {platform.supportsLive ? ' · Live' : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {platform.isCustom && (
                          <button
                            type="button"
                            onClick={() => onRemoveCustomPlatform(platform.id)}
                            aria-label={`Hapus ${platform.name}`}
                            className="grid h-7 w-7 place-items-center rounded-[8px] border border-[#FF4D4F]/40 bg-[#FF4D4F]/10 text-[#FF8587] cursor-pointer hover:bg-[#FF4D4F] hover:text-white"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <label className="relative inline-block h-[26px] w-[46px] shrink-0 cursor-pointer">
                          <input
                            type="checkbox"
                            aria-label={`Aktifkan ${platform.name}`}
                            checked={platform.connected}
                            onChange={() => onTogglePlatform(platform.id)}
                            className="peer sr-only"
                          />
                          <span className="absolute inset-0 rounded-full border border-[#2E3446] bg-[#202431] transition-colors peer-checked:bg-[#38BDF8] peer-checked:border-[#38BDF8]" />
                          <span className="absolute left-[3px] top-[3px] h-[18px] w-[18px] rounded-full bg-white transition-transform peer-checked:translate-x-[20px] peer-checked:bg-[#0F1117]" />
                        </label>
                      </div>
                    </div>

                    {/* Handle & optional profile URL */}
                    <div className="mt-2.5 text-xs">
                      {isEditing ? (
                        <div className="space-y-1.5">
                          <input
                            type="text"
                            placeholder="Username / @handle"
                            value={handleDraft}
                            onChange={(e) => setHandleDraft(e.target.value)}
                            className="w-full rounded-[8px] border border-[#38BDF8] bg-[#0F1117] px-2.5 py-1.5 text-xs font-bold text-white"
                            autoFocus
                          />
                          <div className="flex gap-1.5">
                            <input
                              type="url"
                              placeholder="URL profil (opsional https://...)"
                              value={profileUrlDraft}
                              onChange={(e) => setProfileUrlDraft(e.target.value)}
                              className="flex-1 min-w-0 rounded-[8px] border border-[#2E3446] bg-[#0F1117] px-2.5 py-1.5 text-[11px] font-medium text-white"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveHandle(platform.id)}
                              className="rounded-[8px] bg-[#38BDF8] px-2.5 py-1 text-[11px] font-extrabold text-[#0F1117] cursor-pointer"
                            >
                              Simpan
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingHandleId(platform.id);
                              setHandleDraft(platform.handle);
                              setProfileUrlDraft(platform.profileUrl ?? '');
                            }}
                            className="inline-flex items-center gap-1 text-[#A6AFC4] hover:text-white bg-transparent border-none p-0 cursor-pointer truncate max-w-[70%]"
                            title="Klik untuk mengubah username & tautan profil"
                          >
                            <Link2 className="h-3 w-3 shrink-0" />
                            <span className="truncate font-semibold">{platform.handle}</span>
                          </button>

                          {platform.connected && (
                            <span className="text-[10px] font-extrabold text-[#38BDF8] whitespace-nowrap">
                              {platform.status === 'terkirim' ? 'Siap Upload' : 'Aktif'}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Real action links */}
                    <div className="mt-2.5 pt-2 border-t border-[#2E3446] flex flex-wrap gap-1.5">
                      {shareIntentUrl && (
                        <a
                          href={shareIntentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 min-h-[34px] inline-flex items-center justify-center gap-1 rounded-[9px] bg-[#3B6FE0] px-2.5 text-[11px] font-extrabold text-white no-underline hover:bg-[#4D80EC]"
                        >
                          <Share2 className="h-3 w-3" />
                          Share Teks
                        </a>
                      )}
                      {uploadUrl && (
                        <a
                          href={uploadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 min-h-[34px] inline-flex items-center justify-center gap-1 rounded-[9px] border border-[#2E3446] bg-[#202431] px-2.5 text-[11px] font-extrabold text-white no-underline hover:border-[#38BDF8]"
                        >
                          Buka Upload
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {safeProfileUrl && (
                        <a
                          href={safeProfileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[34px] inline-flex items-center justify-center rounded-[9px] border border-[#2E3446] bg-[#0F1117] px-2 text-[11px] font-bold text-[#38BDF8] no-underline hover:border-[#38BDF8]"
                          title="Buka halaman profil akun"
                        >
                          Profil
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Riwayat Paket Distribusi */}
      {publishHistory.length > 0 && (
        <section className="rounded-[20px] border border-[#2E3446] bg-[#171A23] p-4 space-y-2.5">
          <h3 className="text-base font-extrabold text-white">Riwayat Paket Distribusi</h3>
          <div className="divide-y divide-[#2E3446]">
            {publishHistory.slice(0, 5).map((rec) => (
              <div
                key={rec.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-white truncate">{rec.projectTitle}</p>
                  <p className="text-xs font-medium text-[#A6AFC4] tabular-nums">
                    {rec.platformCount} platform · {rec.createdAt}
                  </p>
                </div>
                <span className="text-xs font-extrabold text-[#38BDF8]">Tercatat</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Add Custom Global Platform Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-platform-title"
          onClick={() => setAddOpen(false)}
        >
          <div
            className="w-full max-w-[460px] rounded-t-[24px] sm:rounded-[24px] border border-[#2E3446] bg-[#171A23] p-5 space-y-3.5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="add-platform-title" className="text-lg font-extrabold text-white">
                Tambah Platform Global
              </h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="Tutup form platform"
                className="grid h-9 w-9 place-items-center rounded-[10px] border border-[#2E3446] bg-[#202431] text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomPlatform} className="space-y-3">
              <div>
                <label htmlFor="cp-name" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
                  Nama Platform *
                </label>
                <input
                  id="cp-name"
                  type="text"
                  autoFocus
                  placeholder="Misal: KakaoStory, VK, NicoNico, Bilibili"
                  value={customName}
                  onChange={(e) => {
                    setCustomName(e.target.value);
                    if (customError) setCustomError('');
                  }}
                  className="w-full min-h-[44px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-sm font-bold text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="cp-cat" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
                    Kategori
                  </label>
                  <select
                    id="cp-cat"
                    value={customCat}
                    onChange={(e) => setCustomCat(e.target.value as SocialPlatform['category'])}
                    className="w-full min-h-[44px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-2.5 text-xs font-bold text-white"
                  >
                    {CATEGORIES.filter((c) => c !== 'Semua').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="cp-reg" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
                    Wilayah
                  </label>
                  <select
                    id="cp-reg"
                    value={customRegion}
                    onChange={(e) => setCustomRegion(e.target.value as PlatformRegion)}
                    className="w-full min-h-[44px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-2.5 text-xs font-bold text-white"
                  >
                    {REGIONS.filter((r) => r !== 'Semua').map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="cp-handle" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
                  Username / Handle
                </label>
                <input
                  id="cp-handle"
                  type="text"
                  placeholder="@akunanda"
                  value={customHandle}
                  onChange={(e) => setCustomHandle(e.target.value)}
                  className="w-full min-h-[44px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-sm font-bold text-white"
                />
              </div>

              <div>
                <label htmlFor="cp-url" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
                  URL Studio / Upload Resmi (opsional https://...)
                </label>
                <input
                  id="cp-url"
                  type="url"
                  placeholder="https://..."
                  value={customUrl}
                  onChange={(e) => {
                    setCustomUrl(e.target.value);
                    if (customError) setCustomError('');
                  }}
                  className="w-full min-h-[44px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-sm font-bold text-white"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-[#D8E0F0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={customSupportsLive}
                  onChange={(e) => setCustomSupportsLive(e.target.checked)}
                  className="h-4 w-4 accent-[#38BDF8]"
                />
                Tampilkan juga di panel Live Multi-Platform
              </label>

              {customError && (
                <p className="text-xs font-bold text-[#FF999A]">{customError}</p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="min-h-[46px] rounded-[12px] border border-[#2E3446] bg-[#202431] px-4 text-sm font-extrabold text-white cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[46px] rounded-[12px] bg-[#3B6FE0] px-4 text-sm font-extrabold text-white cursor-pointer hover:bg-[#4D80EC]"
                >
                  Simpan Platform
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
