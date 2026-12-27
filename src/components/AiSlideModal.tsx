import React, {useEffect, useState} from 'react';
import {X, Sparkles, Loader2, AlertCircle} from 'lucide-react';
import type {SlideItem} from '../types/studio';

interface AiSlideModalProps {
  open: boolean;
  defaultTopic?: string;
  onClose: () => void;
  onApplySlides: (payload: {
    projectTitle: string;
    slides: SlideItem[];
    mode: 'replace' | 'append';
    updateTitle: boolean;
  }) => void;
}

const TONE_OPTIONS = [
  {id: 'edukasi', label: 'Edukasi'},
  {id: 'santai', label: 'Santai'},
  {id: 'profesional', label: 'Profesional'},
  {id: 'persuasif', label: 'Persuasif'},
] as const;

export const AiSlideModal: React.FC<AiSlideModalProps> = ({
  open,
  defaultTopic = '',
  onClose,
  onApplySlides,
}) => {
  const [topic, setTopic] = useState(defaultTopic);
  const [slideCount, setSlideCount] = useState(4);
  const [tone, setTone] = useState<(typeof TONE_OPTIONS)[number]['id']>('edukasi');
  const [audience, setAudience] = useState('');
  const [applyMode, setApplyMode] = useState<'replace' | 'append'>('replace');
  const [updateTitle, setUpdateTitle] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setLoading(false);
    if (defaultTopic) {
      setTopic(defaultTopic);
    }
  }, [open, defaultTopic]);

  if (!open) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTopic = topic.trim();
    if (cleanTopic.length < 3) {
      setError('Masukkan topik video minimal 3 karakter.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/generate-slides', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          topic: cleanTopic,
          slideCount,
          tone,
          audience: audience.trim(),
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        projectTitle?: string;
        slides?: SlideItem[];
      };

      if (!response.ok) {
        throw new Error(data.error || 'Gagal membuat slide otomatis dari Gemini AI.');
      }

      if (!Array.isArray(data.slides) || data.slides.length === 0) {
        throw new Error('Hasil slide dari Gemini AI kosong. Coba topik lain yang lebih spesifik.');
      }

      onApplySlides({
        projectTitle: data.projectTitle || cleanTopic,
        slides: data.slides,
        mode: applyMode,
        updateTitle: applyMode === 'replace' && updateTitle,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Tidak dapat terhubung ke server Gemini AI. Pastikan koneksi internet aktif.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-slide-modal-title"
      onClick={() => {
        if (!loading) onClose();
      }}
    >
      <div
        className="w-full max-w-[520px] max-h-[92vh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] border border-[#8B7CF6]/70 bg-[#171A23] p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-[#8B7CF6]/25 text-[#C4B5FD]">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h2 id="ai-slide-modal-title" className="text-lg font-extrabold text-white">
                Buat Slide Otomatis AI
              </h2>
              <p className="text-xs font-semibold text-[#A6AFC4]">
                Didukung Gemini AI lewat server aman tanpa ekspos kunci API.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            aria-label="Tutup generator slide AI"
            className="grid h-10 w-10 place-items-center rounded-[12px] border border-[#2E3446] bg-[#202431] text-white cursor-pointer disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleGenerate} className="space-y-3.5">
          <div>
            <label htmlFor="ai-topic" className="block text-[13px] font-extrabold text-[#38BDF8] mb-1">
              Topik / Ide Video *
            </label>
            <textarea
              id="ai-topic"
              rows={2}
              autoFocus
              maxLength={200}
              disabled={loading}
              placeholder="Contoh: Cara menabung dana darurat untuk gaji UMR"
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                if (error) setError('');
              }}
              className="w-full min-h-[76px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3.5 py-2.5 text-sm font-bold text-white placeholder:text-[#667085] resize-none focus:border-[#8B7CF6]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ai-count" className="block text-[13px] font-extrabold text-[#38BDF8] mb-1">
                Jumlah Slide ({slideCount})
              </label>
              <input
                id="ai-count"
                type="range"
                min={2}
                max={8}
                disabled={loading}
                value={slideCount}
                onChange={(e) => setSlideCount(Number(e.target.value))}
                className="w-full accent-[#8B7CF6] mt-2"
              />
              <div className="flex justify-between text-[11px] font-bold text-[#A6AFC4]">
                <span>2</span>
                <span>5</span>
                <span>8</span>
              </div>
            </div>

            <div>
              <label htmlFor="ai-audience" className="block text-[13px] font-extrabold text-[#38BDF8] mb-1">
                Target Penonton (opsional)
              </label>
              <input
                id="ai-audience"
                type="text"
                maxLength={100}
                disabled={loading}
                placeholder="Misal: Pemula, Mahasiswa"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="w-full min-h-[44px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3 text-sm font-bold text-white placeholder:text-[#667085] focus:border-[#8B7CF6]"
              />
            </div>
          </div>

          <div>
            <span className="block text-[13px] font-extrabold text-[#38BDF8] mb-1.5">
              Gaya Bahasa
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {TONE_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  disabled={loading}
                  onClick={() => setTone(t.id)}
                  className={`min-h-[40px] rounded-[10px] border text-xs font-extrabold cursor-pointer transition ${
                    tone === t.id
                      ? 'border-[#8B7CF6] bg-[#8B7CF6]/30 text-white'
                      : 'border-[#2E3446] bg-[#0F1117] text-[#A6AFC4] hover:border-[#8B7CF6]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 rounded-[14px] border border-[#2E3446] bg-[#0F1117] p-3">
            <span className="block text-xs font-extrabold text-[#A6AFC4]">
              Cara Menerapkan ke Proyek
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => setApplyMode('replace')}
                className={`min-h-[40px] rounded-[10px] border text-xs font-extrabold cursor-pointer ${
                  applyMode === 'replace'
                    ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
                    : 'border-[#2E3446] bg-[#171A23] text-[#A6AFC4]'
                }`}
              >
                Ganti semua slide
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => setApplyMode('append')}
                className={`min-h-[40px] rounded-[10px] border text-xs font-extrabold cursor-pointer ${
                  applyMode === 'append'
                    ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
                    : 'border-[#2E3446] bg-[#171A23] text-[#A6AFC4]'
                }`}
              >
                Tambahkan ke akhir
              </button>
            </div>
            {applyMode === 'replace' && (
              <label className="flex items-center gap-2 text-xs font-bold text-[#D8E0F0] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={updateTitle}
                  onChange={(e) => setUpdateTitle(e.target.checked)}
                  className="h-4 w-4 accent-[#38BDF8]"
                />
                Perbarui judul proyek mengikuti saran AI
              </label>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-[12px] border border-[#FF4D4F]/60 bg-[#FF4D4F]/15 px-3 py-2.5 text-xs font-bold text-[#FF999A]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="min-h-[48px] rounded-[14px] border border-[#2E3446] bg-[#202431] px-4 text-sm font-extrabold text-white cursor-pointer disabled:opacity-40"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="min-h-[48px] flex-1 inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#3B6FE0] px-4 text-sm font-extrabold text-white cursor-pointer hover:bg-[#4D80EC] disabled:opacity-60 transition"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyusun slide...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Buat {slideCount} Slide AI
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
