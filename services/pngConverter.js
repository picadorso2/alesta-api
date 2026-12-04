// ALESTA SYSTEM - Yüksek Performanslı SVG -> PNG Dönüştürücü Servisi
import { Resvg } from '@resvg/resvg-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const bundledFontsDir = path.join(__dirname, '..', 'assets', 'fonts');
const BUNDLED_FONT_FILES = [
  'PlusJakartaSans-ExtraBold.ttf',
  'PlusJakartaSans-Bold.ttf',
  'PlusJakartaSans-SemiBold.ttf',
  'PlusJakartaSans-Medium.ttf',
  'LiberationSans-Bold.ttf',
  'LiberationSans-Regular.ttf',
  'DejaVuSans-Bold.ttf',
  'DejaVuSans.ttf'
]
  .map((file) => path.join(bundledFontsDir, file))
  .filter((filePath) => fs.existsSync(filePath));

// Bellek içi avatar/kapak/arkaplan önbelleği
const AVATAR_CACHE = new Map();

/**
 * Harici resim URL'sini Resvg'nin offline motoru için base64 Data URI'ye çevirir.
 */
export async function urlToDataUri(url) {
  if (!url || typeof url !== 'string' || !url.startsWith('http')) {
    return '';
  }

  // Önbellek kontrolü
  if (AVATAR_CACHE.has(url)) {
    return AVATAR_CACHE.get(url);
  }

  try {
    const res = await fetch(url, { 
      signal: AbortSignal.timeout(5000),
      headers: { 'User-Agent': 'Mozilla/5.0 ALESTA-API-ImageFetcher/3.0' }
    });
    if (!res.ok) return '';

    const contentType = res.headers.get('content-type') || 'image/png';
    const buffer = Buffer.from(await res.arrayBuffer());
    const dataUri = `data:${contentType};base64,${buffer.toString('base64')}`;

    // Önbellekte 300 adede kadar tut
    if (AVATAR_CACHE.size > 300) {
      const firstKey = AVATAR_CACHE.keys().next().value;
      AVATAR_CACHE.delete(firstKey);
    }
    AVATAR_CACHE.set(url, dataUri);

    return dataUri;
  } catch (err) {
    console.warn('[AVATAR FETCH UYARI]:', err.message);
    return '';
  }
}

/**
 * SVG metnini doğrudan yüksek kaliteli PNG Buffer'ına çevirir.
 */
export function svgToPngBuffer(svgString) {
  try {
    const resvg = new Resvg(svgString, {
      fitTo: {
        mode: 'original'
      },
      font: {
        fontFiles: BUNDLED_FONT_FILES,
        loadSystemFonts: true,
        defaultFontFamily: BUNDLED_FONT_FILES.length ? 'Plus Jakarta Sans' : 'sans-serif'
      },
      shapeRendering: 2, // geometricPrecision
      textRendering: 1,  // optimizeLegibility
      imageRendering: 1  // optimizeQuality
    });
    const pngData = resvg.render();
    return pngData.asPng();
  } catch (err) {
    console.error('[RESVG ERROR]:', err);
    throw err;
  }
}
