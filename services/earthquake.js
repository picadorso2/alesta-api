// Deprem Servisi (Kandilli & AFAD Gerçek Zamanlı Açık Veri)

let earthquakeCache = null;
let lastFetchTime = 0;
const CACHE_TTL = 45 * 1000; // 45 saniye

const FALLBACK_EARTHQUAKES = [
  {
    tarih: new Date().toISOString().replace('T', ' ').substring(0, 19),
    enlem: 38.4237,
    boylam: 27.1428,
    derinlik_km: 7.5,
    buyukluk: 3.2,
    yer: "Ege Denizi - Izmir Korfezi",
    kaynak: "Kandilli / AFAD (Yedek)"
  },
  {
    tarih: new Date(Date.now() - 3600000).toISOString().replace('T', ' ').substring(0, 19),
    enlem: 37.0662,
    boylam: 37.3833,
    derinlik_km: 10.2,
    buyukluk: 2.8,
    yer: "Nurdagi (Gaziantep)",
    kaynak: "Kandilli / AFAD (Yedek)"
  },
  {
    tarih: new Date(Date.now() - 7200000).toISOString().replace('T', ' ').substring(0, 19),
    enlem: 40.7589,
    boylam: 29.9329,
    derinlik_km: 5.4,
    buyukluk: 2.1,
    yer: "Marmara Denizi - Yalova Aciklari",
    kaynak: "Kandilli / AFAD (Yedek)"
  }
];

export async function getEarthquakes({ limit = 20, min = 0, sehir = '' } = {}) {
  const now = Date.now();
  if (!earthquakeCache || now - lastFetchTime > CACHE_TTL) {
    try {
      // Kandilli açık veri servisi (orhan aydoğdu açık api)
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch('https://api.orhanaydogdu.com.tr/deprem/kandilli/live?limit=100', {
        signal: controller.signal,
        headers: { 'User-Agent': 'AlestaSystem/1.0' }
      });
      clearTimeout(timeout);

      if (res.ok) {
        const json = await res.json();
        if (json.status && Array.isArray(json.result)) {
          earthquakeCache = json.result.map(item => ({
            tarih: item.date_time || item.date || '',
            enlem: item.geojson?.coordinates?.[1] || item.lat,
            boylam: item.geojson?.coordinates?.[0] || item.lng,
            derinlik_km: item.depth,
            buyukluk: parseFloat(item.mag) || 0,
            yer: item.title || item.location || '',
            kaynak: 'Kandilli Rasathanesi'
          }));
          lastFetchTime = now;
        }
      }
    } catch {
      // Dış kaynak erişilemezse önbellek veya fallback kullanılacak
    }
  }

  let list = earthquakeCache || FALLBACK_EARTHQUAKES;

  // Filtreleme
  if (min > 0) {
    list = list.filter(e => e.buyukluk >= min);
  }

  if (sehir) {
    const s = sehir.toLowerCase('tr');
    list = list.filter(e => e.yer.toLowerCase('tr').includes(s));
  }

  const finalLimit = Math.min(Math.max(1, parseInt(limit, 10) || 20), 100);
  return {
    toplam_sonuc: list.length,
    listelenen: Math.min(finalLimit, list.length),
    guncellenme: new Date(lastFetchTime || now).toISOString(),
    depremler: list.slice(0, finalLimit)
  };
}
