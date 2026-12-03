// TDK Güncel Türkçe Sözlük Servisi

const LOCAL_FALLBACK_DICTIONARY = {
  "adalet": {
    kelime: "adalet",
    anlamlar: [
      { sira: 1, tur: "isim", anlam: "Hak ve hukuka uygunluk, hakkı gözetme, doğruluk.", ornek: "Adalet mülkün temelidir." }
    ],
    koken: "Arapça"
  },
  "bilgisayar": {
    kelime: "bilgisayar",
    anlamlar: [
      { sira: 1, tur: "isim", anlam: "Çok sayıda aritmetiksel veya mantıksal işlemlerden oluşan bir yazılımı yürüten elektronik aygıt." }
    ],
    koken: "Türkçe"
  },
  "yazılım": {
    kelime: "yazılım",
    anlamlar: [
      { sira: 1, tur: "isim", anlam: "Bir bilgisayarda donanıma hayat veren ve bilgi işlemde kullanılan programlar bütünü." }
    ],
    koken: "Türkçe"
  },
  "kitap": {
    kelime: "kitap",
    anlamlar: [
      { sira: 1, tur: "isim", anlam: "Ciltli veya ciltsiz olarak bir araya getirilmiş, basılı veya yazılı kâğıt yaprakların bütünü." }
    ],
    koken: "Arapça"
  },
  "sevgi": {
    kelime: "sevgi",
    anlamlar: [
      { sira: 1, tur: "isim", anlam: "İnsanı bir şeye veya bir kimseye karşı yakın ilgi ve bağlılık göstermeye yönelten duygu." }
    ],
    koken: "Türkçe"
  },
  "özgürlük": {
    kelime: "özgürlük",
    anlamlar: [
      { sira: 1, tur: "isim", anlam: "Herhangi bir kısıtlamaya veya zorlamaya bağlı olmaksızın düşünme veya davranma durumu, hürriyet." }
    ],
    koken: "Türkçe"
  }
};

export async function lookupTDK(kelimeInput) {
  if (!kelimeInput || typeof kelimeInput !== 'string') {
    throw new Error('Lütfen aranacak bir kelime girin.');
  }

  const kelime = kelimeInput.trim().toLowerCase('tr');

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`https://sozluk.gov.tr/gts?ara=${encodeURIComponent(kelime)}`, {
      signal: controller.signal,
      headers: { 'User-Agent': 'AlestaSystem/1.0' }
    });
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0 && data[0].madde) {
        const item = data[0];
        const anlamlar = (item.anlamlarListe || []).map((a, idx) => ({
          sira: idx + 1,
          tur: a.ozelliklerListe?.[0]?.tam_adi || 'isim',
          anlam: a.anlam,
          ornek: a.orneklerListe?.[0]?.ornek || null,
          yazar: a.orneklerListe?.[0]?.yazar?.[0]?.tam_adi || null
        }));

        return {
          ok: true,
          kelime: item.madde,
          koken: item.lisan || 'Türkçe',
          telaffuz: item.telaffuz || null,
          cogul_mu: item.cogul_mu === '1',
          anlam_sayisi: anlamlar.length,
          anlamlar: anlamlar,
          atasozleri_ve_deyimler: (item.atasozu || []).map(at => at.madde),
          kaynak: "TDK Güncel Türkçe Sözlük (sozluk.gov.tr)"
        };
      }
    }
  } catch {
    // TDK servisi yanıt vermezse yedek arama
  }

  if (LOCAL_FALLBACK_DICTIONARY[kelime]) {
    return {
      ok: true,
      ...LOCAL_FALLBACK_DICTIONARY[kelime],
      kaynak: "ALESTA Türkçe Sözlük Veritabanı (Yedek)"
    };
  }

  return {
    ok: false,
    kelime: kelime,
    hata: "Kelime TDK sözlüğünde bulunamadı veya yazımını kontrol ediniz."
  };
}
