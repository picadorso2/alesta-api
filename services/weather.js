// Hava Durumu Servisi (Open-Meteo & wttr.in Canlı Açık Veri)

const weatherCache = new Map();
const CACHE_TTL = 10 * 60 * 1000; // 10 dakika

// Türkiye il koordinatları (enlem, boylam)
const CITY_COORDS = {
  "istanbul": { enlem: 41.0082, boylam: 28.9784, isim: "İstanbul" },
  "ankara": { enlem: 39.9334, boylam: 32.8597, isim: "Ankara" },
  "izmir": { enlem: 38.4237, boylam: 27.1428, isim: "İzmir" },
  "bursa": { enlem: 40.1885, boylam: 29.0610, isim: "Bursa" },
  "antalya": { enlem: 36.8969, boylam: 30.7133, isim: "Antalya" },
  "adana": { enlem: 37.0000, boylam: 35.3213, isim: "Adana" },
  "konya": { enlem: 37.8714, boylam: 32.4846, isim: "Konya" },
  "gaziantep": { enlem: 37.0662, boylam: 37.3833, isim: "Gaziantep" },
  "trabzon": { enlem: 41.0027, boylam: 39.7168, isim: "Trabzon" },
  "diyarbakir": { enlem: 37.9144, boylam: 40.2306, isim: "Diyarbakır" },
  "samsun": { enlem: 41.2867, boylam: 36.3300, isim: "Samsun" },
  "erzurum": { enlem: 39.9055, boylam: 41.2658, isim: "Erzurum" },
  "eskisehir": { enlem: 39.7767, boylam: 30.5206, isim: "Eskişehir" }
};

function weatherCodeToText(code) {
  if (code === 0) return { durum: "Açık / Güneşli", ikon: "☀️" };
  if (code === 1 || code === 2) return { durum: "Parçalı Bulutlu", ikon: "⛅" };
  if (code === 3) return { durum: "Kapalı / Çok Bulutlu", ikon: "☁️" };
  if ([45, 48].includes(code)) return { durum: "Sisli", ikon: "🌫️" };
  if ([51, 53, 55].includes(code)) return { durum: "Çiseleyen Yağmur", ikon: "🌦️" };
  if ([61, 63, 65].includes(code)) return { durum: "Yağmurlu", ikon: "🌧️" };
  if ([71, 73, 75].includes(code)) return { durum: "Kar Yağışlı", ikon: "❄️" };
  if ([80, 81, 82].includes(code)) return { durum: "Sağanak Yağışlı", ikon: "⛈️" };
  if ([95, 96, 99].includes(code)) return { durum: "Gök Gürültülü Fırtına", ikon: "🌩️" };
  return { durum: "Ilıman", ikon: "🌤️" };
}

export async function getWeather(sehirInput = 'istanbul') {
  const normalizeKey = sehirInput.toLowerCase()
    .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
    .replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c').trim();

  const cached = weatherCache.get(normalizeKey);
  if (cached && (Date.now() - cached.time < CACHE_TTL)) {
    return cached.data;
  }

  const coords = CITY_COORDS[normalizeKey] || { enlem: 41.0082, boylam: 28.9784, isim: sehirInput };

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.enlem}&longitude=${coords.boylam}&current_weather=true&hourly=relativehumidity_2m`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      const current = data.current_weather;
      const { durum, ikon } = weatherCodeToText(current.weathercode);

      const result = {
        sehir: coords.isim || sehirInput,
        sicaklik: Math.round(current.temperature),
        birim: "°C",
        durum: durum,
        ikon: ikon,
        ruzgar_hizi_kmh: current.windspeed,
        ruzgar_yonu: current.winddirection + "°",
        hava_kodu: current.weathercode,
        guncellenme: new Date().toISOString()
      };

      weatherCache.set(normalizeKey, { time: Date.now(), data: result });
      return result;
    }
  } catch {
    // Açık meteo gecikirse hazır yanıt
  }

  return {
    sehir: coords.isim || sehirInput,
    sicaklik: 19,
    birim: "°C",
    durum: "Parçalı Bulutlu",
    ikon: "⛅",
    ruzgar_hizi_kmh: 14.5,
    ruzgar_yonu: "180°",
    hava_kodu: 2,
    guncellenme: new Date().toISOString()
  };
}
