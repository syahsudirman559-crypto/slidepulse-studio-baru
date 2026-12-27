import 'dotenv/config';
import express, {type Request, type Response} from 'express';
import path from 'path';
import fs from 'fs';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
  });
}

const ALLOWED_TONES = new Set(['edukasi', 'santai', 'profesional', 'persuasif']);

interface GeneratedSlideRaw {
  title?: unknown;
  bullets?: unknown;
  narration?: unknown;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({limit: '1mb'}));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/generate-slides', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const rawTopic = typeof body.topic === 'string' ? body.topic.trim() : '';
      const rawAudience = typeof body.audience === 'string' ? body.audience.trim() : '';
      const rawTone = typeof body.tone === 'string' ? body.tone.trim().toLowerCase() : 'edukasi';
      const rawCount = Number(body.slideCount);

      if (!rawTopic || rawTopic.length < 3) {
        res.status(400).json({error: 'Topik minimal 3 karakter.'});
        return;
      }
      if (rawTopic.length > 200) {
        res.status(400).json({error: 'Topik maksimal 200 karakter.'});
        return;
      }

      const slideCount = Number.isFinite(rawCount)
        ? Math.min(8, Math.max(2, Math.round(rawCount)))
        : 4;
      const tone = ALLOWED_TONES.has(rawTone) ? rawTone : 'edukasi';
      const audience = rawAudience.slice(0, 100);

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Kunci Gemini AI belum tersedia di server. Periksa panel Settings > Secrets untuk mengaktifkan pembuatan slide otomatis.',
        });
        return;
      }

      const prompt = [
        `Buatkan tepat ${slideCount} slide video pendek berbahasa Indonesia untuk topik: "${rawTopic}".`,
        `Gaya bahasa: ${tone}.`,
        audience ? `Target penonton: ${audience}.` : 'Target penonton: pengguna media sosial Indonesia.',
        'Aturan setiap slide:',
        '- title: judul singkat, kuat, maksimal 7 kata.',
        '- bullets: tepat 3 poin ringkas dan praktis (masing-masing maksimal 9 kata).',
        '- narration: 1-2 kalimat naskah voice-over natural (15-26 kata) cocok untuk subtitle karaoke.',
        'Slide pertama harus menjadi hook yang menarik perhatian, slide terakhir berisi kesimpulan atau ajakan bertindak.',
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'Anda adalah penulis skrip video pendek profesional berbahasa Indonesia untuk SlidePulse Studio. Balas hanya JSON valid sesuai skema tanpa markdown.',
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              projectTitle: {
                type: 'string',
                description: 'Judul proyek video yang menarik maksimal 8 kata.',
              },
              slides: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: {type: 'string', description: 'Judul slide singkat.'},
                    bullets: {
                      type: 'array',
                      items: {type: 'string'},
                      description: '3 poin utama ringkas.',
                    },
                    narration: {
                      type: 'string',
                      description: 'Naskah narasi voice-over / karaoke.',
                    },
                  },
                  required: ['title', 'bullets', 'narration'],
                },
              },
            },
            required: ['projectTitle', 'slides'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Gemini AI tidak mengembalikan teks slide. Silakan coba lagi.',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        projectTitle?: unknown;
        slides?: unknown;
      };

      const rawSlides = Array.isArray(parsed.slides) ? parsed.slides : [];
      const slides = rawSlides
        .slice(0, slideCount)
        .map((item: GeneratedSlideRaw, idx: number) => {
          const title =
            typeof item?.title === 'string' && item.title.trim()
              ? item.title.trim().slice(0, 120)
              : `Poin Penting ${idx + 1}`;
          const bullets = Array.isArray(item?.bullets)
            ? item.bullets
                .filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
                .map((b) => b.trim().slice(0, 120))
                .slice(0, 4)
            : [];
          while (bullets.length < 3) {
            bullets.push(`Detail pendukung ${bullets.length + 1}`);
          }
          const narration =
            typeof item?.narration === 'string' && item.narration.trim()
              ? item.narration.trim().slice(0, 320)
              : `${title}. ${bullets.join('. ')}.`;

          return {
            id: `ai-${Date.now()}-${idx}`,
            label: `Slide ${idx + 1}`,
            title,
            bullets,
            narration,
          };
        });

      if (slides.length === 0) {
        res.status(502).json({error: 'Hasil slide dari AI kosong. Coba ulangi dengan topik lebih jelas.'});
        return;
      }

      const projectTitle =
        typeof parsed.projectTitle === 'string' && parsed.projectTitle.trim()
          ? parsed.projectTitle.trim().slice(0, 100)
          : rawTopic;

      res.json({projectTitle, slides});
    } catch (err) {
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as {status?: number}).status)
          : 500;
      const message =
        err instanceof Error ? err.message : 'Terjadi kesalahan saat memanggil Gemini AI.';

      if (status === 401 || status === 403 || message.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error:
            'Akses Gemini AI ditolak. Pastikan kunci API aktif di panel Settings > Secrets.',
        });
        return;
      }
      if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error:
            'Kuota Gemini AI sedang penuh. Tunggu beberapa saat atau periksa pengaturan API key di Settings > Secrets.',
        });
        return;
      }

      if (err instanceof SyntaxError) {
        res.status(502).json({
          error: 'Format hasil Gemini AI tidak valid. Silakan ulangi pembuatan slide.',
        });
        return;
      }

      console.error('Gemini slide generation error:', status, message);
      res.status(500).json({
        error: 'Gagal membuat slide AI. Silakan coba beberapa saat lagi.',
      });
    }
  });

  if (!isProd) {
    // AI Studio disables HMR; ensure vite.config.ts also resolves hmr: false and watch: null.
    process.env.DISABLE_HMR = 'true';
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    // Vite 8's @vite/client still calls transport.connect() in middlewareMode even with ws: false.
    // Intercept only the client bootstrap to skip opening the disabled WebSocket while preserving CSS/helper exports.
    app.get('/@vite/client', async (_req: Request, res: Response, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const patched = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled */',
          )
          .replace(
            'else throw new SendBeforeConnectError("send was called before connect");',
            'else return;',
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req: Request, res: Response) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({error: 'Endpoint tidak ditemukan.'});
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SlidePulse Studio server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
