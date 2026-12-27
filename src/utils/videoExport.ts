import type {AspectRatio, SlideItem, SlideTheme, VideoProject} from '../types/studio';

export interface DrawSlideOptions {
  autoKaraoke: boolean;
  showWatermark: boolean;
  shownBullets?: number;
  activeWordIdx?: number;
  loadedImage?: HTMLImageElement | null;
  loadedPresenterImage?: HTMLImageElement | null;
  slideProgress?: number; // 0..1 for motion animation & talking pulse
}

export interface ExportVideoOptions {
  autoKaraoke: boolean;
  showWatermark: boolean;
  secondsPerSlide?: number;
  getSlideAudioBlob?: (slide: SlideItem) => Promise<Blob | null>;
}

export interface ExportVideoResult {
  blob: Blob;
  mimeType: string;
  filename: string;
}

export function getDimensionsForRatio(ratio: AspectRatio): [number, number] {
  if (ratio === '16:9') return [1280, 720];
  if (ratio === '1:1') return [1080, 1080];
  return [720, 1280];
}

export function getThemeDefaults(theme: SlideTheme): {
  bgStart: string;
  bgEnd: string;
  textColor: string;
  accentColor: string;
  accentTextColor: string;
  bulletBg: string;
  isLight: boolean;
} {
  if (theme === 'edukasi') {
    return {
      bgStart: '#F3F5FA',
      bgEnd: '#E5ECF8',
      textColor: '#0F1117',
      accentColor: '#3B6FE0',
      accentTextColor: '#FFFFFF',
      bulletBg: 'rgba(226, 232, 240, 0.92)',
      isLight: true,
    };
  }
  if (theme === 'darkgold') {
    return {
      bgStart: '#211D16',
      bgEnd: '#13161E',
      textColor: '#F3F5FA',
      accentColor: '#F5B951',
      accentTextColor: '#0F1117',
      bulletBg: 'rgba(245, 185, 81, 0.2)',
      isLight: false,
    };
  }
  return {
    bgStart: '#1C2340',
    bgEnd: '#0F1117',
    textColor: '#F3F5FA',
    accentColor: '#38BDF8',
    accentTextColor: '#0F1117',
    bulletBg: 'rgba(91, 141, 239, 0.24)',
    isLight: false,
  };
}

function isColorDark(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.56;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) {
    lines.push(line);
  }
  return lines;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
) {
  const imgRatio = (img.naturalWidth || img.width || 1) / (img.naturalHeight || img.height || 1);
  const canvasRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = 0;
  let offsetY = 0;

  if (imgRatio > canvasRatio) {
    drawW = h * imgRatio;
    offsetX = (w - drawW) / 2;
  } else {
    drawH = w / imgRatio;
    offsetY = (h - drawH) / 2;
  }
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

export function loadImageElement(src?: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const clamped = Math.min(1, Math.max(0, t));
  return 1 + c3 * Math.pow(clamped - 1, 3) + c1 * Math.pow(clamped - 1, 2);
}

export function drawSlideToCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  project: VideoProject,
  slide: SlideItem,
  options: DrawSlideOptions,
) {
  const defaults = getThemeDefaults(project.theme);
  const bgColor = slide.bgColor?.trim();
  const hasCustomBg = Boolean(bgColor);
  const textColor = slide.textColor?.trim() || defaults.textColor;
  const accentColor = slide.accentColor?.trim() || defaults.accentColor;
  const accentTextColor = isColorDark(accentColor) ? '#FFFFFF' : '#0F1117';
  const hasImage = Boolean(options.loadedImage);

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // Background
  if (hasCustomBg && bgColor) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);
  } else {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, defaults.bgStart);
    grad.addColorStop(1, defaults.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Optional uploaded background image with readability scrim
  if (options.loadedImage) {
    drawCoverImage(ctx, options.loadedImage, w, h);
    const scrim = ctx.createLinearGradient(0, 0, 0, h);
    scrim.addColorStop(0, 'rgba(9, 11, 16, 0.56)');
    scrim.addColorStop(0.5, 'rgba(9, 11, 16, 0.62)');
    scrim.addColorStop(1, 'rgba(9, 11, 16, 0.8)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w, h);
  }

  // Apply chosen slide motion animation to foreground content
  const p = options.slideProgress ?? 1;
  const entryT = Math.min(1, p / 0.25);
  const anim = slide.animation ?? 'none';

  ctx.save();
  if (anim === 'fade') {
    ctx.globalAlpha = easeOutCubic(entryT);
  } else if (anim === 'slide-left') {
    ctx.globalAlpha = easeOutCubic(entryT);
    ctx.translate((1 - easeOutCubic(entryT)) * w * 0.14, 0);
  } else if (anim === 'slide-up') {
    ctx.globalAlpha = easeOutCubic(entryT);
    ctx.translate(0, (1 - easeOutCubic(entryT)) * h * 0.08);
  } else if (anim === 'zoom') {
    const scale = 0.9 + easeOutCubic(entryT) * 0.1 + p * 0.03;
    ctx.globalAlpha = Math.min(1, 0.35 + entryT * 0.65);
    ctx.translate(w / 2, h / 2);
    ctx.scale(scale, scale);
    ctx.translate(-w / 2, -h / 2);
  } else if (anim === 'bounce') {
    const eased = easeOutBack(entryT);
    const scale = 0.88 + eased * 0.12;
    ctx.globalAlpha = Math.min(1, entryT * 1.2);
    ctx.translate(w / 2, h / 2);
    ctx.scale(scale, scale);
    ctx.translate(-w / 2, -h / 2);
  }

  const effectiveTextColor = hasImage && !slide.textColor ? '#F3F5FA' : textColor;
  const isLightSurface =
    !hasImage && (hasCustomBg && bgColor ? !isColorDark(bgColor) : defaults.isLight);

  const pad = Math.round(Math.min(w, h) * 0.075);
  const maxW = w - pad * 2;
  const badgeFontSize = Math.round(Math.min(w, h) * 0.028);

  // Top label badge
  ctx.font = `800 ${badgeFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const labelText = slide.label || 'Slide';
  const labelW = Math.max(120, ctx.measureText(labelText).width + 44);
  const labelH = Math.round(badgeFontSize * 2);

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(pad, pad, labelW, labelH, labelH / 2);
  ctx.fill();

  ctx.fillStyle = accentTextColor;
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, pad + 22, pad + labelH / 2);

  // Optional watermark
  if (options.showWatermark) {
    const wmFont = Math.round(Math.min(w, h) * 0.026);
    ctx.font = `800 ${wmFont}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillStyle = accentColor;
    const wmText = 'SlidePulse Studio';
    const wmWidth = ctx.measureText(wmText).width;
    ctx.fillText(wmText, w - pad - wmWidth, pad + labelH / 2);
  }

  // Title
  const titleSize = Math.round(Math.min(w, h) * (w > h ? 0.068 : 0.062));
  ctx.font = `800 ${titleSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillStyle = effectiveTextColor;
  ctx.textBaseline = 'top';
  const titleLines = wrapTextLines(ctx, slide.title || 'Judul Slide', maxW, 3);
  let y = pad + labelH + Math.round(h * (w > h ? 0.06 : 0.08));
  for (const line of titleLines) {
    ctx.fillText(line, pad, y);
    y += Math.round(titleSize * 1.18);
  }

  // Bullets
  y += Math.round(h * 0.03);
  const bulletFontSize = Math.round(Math.min(w, h) * (w > h ? 0.034 : 0.032));
  ctx.font = `700 ${bulletFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const maxShown =
    typeof options.shownBullets === 'number' ? options.shownBullets : slide.bullets.length;
  const bulletBoxH = Math.round(bulletFontSize * 2.25);
  const bulletGap = Math.round(bulletFontSize * 0.52);

  slide.bullets.forEach((rawBullet, idx) => {
    const text = rawBullet.trim();
    if (!text) return;
    if (y + bulletBoxH > h - pad - (options.autoKaraoke ? 140 : 30)) return;

    ctx.save();
    ctx.globalAlpha *= idx < maxShown ? 1 : 0.22;
    ctx.fillStyle = isLightSurface ? 'rgba(15, 17, 23, 0.08)' : 'rgba(15, 17, 23, 0.56)';
    ctx.beginPath();
    ctx.roundRect(pad, y, maxW, bulletBoxH, 16);
    ctx.fill();

    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.roundRect(pad, y, 8, bulletBoxH, 4);
    ctx.fill();

    ctx.fillStyle = effectiveTextColor;
    ctx.textBaseline = 'middle';
    const bLines = wrapTextLines(ctx, text, maxW - 44, 1);
    ctx.fillText(bLines[0] ?? text, pad + 26, y + bulletBoxH / 2);
    ctx.restore();
    y += bulletBoxH + bulletGap;
  });

  // Owner Presenter Avatar / Photo (with subtle talking pulse while playing)
  if (options.loadedPresenterImage) {
    const baseRadius = Math.round(Math.min(w, h) * 0.095);
    const pulse = 1 + Math.sin(p * Math.PI * 10) * 0.045;
    const radius = Math.round(baseRadius * (p < 1 ? pulse : 1));
    const pos = slide.presenterPosition ?? 'bottom-right';
    const bottomReserve = options.autoKaraoke && slide.narration.trim() ? 130 : 24;

    let cx = w - pad - baseRadius - 8;
    let cy = h - pad - bottomReserve - baseRadius;
    if (pos === 'bottom-left') {
      cx = pad + baseRadius + 8;
    } else if (pos === 'top-right') {
      cx = w - pad - baseRadius - 8;
      cy = pad + labelH + baseRadius + 16;
    } else if (pos === 'center') {
      cx = w / 2;
      cy = h - pad - bottomReserve - baseRadius - 10;
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 6, 0, Math.PI * 2);
    ctx.fillStyle = accentColor;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(
      options.loadedPresenterImage,
      cx - radius,
      cy - radius,
      radius * 2,
      radius * 2,
    );
    ctx.restore();
  }

  // Karaoke subtitle caption bar
  if (options.autoKaraoke && slide.narration.trim()) {
    const capFontSize = Math.round(Math.min(w, h) * 0.028);
    ctx.font = `700 ${capFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const words = slide.narration.trim().split(/\s+/).filter(Boolean);
    const activeIdx = options.activeWordIdx ?? -1;

    const windowSize = w > h ? 12 : 8;
    const chunkIdx = activeIdx >= 0 ? Math.floor(activeIdx / windowSize) : 0;
    const startIdx = chunkIdx * windowSize;
    const visibleWords = words.slice(startIdx, startIdx + windowSize);

    const barH = Math.round(capFontSize * 3.1);
    const barY = h - pad - barH;
    ctx.fillStyle = 'rgba(15, 17, 23, 0.9)';
    ctx.beginPath();
    ctx.roundRect(pad, barY, maxW, barH, 18);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const spaceW = ctx.measureText(' ').width * 1.4;
    const wordWidths = visibleWords.map((word) => ctx.measureText(word).width);
    const totalW =
      wordWidths.reduce((sum, cw) => sum + cw, 0) + spaceW * Math.max(0, visibleWords.length - 1);
    let cursorX = pad + Math.max(20, (maxW - totalW) / 2);
    const centerY = barY + barH / 2;
    ctx.textBaseline = 'middle';

    visibleWords.forEach((word, localIdx) => {
      const globalIdx = startIdx + localIdx;
      const cw = wordWidths[localIdx];
      if (cursorX + cw > w - pad - 14) return;
      if (globalIdx === activeIdx) {
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.roundRect(cursorX - 6, centerY - capFontSize * 0.85, cw + 12, capFontSize * 1.7, 8);
        ctx.fill();
        ctx.fillStyle = accentTextColor;
      } else {
        ctx.fillStyle = '#F3F5FA';
      }
      ctx.fillText(word, cursorX, centerY);
      cursorX += cw + spaceW;
    });
  }

  ctx.restore();
  ctx.restore();
}

export function getSupportedVideoMimeType(): string | null {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return null;
  }
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4',
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return '';
}

export async function exportProjectToVideo(
  project: VideoProject,
  options: ExportVideoOptions,
  onProgress?: (percent: number, label: string) => void,
): Promise<ExportVideoResult> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error(
      'Browser ini belum mendukung perekaman video otomatis. Gunakan tombol Unduh PNG sebagai alternatif.',
    );
  }

  const [w, h] = getDimensionsForRatio(project.ratio);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  if (typeof canvas.captureStream !== 'function') {
    throw new Error(
      'Browser ini belum mendukung ekspor stream canvas ke video. Gunakan tombol Unduh PNG sebagai alternatif.',
    );
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Gagal menyiapkan kanvas render video.');
  }

  onProgress?.(2, 'Memuat gambar & foto pemilik...');
  const [loadedImages, loadedPresenters] = await Promise.all([
    Promise.all(project.slides.map((slide) => loadImageElement(slide.imageUrl))),
    Promise.all(project.slides.map((slide) => loadImageElement(slide.presenterImageUrl))),
  ]);

  // Preload optional owner voice recordings so audio is embedded inside the exported video
  const defaultSec = options.secondsPerSlide ?? 3.5;
  const slideDurationsMs: number[] = [];
  const audioBlobs: (Blob | null)[] = [];

  if (options.getSlideAudioBlob) {
    for (const slide of project.slides) {
      if (slide.voiceMode === 'recording' && slide.hasVoiceRecording) {
        const blob = await options.getSlideAudioBlob(slide).catch(() => null);
        audioBlobs.push(blob);
      } else {
        audioBlobs.push(null);
      }
    }
  } else {
    project.slides.forEach(() => audioBlobs.push(null));
  }

  // Decode audio buffers if any recordings exist
  let audioCtx: AudioContext | null = null;
  let audioDest: MediaStreamAudioDestinationNode | null = null;
  const decodedBuffers: (AudioBuffer | null)[] = project.slides.map(() => null);
  const hasAnyAudio = audioBlobs.some(Boolean);

  if (hasAnyAudio && typeof AudioContext !== 'undefined') {
    try {
      audioCtx = new AudioContext();
      audioDest = audioCtx.createMediaStreamDestination();
      for (let i = 0; i < audioBlobs.length; i++) {
        const blob = audioBlobs[i];
        if (blob) {
          const arr = await blob.arrayBuffer();
          decodedBuffers[i] = await audioCtx.decodeAudioData(arr);
        }
      }
    } catch {
      audioCtx = null;
      audioDest = null;
    }
  }

  const slideStartOffsets: number[] = [];
  let totalMs = 0;
  for (let i = 0; i < project.slides.length; i++) {
    slideStartOffsets.push(totalMs);
    const buf = decodedBuffers[i];
    const s = project.slides[i];
    const wordCount = s.narration.trim().split(/\s+/).filter(Boolean).length;
    const rate = Math.max(0.6, s.voiceRate ?? 0.78);
    const calmReadingMs = Math.round(((wordCount * 520) / rate) + 1200);
    const fallbackMs = Math.max(defaultSec * 1000, Math.min(15000, calmReadingMs));
    const dur = buf ? Math.max(2500, Math.round(buf.duration * 1000) + 350) : fallbackMs;
    slideDurationsMs.push(dur);
    totalMs += dur;
  }

  const canvasStream = canvas.captureStream(30);
  const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
  if (audioDest) {
    tracks.push(...audioDest.stream.getAudioTracks());
  }
  const combinedStream = new MediaStream(tracks);

  const mimeType = getSupportedVideoMimeType();
  const recorder = mimeType
    ? new MediaRecorder(combinedStream, {mimeType, videoBitsPerSecond: 2_500_000})
    : new MediaRecorder(combinedStream);

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onerror = () => reject(new Error('Terjadi kesalahan saat merekam video.'));
    recorder.onstop = () => {
      const actualType = recorder.mimeType || mimeType || 'video/webm';
      resolve(new Blob(chunks, {type: actualType}));
    };
  });

  recorder.start(250);

  // Schedule decoded audio buffers aligned with each slide start time
  if (audioCtx && audioDest) {
    const baseTime = audioCtx.currentTime;
    for (let i = 0; i < decodedBuffers.length; i++) {
      const buf = decodedBuffers[i];
      if (!buf) continue;
      const source = audioCtx.createBufferSource();
      source.buffer = buf;
      source.connect(audioDest);
      source.start(baseTime + slideStartOffsets[i] / 1000);
    }
  }

  await new Promise<void>((resolve) => {
    const startTime = performance.now();

    const tick = () => {
      const elapsed = performance.now() - startTime;
      const clampedElapsed = Math.min(elapsed, totalMs);

      let slideIdx = project.slides.length - 1;
      for (let i = 0; i < slideStartOffsets.length; i++) {
        const start = slideStartOffsets[i];
        const end = start + slideDurationsMs[i];
        if (clampedElapsed >= start && clampedElapsed < end) {
          slideIdx = i;
          break;
        }
      }

      const localElapsed = clampedElapsed - slideStartOffsets[slideIdx];
      const slideDur = slideDurationsMs[slideIdx];
      const slideProgress = Math.min(1, localElapsed / Math.max(1, slideDur));
      const slide = project.slides[slideIdx];
      const words = slide.narration.trim().split(/\s+/).filter(Boolean);

      const shownBullets = Math.max(
        1,
        Math.ceil(slideProgress * Math.max(1, slide.bullets.length) * 1.4),
      );
      const activeWordIdx =
        words.length > 0 ? Math.min(words.length - 1, Math.floor(slideProgress * words.length)) : -1;

      drawSlideToCanvas(ctx, w, h, project, slide, {
        autoKaraoke: options.autoKaraoke,
        showWatermark: options.showWatermark,
        shownBullets,
        activeWordIdx,
        loadedImage: loadedImages[slideIdx],
        loadedPresenterImage: loadedPresenters[slideIdx],
        slideProgress,
      });

      const pct = Math.min(98, Math.max(5, Math.round((clampedElapsed / Math.max(1, totalMs)) * 100)));
      onProgress?.(pct, `Merender Slide ${slideIdx + 1}/${project.slides.length}...`);

      if (elapsed >= totalMs) {
        resolve();
        return;
      }
      window.setTimeout(tick, 33);
    };

    tick();
  });

  onProgress?.(99, 'Menyelesaikan file video...');
  recorder.stop();
  const blob = await stopPromise;
  canvasStream.getTracks().forEach((track) => track.stop());
  if (audioCtx) {
    void audioCtx.close().catch(() => undefined);
  }

  const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
  const safeName =
    project.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'slidepulse-video';

  return {
    blob,
    mimeType: blob.type || `video/${ext}`,
    filename: `${safeName}.${ext}`,
  };
}
