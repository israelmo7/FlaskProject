/**
 * StyleNear API proxy — keeps secrets off the client.
 *
 * POST /api/vton
 *   body: { persona?, garmentId?, category?, garmentDes?, yaw? }
 *   → { imageUrl, mode: 'live'|'mock', model? }
 *
 * POST /api/vision/analyze
 *   body: { imageBase64?, imageUri?, source?, hint? }
 *   → { analysis, matches[{ productId, score, ... }], mode: 'live'|'mock' }
 *
 * GET /health
 *
 * Without REPLICATE_API_TOKEN / OPENAI_API_KEY, returns mock responses so UI works.
 */
import cors from 'cors';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Replicate from 'replicate';
import {
  buildAnalysis,
  mockAttributesFromImage,
  rankCatalogMatches,
} from './vision-match.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.VTON_PORT || 8787);
const MODEL = process.env.REPLICATE_VTON_MODEL || 'cuuupid/idm-vton';
const TOKEN = process.env.REPLICATE_API_TOKEN || '';
const OPENAI_KEY = process.env.OPENAI_API_KEY || '';
const OPENAI_VISION_MODEL =
  process.env.OPENAI_VISION_MODEL || 'gpt-4o-mini';

/** Shop / wardrobe garments — local product + cutout fallbacks for mock/live */
function garm(opts) {
  return {
    file: opts.file,
    fallback: opts.fallback,
    category: opts.category || 'upper_body',
    garmentDes: opts.garmentDes || opts.id,
    mockFitted: opts.mockFitted,
  };
}
const CUT = (...parts) => path.join(ROOT, 'assets/images/layers/cutouts', ...parts);
const FIT = (...parts) => path.join(ROOT, 'assets/images/fit', ...parts);
const PROD = (name) => path.join(ROOT, 'assets/images', name);

const GARMENTS = {
  'p-tshirt': garm({
    id: 'p-tshirt',
    file: PROD('product-tshirt.png'),
    fallback: CUT('tshirt.png'),
    garmentDes: 'Short sleeve black crew neck t-shirt',
    mockFitted: FIT('man/p-tshirt.png'),
  }),
  'p-denim-jkt': garm({
    id: 'p-denim-jkt',
    file: PROD('product-denim-jacket.png'),
    fallback: CUT('denim-jkt.png'),
    garmentDes: 'Blue denim jacket',
    mockFitted: FIT('man/p-denim-jkt.png'),
  }),
  'p-hoodie': garm({
    id: 'p-hoodie',
    file: PROD('product-hoodie.png'),
    fallback: CUT('hoodie.png'),
    garmentDes: 'Beige oversized hoodie',
    mockFitted: FIT('man/p-hoodie.png'),
  }),
  'p-oxford': garm({
    id: 'p-oxford',
    file: PROD('product-turtleneck.png'),
    fallback: CUT('oxford.png'),
    garmentDes: 'White oxford button-down shirt',
    mockFitted: FIT('man/p-oxford.png'),
  }),
  'p-polo': garm({
    id: 'p-polo',
    file: PROD('product-polo.png'),
    fallback: CUT('polo.png'),
    garmentDes: 'Classic polo shirt',
    mockFitted: FIT('man/p-polo.png'),
  }),
  'p-linen': garm({
    id: 'p-linen',
    file: PROD('product-linen.png'),
    fallback: CUT('linen.png'),
    garmentDes: 'Linen button-up shirt',
    mockFitted: FIT('man/p-linen.png'),
  }),
  'p-turtleneck': garm({
    id: 'p-turtleneck',
    file: PROD('product-turtleneck.png'),
    fallback: CUT('turtleneck.png'),
    garmentDes: 'Fitted turtleneck',
    mockFitted: FIT('man/p-turtleneck.png'),
  }),
  'p-jeans': garm({
    id: 'p-jeans',
    file: PROD('product-jeans.png'),
    fallback: CUT('jeans.png'),
    category: 'lower_body',
    garmentDes: 'Blue denim jeans',
    mockFitted: FIT('man/p-jeans.png'),
  }),
  'p-cargo': garm({
    id: 'p-cargo',
    file: PROD('product-cargo.png'),
    fallback: CUT('cargo.png'),
    category: 'lower_body',
    garmentDes: 'Olive cargo pants',
    mockFitted: FIT('man/p-cargo.png'),
  }),
  'p-chinos': garm({
    id: 'p-chinos',
    file: PROD('product-chinos.png'),
    fallback: CUT('chinos.png'),
    category: 'lower_body',
    garmentDes: 'Khaki chinos',
    mockFitted: FIT('man/p-chinos.png'),
  }),
  'p-shorts': garm({
    id: 'p-shorts',
    file: PROD('product-denim-shorts.png'),
    fallback: CUT('shorts.png'),
    category: 'lower_body',
    garmentDes: 'Denim shorts',
    mockFitted: FIT('man/p-shorts.png'),
  }),
  'p-bomber': garm({
    id: 'p-bomber',
    file: PROD('product-bomber.png'),
    fallback: CUT('bomber.png'),
    garmentDes: 'Bomber jacket',
    mockFitted: FIT('man/p-bomber.png'),
  }),
  'p-leather': garm({
    id: 'p-leather',
    file: PROD('product-leather.png'),
    fallback: CUT('leather.png'),
    garmentDes: 'Black leather jacket',
    mockFitted: FIT('man/p-leather.png'),
  }),
  'p-blazer': garm({
    id: 'p-blazer',
    file: PROD('product-suit.png'),
    fallback: CUT('denim-jkt.png'),
    garmentDes: 'Tailored blazer',
    mockFitted: FIT('man/p-denim-jkt.png'),
  }),
  'p-coat': garm({
    id: 'p-coat',
    file: PROD('product-leather.png'),
    fallback: CUT('leather.png'),
    garmentDes: 'Long coat',
    mockFitted: FIT('man/p-leather.png'),
  }),
  'p-dress': garm({
    id: 'p-dress',
    file: PROD('product-dress.png'),
    fallback: CUT('dress.png'),
    category: 'dresses',
    garmentDes: 'Midi dress',
    mockFitted: FIT('woman/p-dress.png'),
  }),
  'p-skirt': garm({
    id: 'p-skirt',
    file: PROD('product-dress.png'),
    fallback: CUT('dress.png'),
    category: 'dresses',
    garmentDes: 'Skirt',
    mockFitted: FIT('woman/p-dress.png'),
  }),
  'p-suit': garm({
    id: 'p-suit',
    file: PROD('product-suit.png'),
    fallback: CUT('denim-jkt.png'),
    garmentDes: 'Full suit',
    mockFitted: FIT('turn/man_suit_0.png'),
  }),
  'p-tank': garm({
    id: 'p-tank',
    file: PROD('product-tshirt.png'),
    fallback: CUT('tank.png'),
    garmentDes: 'Tank top',
    mockFitted: FIT('man/p-tshirt.png'),
  }),
  'p-tee-stripe': garm({
    id: 'p-tee-stripe',
    file: PROD('product-polo.png'),
    fallback: CUT('polo.png'),
    garmentDes: 'Striped tee',
    mockFitted: FIT('man/p-polo.png'),
  }),
  'p-sport': garm({
    id: 'p-sport',
    file: PROD('product-sport-pants.png'),
    fallback: CUT('sport.png'),
    category: 'lower_body',
    garmentDes: 'Sport pants',
    mockFitted: FIT('man/p-sport.png'),
  }),
  'p-swim': garm({
    id: 'p-swim',
    file: PROD('product-swim.png'),
    fallback: CUT('swim.png'),
    category: 'lower_body',
    garmentDes: 'Swim shorts',
    mockFitted: FIT('man/p-swim.png'),
  }),
  'p-joggers': garm({
    id: 'p-joggers',
    file: PROD('product-sport-pants.png'),
    fallback: CUT('sport.png'),
    category: 'lower_body',
    garmentDes: 'Joggers',
    mockFitted: FIT('man/p-sport.png'),
  }),
};

/** Resolve unknown shop garmentId → product/cutout heuristics */
function resolveShopGarment(garmentId, category, garmentDes) {
  if (GARMENTS[garmentId]) return GARMENTS[garmentId];
  const slug = String(garmentId || '')
    .replace(/^p-/, '')
    .replace(/_/g, '-');
  const cat =
    category ||
    (/(jean|cargo|chino|short|jogger|sport|swim|pant)/i.test(slug)
      ? 'lower_body'
      : /dress|skirt/i.test(slug)
        ? 'dresses'
        : 'upper_body');
  const file = resolveExisting(
    PROD(`product-${slug}.png`),
    PROD(`product-${slug.replace(/-jkt$/, '-jacket')}.png`),
    CUT(`${slug}.png`),
    CUT('tshirt.png'),
  );
  const mockFitted = resolveExisting(
    FIT(`man/p-${slug}.png`),
    FIT(`woman/p-${slug}.png`),
    file,
  );
  if (!file) return null;
  return garm({
    id: garmentId,
    file,
    fallback: file,
    category: cat,
    garmentDes: garmentDes || garmentId,
    mockFitted,
  });
}

const PERSONA_BASE = {
  man: path.join(ROOT, 'assets/images/bases/turn/man_0.png'),
  woman: path.join(ROOT, 'assets/images/bases/turn/woman_0.png'),
  teenBoy: path.join(ROOT, 'assets/images/bases/teenBoy.png'),
  teenGirl: path.join(ROOT, 'assets/images/bases/teenGirl.png'),
  boy: path.join(ROOT, 'assets/images/bases/boy.png'),
  girl: path.join(ROOT, 'assets/images/bases/girl.png'),
};

function resolveExisting(...candidates) {
  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }
  return null;
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '12mb' }));

/** Serve mock / local assets for the Expo web client */
app.use(
  '/static',
  express.static(path.join(ROOT, 'assets/images'), {
    maxAge: '1h',
    fallthrough: true,
  }),
);

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    live: Boolean(TOKEN),
    visionLive: Boolean(OPENAI_KEY),
    model: MODEL,
    visionModel: OPENAI_VISION_MODEL,
    pocGarments: Object.keys(GARMENTS),
  });
});

async function liveVisionAttributes(imageBase64) {
  const raw = String(imageBase64 || '').replace(/^data:image\/\w+;base64,/, '');
  if (!raw) throw new Error('imageBase64 required for live vision');

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${OPENAI_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: OPENAI_VISION_MODEL,
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You analyze fashion product photos. Reply ONLY with JSON keys: category (Pants|Shirts|Outerwear|Dresses|Shoes|Hats|Socks|Underwear), subcategory (short Hebrew or English label), color (English catalog color e.g. Black, Blue, Olive Green, Light Wash, White, Navy, Brown, Beige, Khaki, Charcoal), pattern, fit, gender (Men|Women|Unisex), confidence (0-1), estimatedPriceMin, estimatedPriceMax.',
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Identify the main garment in this photo for catalog matching.',
            },
            {
              type: 'image_url',
              image_url: { url: `data:image/jpeg;base64,${raw}` },
            },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI vision ${res.status}: ${errText.slice(0, 200)}`);
  }
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  const parsed = typeof content === 'string' ? JSON.parse(content) : content;
  if (!parsed?.category) throw new Error('Vision JSON missing category');
  return parsed;
}

/**
 * Zero-click visual search: attributes + ranked catalog matches.
 * Low confidence → still returns top visual/attribute neighbors (no tagging UI).
 */
app.post('/api/vision/analyze', async (req, res) => {
  try {
    const {
      imageBase64 = '',
      imageUri = '',
      source = 'upload',
      hint = {},
    } = req.body || {};

    let attrs;
    let mode = 'mock';

    if (OPENAI_KEY && imageBase64) {
      try {
        attrs = await liveVisionAttributes(imageBase64);
        mode = 'live';
      } catch (err) {
        console.warn('[vision] live failed, mock fallback:', err?.message);
        attrs = mockAttributesFromImage(imageBase64, hint, imageUri);
        mode = 'mock';
      }
    } else {
      attrs = mockAttributesFromImage(imageBase64, hint, imageUri);
    }

    const analysis = buildAnalysis(attrs, { imageUri, source });
    const minCount = analysis.confidence < 1 ? 3 : 3;
    const matches = rankCatalogMatches(analysis, { minCount, limit: 8 });

    return res.json({
      analysis,
      matches,
      mode,
      message:
        mode === 'mock'
          ? 'OPENAI_API_KEY missing or live failed — mock vision + catalog ranking.'
          : undefined,
    });
  } catch (err) {
    console.error('[vision]', err);
    return res.status(500).json({
      error: err?.message || 'Vision analyze failed',
    });
  }
});

app.post('/api/vton', async (req, res) => {
  try {
    const {
      persona = 'man',
      garmentId = 'p-tshirt',
      category,
      garmentDes,
      yaw = 0,
      garmentImageUrl,
    } = req.body || {};

    const garment = resolveShopGarment(garmentId, category, garmentDes);
    if (!garment && !garmentImageUrl) {
      return res.status(400).json({
        error: `Unknown shop garment "${garmentId}". Pass garmentImageUrl or use: ${Object.keys(GARMENTS).join(', ')}`,
      });
    }

    const humanPath = resolveExisting(
      PERSONA_BASE[persona],
      PERSONA_BASE.man,
    );
    let garmPath = garment
      ? resolveExisting(garment.file, garment.fallback)
      : null;

    // Shop item outside studio wardrobe — remote / static garment image
    let remoteGarmentUrl = null;
    if (garmentImageUrl && typeof garmentImageUrl === 'string') {
      if (garmentImageUrl.startsWith('/static/')) {
        const local = path.join(
          ROOT,
          'assets/images',
          garmentImageUrl.replace(/^\/static\//, ''),
        );
        garmPath = resolveExisting(local, garmPath);
      } else if (/^https?:\/\//i.test(garmentImageUrl)) {
        remoteGarmentUrl = garmentImageUrl;
      }
    }

    if (!humanPath || (!garmPath && !remoteGarmentUrl)) {
      return res.status(500).json({
        error: 'Missing local person/garment image files',
        humanPath,
        garmPath,
      });
    }

    // Mock path — no token: serve pre-baked fitted look so UI can be wired
    if (!TOKEN) {
      const female = persona === 'woman' || persona === 'teenGirl' || persona === 'girl';
      const mockPath = resolveExisting(
        female ? FIT(`woman/${garmentId}.png`) : null,
        female ? FIT(`woman/p-${String(garmentId).replace(/^p-/, '')}.png`) : null,
        garment?.mockFitted,
        garmPath,
        FIT(`man/${garmentId}.png`),
        FIT(`woman/${garmentId}.png`),
      );
      const rel = path.relative(path.join(ROOT, 'assets/images'), mockPath);
      const imageUrl = `http://127.0.0.1:${PORT}/static/${rel.split(path.sep).join('/')}`;
      return res.json({
        imageUrl,
        mode: 'mock',
        message:
          'REPLICATE_API_TOKEN missing — returned local fitted mock. Set the token for live IDM-VTON.',
        persona,
        garmentId,
        yaw,
      });
    }

    const replicate = new Replicate({ auth: TOKEN });
    const garmInput = remoteGarmentUrl
      ? remoteGarmentUrl
      : fs.createReadStream(garmPath);
    const output = await replicate.run(MODEL, {
      input: {
        human_img: fs.createReadStream(humanPath),
        garm_img: garmInput,
        garment_des: garmentDes || garment?.garmentDes || garmentId,
        category: category || garment?.category || 'upper_body',
        crop: true,
        steps: 30,
        seed: 42,
      },
    });

    // SDK may return string URL, array, or FileOutput with url()
    let imageUrl = null;
    if (typeof output === 'string') imageUrl = output;
    else if (Array.isArray(output) && output.length) {
      const first = output[0];
      imageUrl =
        typeof first === 'string'
          ? first
          : typeof first?.url === 'function'
            ? first.url()
            : first?.url || null;
    } else if (output && typeof output.url === 'function') {
      imageUrl = output.url();
    } else if (output?.url) {
      imageUrl = String(output.url);
    }

    if (!imageUrl) {
      return res.status(502).json({
        error: 'Unexpected Replicate output shape',
        raw: String(output).slice(0, 200),
      });
    }

    return res.json({
      imageUrl,
      mode: 'live',
      model: MODEL,
      persona,
      garmentId,
      yaw,
    });
  } catch (err) {
    console.error('[vton]', err);
    return res.status(500).json({
      error: err?.message || 'VTON failed',
    });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(
    `[stylenear-proxy] http://127.0.0.1:${PORT}  vton=${Boolean(TOKEN)}  vision=${Boolean(OPENAI_KEY)}  model=${MODEL}`,
  );
});
