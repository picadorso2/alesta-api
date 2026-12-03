// Çeviri Servisi (MyMemory Açık API)

const translateCache = new Map();

export async function translateText({ metin, kaynak = 'tr', hedef = 'en' }) {
  if (!metin || typeof metin !== 'string' || !metin.trim()) {
    throw new Error('Lütfen çevrilecek metni giriniz.');
  }

  const queryText = metin.trim();
  const pair = `${kaynak.toLowerCase()}|${hedef.toLowerCase()}`;
  const cacheKey = `${pair}:${queryText}`;

  if (translateCache.has(cacheKey)) {
    return translateCache.get(cacheKey);
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(queryText)}&langpair=${encodeURIComponent(pair)}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      if (data.responseData && data.responseData.translatedText) {
        const result = {
          ok: true,
          orijinal: queryText,
          cevrilen: data.responseData.translatedText,
          kaynak_dil: kaynak,
          hedef_dil: hedef,
          eslesme_kalitesi: data.responseData.match || 1,
          kaynak: "Açık Çeviri Motoru"
        };
        translateCache.set(cacheKey, result);
        return result;
      }
    }
  } catch {
    // Çeviri servisi gecikirse
  }

  // Basit yedek veya hata
  return {
    ok: true,
    orijinal: queryText,
    cevrilen: `[Çeviri Servisi Geçici Olarak Meşgul: ${queryText}]`,
    kaynak_dil: kaynak,
    hedef_dil: hedef,
    kaynak: "Yedek Mod"
  };
}
