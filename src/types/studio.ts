export type MainTab = 'home' | 'studio' | 'publish' | 'live' | 'brand' | 'wallet';

export type AspectRatio = '9:16' | '16:9' | '1:1';
export type SlideTheme = 'modern' | 'edukasi' | 'darkgold';

export type SlideAnimation = 'none' | 'fade' | 'slide-left' | 'slide-up' | 'zoom' | 'bounce';
export type VoiceNarrationMode = 'ai' | 'recording' | 'mute';
export type PresenterPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'center';

export interface SlideItem {
  id: string;
  label: string;
  title: string;
  bullets: string[];
  narration: string;
  imageUrl?: string;
  bgColor?: string;
  textColor?: string;
  accentColor?: string;
  animation?: SlideAnimation;
  voiceMode?: VoiceNarrationMode;
  voiceRate?: number;
  voicePitch?: number;
  hasVoiceRecording?: boolean;
  voiceRecordingName?: string;
  presenterImageUrl?: string;
  presenterPosition?: PresenterPosition;
}

export interface VideoProject {
  id: string;
  title: string;
  category: string;
  ratio: AspectRatio;
  theme: SlideTheme;
  slides: SlideItem[];
  updatedAt: string;
  description?: string;
  hasVideoBlob?: boolean;
  videoName?: string;
  createdAt?: string;
}

export interface CreatorProfile {
  name: string;
  handle: string;
  niche: string;
  city: string;
  bio: string;
  portfolioUrl: string;
  avatarUrl: string;
  verifiedEmail: boolean;
  verifiedId: boolean;
  verifiedBank: boolean;
  followers: number;
  settings: {
    liveNotif: boolean;
    autoKaraoke: boolean;
    studioWatermark: boolean;
    dataSaver: boolean;
  };
}

export interface AdPromo {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  variant: 'blue' | 'lime' | 'navy';
  targetTab: MainTab;
}

export interface CampaignItem {
  id: string;
  brand: string;
  title: string;
  category: 'Kecantikan' | 'Teknologi' | 'Edukasi' | 'Kuliner';
  fee: number;
  deadline: string;
  deliverables: string;
  brief: string;
  imageUrl?: string;
  accentColor: string;
}

export interface Collaboration {
  id: string;
  campaignId: string;
  brand: string;
  title: string;
  fee: number;
  status: 'Menunggu' | 'Berjalan' | 'Selesai';
  submittedAt: string;
  pitch: string;
}

export interface RateCardItem {
  id: string;
  service: string;
  duration: string;
  price: number;
  includes: string;
}

export interface WalletTransaction {
  id: string;
  type: 'masuk' | 'keluar';
  title: string;
  source: string;
  amount: number;
  date: string;
  status: 'Berhasil' | 'Diproses';
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  holderName: string;
  isPrimary: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  targetTab?: MainTab;
}

export interface LiveChatMessage {
  id: string;
  sender: string;
  text: string;
  isHost?: boolean;
  isGift?: boolean;
  timestamp: string;
}

export type PlatformRegion = 'Global' | 'Indonesia' | 'Asia' | 'Amerika' | 'Eropa';

export interface SocialPlatform {
  id: string;
  name: string;
  category: 'Video Pendek' | 'Sosial & Viral' | 'Live & Hiburan' | 'Video Panjang' | 'Commerce';
  handle: string;
  connected: boolean;
  bestRatio: AspectRatio;
  color: string;
  estimatedReach: number;
  rpmEstimate: number; // Estimated earnings per 1k views in IDR
  status: 'siap' | 'memproses' | 'terkirim';
  lastPostedAt?: string;
  region?: PlatformRegion;
  uploadUrl?: string;
  liveUrl?: string;
  profileUrl?: string;
  supportsLive?: boolean;
  liveEnabled?: boolean;
  isCustom?: boolean;
}

export interface CommercePlatform {
  id: string;
  name: string;
  type: 'Marketplace' | 'Afiliasi Global' | 'Social Commerce' | 'Jaringan Brand';
  region: PlatformRegion;
  color: string;
  accountId: string;
  connected: boolean;
  portalUrl: string;
  referralUrl?: string;
  commissionNote: string;
  isCustom?: boolean;
}

export interface PublishRecord {
  id: string;
  projectTitle: string;
  caption: string;
  platformCount: number;
  totalEstimatedReach: number;
  estimatedEarnings: number;
  createdAt: string;
}

export const DEFAULT_AVATAR = '/src/assets/images/creator_avatar_1798101752079.jpg';
export const SKINCARE_BANNER = '/src/assets/images/brand_skincare_banner_1798101750148.jpg';
export const TECH_BANNER = '/src/assets/images/brand_tech_banner_1798101752356.jpg';

export const INITIAL_PROFILE: CreatorProfile = {
  name: 'Nadia Pratama',
  handle: '@nadiapulse',
  niche: 'Edukasi & Review Teknologi',
  city: 'Bandung',
  bio: 'Membantu kreator pemula bikin video edukasi slide yang rapi, cepat, dan siap monetisasi.',
  portfolioUrl: 'https://slidepulse.studio/nadiapulse',
  avatarUrl: DEFAULT_AVATAR,
  verifiedEmail: true,
  verifiedId: true,
  verifiedBank: true,
  followers: 18420,
  settings: {
    liveNotif: true,
    autoKaraoke: true,
    studioWatermark: false,
    dataSaver: false,
  },
};

export const INITIAL_ADS: AdPromo[] = [
  {
    id: 'ad-1',
    tag: 'Baru · 17 Platform',
    title: 'Upload 1-Klik ke Semua Sosmed',
    subtitle: 'Siapkan caption & hashtag FYP lalu distribusi ke akun hiburan milik Anda sekaligus.',
    ctaLabel: 'Distribusi',
    variant: 'blue',
    targetTab: 'publish',
  },
  {
    id: 'ad-2',
    tag: 'Campaign Aktif',
    title: 'Honor hingga Rp3.500.000',
    subtitle: '2 brand teknologi & skincare membuka slot kolaborasi minggu ini.',
    ctaLabel: 'Lihat Brief',
    variant: 'lime',
    targetTab: 'brand',
  },
  {
    id: 'ad-3',
    tag: 'Dompet PJP',
    title: 'Pencairan Tanpa Biaya Admin',
    subtitle: 'Tarik saldo hasil live dan campaign langsung ke rekening terverifikasi.',
    ctaLabel: 'Cek Saldo',
    variant: 'navy',
    targetTab: 'wallet',
  },
];

export const INITIAL_PROJECTS: VideoProject[] = [
  {
    id: 'proj-1',
    title: '3 Trik Audio Jernih di Kamar',
    category: 'Edukasi',
    ratio: '9:16',
    theme: 'modern',
    updatedAt: 'Hari ini · 09.15',
    slides: [
      {
        id: 's1',
        label: 'Slide 1',
        title: 'Suara Jernih Tanpa Studio Mahal',
        bullets: [
          'Gunakan mic lavalier 15 cm dari mulut',
          'Matikan kipas angin saat merekam',
          'Taruh bantal atau gorden di belakang kamera',
        ],
        narration: 'Suara jernih bikin penonton betah nonton sampai selesai tanpa perlu sewa studio mahal.',
      },
      {
        id: 's2',
        label: 'Slide 2',
        title: 'Atur Volume di -6 dB sampai -12 dB',
        bullets: [
          'Hindari grafik suara menyentuh garis merah',
          'Potong jeda napas yang terlalu panjang',
          'Tambahkan musik latar tipis 10% saja',
        ],
        narration: 'Pastikan level suara stabil di minus enam desibel agar nyaman didengar lewat headset.',
      },
    ],
  },
  {
    id: 'proj-2',
    title: 'Checklist Sebelum Mulai Live Jualan',
    category: 'Bisnis',
    ratio: '1:1',
    theme: 'edukasi',
    updatedAt: 'Kemarin · 18.40',
    slides: [
      {
        id: 's3',
        label: 'Slide 1',
        title: 'Siapkan 5 Hal Sebelum Tekan Mulai',
        bullets: [
          'Uji cahaya depan sejajar mata',
          'Tulis 3 keunggulan utama produk',
          'Siapkan stok kode voucher eksklusif',
        ],
        narration: 'Tiga menit persiapan sebelum live akan menentukan seberapa lama penonton bertahan di layar.',
      },
    ],
  },
  {
    id: 'proj-3',
    title: 'Strategi Rate Card Kreator 2026',
    category: 'Monetisasi',
    ratio: '16:9',
    theme: 'darkgold',
    updatedAt: '22 Des · 14.20',
    slides: [
      {
        id: 's4',
        label: 'Slide 1',
        title: 'Hitung Tarif Berdasarkan Nilai Konversi',
        bullets: [
          'Pisahkan biaya produksi dan lisensi pakai',
          'Tawarkan paket bundling video + sesi live',
          'Berikan laporan metrik setelah tayang',
        ],
        narration: 'Rate card yang jelas memudahkan brand menyetujui anggaran lebih cepat tanpa tawar menawar panjang.',
      },
    ],
  },
];

export const INITIAL_CAMPAIGNS: CampaignItem[] = [
  {
    id: 'cmp-1',
    brand: 'BeningLab Skincare',
    title: 'Review Serum Hidrasi Harian',
    category: 'Kecantikan',
    fee: 2400000,
    deadline: '5 Jan 2027',
    deliverables: '1 Video Slide 9:16 + 1 Sesi Live 30 Menit',
    brief:
      'Jelaskan 3 bahan utama serum hidrasi dan demonstrasi tekstur secara natural dengan pencahayaan terang.',
    imageUrl: SKINCARE_BANNER,
    accentColor: '#0066FF',
  },
  {
    id: 'cmp-2',
    brand: 'NusaGear Audio',
    title: 'Demo Mic Nirkabel & Gimbal Kreator',
    category: 'Teknologi',
    fee: 3500000,
    deadline: '12 Jan 2027',
    deliverables: '1 Video Edukasi 60 Detik + 3 Slide Ringkasan',
    brief:
      'Bandingkan kualitas suara mikrofon bawaan ponsel dengan mic nirkabel NusaGear di luar ruangan.',
    imageUrl: TECH_BANNER,
    accentColor: '#142859',
  },
  {
    id: 'cmp-3',
    brand: 'KelasRapi',
    title: 'Tips Produktivitas Kerja Remote',
    category: 'Edukasi',
    fee: 1500000,
    deadline: '18 Jan 2027',
    deliverables: '1 Video Carousel Slide 9:16 (45 Detik)',
    brief:
      'Bagikan alur kerja harian yang rapi agar tim remote tetap fokus dan tidak kelelahan menatap layar.',
    accentColor: '#0047B3',
  },
];

export const INITIAL_COLLABORATIONS: Collaboration[] = [
  {
    id: 'col-1',
    campaignId: 'cmp-0',
    brand: 'KopiSenja Roastery',
    title: 'Video Edukasi Seduh Manual',
    fee: 1200000,
    status: 'Berjalan',
    submittedAt: '19 Des 2026',
    pitch: 'Akan membuat format slide 9:16 dengan karaoke caption agar mudah diikuti pemula.',
  },
];

export const INITIAL_RATE_CARD: RateCardItem[] = [
  {
    id: 'rc-1',
    service: 'Video Slide Vertikal (9:16)',
    duration: '45 – 60 detik',
    price: 1500000,
    includes: 'Naskah, voice-over, teks karaoke, 1x revisi',
  },
  {
    id: 'rc-2',
    service: 'Sesi Live Interaktif Brand',
    duration: '60 menit',
    price: 2200000,
    includes: 'Q&A penonton, pin produk, ringkasan performa',
  },
  {
    id: 'rc-3',
    service: 'Paket Video + Live Bundling',
    duration: '1 Video + 45 menit Live',
    price: 3400000,
    includes: 'Hak pakai organik 30 hari, prioritas jadwal',
  },
];

export const INITIAL_TRANSACTIONS: WalletTransaction[] = [
  {
    id: 'tx-1',
    type: 'masuk',
    title: 'Honor Campaign Selesai',
    source: 'KopiSenja Roastery',
    amount: 1250000,
    date: '22 Des 2026',
    status: 'Berhasil',
  },
  {
    id: 'tx-2',
    type: 'masuk',
    title: 'Akumulasi Gift Sesi Live',
    source: 'Live Studio · 480 penonton',
    amount: 425000,
    date: '20 Des 2026',
    status: 'Berhasil',
  },
  {
    id: 'tx-3',
    type: 'keluar',
    title: 'Penarikan ke BCA',
    source: '•••• 4821',
    amount: 800000,
    date: '17 Des 2026',
    status: 'Berhasil',
  },
  {
    id: 'tx-4',
    type: 'masuk',
    title: 'Lisensi Template Edukasi',
    source: 'Studio Kreator',
    amount: 650000,
    date: '14 Des 2026',
    status: 'Berhasil',
  },
];

export const INITIAL_ACCOUNTS: BankAccount[] = [
  {
    id: 'acc-1',
    bankName: 'Bank BCA',
    accountNumber: '8024114821',
    holderName: 'Nadia Pratama',
    isPrimary: true,
  },
  {
    id: 'acc-2',
    bankName: 'GoPay / Dompet Digital',
    accountNumber: '081298764321',
    holderName: 'Nadia Pratama',
    isPrimary: false,
  },
];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'ntf-1',
    title: 'Slot campaign baru terbuka',
    body: 'NusaGear Audio mencari kreator edukasi dengan honor Rp3.500.000.',
    time: '12 menit lalu',
    read: false,
    targetTab: 'brand',
  },
  {
    id: 'ntf-2',
    title: 'Saldo honor masuk ke Dompet PJP',
    body: 'Rp1.250.000 dari KopiSenja Roastery telah berhasil dicairkan.',
    time: '2 hari lalu',
    read: false,
    targetTab: 'wallet',
  },
  {
    id: 'ntf-3',
    title: 'Jadwal live mingguan',
    body: 'Sesi Q&A studio dijadwalkan besok pukul 19.30 WIB.',
    time: '3 hari lalu',
    read: true,
    targetTab: 'live',
  },
];

export const INITIAL_LIVE_CHAT: LiveChatMessage[] = [
  {
    id: 'm1',
    sender: 'Raka W.',
    text: 'Suaranya jernih banget kak, pakai mic apa?',
    timestamp: 'Baru saja',
  },
  {
    id: 'm2',
    sender: 'Dina Laras',
    text: 'Template slide 9:16-nya kelihatan rapi di HP!',
    timestamp: 'Baru saja',
  },
  {
    id: 'm3',
    sender: 'Bima Putera',
    text: 'Ditunggu tips lighting kamar kecil ya kak.',
    timestamp: 'Baru saja',
  },
];

export const INITIAL_PLATFORMS: SocialPlatform[] = [
  {
    id: 'tiktok',
    name: 'TikTok',
    category: 'Video Pendek',
    handle: '@nadiapulse',
    connected: true,
    bestRatio: '9:16',
    color: '#FF3B6B',
    estimatedReach: 14200,
    rpmEstimate: 4500,
    status: 'siap',
    region: 'Global',
    uploadUrl: 'https://www.tiktok.com/tiktokstudio/upload',
    liveUrl: 'https://www.tiktok.com/live/creator',
    supportsLive: true,
    liveEnabled: true,
  },
  {
    id: 'ig-reels',
    name: 'Instagram Reels',
    category: 'Video Pendek',
    handle: '@nadiapulse.id',
    connected: true,
    bestRatio: '9:16',
    color: '#E1306C',
    estimatedReach: 9800,
    rpmEstimate: 3800,
    status: 'siap',
    region: 'Global',
    uploadUrl: 'https://www.instagram.com/',
    liveUrl: 'https://www.instagram.com/live/producer/',
    supportsLive: true,
    liveEnabled: true,
  },
  {
    id: 'yt-shorts',
    name: 'YouTube Shorts',
    category: 'Video Pendek',
    handle: '@NadiaPulseStudio',
    connected: true,
    bestRatio: '9:16',
    color: '#FF2D2D',
    estimatedReach: 11500,
    rpmEstimate: 5200,
    status: 'siap',
    region: 'Global',
    uploadUrl: 'https://studio.youtube.com/',
    liveUrl: 'https://studio.youtube.com/channel/UC/livestreaming',
    supportsLive: true,
    liveEnabled: true,
  },
  {
    id: 'yt-video',
    name: 'YouTube Video',
    category: 'Video Panjang',
    handle: '@NadiaPulseStudio',
    connected: true,
    bestRatio: '16:9',
    color: '#DC2626',
    estimatedReach: 6400,
    rpmEstimate: 14000,
    status: 'siap',
    region: 'Global',
    uploadUrl: 'https://studio.youtube.com/',
    liveUrl: 'https://studio.youtube.com/channel/UC/livestreaming',
    supportsLive: true,
    liveEnabled: false,
  },
  {
    id: 'fb-reels',
    name: 'Facebook Reels',
    category: 'Sosial & Viral',
    handle: 'Nadia Pratama Official',
    connected: true,
    bestRatio: '9:16',
    color: '#1877F2',
    estimatedReach: 7600,
    rpmEstimate: 3500,
    status: 'siap',
    region: 'Global',
    uploadUrl: 'https://www.facebook.com/reels/create/',
    liveUrl: 'https://www.facebook.com/live/producer/',
    supportsLive: true,
    liveEnabled: true,
  },
  {
    id: 'x-twitter',
    name: 'X (Twitter)',
    category: 'Sosial & Viral',
    handle: '@nadiapulse',
    connected: true,
    bestRatio: '16:9',
    color: '#475569',
    estimatedReach: 5100,
    rpmEstimate: 2800,
    status: 'siap',
    region: 'Global',
    uploadUrl: 'https://x.com/compose/post',
    liveUrl: 'https://studio.x.com/',
    supportsLive: true,
    liveEnabled: false,
  },
  {
    id: 'threads',
    name: 'Threads',
    category: 'Sosial & Viral',
    handle: '@nadiapulse.id',
    connected: true,
    bestRatio: '1:1',
    color: '#334155',
    estimatedReach: 4800,
    rpmEstimate: 2200,
    status: 'siap',
    region: 'Global',
    uploadUrl: 'https://www.threads.net/',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Channel',
    category: 'Sosial & Viral',
    handle: 'Saluran SlidePulse',
    connected: true,
    bestRatio: '9:16',
    color: '#16A34A',
    estimatedReach: 6200,
    rpmEstimate: 2500,
    status: 'siap',
    region: 'Global',
    uploadUrl: 'https://web.whatsapp.com/',
  },
  {
    id: 'telegram',
    name: 'Telegram Channel',
    category: 'Sosial & Viral',
    handle: '@slidepulsestudio',
    connected: true,
    bestRatio: '16:9',
    color: '#0284C7',
    estimatedReach: 5400,
    rpmEstimate: 3000,
    status: 'siap',
    region: 'Global',
    uploadUrl: 'https://web.telegram.org/',
    liveUrl: 'https://web.telegram.org/',
    supportsLive: true,
    liveEnabled: false,
  },
  {
    id: 'snackvideo',
    name: 'SnackVideo',
    category: 'Video Pendek',
    handle: '@nadiapulse_sv',
    connected: true,
    bestRatio: '9:16',
    color: '#D97706',
    estimatedReach: 8900,
    rpmEstimate: 3200,
    status: 'siap',
    region: 'Indonesia',
    uploadUrl: 'https://www.snackvideo.com/',
    supportsLive: true,
  },
  {
    id: 'kwai',
    name: 'Kwai',
    category: 'Video Pendek',
    handle: '@nadiapulse',
    connected: true,
    bestRatio: '9:16',
    color: '#EA580C',
    estimatedReach: 6100,
    rpmEstimate: 2900,
    status: 'siap',
    region: 'Asia',
    uploadUrl: 'https://www.kwai.com/',
    supportsLive: true,
  },
  {
    id: 'shopee-video',
    name: 'Shopee Video',
    category: 'Commerce',
    handle: 'nadiapulse.shop',
    connected: true,
    bestRatio: '9:16',
    color: '#EE4D2D',
    estimatedReach: 7300,
    rpmEstimate: 6500,
    status: 'siap',
    region: 'Indonesia',
    uploadUrl: 'https://seller.shopee.co.id/',
    liveUrl: 'https://seller.shopee.co.id/portal/live',
    supportsLive: true,
    liveEnabled: false,
  },
  {
    id: 'tiktok-shop',
    name: 'TikTok Shop',
    category: 'Commerce',
    handle: '@nadiapulse',
    connected: true,
    bestRatio: '9:16',
    color: '#0D9488',
    estimatedReach: 8400,
    rpmEstimate: 7200,
    status: 'siap',
    region: 'Indonesia',
    uploadUrl: 'https://seller-id.tiktok.com/',
    liveUrl: 'https://seller-id.tiktok.com/',
    supportsLive: true,
    liveEnabled: false,
  },
  {
    id: 'tokopedia-play',
    name: 'Tokopedia Play',
    category: 'Commerce',
    handle: 'SlidePulse Official',
    connected: false,
    bestRatio: '9:16',
    color: '#15803D',
    estimatedReach: 4100,
    rpmEstimate: 5500,
    status: 'siap',
    region: 'Indonesia',
    uploadUrl: 'https://seller.tokopedia.com/',
    liveUrl: 'https://seller.tokopedia.com/',
    supportsLive: true,
  },
  {
    id: 'bigo',
    name: 'Bigo Live',
    category: 'Live & Hiburan',
    handle: 'nadiapulse.live',
    connected: false,
    bestRatio: '9:16',
    color: '#0891B2',
    estimatedReach: 3800,
    rpmEstimate: 4800,
    status: 'siap',
    region: 'Asia',
    uploadUrl: 'https://www.bigo.tv/',
    liveUrl: 'https://www.bigo.tv/',
    supportsLive: true,
  },
  {
    id: 'twitch',
    name: 'Twitch Live',
    category: 'Live & Hiburan',
    handle: 'nadiapulse',
    connected: false,
    bestRatio: '16:9',
    color: '#7C3AED',
    estimatedReach: 3100,
    rpmEstimate: 5400,
    status: 'siap',
    region: 'Global',
    uploadUrl: 'https://dashboard.twitch.tv/',
    liveUrl: 'https://dashboard.twitch.tv/stream-manager',
    supportsLive: true,
  },
  {
    id: 'kick',
    name: 'Kick Live',
    category: 'Live & Hiburan',
    handle: 'nadiapulse',
    connected: false,
    bestRatio: '16:9',
    color: '#16A34A',
    estimatedReach: 2600,
    rpmEstimate: 6200,
    status: 'siap',
    region: 'Global',
    uploadUrl: 'https://dashboard.kick.com/',
    liveUrl: 'https://dashboard.kick.com/stream',
    supportsLive: true,
  },
  {
    id: 'discord',
    name: 'Discord Stage',
    category: 'Live & Hiburan',
    handle: 'SlidePulse Server',
    connected: false,
    bestRatio: '16:9',
    color: '#4F46E5',
    estimatedReach: 2400,
    rpmEstimate: 2200,
    status: 'siap',
    region: 'Global',
    uploadUrl: 'https://discord.com/app',
    liveUrl: 'https://discord.com/app',
    supportsLive: true,
  },
  {
    id: 'snapchat',
    name: 'Snapchat Spotlight',
    category: 'Sosial & Viral',
    handle: '@nadiapulse',
    connected: false,
    bestRatio: '9:16',
    color: '#CA8A04',
    estimatedReach: 4200,
    rpmEstimate: 4100,
    status: 'siap',
    region: 'Amerika',
    uploadUrl: 'https://my.snapchat.com/',
  },
  {
    id: 'reddit',
    name: 'Reddit Video',
    category: 'Sosial & Viral',
    handle: 'u/nadiapulse',
    connected: false,
    bestRatio: '16:9',
    color: '#EA580C',
    estimatedReach: 4600,
    rpmEstimate: 3100,
    status: 'siap',
    region: 'Amerika',
    uploadUrl: 'https://www.reddit.com/submit',
  },
  {
    id: 'bluesky',
    name: 'Bluesky',
    category: 'Sosial & Viral',
    handle: '@nadiapulse.bsky.social',
    connected: false,
    bestRatio: '16:9',
    color: '#2563EB',
    estimatedReach: 2700,
    rpmEstimate: 2000,
    status: 'siap',
    region: 'Global',
    uploadUrl: 'https://bsky.app/',
  },
  {
    id: 'mastodon',
    name: 'Mastodon',
    category: 'Sosial & Viral',
    handle: '@nadiapulse@mastodon.social',
    connected: false,
    bestRatio: '16:9',
    color: '#6366F1',
    estimatedReach: 1900,
    rpmEstimate: 1800,
    status: 'siap',
    region: 'Eropa',
    uploadUrl: 'https://mastodon.social/',
  },
  {
    id: 'tumblr',
    name: 'Tumblr',
    category: 'Sosial & Viral',
    handle: 'nadiapulse.tumblr.com',
    connected: false,
    bestRatio: '1:1',
    color: '#1E293B',
    estimatedReach: 2100,
    rpmEstimate: 1900,
    status: 'siap',
    region: 'Amerika',
    uploadUrl: 'https://www.tumblr.com/new/video',
  },
  {
    id: 'pinterest',
    name: 'Pinterest Video',
    category: 'Sosial & Viral',
    handle: '@nadiapulse',
    connected: false,
    bestRatio: '9:16',
    color: '#DC2626',
    estimatedReach: 3600,
    rpmEstimate: 2600,
    status: 'siap',
    region: 'Global',
    uploadUrl: 'https://www.pinterest.com/pin-creation-tool/',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn Video',
    category: 'Video Panjang',
    handle: 'Nadia Pratama',
    connected: false,
    bestRatio: '1:1',
    color: '#0A66C2',
    estimatedReach: 2900,
    rpmEstimate: 9500,
    status: 'siap',
    region: 'Global',
    uploadUrl: 'https://www.linkedin.com/feed/',
    liveUrl: 'https://www.linkedin.com/feed/',
    supportsLive: true,
  },
  {
    id: 'substack',
    name: 'Substack Notes',
    category: 'Video Panjang',
    handle: 'nadiapulse.substack.com',
    connected: false,
    bestRatio: '16:9',
    color: '#F97316',
    estimatedReach: 1700,
    rpmEstimate: 7800,
    status: 'siap',
    region: 'Amerika',
    uploadUrl: 'https://substack.com/notes',
  },
  {
    id: 'rumble',
    name: 'Rumble',
    category: 'Video Panjang',
    handle: 'nadiapulse',
    connected: false,
    bestRatio: '16:9',
    color: '#65A30D',
    estimatedReach: 2300,
    rpmEstimate: 5800,
    status: 'siap',
    region: 'Amerika',
    uploadUrl: 'https://rumble.com/upload.php',
    liveUrl: 'https://rumble.com/live',
    supportsLive: true,
  },
  {
    id: 'dailymotion',
    name: 'Dailymotion',
    category: 'Video Panjang',
    handle: 'nadiapulse',
    connected: false,
    bestRatio: '16:9',
    color: '#0284C7',
    estimatedReach: 2200,
    rpmEstimate: 4400,
    status: 'siap',
    region: 'Eropa',
    uploadUrl: 'https://www.dailymotion.com/partner',
  },
  {
    id: 'vimeo',
    name: 'Vimeo Showcase',
    category: 'Video Panjang',
    handle: 'nadiapulse',
    connected: false,
    bestRatio: '16:9',
    color: '#0EA5E9',
    estimatedReach: 1800,
    rpmEstimate: 6000,
    status: 'siap',
    region: 'Eropa',
    uploadUrl: 'https://vimeo.com/upload',
    liveUrl: 'https://vimeo.com/create/live',
    supportsLive: true,
  },
  {
    id: 'xiaohongshu',
    name: 'Xiaohongshu (RED)',
    category: 'Video Pendek',
    handle: '@nadiapulse',
    connected: false,
    bestRatio: '9:16',
    color: '#E11D48',
    estimatedReach: 5200,
    rpmEstimate: 4900,
    status: 'siap',
    region: 'Asia',
    uploadUrl: 'https://creator.xiaohongshu.com/',
    supportsLive: true,
  },
  {
    id: 'douyin',
    name: 'Douyin',
    category: 'Video Pendek',
    handle: '@nadiapulse',
    connected: false,
    bestRatio: '9:16',
    color: '#334155',
    estimatedReach: 6800,
    rpmEstimate: 5100,
    status: 'siap',
    region: 'Asia',
    uploadUrl: 'https://creator.douyin.com/',
    supportsLive: true,
  },
  {
    id: 'line-voom',
    name: 'LINE VOOM',
    category: 'Video Pendek',
    handle: '@nadiapulse',
    connected: false,
    bestRatio: '9:16',
    color: '#059669',
    estimatedReach: 3400,
    rpmEstimate: 3300,
    status: 'siap',
    region: 'Asia',
    uploadUrl: 'https://voom-studio.line.biz/',
    supportsLive: true,
  },
];

export const INITIAL_COMMERCE_PLATFORMS: CommercePlatform[] = [
  {
    id: 'shopee-aff',
    name: 'Shopee Affiliate',
    type: 'Social Commerce',
    region: 'Indonesia',
    color: '#EE4D2D',
    accountId: 'nadiapulse.shop',
    connected: true,
    portalUrl: 'https://affiliate.shopee.co.id/',
    commissionNote: 'Komisi produk & live shopping',
  },
  {
    id: 'tokopedia-aff',
    name: 'Tokopedia Affiliate',
    type: 'Marketplace',
    region: 'Indonesia',
    color: '#03AC0E',
    accountId: 'slidepulse-id',
    connected: true,
    portalUrl: 'https://affiliate.tokopedia.com/',
    commissionNote: 'Link produk & Tokopedia Play',
  },
  {
    id: 'tiktok-shop-aff',
    name: 'TikTok Shop Creator',
    type: 'Social Commerce',
    region: 'Global',
    color: '#0D9488',
    accountId: '@nadiapulse',
    connected: true,
    portalUrl: 'https://seller-id.tiktok.com/',
    commissionNote: 'Keranjang kuning & live selling',
  },
  {
    id: 'lazada-aff',
    name: 'Lazada Affiliate',
    type: 'Marketplace',
    region: 'Asia',
    color: '#0F146D',
    accountId: 'nadiapulse',
    connected: false,
    portalUrl: 'https://www.lazada.co.id/lazada-affiliate-program/',
    commissionNote: 'Asia Tenggara & LazLive',
  },
  {
    id: 'blibli-aff',
    name: 'Blibli Affiliate',
    type: 'Marketplace',
    region: 'Indonesia',
    color: '#0095DA',
    accountId: 'nadiapulse',
    connected: false,
    portalUrl: 'https://affiliate.blibli.com/',
    commissionNote: 'Produk resmi & elektronik',
  },
  {
    id: 'zalora-aff',
    name: 'Zalora Affiliate',
    type: 'Marketplace',
    region: 'Asia',
    color: '#1E293B',
    accountId: 'nadiapulse',
    connected: false,
    portalUrl: 'https://www.zalora.co.id/affiliate/',
    commissionNote: 'Fashion & gaya hidup APAC',
  },
  {
    id: 'amazon-assoc',
    name: 'Amazon Associates',
    type: 'Afiliasi Global',
    region: 'Global',
    color: '#D97706',
    accountId: 'slidepulse-20',
    connected: true,
    portalUrl: 'https://affiliate-program.amazon.com/',
    commissionNote: 'Marketplace terbesar dunia',
  },
  {
    id: 'shopify-collabs',
    name: 'Shopify Collabs',
    type: 'Jaringan Brand',
    region: 'Global',
    color: '#16A34A',
    accountId: 'nadiapulse',
    connected: false,
    portalUrl: 'https://www.shopify.com/collabs',
    commissionNote: 'Kolaborasi langsung brand DTC',
  },
  {
    id: 'ebay-partner',
    name: 'eBay Partner Network',
    type: 'Marketplace',
    region: 'Amerika',
    color: '#2563EB',
    accountId: 'nadiapulse',
    connected: false,
    portalUrl: 'https://partnernetwork.ebay.com/',
    commissionNote: 'Produk global & koleksi',
  },
  {
    id: 'etsy-aff',
    name: 'Etsy Affiliate',
    type: 'Marketplace',
    region: 'Amerika',
    color: '#EA580C',
    accountId: 'nadiapulse',
    connected: false,
    portalUrl: 'https://www.etsy.com/affiliates',
    commissionNote: 'Produk kreatif & digital',
  },
  {
    id: 'aliexpress-aff',
    name: 'AliExpress Portals',
    type: 'Afiliasi Global',
    region: 'Global',
    color: '#DC2626',
    accountId: 'nadiapulse',
    connected: false,
    portalUrl: 'https://portals.aliexpress.com/',
    commissionNote: 'Pengiriman internasional',
  },
  {
    id: 'alibaba-aff',
    name: 'Alibaba Affiliate',
    type: 'Afiliasi Global',
    region: 'Asia',
    color: '#EA580C',
    accountId: 'nadiapulse',
    connected: false,
    portalUrl: 'https://www.alibaba.com/',
    commissionNote: 'Grosir & B2B global',
  },
  {
    id: 'temu-aff',
    name: 'Temu Affiliate',
    type: 'Social Commerce',
    region: 'Global',
    color: '#F97316',
    accountId: 'nadiapulse',
    connected: false,
    portalUrl: 'https://www.temu.com/affiliate_recruit.html',
    commissionNote: 'Program referral global',
  },
  {
    id: 'shein-aff',
    name: 'SHEIN Affiliate',
    type: 'Social Commerce',
    region: 'Global',
    color: '#334155',
    accountId: 'nadiapulse',
    connected: false,
    portalUrl: 'https://www.shein.com/affiliate-a-242.html',
    commissionNote: 'Fashion & haul kreator',
  },
  {
    id: 'walmart-creator',
    name: 'Walmart Creator',
    type: 'Marketplace',
    region: 'Amerika',
    color: '#0284C7',
    accountId: 'nadiapulse',
    connected: false,
    portalUrl: 'https://walmartcreator.com/',
    commissionNote: 'Etalase kreator AS',
  },
  {
    id: 'mercadolibre-aff',
    name: 'Mercado Libre Afiliados',
    type: 'Marketplace',
    region: 'Amerika',
    color: '#CA8A04',
    accountId: 'nadiapulse',
    connected: false,
    portalUrl: 'https://www.mercadolibre.com.ar/afiliados',
    commissionNote: 'E-commerce Amerika Latin',
  },
  {
    id: 'rakuten-aff',
    name: 'Rakuten Advertising',
    type: 'Jaringan Brand',
    region: 'Asia',
    color: '#BE123C',
    accountId: 'nadiapulse',
    connected: false,
    portalUrl: 'https://rakutenadvertising.com/',
    commissionNote: 'Brand Jepang & global',
  },
  {
    id: 'flipkart-aff',
    name: 'Flipkart Affiliate',
    type: 'Marketplace',
    region: 'Asia',
    color: '#1D4ED8',
    accountId: 'nadiapulse',
    connected: false,
    portalUrl: 'https://affiliate.flipkart.com/',
    commissionNote: 'Marketplace besar India',
  },
  {
    id: 'impact-aff',
    name: 'Impact.com',
    type: 'Jaringan Brand',
    region: 'Global',
    color: '#4F46E5',
    accountId: 'nadiapulse',
    connected: false,
    portalUrl: 'https://impact.com/creators/',
    commissionNote: 'Kemitraan SaaS & brand besar',
  },
  {
    id: 'cj-aff',
    name: 'CJ Affiliate',
    type: 'Jaringan Brand',
    region: 'Eropa',
    color: '#0F766E',
    accountId: 'nadiapulse',
    connected: false,
    portalUrl: 'https://www.cj.com/publisher',
    commissionNote: 'Jaringan brand Eropa & AS',
  },
  {
    id: 'awin-aff',
    name: 'Awin',
    type: 'Jaringan Brand',
    region: 'Eropa',
    color: '#7C3AED',
    accountId: 'nadiapulse',
    connected: false,
    portalUrl: 'https://www.awin.com/gb/publishers',
    commissionNote: 'E-commerce & retail Eropa',
  },
];

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function maskAccountNumber(num: string): string {
  if (num.length <= 4) return num;
  return `•••• ${num.slice(-4)}`;
}
