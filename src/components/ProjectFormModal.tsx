import React, {useEffect, useState} from 'react';
import {X, Sparkles, Save, FolderPlus} from 'lucide-react';
import type {AspectRatio, SlideTheme, VideoProject} from '../types/studio';

export interface ProjectFormValues {
  title: string;
  category: string;
  ratio: AspectRatio;
  theme: SlideTheme;
  description: string;
  openAiAfterCreate?: boolean;
}

interface ProjectFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialProject?: VideoProject | null;
  onClose: () => void;
  onSubmit: (values: ProjectFormValues) => void;
}

const CATEGORIES = [
  'Edukasi',
  'Bisnis',
  'Teknologi',
  'Hiburan',
  'Monetisasi',
  'Review Produk',
  'Tutorial',
];

const RATIOS: {id: AspectRatio; label: string; hint: string}[] = [
  {id: '9:16', label: '9:16', hint: 'Vertikal / Shorts'},
  {id: '16:9', label: '16:9', hint: 'Lanskap / YouTube'},
  {id: '1:1', label: '1:1', hint: 'Kotak / Feed'},
];

const THEMES: {id: SlideTheme; label: string; swatch: string}[] = [
  {id: 'modern', label: 'Modern', swatch: 'from-[#1C2340] to-[#38BDF8]'},
  {id: 'edukasi', label: 'Edukasi', swatch: 'from-[#F3F5FA] to-[#3B6FE0]'},
  {id: 'darkgold', label: 'Dark Gold', swatch: 'from-[#211D16] to-[#F5B951]'},
];

export const ProjectFormModal: React.FC<ProjectFormModalProps> = ({
  open,
  mode,
  initialProject,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Edukasi');
  const [ratio, setRatio] = useState<AspectRatio>('9:16');
  const [theme, setTheme] = useState<SlideTheme>('modern');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (mode === 'edit' && initialProject) {
      setTitle(initialProject.title);
      setCategory(initialProject.category || 'Edukasi');
      setRatio(initialProject.ratio);
      setTheme(initialProject.theme);
      setDescription(initialProject.description ?? '');
    } else {
      setTitle('');
      setCategory('Edukasi');
      setRatio('9:16');
      setTheme('modern');
      setDescription('');
    }
  }, [open, mode, initialProject]);

  if (!open) return null;

  const handleConfirm = (openAiAfterCreate = false) => {
    const trimmed = title.trim();
    if (trimmed.length < 3) {
      setError('Judul proyek minimal 3 karakter.');
      return;
    }
    setError('');
    onSubmit({
      title: trimmed,
      category,
      ratio,
      theme,
      description: description.trim(),
      openAiAfterCreate,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-form-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] max-h-[92vh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] border border-[#2E3446] bg-[#171A23] p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-[#3B6FE0]/20 text-[#5B8DEF]">
              <FolderPlus className="h-5 w-5" />
            </span>
            <div>
              <h2 id="project-form-title" className="text-lg font-extrabold text-white">
                {mode === 'create' ? 'Buat Proyek Baru' : 'Edit Info Proyek'}
              </h2>
              <p className="text-xs font-semibold text-[#A6AFC4]">
                {mode === 'create'
                  ? 'Proyek tersimpan permanen di perangkat ini.'
                  : 'Perbarui judul, kategori, rasio, atau tema proyek.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir proyek"
            className="grid h-10 w-10 place-items-center rounded-[12px] border border-[#2E3446] bg-[#202431] text-white cursor-pointer hover:border-[#38BDF8]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          className="space-y-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            handleConfirm(false);
          }}
        >
          <div>
            <label htmlFor="pf-title" className="block text-[13px] font-extrabold text-[#38BDF8] mb-1">
              Judul Proyek *
            </label>
            <input
              id="pf-title"
              type="text"
              autoFocus
              maxLength={100}
              placeholder="Misal: 5 Tips Lighting Kamar Murah"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              className="w-full min-h-[48px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3.5 text-[15px] font-bold text-white placeholder:text-[#667085] focus:border-[#38BDF8]"
            />
          </div>

          <div>
            <label htmlFor="pf-category" className="block text-[13px] font-extrabold text-[#38BDF8] mb-1">
              Kategori Konten
            </label>
            <select
              id="pf-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full min-h-[48px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3.5 text-[15px] font-bold text-white focus:border-[#38BDF8]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-[13px] font-extrabold text-[#38BDF8] mb-1.5">
              Rasio Layar
            </span>
            <div className="grid grid-cols-3 gap-2">
              {RATIOS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRatio(r.id)}
                  className={`min-h-[52px] rounded-[12px] border px-2 py-1.5 text-center cursor-pointer transition ${
                    ratio === r.id
                      ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
                      : 'border-[#2E3446] bg-[#0F1117] text-white hover:border-[#5B8DEF]'
                  }`}
                >
                  <div className="text-sm font-extrabold">{r.label}</div>
                  <div className="text-[11px] font-semibold opacity-80">{r.hint}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-[13px] font-extrabold text-[#38BDF8] mb-1.5">
              Tema Visual
            </span>
            <div className="grid grid-cols-3 gap-2">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  className={`min-h-[52px] rounded-[12px] border px-2 py-1.5 flex flex-col items-center justify-center gap-1 cursor-pointer transition ${
                    theme === t.id
                      ? 'border-[#5B8DEF] bg-[#3B6FE0]/25 text-white'
                      : 'border-[#2E3446] bg-[#0F1117] text-[#A6AFC4] hover:border-[#5B8DEF]'
                  }`}
                >
                  <span className={`h-3 w-12 rounded-full bg-gradient-to-r ${t.swatch}`} />
                  <span className="text-xs font-extrabold">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="pf-desc" className="block text-[13px] font-extrabold text-[#38BDF8] mb-1">
              Deskripsi Singkat (opsional)
            </label>
            <textarea
              id="pf-desc"
              rows={2}
              maxLength={240}
              placeholder="Catatan tujuan video atau target penonton..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full min-h-[70px] rounded-[12px] border border-[#2E3446] bg-[#0F1117] px-3.5 py-2.5 text-sm font-bold text-white placeholder:text-[#667085] resize-none focus:border-[#38BDF8]"
            />
          </div>

          {error && (
            <p className="rounded-[10px] border border-[#FF4D4F]/60 bg-[#FF4D4F]/15 px-3 py-2 text-xs font-bold text-[#FF999A]">
              {error}
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            {mode === 'create' && (
              <button
                type="button"
                onClick={() => handleConfirm(true)}
                className="min-h-[48px] flex-1 inline-flex items-center justify-center gap-2 rounded-[14px] border border-[#8B7CF6] bg-[#8B7CF6]/20 px-4 text-sm font-extrabold text-[#D8D1FF] cursor-pointer hover:bg-[#8B7CF6] hover:text-[#0F1117] transition"
              >
                <Sparkles className="h-4 w-4" />
                Buat &amp; Isi Slide AI
              </button>
            )}
            <button
              type="submit"
              className="min-h-[48px] flex-1 inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#3B6FE0] px-4 text-sm font-extrabold text-white cursor-pointer hover:bg-[#4D80EC] transition"
            >
              <Save className="h-4 w-4" />
              {mode === 'create' ? 'Simpan Proyek Baru' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
