import React, {useEffect, useRef, useState} from 'react';
import {X, Camera, CheckCircle2, Download, Share2} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import type {CreatorProfile} from '../types/studio';

interface ProfileSheetProps {
  open: boolean;
  profile: CreatorProfile;
  onClose: () => void;
  onSaveProfile: (next: CreatorProfile) => void;
}

export const ProfileSheet: React.FC<ProfileSheetProps> = ({
  open,
  profile,
  onClose,
  onSaveProfile,
}) => {
  const [draft, setDraft] = useState<CreatorProfile>(profile);
  const [savedMsg, setSavedMsg] = useState('');
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();

  useEffect(() => {
    if (open) {
      setDraft(profile);
      setSavedMsg('');
    }
  }, [open, profile]);

  if (!open) return null;

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const updated = {...draft, avatarUrl: reader.result};
        setDraft(updated);
        onSaveProfile(updated);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleSetting = (key: keyof CreatorProfile['settings']) => {
    const updated: CreatorProfile = {
      ...draft,
      settings: {
        ...draft.settings,
        [key]: !draft.settings[key],
      },
    };
    setDraft(updated);
    onSaveProfile(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(draft);
    setSavedMsg('Profil & pengaturan berhasil disimpan.');
    window.setTimeout(() => setSavedMsg(''), 2500);
  };

  const switchItems: {key: keyof CreatorProfile['settings']; label: string; desc: string}[] = [
    {
      key: 'liveNotif',
      label: 'Notifikasi Sesi Live',
      desc: 'Pengingat jadwal live dan komentar baru penonton.',
    },
    {
      key: 'autoKaraoke',
      label: 'Auto-Caption Karaoke',
      desc: 'Tampilkan sorotan kata berjalan pada pratinjau Studio.',
    },
    {
      key: 'studioWatermark',
      label: 'Watermark SlidePulse',
      desc: 'Cantumkan label studio kecil pada unduhan frame PNG.',
    },
    {
      key: 'dataSaver',
      label: 'Mode Hemat Data',
      desc: 'Kurangi animasi latar saat jaringan seluler lambat.',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#090B0F]/85"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-sheet-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[480px] max-h-[92vh] overflow-y-auto rounded-t-[24px] border-t-2 border-[#38BDF8] bg-[#0F1117] px-4 pt-4 pb-8 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#2E3446]" aria-hidden="true" />

        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#2E3446]">
          <h2 id="profile-sheet-title" className="text-lg font-extrabold text-white">
            Profil &amp; Pengaturan
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup profil"
            className="grid h-10 w-10 place-items-center rounded-[12px] border border-[#2E3446] bg-[#171A23] text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="text-center mb-5">
          <div className="relative mx-auto h-28 w-28 rounded-full border-4 border-[#38BDF8] bg-[#202431] shadow-[0_0_0_4px_#5B8DEF] overflow-hidden">
            <img
              src={draft.avatarUrl}
              alt={draft.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handlePhotoChange}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="mt-3 inline-flex items-center gap-1.5 min-h-[40px] rounded-[12px] border border-[#2E3446] bg-[#171A23] px-4 text-xs font-extrabold text-white cursor-pointer hover:border-[#38BDF8]"
          >
            <Camera className="h-4 w-4 text-[#38BDF8]" />
            Ganti Foto Profil
          </button>

          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 mt-3 text-xs font-bold text-[#A6AFC4]">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#38BDF8]" />
              Email Terverifikasi
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#38BDF8]" />
              Identitas Kreator
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#38BDF8]" />
              Rekening PJP
            </span>
          </div>
        </div>

        {!isInstalled && (isInstallable || isIOS) && (
          <div className="mb-5 rounded-[16px] border border-[#2E3446] bg-[#171A23] p-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-extrabold text-white">Pasang Aplikasi</p>
              <p className="text-xs text-[#A6AFC4]">Akses cepat dari layar utama HP.</p>
            </div>
            {isInstallable ? (
              <button
                type="button"
                onClick={install}
                className="shrink-0 min-h-[42px] inline-flex items-center gap-1.5 rounded-[12px] bg-[#38BDF8] px-3.5 text-xs font-extrabold text-[#0F1117] cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Pasang
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowIOSGuide((v) => !v)}
                className="shrink-0 min-h-[42px] inline-flex items-center gap-1.5 rounded-[12px] bg-[#38BDF8] px-3.5 text-xs font-extrabold text-[#0F1117] cursor-pointer"
              >
                <Share2 className="h-4 w-4" />
                Panduan iOS
              </button>
            )}
          </div>
        )}

        {showIOSGuide && (
          <div className="mb-4 rounded-[14px] border border-[#38BDF8] bg-[#171A23] p-3 text-xs font-semibold text-[#A6AFC4]">
            1. Ketuk tombol <strong>Bagikan (Share)</strong> di bilah Safari.
            <br />
            2. Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama</strong>.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 mb-5">
          <div>
            <label htmlFor="pf-name" className="block text-[13px] font-extrabold text-[#38BDF8] mb-1">
              Nama Kreator
            </label>
            <input
              id="pf-name"
              type="text"
              value={draft.name}
              onChange={(e) => setDraft({...draft, name: e.target.value})}
              className="w-full min-h-[46px] rounded-[12px] border border-[#2E3446] bg-[#171A23] px-3.5 text-sm font-bold text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="pf-handle" className="block text-[13px] font-extrabold text-[#38BDF8] mb-1">
                Handle
              </label>
              <input
                id="pf-handle"
                type="text"
                value={draft.handle}
                onChange={(e) => setDraft({...draft, handle: e.target.value})}
                className="w-full min-h-[46px] rounded-[12px] border border-[#2E3446] bg-[#171A23] px-3.5 text-sm font-bold text-white"
              />
            </div>
            <div>
              <label htmlFor="pf-city" className="block text-[13px] font-extrabold text-[#38BDF8] mb-1">
                Kota
              </label>
              <input
                id="pf-city"
                type="text"
                value={draft.city}
                onChange={(e) => setDraft({...draft, city: e.target.value})}
                className="w-full min-h-[46px] rounded-[12px] border border-[#2E3446] bg-[#171A23] px-3.5 text-sm font-bold text-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pf-bio" className="block text-[13px] font-extrabold text-[#38BDF8] mb-1">
              Bio Singkat
            </label>
            <textarea
              id="pf-bio"
              rows={2}
              value={draft.bio}
              onChange={(e) => setDraft({...draft, bio: e.target.value})}
              className="w-full rounded-[12px] border border-[#2E3446] bg-[#171A23] px-3.5 py-2.5 text-sm font-bold text-white"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-[14px] bg-[#5B8DEF] text-sm font-extrabold text-white cursor-pointer hover:bg-[#4D80EC]"
          >
            Simpan Perubahan Profil
          </button>

          {savedMsg && (
            <p className="text-xs font-extrabold text-[#38BDF8] text-center">{savedMsg}</p>
          )}
        </form>

        <div className="rounded-[18px] border border-[#2E3446] bg-[#171A23] px-4 py-2">
          {switchItems.map((item, idx) => {
            const checked = draft.settings[item.key];
            return (
              <div
                key={item.key}
                className={`flex items-center justify-between gap-3 py-3 ${
                  idx < switchItems.length - 1 ? 'border-b border-[#2E3446]' : ''
                }`}
              >
                <div>
                  <p className="text-sm font-extrabold text-white">{item.label}</p>
                  <p className="text-xs text-[#A6AFC4]">{item.desc}</p>
                </div>

                <label className="relative inline-block h-[30px] w-[54px] shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSetting(item.key)}
                    className="peer sr-only"
                  />
                  <span className="absolute inset-0 rounded-full border border-[#2E3446] bg-[#202431] transition-colors peer-checked:bg-[#38BDF8] peer-checked:border-[#38BDF8]" />
                  <span className="absolute left-[3px] top-[3px] h-5 w-5 rounded-full bg-white transition-transform peer-checked:translate-x-[24px] peer-checked:bg-[#0F1117]" />
                </label>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
