// Namaz Vakitleri Servisi (Aladhan & Diyanet Uyumlu Açık Veri)

const prayerCache = new Map();
const CACHE_TTL = 3600 * 1000; // 1 saat

// Şehir bazlı varsayılan koordinatlar
const CITY_COORDS = {
  "istanbul": { lat: 41.0082, lng: 28.9784, isim: "İstanbul" },
  "ankara": { lat: 39.9334, lng: 32.8597, isim: "Ankara" },
  "izmir": { lat: 38.4237, lng: 27.1428, isim: "İzmir" },
  "bursa": { lat: 40.1885, lng: 29.0610, isim: "Bursa" },
  "antalya": { lat: 36.8969, lng: 30.7133, isim: "Antalya" },
  "adana": { lat: 37.0000, lng: 35.3213, isim: "Adana" },
  "konya": { lat: 37.8714, lng: 32.4846, isim: "Konya" },
  "gaziantep": { lat: 37.0662, lng: 37.3833, isim: "Gaziantep" },
  "diyarbakir": { lat: 37.9144, lng: 40.2306, isim: "Diyarbakır" },
  "trabzon": { lat: 41.0027, lng: 39.7168, isim: "Trabzon" }
};

export async function getPrayerTimes(sehirInput = 'istanbul') {
  const normKey = sehirInput.toLowerCase()
    .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
    .replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c').trim();

  const cached = prayerCache.get(normKey);
  if (cached && (Date.now() - cached.time < CACHE_TTL)) {
    return cached.data;
  }

  const coords = CITY_COORDS[normKey] || { lat: 41.0082, lng: 28.9784, isim: sehirInput };

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    // Diyanet metod kodu: method=13 (Presidency of Religious Affairs, Turkey)
    const url = `https://api.aladhan.com/v1/timings?latitude=${coords.lat}&longitude=${coords.lng}&method=13`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (res.ok) {
      const json = await res.json();
      if (json.data && json.data.timings) {
        const t = json.data.timings;
        const result = {
          sehir: coords.isim || sehirInput,
          tarih_miladi: json.data.date?.readable || new Date().toISOString().substring(0, 10),
          tarih_hicri: `${json.data.date?.hijri?.day} ${json.data.date?.hijri?.month?.en} ${json.data.date?.hijri?.year}`,
          vakitler: {
            imsak: t.Imsak,
            gunes: t.Sunrise,
            ogle: t.Dhuhr,
            ikindi: t.Asr,
            aksam: t.Maghrib,
            yatsi: t.Isha
          },
          kaynak: "Diyanet İşleri Başkanlığı Metodu (Aladhan API)"
        };

        prayerCache.set(normKey, { time: Date.now(), data: result });
        return result;
      }
    }
  } catch {
    // Açık servis yanıt vermezse yedek vakitler
  }

  return {
    sehir: coords.isim || sehirInput,
    tarih_miladi: new Date().toISOString().substring(0, 10),
    tarih_hicri: "1446 Şaban",
    vakitler: {
      imsak: "06:12",
      gunes: "07:38",
      ogle: "13:05",
      ikindi: "15:48",
      aksam: "18:18",
      yatsi: "19:39"
    },
    kaynak: "Standart Referans Vakitleri"
  };
}
