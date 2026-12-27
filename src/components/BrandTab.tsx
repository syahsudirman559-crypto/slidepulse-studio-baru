import React, {useMemo, useState} from 'react';
import {
  CheckCircle2,
  Plus,
  X,
  Calendar,
  Layers,
  ShoppingBag,
  Globe,
  ExternalLink,
  Search,
  Copy,
  Check,
  Trash2,
  Link2,
} from 'lucide-react';
import {
  formatRupiah,
  type CampaignItem,
  type Collaboration,
  type CommercePlatform,
  type PlatformRegion,
  type RateCardItem,
} from '../types/studio';
import {sanitizeHttpsUrl} from '../utils/socialPlatforms';

interface BrandTabProps {
  campaigns: CampaignItem[];
  collaborations: Collaboration[];
  rateCard: RateCardItem[];
  commercePlatforms: CommercePlatform[];
  onApplyCampaign: (campaign: CampaignItem, pitch: string) => void;
  onCompleteCollaboration: (collabId: string) => void;
  onAddRateCard: (item: RateCardItem) => void;
  onDeleteRateCard: (id: string) => void;
  onToggleCommerce: (id: string) => void;
  onUpdateCommerceAccount: (id: string, accountId: string, referralUrl?: string) => void;
  onAddCustomCommerce: (platform: CommercePlatform) => void;
  onRemoveCustomCommerce: (id: string) => void;
}

type BrandSubTab = 'campaign' | 'commerce' | 'kolaborasi' | 'ratecard';
const CATEGORIES = ['Semua', 'Kecantikan', 'Teknologi', 'Edukasi'] as const;
const COMMERCE_REGIONS: ('Semua' | PlatformRegion)[] = [
  'Semua',
  'Global',
  'Indonesia',
  'Asia',
  'Amerika',
  'Eropa',
];
const COMMERCE_TYPES: CommercePlatform['type'][] = [
  'Marketplace',
  'Social Commerce',
  'Afiliasi Global',
  'Jaringan Brand',
];

export const BrandTab: React.FC<BrandTabProps> = ({
  campaigns,
  collaborations,
  rateCard,
  commercePlatforms,
  onApplyCampaign,
  onCompleteCollaboration,
  onAddRateCard,
  onDeleteRateCard,
  onToggleCommerce,
  onUpdateCommerceAccount,
  onAddCustomCommerce,
  onRemoveCustomCommerce,
}) => {
  const [subTab, setSubTab] = useState<BrandSubTab>('campaign');
  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');
  const [applyTarget, setApplyTarget] = useState<CampaignItem | null>(null);
  const [pitch, setPitch] = useState('');
  const [pitchErr, setPitchErr] = useState('');

  // Rate card state
  const [showRateForm, setShowRateForm] = useState(false);
  const [rcService, setRcService] = useState('');
  const [rcDuration, setRcDuration] = useState('');
  const [rcPrice, setRcPrice] = useState('');
  const [rcIncludes, setRcIncludes] = useState('');
  const [rcError, setRcError] = useState('');

  // Global commerce state
  const [commerceRegion, setCommerceRegion] = useState<'Semua' | PlatformRegion>('Semua');
  const [commerceSearch, setCommerceSearch] = useState('');
  const [editingCommerceId, setEditingCommerceId] = useState<string | null>(null);
  const [accountDraft, setAccountDraft] = useState('');
  const [referralDraft, setReferralDraft] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [addCommerceOpen, setAddCommerceOpen] = useState(false);
  const [cName, setCName] = useState('');
  const [cType, setCType] = useState<CommercePlatform['type']>('Marketplace');
  const [cRegion, setCRegion] = useState<PlatformRegion>('Global');
  const [cAccount, setCAccount] = useState('');
  const [cUrl, setCUrl] = useState('');
  const [cNote, setCNote] = useState('');
  const [cError, setCError] = useState('');

  const filteredCampaigns =
    categoryFilter === 'Semua'
      ? campaigns
      : campaigns.filter((c) => c.category === categoryFilter);

  const connectedCommerceCount = useMemo(
    () => commercePlatforms.filter((c) => c.connected).length,
    [commercePlatforms],
  );

  const visibleCommerce = useMemo(() => {
    const q = commerceSearch.trim().toLowerCase();
    return commercePlatforms.filter((c) => {
      const regOk = commerceRegion === 'Semua' || c.region === commerceRegion;
      const searchOk =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.type.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q) ||
        c.accountId.toLowerCase().includes(q);
      return regOk && searchOk;
    });
  }, [commercePlatforms, commerceRegion, commerceSearch]);

  const handleOpenApply = (cmp: CampaignItem) => {
    setApplyTarget(cmp);
    setPitch('');
    setPitchErr('');
  };

  const handleSubmitApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyTarget) return;
    if (pitch.trim().length < 20) {
      setPitchErr('Tulis konsep singkat minimal 20 karakter.');
      return;
    }
    onApplyCampaign(applyTarget, pitch.trim());
    setApplyTarget(null);
    setSubTab('kolaborasi');
  };

  const handleSaveRateCard = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(rcPrice.replace(/[^\d]/g, ''));
    if (!rcService.trim() || !rcDuration.trim() || numeric < 50000) {
      setRcError('Lengkapi layanan, durasi, dan harga minimal Rp50.000.');
      return;
    }
    onAddRateCard({
      id: `rc-${Date.now()}`,
      service: rcService.trim(),
      duration: rcDuration.trim(),
      price: numeric,
      includes: rcIncludes.trim() || '1x revisi ringan & laporan singkat',
    });
    setRcService('');
    setRcDuration('');
    setRcPrice('');
    setRcIncludes('');
    setRcError('');
    setShowRateForm(false);
  };

  const handleSaveCommerceEdit = (id: string) => {
    const cleanAccount = accountDraft.trim();
    const cleanUrl = referralDraft.trim() ? sanitizeHttpsUrl(referralDraft) : undefined;
    if (cleanAccount) {
      onUpdateCommerceAccount(id, cleanAccount, cleanUrl ?? undefined);
    }
    setEditingCommerceId(null);
  };

  const handleCopyCommerceLink = async (item: CommercePlatform) => {
    const text = sanitizeHttpsUrl(item.referralUrl) || sanitizeHttpsUrl(item.portalUrl) || item.accountId;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  const handleCreateCustomCommerce = (e: React.FormEvent) => {
    e.preventDefault();
    if (cName.trim().length < 2) {
      setCError('Nama platform commerce minimal 2 karakter.');
      return;
    }
    const safeUrl = sanitizeHttpsUrl(cUrl);
    if (!safeUrl) {
      setCError('Masukkan URL portal resmi yang diawali https://');
      return;
    }
    onAddCustomCommerce({
      id: `comm-${Date.now()}`,
      name: cName.trim(),
      type: cType,
      region: cRegion,
      color: '#3B6FE0',
      accountId: cAccount.trim() || `@${cName.trim().toLowerCase().replace(/\s+/g, '')}`,
      connected: true,
      portalUrl: safeUrl,
      commissionNote: cNote.trim() || 'Kemitraan & afiliasi produk',
      isCustom: true,
    });
    setCName('');
    setCAccount('');
    setCUrl('');
    setCNote('');
    setCError('');
    setAddCommerceOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto subtabs-scroll pb-1" role="tablist" aria-label="Menu brand">
        {[
          {id: 'campaign' as BrandSubTab, label: `Campaign (${campaigns.length})`},
          {id: 'commerce' as BrandSubTab, label: `Commerce Dunia (${commercePlatforms.length})`},
          {id: 'kolaborasi' as BrandSubTab, label: `Kolaborasi (${collaborations.length})`},
          {id: 'ratecard' as BrandSubTab, label: 'Rate Card'},
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={subTab === tab.id}
            onClick={() => setSubTab(tab.id)}
            className={`shrink-0 min-h-[44px] rounded-[12px] border px-4 text-[13px] font-extrabold cursor-pointer transition whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-[#3B6FE0] border-[#5B8DEF] text-white'
                : 'bg-[#171A23] border-[#2E3446] text-[#A6AFC4] hover:border-[#38BDF8] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === 'campaign' && (
        <div className="space-y-4">
          <div className="flex gap-2 overflow-x-auto subtabs-scroll">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`shrink-0 min-h-[40px] rounded-[10px] px-3.5 text-xs font-extrabold cursor-pointer transition whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-[#38BDF8] text-[#0F1117]'
                    : 'bg-[#171A23] text-[#A6AFC4] border border-[#2E3446] hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            {filteredCampaigns.map((cmp) => {
              const alreadyApplied = collaborations.some((col) => col.campaignId === cmp.id);
              return (
                <article
                  key={cmp.id}
                  className="flex flex-col rounded-[20px] border border-[#2E3446] bg-[#171A23] overflow-hidden"
                >
                  {cmp.imageUrl ? (
                    <img
                      src={cmp.imageUrl}
                      alt={`${cmp.brand} - ${cmp.title}`}
                      referrerPolicy="no-referrer"
                      className="h-44 w-full object-cover bg-[#202431]"
                    />
                  ) : (
                    <div className="h-44 w-full flex flex-col justify-end p-5 bg-gradient-to-br from-[#8B7CF6] to-[#1C2340]">
                      <p className="text-xs font-extrabold text-[#38BDF8]">{cmp.category}</p>
                      <p className="text-2xl font-extrabold text-white mt-1">{cmp.brand}</p>
                    </div>
                  )}

                  <div className="flex-1 p-4 flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold text-[#A6AFC4]">
                        {cmp.brand} · {cmp.category}
                      </p>
                      <h3 className="text-base font-extrabold text-white mt-1">{cmp.title}</h3>
                      <p className="text-[13px] font-medium text-[#A6AFC4] mt-1.5 leading-relaxed">
                        {cmp.brief}
                      </p>
                      <div className="mt-3 space-y-1 text-xs font-semibold text-[#A6AFC4]">
                        <p className="flex items-center gap-1.5">
                          <Layers className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" />
                          <span>{cmp.deliverables}</span>
                        </p>
                        <p className="flex items-center gap-1.5 tabular-nums">
                          <Calendar className="h-3.5 w-3.5 text-[#F5B951] shrink-0" />
                          <span>Batas kirim: {cmp.deadline}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#2E3446]">
                      <div>
                        <p className="text-xs font-semibold text-[#A6AFC4]">Honor Kreator</p>
                        <p className="text-lg font-extrabold text-[#F5B951] font-mono-num">
                          {formatRupiah(cmp.fee)}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={alreadyApplied}
                        onClick={() => handleOpenApply(cmp)}
                        className="min-h-[46px] rounded-[12px] bg-[#38BDF8] px-4 text-sm font-extrabold text-[#0F1117] cursor-pointer hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        {alreadyApplied ? 'Sudah Diajukan' : 'Ajukan Proposal'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'commerce' && (
        <div className="space-y-4">
          <section className="rounded-[20px] border border-[#5B8DEF]/50 bg-gradient-to-br from-[#1C2340] via-[#191E32] to-[#171A23] p-4 space-y-2.5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold text-[#38BDF8] flex items-center gap-1.5">
                  <Globe className="h-4 w-4" />
                  Commerce &amp; Afiliasi Seluruh Dunia · {connectedCommerceCount}/{commercePlatforms.length} aktif
                </p>
                <h2 className="text-lg font-extrabold text-white mt-0.5">
                  Hubungkan Akun Marketplace &amp; Brand Global
                </h2>
                <p className="text-xs font-medium text-[#A6AFC4] mt-1 max-w-2xl">
                  Simpan ID toko/afiliasi dan tautan referral Anda dari Indonesia, Asia, Amerika, dan Eropa agar mudah disalin atau dibuka langsung saat promosi brand &amp; live shopping.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddCommerceOpen(true)}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-[12px] bg-[#8B7CF6]/25 border border-[#8B7CF6] px-3.5 text-xs font-extrabold text-[#E2DCFF] cursor-pointer hover:bg-[#8B7CF6] hover:text-[#0F1117] whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                Tambah Commerce
              </button>
            </div>
          </section>

          <div className="relative">
            <Search className="h-4 w-4 text-[#A6AFC4] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              placeholder="Cari Shopee, Tokopedia, Amazon, Shopify, AliExpress, Etsy, Awin..."
              value={commerceSearch}
              onChange={(e) => setCommerceSearch(e.target.value)}
              className="w-full min-h-[44px] rounded-[12px] border border-[#2E3446] bg-[#171A23] pl-10 pr-3 text-xs sm:text-sm font-semibold text-white placeholder:text-[#667085] focus:border-[#38BDF8]"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto subtabs-scroll pb-1">
            {COMMERCE_REGIONS.map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => setCommerceRegion(reg)}
                className={`shrink-0 min-h-[36px] rounded-[10px] px-3 text-xs font-extrabold cursor-pointer transition whitespace-nowrap ${
                  commerceRegion === reg
                    ? 'bg-[#38BDF8] text-[#0F1117]'
                    : 'bg-[#171A23] text-[#A6AFC4] border border-[#2E3446] hover:text-white'
                }`}
              >
                {reg}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {visibleCommerce.map((item) => {
              const isEditing = editingCommerceId === item.id;
              const safePortal = sanitizeHttpsUrl(item.portalUrl);
              const safeRef = sanitizeHttpsUrl(item.referralUrl);
              return (
                <div
                  key={item.id}
                  className={`rounded-[18px] border p-3.5 flex flex-col justify-between gap-2.5 transition ${
                    item.connected
                      ? 'border-[#38BDF8]/55 bg-[#171A23]'
                      : 'border-[#2E3446] bg-[#13161E]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-9 w-9 shrink-0 rounded-[11px] grid place-items-center text-[11px] font-extrabold text-white"
                          style={{backgroundColor: item.color}}
                        >
                          <ShoppingBag className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-sm font-extrabold text-white truncate">{item.name}</h3>
                          <p className="text-[11px] font-semibold text-[#A6AFC4] truncate">
                            {item.region} · {item.type}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.isCustom && (
                          <button
                            type="button"
                            onClick={() => onRemoveCustomCommerce(item.id)}
                            aria-label={`Hapus ${item.name}`}
                            className="grid h-7 w-7 place-items-center rounded-[8px] border border-[#FF4D4F]/40 bg-[#FF4D4F]/10 text-[#FF8587] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <label className="relative inline-block h-[24px] w-[42px] shrink-0 cursor-pointer">
                          <input
                            type="checkbox"
                            aria-label={`Hubungkan ${item.name}`}
                            checked={item.connected}
                            onChange={() => onToggleCommerce(item.id)}
                            className="peer sr-only"
                          />
                          <span className="absolute inset-0 rounded-full border border-[#2E3446] bg-[#202431] transition-colors peer-checked:bg-[#38BDF8] peer-checked:border-[#38BDF8]" />
                          <span className="absolute left-[3px] top-[3px] h-[16px] w-[16px] rounded-full bg-white transition-transform peer-checked:translate-x-[18px] peer-checked:bg-[#0F1117]" />
                        </label>
                      </div>
                    </div>

                    <p className="text-[11px] font-medium text-[#A6AFC4]">{item.commissionNote}</p>

                    {isEditing ? (
                      <div className="space-y-1.5 pt-1">
                        <input
                          type="text"
                          placeholder="ID Afiliasi / Username Toko"
                          value={accountDraft}
                          onChange={(e) => setAccountDraft(e.target.value)}
                          className="w-full rounded-[8px] border border-[#38BDF8] bg-[#0F1117] px-2.5 py-1.5 text-xs font-bold text-white"
                          autoFocus
                        />
                        <div className="flex gap-1.5">
                          <input
                            type="url"
                            placeholder="Link referral (opsional https://...)"
                            value={referralDraft}
                            onChange={(e) => setReferralDraft(e.target.value)}
                            className="flex-1 min-w-0 rounded-[8px] border border-[#2E3446] bg-[#0F1117] px-2.5 py-1.5 text-[11px] font-medium text-white"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveCommerceEdit(item.id)}
                            className="rounded-[8px] bg-[#38BDF8] px-2.5 py-1 text-[11px] font-extrabold text-[#0F1117] cursor-pointer"
                          >
                            Simpan
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCommerceId(item.id);
                          setAccountDraft(item.accountId);
                          setReferralDraft(item.referralUrl ?? '');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#A6AFC4] hover:text-white bg-transparent border-none p-0 cursor-pointer truncate max-w-full"
                      >
                        <Link2 className="h-3 w-3 shrink-0" />
                        <span className="truncate">{item.accountId}</span>
                      </button>
                    )}
                  </div>

                  <div className="pt-2 border-t border-[#2E3446] flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleCopyCommerceLink(item)}
                      className="min-h-[34px] inline-flex items-center justify-center gap-1 rounded-[9px] border border-[#2E3446] bg-[#202431] px-2.5 text-[11px] font-extrabold text-white cursor-pointer hover:border-[#38BDF8]"
                    >
                      {copiedId === item.id ? <Check className="h-3 w-3 text-[#38BDF8]" /> : <Copy className="h-3 w-3" />}
                      {copiedId === item.id ? 'Disalin' : safeRef ? 'Salin Ref' : 'Salin Link'}
                    </button>
                    {safePortal && (
                      <a
                        href={safePortal}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 min-h-[34px] inline-flex items-center justify-center gap-1 rounded-[9px] bg-[#3B6FE0] px-2.5 text-[11px] font-extrabold text-white no-underline hover:bg-[#4D80EC]"
                      >
                        Buka Portal
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] font-medium text-[#A6AFC4]">
            Pendaftaran akun afiliasi &amp; pencairan komisi dilakukan langsung melalui portal resmi masing-masing marketplace di atas. Data akun tersimpan aman di perangkat Anda.
          </p>
        </div>
      )}

      {subTab === 'kolaborasi' && (
        <div className="space-y-3">
          {collaborations.length === 0 ? (
            <div className="rounded-[20px] border border-[#2E3446] bg-[#171A23] p-6 text-center">
              <p className="text-base font-extrabold text-white">Belum ada kolaborasi aktif</p>
              <p className="text-sm text-[#A6AFC4] mt-1">
                Ajukan proposal pada tab Campaign untuk mulai bekerja sama dengan brand.
              </p>
            </div>
          ) : (
            collaborations.map((col) => (
              <div
                key={col.id}
                className="rounded-[20px] border border-[#2E3446] bg-[#171A23] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#A6AFC4]">
                      {col.brand} · {col.submittedAt} · Status: {col.status}
                    </p>
                    <h3 className="text-base font-extrabold text-white mt-0.5">{col.title}</h3>
                  </div>
                  <p className="text-base font-extrabold text-[#F5B951] font-mono-num">
                    {formatRupiah(col.fee)}
                  </p>
                </div>

                <p className="text-[13px] font-medium text-[#A6AFC4] leading-relaxed">
                  Konsep: {col.pitch}
                </p>

                {col.status !== 'Selesai' ? (
                  <button
                    type="button"
                    onClick={() => onCompleteCollaboration(col.id)}
                    className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#38BDF8] px-5 text-sm font-extrabold text-[#0F1117] cursor-pointer hover:opacity-90"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Tandai Selesai &amp; Cairkan ke Dompet
                  </button>
                ) : (
                  <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#38BDF8]">
                    <CheckCircle2 className="h-4 w-4" />
                    Dana telah dicairkan ke Dompet PJP
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'ratecard' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-white">Daftar Tarif Kreator</h2>
            <button
              type="button"
              onClick={() => setShowRateForm((v) => !v)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-[12px] bg-[#38BDF8] px-4 text-xs font-extrabold text-[#0F1117] cursor-pointer hover:opacity-90 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              {showRateForm ? 'Tutup Form' : 'Tambah Paket'}
            </button>
          </div>

          {showRateForm && (
            <form
              onSubmit={handleSaveRateCard}
              className="rounded-[20px] border border-[#38BDF8] bg-[#171A23] p-4 text-white space-y-3"
            >
              <h3 className="text-base font-extrabold">Paket Rate Card Baru</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rc-service" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
                    Nama Layanan
                  </label>
                  <input
                    id="rc-service"
                    type="text"
                    placeholder="Contoh: Review Reels 60 Detik"
                    value={rcService}
                    onChange={(e) => setRcService(e.target.value)}
                    className="w-full min-h-[46px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-sm font-bold text-white"
                  />
                </div>
                <div>
                  <label htmlFor="rc-duration" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
                    Durasi / Format
                  </label>
                  <input
                    id="rc-duration"
                    type="text"
                    placeholder="Contoh: 60 detik"
                    value={rcDuration}
                    onChange={(e) => setRcDuration(e.target.value)}
                    className="w-full min-h-[46px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-sm font-bold text-white"
                  />
                </div>
                <div>
                  <label htmlFor="rc-price" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
                    Harga (Rp)
                  </label>
                  <input
                    id="rc-price"
                    type="number"
                    min={50000}
                    step={50000}
                    placeholder="1500000"
                    value={rcPrice}
                    onChange={(e) => setRcPrice(e.target.value)}
                    className="w-full min-h-[46px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-sm font-bold text-white font-mono-num"
                  />
                </div>
                <div>
                  <label htmlFor="rc-includes" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
                    Termasuk
                  </label>
                  <input
                    id="rc-includes"
                    type="text"
                    placeholder="Naskah, VO, 1x revisi"
                    value={rcIncludes}
                    onChange={(e) => setRcIncludes(e.target.value)}
                    className="w-full min-h-[46px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-sm font-bold text-white"
                  />
                </div>
              </div>
              {rcError && <p className="text-xs font-extrabold text-[#FF8587]">{rcError}</p>}
              <button
                type="submit"
                className="min-h-[46px] rounded-[12px] bg-[#3B6FE0] px-5 text-sm font-extrabold text-white cursor-pointer"
              >
                Simpan Paket
              </button>
            </form>
          )}

          <div className="space-y-3">
            {rateCard.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[#2E3446] bg-[#171A23] p-4"
              >
                <div className="min-w-0 flex-1">
                  <h3 className="text-[15px] font-extrabold text-white">{item.service}</h3>
                  <p className="text-xs font-semibold text-[#A6AFC4] mt-1">
                    {item.duration} · {item.includes}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <p className="text-base font-extrabold text-[#F5B951] font-mono-num">
                    {formatRupiah(item.price)}
                  </p>
                  <button
                    type="button"
                    onClick={() => onDeleteRateCard(item.id)}
                    aria-label={`Hapus ${item.service}`}
                    className="grid h-10 w-10 place-items-center rounded-[10px] border border-[#2E3446] bg-[#0F1117] text-[#FF8587] cursor-pointer hover:border-[#FF4D4F]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {addCommerceOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#090B0F]/85 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-commerce-title"
          onClick={() => setAddCommerceOpen(false)}
        >
          <div
            className="w-full max-w-[460px] rounded-t-[24px] sm:rounded-[24px] border border-[#2E3446] bg-[#171A23] p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#2E3446]">
              <h2 id="add-commerce-title" className="text-base font-extrabold text-white">
                Tambah Platform Commerce Global
              </h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setAddCommerceOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-[10px] border border-[#2E3446] bg-[#202431] text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCustomCommerce} className="space-y-3">
              <div>
                <label htmlFor="cm-name" className="block text-xs font-extrabold text-[#38BDF8] mb-1">
                  Nama Platform *
                </label>
                <input
                  id="cm-name"
                  type="text"
                  autoFocus
                  placeholder="Contoh: Coupang, Daraz, Noon, Jumia"
                  value={cName}
                  onChange={(e) => {
                    setCName(e.target.value);
                    setCError('');
                  }}
                  className="w-full min-h-[44px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-sm font-bold text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  aria-label="Jenis commerce"
                  value={cType}
                  onChange={(e) => setCType(e.target.value as CommercePlatform['type'])}
                  className="min-h-[44px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-2.5 text-xs font-bold text-white"
                >
                  {COMMERCE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Wilayah commerce"
                  value={cRegion}
                  onChange={(e) => setCRegion(e.target.value as PlatformRegion)}
                  className="min-h-[44px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-2.5 text-xs font-bold text-white"
                >
                  {COMMERCE_REGIONS.filter((r) => r !== 'Semua').map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                placeholder="ID Afiliasi / Nama Toko"
                value={cAccount}
                onChange={(e) => setCAccount(e.target.value)}
                className="w-full min-h-[44px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-sm font-bold text-white"
              />
              <input
                type="url"
                placeholder="URL portal resmi (wajib https://...)"
                value={cUrl}
                onChange={(e) => {
                  setCUrl(e.target.value);
                  setCError('');
                }}
                className="w-full min-h-[44px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-sm font-bold text-white"
              />
              <input
                type="text"
                placeholder="Catatan komisi (opsional)"
                value={cNote}
                onChange={(e) => setCNote(e.target.value)}
                className="w-full min-h-[44px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-sm font-bold text-white"
              />
              {cError && <p className="text-xs font-bold text-[#FF999A]">{cError}</p>}
              <button
                type="submit"
                className="w-full min-h-[46px] rounded-[12px] bg-[#3B6FE0] text-sm font-extrabold text-white cursor-pointer"
              >
                Simpan Platform Commerce
              </button>
            </form>
          </div>
        </div>
      )}

      {applyTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#090B0F]/85 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="apply-modal-title"
        >
          <div className="w-full max-w-[480px] rounded-t-[24px] sm:rounded-[24px] border-t-2 sm:border-2 border-[#5B8DEF] bg-[#171A23] p-5 animate-slide-up">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#2E3446]">
              <h2 id="apply-modal-title" className="text-lg font-extrabold text-white">
                Ajukan Proposal
              </h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setApplyTarget(null)}
                className="grid h-10 w-10 place-items-center rounded-[12px] border border-[#2E3446] bg-[#202431] text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-sm font-bold text-[#A6AFC4]">
              {applyTarget.brand} · {applyTarget.title}
            </p>
            <p className="text-lg font-extrabold text-[#F5B951] font-mono-num mt-1 mb-4">
              {formatRupiah(applyTarget.fee)}
            </p>

            <form onSubmit={handleSubmitApply} className="space-y-3">
              <div>
                <label htmlFor="pitch-input" className="block text-[13px] font-extrabold text-[#38BDF8] mb-1">
                  Konsep Konten Singkat
                </label>
                <textarea
                  id="pitch-input"
                  rows={4}
                  placeholder="Jelaskan ide video slide atau sesi live yang ingin Anda bawakan..."
                  value={pitch}
                  onChange={(e) => {
                    setPitch(e.target.value);
                    setPitchErr('');
                  }}
                  className="w-full rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3.5 py-2.5 text-[14px] font-bold text-white focus:border-[#38BDF8]"
                />
                {pitchErr && <p className="text-xs font-extrabold text-[#FF8587] mt-1">{pitchErr}</p>}
              </div>

              <button
                type="submit"
                className="w-full min-h-[50px] rounded-[14px] bg-[#5B8DEF] text-[15px] font-extrabold text-white cursor-pointer hover:bg-[#4D80EC]"
              >
                Kirim Proposal
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
