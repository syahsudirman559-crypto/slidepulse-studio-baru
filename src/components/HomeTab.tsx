import React from 'react';
import {
  Clapperboard,
  Rocket,
  Briefcase,
  Wallet,
  UserCheck,
  ChevronRight,
  Plus,
} from 'lucide-react';
import {AdCarousel} from './AdCarousel';
import {
  formatRupiah,
  type AdPromo,
  type CampaignItem,
  type CreatorProfile,
  type MainTab,
  type VideoProject,
} from '../types/studio';

interface HomeTabProps {
  profile: CreatorProfile;
  ads: AdPromo[];
  projects: VideoProject[];
  campaigns: CampaignItem[];
  connectedPlatformCount: number;
  balance: number;
  pendingBalance: number;
  onNavigate: (tab: MainTab) => void;
  onOpenProject: (projectId: string) => void;
  onCreateProject: () => void;
  onOpenProfile: () => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  profile,
  ads,
  projects,
  campaigns,
  connectedPlatformCount,
  balance,
  pendingBalance,
  onNavigate,
  onOpenProject,
  onCreateProject,
  onOpenProfile,
}) => {
  const verifiedCount = [
    profile.verifiedEmail,
    profile.verifiedId,
    profile.verifiedBank,
  ].filter(Boolean).length;

  return (
    <div className="space-y-5">
      <AdCarousel ads={ads} onNavigate={onNavigate} />

      {/* Hero Ringkasan Kreator & Saldo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section className="lg:col-span-7 rounded-[20px] border border-[#5B8DEF]/60 bg-gradient-to-br from-[#1C2340] via-[#191E32] to-[#171A23] p-5 text-[#F3F5FA] flex flex-col justify-between shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
          <div>
            <p className="text-[13px] font-bold text-[#A6AFC4]">
              Halo, {profile.name} · {profile.handle}
            </p>
            <p className="text-sm font-bold text-white/90 mt-3">Saldo Dompet PJP Tersedia</p>
            <p className="text-3xl sm:text-4xl font-extrabold tracking-tight font-mono-num text-[#38BDF8] mt-1">
              {formatRupiah(balance)}
            </p>
            <p className="text-[13px] font-semibold text-[#A6AFC4] mt-1 tabular-nums">
              Tertahan campaign: {formatRupiah(pendingBalance)} · {connectedPlatformCount} platform terhubung
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 mt-5">
            <button
              type="button"
              onClick={() => onNavigate('publish')}
              className="min-h-[48px] flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#3B6FE0] px-5 text-[15px] font-extrabold text-white cursor-pointer hover:bg-[#4D80EC] active:scale-[0.98] transition whitespace-nowrap"
            >
              <Rocket className="h-4 w-4" />
              Upload 1-Klik
            </button>
            <button
              type="button"
              onClick={onCreateProject}
              className="min-h-[48px] flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-[14px] border border-[#2E3446] bg-[#0F1117]/70 px-4 text-[15px] font-extrabold text-white cursor-pointer hover:border-[#38BDF8] active:scale-[0.98] transition whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Video Baru
            </button>
          </div>
        </section>

        {/* Menu Cepat 4 Tombol */}
        <section className="lg:col-span-5 rounded-[20px] border border-[#2E3446] bg-[#171A23] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-extrabold text-white">Akses Cepat</h2>
            <span className="text-xs font-semibold text-[#A6AFC4] tabular-nums">
              {profile.followers.toLocaleString('id-ID')} pengikut
            </span>
          </div>

          <div className="grid grid-cols-4 lg:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              className="flex flex-col items-center justify-center gap-1.5 min-h-[78px] rounded-[16px] border border-[#2E3446] bg-[#202431] p-2.5 text-white text-[13px] font-extrabold cursor-pointer hover:border-[#5B8DEF] active:scale-[0.98] transition"
            >
              <span className="grid h-9 w-9 place-items-center rounded-[12px] bg-[#38BDF8] text-[#0F1117]">
                <Clapperboard className="h-5 w-5" />
              </span>
              <span>Studio</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('publish')}
              className="flex flex-col items-center justify-center gap-1.5 min-h-[78px] rounded-[16px] border border-[#2E3446] bg-[#202431] p-2.5 text-white text-[13px] font-extrabold cursor-pointer hover:border-[#5B8DEF] active:scale-[0.98] transition"
            >
              <span className="grid h-9 w-9 place-items-center rounded-[12px] bg-[#3B6FE0] text-white">
                <Rocket className="h-5 w-5" />
              </span>
              <span>Distribusi</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('brand')}
              className="flex flex-col items-center justify-center gap-1.5 min-h-[78px] rounded-[16px] border border-[#2E3446] bg-[#202431] p-2.5 text-white text-[13px] font-extrabold cursor-pointer hover:border-[#5B8DEF] active:scale-[0.98] transition"
            >
              <span className="grid h-9 w-9 place-items-center rounded-[12px] bg-[#8B7CF6] text-white">
                <Briefcase className="h-5 w-5" />
              </span>
              <span>Brand</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('wallet')}
              className="flex flex-col items-center justify-center gap-1.5 min-h-[78px] rounded-[16px] border border-[#2E3446] bg-[#202431] p-2.5 text-white text-[13px] font-extrabold cursor-pointer hover:border-[#5B8DEF] active:scale-[0.98] transition"
            >
              <span className="grid h-9 w-9 place-items-center rounded-[12px] bg-[#F5B951] text-[#0F1117]">
                <Wallet className="h-5 w-5" />
              </span>
              <span>Dompet</span>
            </button>
          </div>
        </section>
      </div>

      {/* Proyek Terbaru & Campaign Rekomendasi */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-extrabold text-white">Proyek Video Terbaru</h2>
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              className="text-sm font-bold text-[#38BDF8] bg-transparent border-none cursor-pointer hover:underline whitespace-nowrap"
            >
              Semua ({projects.length})
            </button>
          </div>

          <div className="space-y-2.5">
            {projects.slice(0, 3).map((proj) => (
              <button
                key={proj.id}
                type="button"
                onClick={() => onOpenProject(proj.id)}
                className="w-full text-left flex items-center justify-between gap-3 rounded-[18px] border border-[#2E3446] bg-[#171A23] p-4 cursor-pointer hover:border-[#38BDF8] active:scale-[0.99] transition"
              >
                <div className="min-w-0">
                  <h3 className="text-[15px] font-extrabold text-white truncate">{proj.title}</h3>
                  <p className="text-xs font-semibold text-[#A6AFC4] mt-1 tabular-nums">
                    {proj.category} · {proj.ratio} · {proj.slides.length} slide · {proj.updatedAt}
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-[#38BDF8] shrink-0" />
              </button>
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-extrabold text-white">Peluang Brand Minggu Ini</h2>
            <button
              type="button"
              onClick={() => onNavigate('brand')}
              className="text-sm font-bold text-[#38BDF8] bg-transparent border-none cursor-pointer hover:underline whitespace-nowrap"
            >
              Lihat Brief
            </button>
          </div>

          <div className="space-y-2.5">
            {campaigns.slice(0, 2).map((cmp) => (
              <button
                key={cmp.id}
                type="button"
                onClick={() => onNavigate('brand')}
                className="w-full text-left flex items-center gap-3.5 rounded-[18px] border border-[#2E3446] bg-[#171A23] p-3.5 cursor-pointer hover:border-[#5B8DEF] active:scale-[0.99] transition"
              >
                {cmp.imageUrl ? (
                  <img
                    src={cmp.imageUrl}
                    alt={cmp.brand}
                    referrerPolicy="no-referrer"
                    className="h-16 w-20 rounded-[12px] object-cover shrink-0 bg-[#202431]"
                  />
                ) : (
                  <div className="h-16 w-20 rounded-[12px] bg-[#8B7CF6] grid place-items-center text-white font-extrabold text-xs shrink-0">
                    {cmp.brand.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#A6AFC4]">
                    {cmp.brand} · {cmp.category}
                  </p>
                  <h3 className="text-[15px] font-extrabold text-white truncate mt-0.5">
                    {cmp.title}
                  </h3>
                  <p className="text-sm font-extrabold text-[#F5B951] font-mono-num mt-0.5">
                    {formatRupiah(cmp.fee)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Tombol Besar Lihat Profil */}
      <button
        type="button"
        onClick={onOpenProfile}
        className="w-full min-h-[64px] rounded-[18px] border-2 border-[#38BDF8] bg-[#171A23] px-5 text-base sm:text-lg font-extrabold text-[#38BDF8] flex items-center justify-center gap-3 cursor-pointer hover:bg-[#202431] active:scale-[0.99] transition"
      >
        <UserCheck className="h-6 w-6 shrink-0" />
        <span>
          Lihat Profil &amp; Verifikasi ({verifiedCount}/3 Lengkap)
        </span>
      </button>
    </div>
  );
};
