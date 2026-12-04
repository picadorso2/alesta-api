import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import QRCode from 'qrcode';
import path from 'path';
import { fileURLToPath } from 'url';

// Temel Veriler
import { PROVERBS } from './data/proverbs.js';
import { IDIOMS } from './data/idioms.js';
import { CITIES } from './data/cities.js';
import { NAMES } from './data/names.js';
import { JOKES } from './data/jokes.js';
import { QUOTES } from './data/quotes.js';
import { HOROSCOPES } from './data/horoscopes.js';
import { HISTORY_EVENTS } from './data/history.js';

// Yeni Ekstra Veriler
import { RADIOS, FACTS, RIDDLES, MOVIES, BOOKS, POEMS, BIOGRAPHIES } from './data/extraData.js';

// Servisler
import { generateWelcomeCard, generateLevelCard, generateSpotifyCard, generateBannerCard } from './services/cardGenerator.js';
import { urlToDataUri, svgToPngBuffer } from './services/pngConverter.js';
import { renderPortalHtml } from './services/portalHtml.js';
import { sayiyiYaziyaCevir } from './services/numberToWords.js';
import { getEarthquakes } from './services/earthquake.js';
import { getWeather } from './services/weather.js';
import { getCurrencies } from './services/currency.js';
import { getCryptoPrices } from './services/crypto.js';
import { getPrayerTimes } from './services/prayer.js';
import { lookupTDK } from './services/tdk.js';
import { translateText } from './services/translate.js';

const app = express();
const PORT = process.env.PORT || 3000;
const API_TITLE = "ALESTA SYSTEM";
const API_SLUG = "apialestatr";
const BASE_URL = `https://pcord.xyz/${API_SLUG}`;
const DISCORD_URL = "https://discord.gg/eHGKZh2BtG";

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Statik Dosyalar (Logo, Banner vb.)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use(express.static(path.join(__dirname, 'public')));
app.use('/assets', express.static(path.join(__dirname, 'public')));
app.use('/public', express.static(path.join(__dirname, 'public')));

// İstek loglama middleware'i
app.use((req, res, next) => {
  console.log(`[REQ] ${req.method} ${req.url} (Path: ${req.path})`);
  next();
});

// Endpoint Kataloğu (36 Aktif API - Tüm Görsel Servisler Varsayılan Saf PNG)
const ENDPOINTS = [
  // --- 🎨 Discord & Görsel (5 API) ---
  {
    kategori: "Discord & Görsel",
    method: 'GET',
    path: '/karsilama',
    yeni: true,
    description: 'Discord sunucuları için 1024x450 sinematik hoş geldin / güle güle karşılama banner kartı (Varsayılan saf PNG). 5 hazır sinematik tema (uzay, neon, altin, kizil, minimal) + özel arkaplan URL desteği.',
    params: 'isim, sunucu, tip (giris/cikis), uye_sayisi, avatar, tema (uzay/neon/altin/kizil/minimal), arkaplan (veya bg), mesaj, etiket, format (png/svg/json)',
    example: `${BASE_URL}/karsilama?isim=Ahmet&sunucu=ALESTA&tip=giris&tema=uzay&uye_sayisi=150.%20Üye&etiket=@ahmet`,
    type: 'image'
  },
  {
    kategori: "Discord & Görsel",
    method: 'GET',
    path: '/level',
    description: 'Discord botları ve oyunlar için şık seviye ve XP rank kartı görseli (Varsayılan saf PNG). Kusursuz dairesel avatar.',
    params: 'isim, level, xp, max_xp, rank, avatar, format (png/svg/json)',
    example: `${BASE_URL}/level?isim=Caner&level=24&xp=3420&max_xp=5000&rank=2`,
    type: 'image'
  },
  {
    kategori: "Discord & Görsel",
    method: 'GET',
    path: '/spotify',
    yeni: true,
    description: 'Spotify tarzı dinamik Şimdi Çalıyor müzik kartı görseli (Varsayılan saf PNG). Şarkı, sanatçı, süre barı ve albüm kapağı.',
    params: 'sarki, sanatci, album, sure, gecen, yuzde, kapak, format (png/svg/json)',
    example: `${BASE_URL}/spotify?sarki=Beni%20Kendinden%20Kurtar&sanatci=Duman&sure=03:45&gecen=01:32&yuzde=41`,
    type: 'image'
  },
  {
    kategori: "Discord & Görsel",
    method: 'GET',
    path: '/banner-kart',
    yeni: true,
    description: 'Discord sunucuları için duyuru, afiş ve bilgilendirme başlık kartı görseli (Varsayılan saf PNG).',
    params: 'baslik, alt_baslik, etiket, tema (indigo/emerald/rose/amber), ikon, format',
    example: `${BASE_URL}/banner-kart?baslik=SUNUCU%20DUYURUSU&alt_baslik=Etkinlik%20basladi!&etiket=YENI`,
    type: 'image'
  },
  {
    kategori: "Discord & Görsel",
    method: 'GET',
    path: '/qr',
    description: 'İstenen metin veya URL için anında vektörel QR kod üretir (Varsayılan saf PNG, isteğe göre SVG/JSON).',
    params: 'metin, boyut, format (png/svg/json)',
    example: `${BASE_URL}/qr?metin=${encodeURIComponent(DISCORD_URL)}`,
    type: 'image'
  },

  // --- 📚 Bilgi & Kültür (11 API) ---
  {
    kategori: "Bilgi & Kültür",
    method: 'GET',
    path: '/tdk',
    description: 'TDK Güncel Türkçe Sözlük canlı kelime anlamı, kökeni ve örnek cümleleri.',
    params: 'kelime veya ?ara=kitap (ya da /tdk/:kelime)',
    example: `${BASE_URL}/tdk?ara=adalet`,
    type: 'json'
  },
  {
    kategori: "Bilgi & Kültür",
    method: 'GET',
    path: '/bilgi',
    yeni: true,
    description: 'Genel kültür, bilim, teknoloji, uzay ve doğa hakkında ilginç ve şaşırtıcı gerçekler.',
    params: 'kategori (uzay, bilim, doga, tarih, teknoloji, okyanus, insan)',
    example: `${BASE_URL}/bilgi`,
    type: 'json'
  },
  {
    kategori: "Bilgi & Kültür",
    method: 'GET',
    path: '/kimdir',
    yeni: true,
    description: 'Tarihe yön veren Türk ve dünya liderleri, bilim insanları ve düşünürlerin biyografileri.',
    params: 'kisi (ataturk, aziz-sancar, ibn-i-sina, ali-kuscu, tesla, einstein)',
    example: `${BASE_URL}/kimdir?kisi=ataturk`,
    type: 'json'
  },
  {
    kategori: "Bilgi & Kültür",
    method: 'GET',
    path: '/kitap',
    yeni: true,
    description: 'Türk ve dünya klasiklerinden seçkin kitap önerileri, sayfa sayısı ve özetleri.',
    params: 'ara, tur (roman, klasik, felsefe, distopya)',
    example: `${BASE_URL}/kitap`,
    type: 'json'
  },
  {
    kategori: "Bilgi & Kültür",
    method: 'GET',
    path: '/siir',
    yeni: true,
    description: 'Türk edebiyatının unutulmaz şairlerinden (Nazım Hikmet, Cahit Sıtkı vb.) seçme şiirler.',
    params: 'ara, sair',
    example: `${BASE_URL}/siir`,
    type: 'json'
  },
  {
    kategori: "Bilgi & Kültür",
    method: 'GET',
    path: '/atasozu',
    description: 'Rastgele veya kelime aramalı zengin Türkçe atasözleri ve kapsamlı anlamları.',
    params: 'ara (opsiyonel kelime filtresi)',
    example: `${BASE_URL}/atasozu`,
    type: 'json'
  },
  {
    kategori: "Bilgi & Kültür",
    method: 'GET',
    path: '/deyim',
    description: 'Türkçe deyimler sözlüğü, deyim açıklamaları ve kullanım detayları.',
    params: 'ara (opsiyonel arama kelimesi)',
    example: `${BASE_URL}/deyim`,
    type: 'json'
  },
  {
    kategori: "Bilgi & Kültür",
    method: 'GET',
    path: '/namaz',
    description: 'Diyanet İşleri Başkanlığı uyumlu Türkiye ve dünya şehirleri için canlı namaz vakitleri.',
    params: 'sehir (ya da /namaz/:sehir)',
    example: `${BASE_URL}/namaz?sehir=istanbul`,
    type: 'json'
  },
  {
    kategori: "Bilgi & Kültür",
    method: 'GET',
    path: '/ceviri',
    description: 'Türkçe ve yabancı diller arasında hızlı ve yüksek kaliteli metin çevirisi.',
    params: 'metin, kaynak (varsayılan: tr), hedef (varsayılan: en)',
    example: `${BASE_URL}/ceviri?metin=Merhaba%20dunya&kaynak=tr&hedef=en`,
    type: 'json'
  },
  {
    kategori: "Bilgi & Kültür",
    method: 'GET',
    path: '/tarihte-bugun',
    description: 'Günün tarihinde geçmişte yaşanan önemli tarihi olaylar ve dönüm noktaları.',
    params: 'gun, ay (opsiyonel)',
    example: `${BASE_URL}/tarihte-bugun`,
    type: 'json'
  },
  {
    kategori: "Bilgi & Kültür",
    method: 'GET',
    path: '/il',
    description: 'Türkiye 81 ilinin plaka kodu, bölgesi, telefon kodu, nüfusu ve meşhur özellikleri.',
    params: 'plaka veya sehir (ya da /il/:plaka)',
    example: `${BASE_URL}/il?plaka=34`,
    type: 'json'
  },

  // --- 📈 Finans & Kripto (2 API) ---
  {
    kategori: "Finans & Ekonomi",
    method: 'GET',
    path: '/doviz',
    description: 'Canlı serbest piyasa ve banka kurları: USD, EUR, GBP, Gram Altın, Çeyrek Altın, Gümüş.',
    params: 'Yok (Tüm güncel kurları döner)',
    example: `${BASE_URL}/doviz`,
    type: 'json'
  },
  {
    kategori: "Finans & Ekonomi",
    method: 'GET',
    path: '/kripto',
    description: 'Canlı kripto para piyasası (BTC, ETH, SOL, BNB, XRP, AVAX, DOGE) USD ve TRY fiyatları.',
    params: 'coin (opsiyonel: btc, eth, sol...)',
    example: `${BASE_URL}/kripto`,
    type: 'json'
  },

  // --- 🛠️ Araçlar & Yardımcılar (10 API) ---
  {
    kategori: "Araçlar & Yardımcılar",
    method: 'GET',
    path: '/hava',
    description: 'Türkiye illeri ve ilçeleri için anlık canlı hava durumu, sıcaklık ve hava ikonu.',
    params: 'sehir (ya da /hava/:sehir)',
    example: `${BASE_URL}/hava?sehir=ankara`,
    type: 'json'
  },
  {
    kategori: "Araçlar & Yardımcılar",
    method: 'GET',
    path: '/deprem',
    description: 'Kandilli Rasathanesi & AFAD açık verileriyle Türkiye ve çevresindeki son depremler.',
    params: 'limit (1-100), min (büyüklük filtresi), sehir (il filtresi)',
    example: `${BASE_URL}/deprem?limit=10&min=2.5`,
    type: 'json'
  },
  {
    kategori: "Araçlar & Yardımcılar",
    method: 'GET',
    path: '/nobetci-eczane',
    yeni: true,
    description: 'Türkiye geneli nöbetçi eczane arama protokolü, acil durum hatları ve sağlık rehberi.',
    params: 'sehir, ilce (opsiyonel)',
    example: `${BASE_URL}/nobetci-eczane?sehir=istanbul&ilce=kadikoy`,
    type: 'json'
  },
  {
    kategori: "Araçlar & Yardımcılar",
    method: 'GET',
    path: '/renk',
    yeni: true,
    description: 'Rastgele veya HEX kodundan RGB, HSL, kontrast metin rengi ve 5 renkli uyumlu palet.',
    params: 'hex (opsiyonel: ff5733)',
    example: `${BASE_URL}/renk?hex=6366f1`,
    type: 'json'
  },
  {
    kategori: "Araçlar & Yardımcılar",
    method: 'GET',
    path: '/metin-analiz',
    yeni: true,
    description: 'Girilen metnin kelime, harf, boşluksuz harf sayısı, sesli harf ve tahmini okuma süresi.',
    params: 'metin',
    example: `${BASE_URL}/metin-analiz?metin=Alesta%20System%20yeni%20nesil%20Turkce%20API%20servisidir.`,
    type: 'json'
  },
  {
    kategori: "Araçlar & Yardımcılar",
    method: 'GET',
    path: '/base64',
    yeni: true,
    description: 'UTF-8 destekli Türkçe metinleri Base64 formatına kodlar veya Base64 çözer.',
    params: 'metin, islem (encode / decode)',
    example: `${BASE_URL}/base64?metin=AlestaAPI&islem=encode`,
    type: 'json'
  },
  {
    kategori: "Araçlar & Yardımcılar",
    method: 'GET',
    path: '/isim',
    description: 'Türkçe bebek ve karakter isimleri arşivi: anlamı, kökeni ve cinsiyeti.',
    params: 'ara, cinsiyet (erkek/kiz/unisex), harf',
    example: `${BASE_URL}/isim?cinsiyet=kiz&harf=d`,
    type: 'json'
  },
  {
    kategori: "Araçlar & Yardımcılar",
    method: 'GET',
    path: '/sayi-oku',
    description: 'Herhangi bir pozitif, negatif veya ondalıklı sayıyı kurallı Türkçe metne çevirir.',
    params: 'sayi',
    example: `${BASE_URL}/sayi-oku?sayi=1923`,
    type: 'json'
  },
  {
    kategori: "Araçlar & Yardımcılar",
    method: 'GET',
    path: '/sifre',
    description: 'Kriptografik güvenli, özelleştirilebilir rastgele şifre ve token üretici.',
    params: 'uzunluk (8-64), sayi (true/false), sembol (true/false), buyuk, kucuk',
    example: `${BASE_URL}/sifre?uzunluk=18&sembol=true`,
    type: 'json'
  },
  {
    kategori: "Araçlar & Yardımcılar",
    method: 'GET',
    path: '/uuid',
    description: 'Standart RFC 4122 v4 UUID ve benzersiz kriptografik anahtarlar üretir.',
    params: 'adet (1-50), tip (v4/nano)',
    example: `${BASE_URL}/uuid?adet=3`,
    type: 'json'
  },

  // --- 🎭 Eğlence & Yaşam (8 API) ---
  {
    kategori: "Eğlence & Sosyal",
    method: 'GET',
    path: '/radyo',
    yeni: true,
    description: 'Türkiye’nin en popüler canlı radyo akış URL’leri (Power FM, Kral Pop, Virgin vb.), frekans ve logoları.',
    params: 'ara, tur (opsiyonel: pop, yabancı, slow, haber)',
    example: `${BASE_URL}/radyo`,
    type: 'json'
  },
  {
    kategori: "Eğlence & Sosyal",
    method: 'GET',
    path: '/ask-olcer',
    yeni: true,
    description: 'Discord botları için iki isim/kullanıcı arası eğlenceli ve tutarlı aşk/uyum analizi.',
    params: 'isim1, isim2',
    example: `${BASE_URL}/ask-olcer?isim1=Mert&isim2=Selin`,
    type: 'json'
  },
  {
    kategori: "Eğlence & Sosyal",
    method: 'GET',
    path: '/bilmece',
    yeni: true,
    description: 'Zeka geliştirici klasik Türkçe bilmeceler, cevapları ve ipuçları.',
    params: 'Yok (Rastgele döner)',
    example: `${BASE_URL}/bilmece`,
    type: 'json'
  },
  {
    kategori: "Eğlence & Sosyal",
    method: 'GET',
    path: '/film',
    yeni: true,
    description: 'IMDb puanı, yönetmeni, yılı ve konusuyla kaliteli Türk ve dünya sineması önerileri.',
    params: 'ara, tur (aksiyon, bilim kurgu, dram, komedi)',
    example: `${BASE_URL}/film`,
    type: 'json'
  },
  {
    kategori: "Eğlence & Sosyal",
    method: 'GET',
    path: '/espri',
    description: 'Yüz güldüren kaliteli, eğlenceli ve temiz Türkçe soğuk espriler ve fıkralar.',
    params: 'kategori (soğuk, yazılımcı, kelime oyunu)',
    example: `${BASE_URL}/espri`,
    type: 'json'
  },
  {
    kategori: "Eğlence & Sosyal",
    method: 'GET',
    path: '/motivasyon',
    description: 'Ünlü düşünürlerden ve liderlerden ilham verici Türkçe motivasyon sözleri.',
    params: 'kategori (başarı, bilim, azim, umut)',
    example: `${BASE_URL}/motivasyon`,
    type: 'json'
  },
  {
    kategori: "Eğlence & Sosyal",
    method: 'GET',
    path: '/burc',
    description: '12 burcun özellikleri, elementi, gezegeni ve günlük burç yorumu.',
    params: 'burc (koç, boğa, aslan... ya da /burc/:ad)',
    example: `${BASE_URL}/burc?burc=aslan`,
    type: 'json'
  },
  {
    kategori: "Eğlence & Sosyal",
    method: 'GET',
    path: '/health',
    description: 'ALESTA SYSTEM servisinin anlık çalışma durumu, bellek kullanımı ve uptime süresi.',
    params: 'Yok',
    example: `${BASE_URL}/health`,
    type: 'json'
  }
];

// ==========================================
// 1. ANA ARAYÜZ (Modern Koyu Tasarım & Detaylı Kullanım Rehberi)
// ==========================================
app.get('/', (req, res) => {
  res.status(200).send(renderPortalHtml({ API_TITLE, BASE_URL, DISCORD_URL, ENDPOINTS }));
});

// ==========================================
// 2. DOĞRUDAN API ENDPOINTLERİ (36 ADET)
// ==========================================

// Yardımcı: Hem /path hem /api/path rotasını bağla
function registerRoute(path, handler) {
  app.get(path, handler);
  app.get(`/api${path}`, handler);
}

// Kısayol Takma Adları (hg / bb / card)
app.use((req, res, next) => {
  const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
  const sep = qs ? '&' : '?';
  if (['/hg', '/welcome', '/welcome-card', '/giris-karti'].includes(req.path)) {
    req.url = `/karsilama${qs}${req.query?.tip ? '' : `${sep}tip=giris`}`;
  } else if (['/bb', '/goodbye', '/goodbye-card', '/cikis-karti'].includes(req.path)) {
    req.url = `/karsilama${qs}${req.query?.tip ? '' : `${sep}tip=cikis`}`;
  } else if (['/card', '/rankcard', '/profil-karti'].includes(req.path)) {
    req.url = `/level${qs}`;
  }
  next();
});

// 1. Karşılama Kartı Görseli (Giriş/Çıkış — Sinematik 1024x450 Banner) - VARSAYILAN SAF PNG
registerRoute('/karsilama', async (req, res) => {
  try {
    const {
      isim,
      sunucu,
      tip,
      uye_sayisi,
      avatar,
      tema,
      arkaplan,
      bg,
      mesaj,
      etiket,
      format
    } = req.query;

    const bgUrl = arkaplan || bg || '';
    const activeTip = tip || 'giris';

    if (format === 'json') {
      const svg = generateWelcomeCard({
        isim: isim || 'Değerli Üye',
        sunucu: sunucu || 'ALESTA',
        tip: activeTip,
        uye_sayisi: uye_sayisi || '150. Üye',
        avatar: avatar || '',
        tema: tema || '',
        arkaplan: bgUrl,
        mesaj: mesaj || '',
        etiket: etiket || ''
      });
      return res.json({
        ok: true,
        tip: activeTip,
        tema: tema || (String(activeTip).toLowerCase() === 'cikis' ? 'kizil' : 'uzay'),
        isim: isim || 'Değerli Üye',
        sunucu: sunucu || 'ALESTA',
        uye_sayisi: uye_sayisi || '150. Üye',
        etiket: etiket || '',
        mesaj: mesaj || '',
        arkaplan: bgUrl,
        boyut: '1024x450',
        format: 'json',
        svg: svg
      });
    }

    // Avatar ve özel arkaplan URL'lerini Resvg için paralel olarak Data URI'ye çevir
    const [processedAvatar, processedBg] = await Promise.all([
      avatar ? urlToDataUri(avatar) : Promise.resolve(''),
      bgUrl ? urlToDataUri(bgUrl) : Promise.resolve('')
    ]);

    const svg = generateWelcomeCard({
      isim: isim || 'Değerli Üye',
      sunucu: sunucu || 'ALESTA',
      tip: activeTip,
      uye_sayisi: uye_sayisi || '150. Üye',
      avatar: processedAvatar || avatar || '',
      tema: tema || '',
      arkaplan: processedBg || bgUrl || '',
      mesaj: mesaj || '',
      etiket: etiket || ''
    });

    if (format === 'svg') {
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=60');
      return res.send(svg);
    }

    // VARSAYILAN: SAF PNG BUFFER
    const pngBuffer = svgToPngBuffer(svg);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', 'inline; filename="karsilama.png"');
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.send(pngBuffer);
  } catch (err) {
    console.error('Karsilama Görsel Hatası:', err);
    res.status(500).json({ ok: false, error: 'Karşılama görseli üretilemedi: ' + err.message });
  }
});

// 2. Level / Rank Kartı Görseli - VARSAYILAN SAF PNG
registerRoute('/level', async (req, res) => {
  try {
    const { isim, level, xp, max_xp, rank, avatar, renk, format } = req.query;

    if (format === 'json') {
      const svg = generateLevelCard({
        isim: isim || 'Oyuncu',
        level: level || 15,
        xp: xp || 2450,
        max_xp: max_xp || 3000,
        rank: rank || 3,
        avatar: avatar || '',
        renk: renk || '#6366f1'
      });
      return res.json({
        ok: true,
        isim: isim || 'Oyuncu',
        level: parseInt(level, 10) || 15,
        xp: parseInt(xp, 10) || 2450,
        max_xp: parseInt(max_xp, 10) || 3000,
        rank: parseInt(rank, 10) || 3,
        format: 'json',
        svg: svg
      });
    }

    const processedAvatar = avatar ? await urlToDataUri(avatar) : '';
    const svg = generateLevelCard({
      isim: isim || 'Oyuncu',
      level: level || 15,
      xp: xp || 2450,
      max_xp: max_xp || 3000,
      rank: rank || 3,
      avatar: processedAvatar || avatar || '',
      renk: renk || '#6366f1'
    });

    if (format === 'svg') {
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=60');
      return res.send(svg);
    }

    // VARSAYILAN: SAF PNG BUFFER
    const pngBuffer = svgToPngBuffer(svg);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', 'inline; filename="level.png"');
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.send(pngBuffer);
  } catch (err) {
    console.error('Level Görsel Hatası:', err);
    res.status(500).json({ ok: false, error: 'Level görseli üretilemedi: ' + err.message });
  }
});

// 3. Spotify Şimdi Çalıyor Kartı Görseli - VARSAYILAN SAF PNG
registerRoute('/spotify', async (req, res) => {
  try {
    const { sarki, sanatci, album, sure, gecen, yuzde, kapak, durum, format } = req.query;
    const cardData = {
      sarki: sarki || 'Beni Kendinden Kurtar',
      sanatci: sanatci || 'Duman',
      album: album || 'Seni Kendime Sakladım',
      sure: sure || '03:45',
      gecen: gecen || '01:32',
      yuzde: parseInt(yuzde, 10) || 41,
      kapak: kapak || '',
      durum: durum || 'caliyor'
    };

    if (format === 'json') {
      const svg = generateSpotifyCard(cardData);
      return res.json({ ok: true, ...cardData, format: 'json', svg });
    }

    const processedKapak = kapak ? await urlToDataUri(kapak) : '';
    const svg = generateSpotifyCard({ ...cardData, kapak: processedKapak || kapak || '' });

    if (format === 'svg') {
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=60');
      return res.send(svg);
    }

    // VARSAYILAN: SAF PNG BUFFER
    const pngBuffer = svgToPngBuffer(svg);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', 'inline; filename="spotify.png"');
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.send(pngBuffer);
  } catch (err) {
    console.error('Spotify Görsel Hatası:', err);
    res.status(500).json({ ok: false, error: 'Spotify görseli üretilemedi: ' + err.message });
  }
});

// 4. Banner / Duyuru Kartı Görseli - VARSAYILAN SAF PNG
registerRoute('/banner-kart', (req, res) => {
  try {
    const { baslik, alt_baslik, altBaslik, etiket, tema, ikon, format } = req.query;
    const cardData = {
      baslik: baslik || 'DUYURU & BİLGİLENDİRME',
      altBaslik: alt_baslik || altBaslik || 'Sunucumuzda yeni özellikler ve roller aktif edildi!',
      etiket: etiket || 'ÖNEMLİ',
      tema: tema || 'indigo',
      ikon: ikon || '⚡'
    };

    const svg = generateBannerCard(cardData);

    if (format === 'json') {
      return res.json({ ok: true, ...cardData, format: 'json', svg });
    }

    if (format === 'svg') {
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=60');
      return res.send(svg);
    }

    // VARSAYILAN: SAF PNG BUFFER
    const pngBuffer = svgToPngBuffer(svg);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', 'inline; filename="banner.png"');
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.send(pngBuffer);
  } catch (err) {
    console.error('Banner Görsel Hatası:', err);
    res.status(500).json({ ok: false, error: 'Banner görseli üretilemedi: ' + err.message });
  }
});

// 5. QR Kod Üretici - VARSAYILAN SAF PNG
registerRoute('/qr', async (req, res) => {
  const { metin, text, boyut, format } = req.query;
  const content = metin || text || DISCORD_URL;
  const width = Math.min(Math.max(100, parseInt(boyut, 10) || 300), 1000);

  try {
    if (format === 'json') {
      const dataUrl = await QRCode.toDataURL(content, { width, margin: 2 });
      return res.json({
        ok: true,
        metin: content,
        boyut: width,
        data_url: dataUrl
      });
    }

    if (format === 'svg') {
      const svg = await QRCode.toString(content, { type: 'svg', width, margin: 2 });
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.send(svg);
    }

    // VARSAYILAN: SAF PNG BUFFER
    const pngBuffer = await QRCode.toBuffer(content, { type: 'png', width, margin: 2 });
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', 'inline; filename="qr.png"');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(pngBuffer);
  } catch (err) {
    res.status(500).json({ ok: false, error: 'QR kod üretilemedi: ' + err.message });
  }
});

// 6. TDK Sözlük
async function handleTDK(req, res) {
  const kelime = req.params.kelime || req.query.ara || req.query.kelime;
  if (!kelime) {
    return res.status(400).json({
      ok: false,
      error: 'Lütfen aranacak bir kelime girin. Örnek: /tdk?ara=kitap veya /tdk/kitap'
    });
  }

  try {
    const result = await lookupTDK(kelime);
    res.json(result);
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
}
registerRoute('/tdk', handleTDK);
app.get('/tdk/:kelime', handleTDK);
app.get('/api/tdk/:kelime', handleTDK);

// 7. İlginç Bilgi ("Biliyor muydunuz?")
registerRoute('/bilgi', (req, res) => {
  const { kategori } = req.query;
  let list = FACTS;

  if (kategori) {
    const k = kategori.toLowerCase();
    const filtered = list.filter(f => f.kategori.toLowerCase() === k);
    if (filtered.length > 0) list = filtered;
  }

  const secilen = list[Math.floor(Math.random() * list.length)];
  res.json({
    ok: true,
    bilgi: secilen.bilgi,
    kategori: secilen.kategori,
    kaynak: secilen.kaynak,
    toplam_kayit: FACTS.length
  });
});

// 8. Tarihi Şahsiyetler & Kimdir?
async function handleKimdir(req, res) {
  const kisi = req.params.kisi || req.query.kisi || req.query.ara;
  if (!kisi) {
    return res.json({
      ok: true,
      toplam_kayit: BIOGRAPHIES.length,
      kisiler: BIOGRAPHIES.map(b => ({ id: b.id, isim: b.isim, unvan: b.unvan, donem: b.donem }))
    });
  }

  const q = kisi.toLowerCase('tr');
  const found = BIOGRAPHIES.find(b => b.id.toLowerCase() === q || b.isim.toLowerCase('tr').includes(q));

  if (!found) {
    return res.status(404).json({
      ok: false,
      toplam_kayit: BIOGRAPHIES.length,
      error: `"${kisi}" hakkında kayıt bulunamadı. Örnekler: ${BIOGRAPHIES.slice(0, 8).map(b => b.id).join(', ')}`
    });
  }

  res.json({ ok: true, ...found, toplam_kayit: BIOGRAPHIES.length });
}
registerRoute('/kimdir', handleKimdir);
app.get('/kimdir/:kisi', handleKimdir);
app.get('/api/kimdir/:kisi', handleKimdir);

// 9. Kitap Önerisi
registerRoute('/kitap', (req, res) => {
  const { ara, tur } = req.query;
  let list = BOOKS;

  if (tur) {
    const t = tur.toLowerCase('tr');
    list = list.filter(b => b.tur.toLowerCase('tr').includes(t));
  }
  if (ara) {
    const q = ara.toLowerCase('tr');
    list = list.filter(b => b.ad.toLowerCase('tr').includes(q) || b.yazar.toLowerCase('tr').includes(q));
  }

  if (list.length === 0) {
    return res.status(404).json({ ok: false, error: 'Aramanıza uygun kitap bulunamadı.' });
  }

  const secilen = list[Math.floor(Math.random() * list.length)];
  res.json({ ok: true, ...secilen, toplam_kayit: BOOKS.length });
});

// 10. Şiir & Şair
registerRoute('/siir', (req, res) => {
  const { ara, sair } = req.query;
  let list = POEMS;

  if (sair) {
    const s = sair.toLowerCase('tr');
    list = list.filter(p => p.sair.toLowerCase('tr').includes(s));
  }
  if (ara) {
    const q = ara.toLowerCase('tr');
    list = list.filter(p => p.baslik.toLowerCase('tr').includes(q) || p.dizeler.some(d => d.toLowerCase('tr').includes(q)));
  }

  if (list.length === 0) {
    return res.status(404).json({ ok: false, error: 'Aramanıza uygun şiir bulunamadı.' });
  }

  const secilen = list[Math.floor(Math.random() * list.length)];
  res.json({ ok: true, ...secilen, toplam_kayit: POEMS.length });
});

// 11. Atasözü
registerRoute('/atasozu', (req, res) => {
  const { ara } = req.query;
  let list = PROVERBS;

  if (ara) {
    const q = ara.toLowerCase('tr');
    list = list.filter(p => p.soz.toLowerCase('tr').includes(q) || p.anlam.toLowerCase('tr').includes(q));
  }

  if (list.length === 0) {
    return res.status(404).json({
      ok: false,
      error: `"${ara}" kelimesiyle eşleşen atasözü bulunamadı.`
    });
  }

  const rastgele = list[Math.floor(Math.random() * list.length)];
  res.json({
    ok: true,
    atasozu: rastgele.soz,
    anlam: rastgele.anlam,
    kategori: rastgele.kategori,
    toplam_kayit: PROVERBS.length
  });
});

// 12. Deyimler Sözlüğü
registerRoute('/deyim', (req, res) => {
  const { ara } = req.query;
  let list = IDIOMS;

  if (ara) {
    const q = ara.toLowerCase('tr');
    list = list.filter(d => d.deyim.toLowerCase('tr').includes(q) || d.anlam.toLowerCase('tr').includes(q));
  }

  if (list.length === 0) {
    return res.status(404).json({
      ok: false,
      error: `"${ara}" kelimesiyle eşleşen deyim bulunamadı.`
    });
  }

  const secilen = list[Math.floor(Math.random() * list.length)];
  res.json({
    ok: true,
    deyim: secilen.deyim,
    anlam: secilen.anlam,
    toplam_kayit: IDIOMS.length
  });
});

// 13. Namaz Vakitleri
async function handleNamaz(req, res) {
  const sehir = req.params.sehir || req.query.sehir || 'istanbul';
  try {
    const result = await getPrayerTimes(sehir);
    res.json(result);
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
}
registerRoute('/namaz', handleNamaz);
app.get('/namaz/:sehir', handleNamaz);
app.get('/api/namaz/:sehir', handleNamaz);

// 14. Metin Çevirisi
registerRoute('/ceviri', async (req, res) => {
  const { metin, text, q, kaynak, hedef } = req.query;
  const query = metin || text || q;

  if (!query) {
    return res.status(400).json({
      ok: false,
      error: 'Çevrilecek metin belirtilmedi. Örnek: /ceviri?metin=merhaba&kaynak=tr&hedef=en'
    });
  }

  try {
    const result = await translateText(query, kaynak || 'tr', hedef || 'en');
    res.json(result);
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// 15. Tarihte Bugün
registerRoute('/tarihte-bugun', (req, res) => {
  const now = new Date();
  const gun = parseInt(req.query.gun, 10) || now.getDate();
  const ay = parseInt(req.query.ay, 10) || (now.getMonth() + 1);

  let olaylar = HISTORY_EVENTS.filter(e => e.gun === gun && e.ay === ay);
  let eslesme = 'gun_ay';

  if (olaylar.length === 0) {
    olaylar = HISTORY_EVENTS.filter(e => e.ay === ay);
    eslesme = 'ay_icindeki_olaylar';
  }
  if (olaylar.length === 0) {
    olaylar = HISTORY_EVENTS.slice(0, 5);
    eslesme = 'genel';
  }

  res.json({
    ok: true,
    gun,
    ay,
    tarih_str: `${gun}/${ay}`,
    eslesme,
    olaylar_sayisi: olaylar.length,
    toplam_kayit: HISTORY_EVENTS.length,
    olaylar
  });
});

// 16. Türkiye İlleri ve Plaka
async function handleIl(req, res) {
  const plakaParam = req.params.plaka || req.query.plaka || req.query.sehir;
  if (!plakaParam) {
    return res.json({
      ok: true,
      toplam_il: CITIES.length,
      iller: CITIES.map(c => ({ plaka: c.plaka, isim: c.isim, bolge: c.bolge }))
    });
  }

  const query = plakaParam.trim().toLowerCase('tr');
  const parsedPlaka = parseInt(query, 10);

  const city = CITIES.find(c => 
    (!isNaN(parsedPlaka) && c.plaka === parsedPlaka) ||
    c.isim.toLowerCase('tr') === query ||
    c.plaka.toString() === query
  );

  if (!city) {
    return res.status(404).json({
      ok: false,
      error: `"${plakaParam}" plakalı veya isimli il bulunamadı.`
    });
  }

  res.json({ ok: true, ...city });
}
registerRoute('/il', handleIl);
app.get('/il/:plaka', handleIl);
app.get('/api/il/:plaka', handleIl);

// 17. Canlı Döviz ve Altın Kurları
registerRoute('/doviz', async (req, res) => {
  try {
    const currencies = await getCurrencies();
    res.json(currencies);
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// 18. Canlı Kripto Para Fiyatları
registerRoute('/kripto', async (req, res) => {
  try {
    const cryptoData = await getCryptoPrices();
    const { coin } = req.query;

    if (coin) {
      const symbol = coin.toUpperCase();
      const single = cryptoData.kriptolar[symbol];
      if (!single) {
        return res.status(404).json({
          ok: false,
          error: `"${coin}" kripto para birimi bulunamadı. Desteklenenler: BTC, ETH, SOL, BNB, XRP, AVAX, DOGE`
        });
      }
      return res.json({
        ok: true,
        coin: symbol,
        ...single,
        guncelleme: cryptoData.guncelleme
      });
    }

    res.json(cryptoData);
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// 19. Canlı Hava Durumu
async function handleHava(req, res) {
  const sehir = req.params.sehir || req.query.sehir || 'istanbul';
  try {
    const weather = await getWeather(sehir);
    res.json(weather);
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
}
registerRoute('/hava', handleHava);
app.get('/hava/:sehir', handleHava);
app.get('/api/hava/:sehir', handleHava);

// 20. Kandilli & AFAD Deprem Servisi
registerRoute('/deprem', async (req, res) => {
  const limit = parseInt(req.query.limit, 10) || 10;
  const min = parseFloat(req.query.min) || 0;
  const sehir = req.query.sehir || '';

  try {
    const eqData = await getEarthquakes(limit, min, sehir);
    res.json(eqData);
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// 21. Nöbetçi Eczane & Acil Sağlık Rehberi
registerRoute('/nobetci-eczane', (req, res) => {
  const { sehir, ilce } = req.query;

  res.json({
    ok: true,
    sehir: sehir || 'Genel Türkiye Rehberi',
    ilce: ilce || 'Tüm İlçeler',
    nobet_saatleri: 'Hafta içi ve Cumartesi 19:00 - 08:30 (Pazar ve Resmi Tatillerde 24 Saat Kesintisiz)',
    acil_hatlar: {
      acil_cagri: '112 (Ambulans, Polis, İtfaiye)',
      saglik_bakanligi: '184 (SABİM Sağlık Danışma)',
      zehir_danisma: '114 (UZEM Ulusal Zehir Danışma)'
    },
    rehber_bilgi: 'Türkiye genelinde tüm nöbetçi eczaneler T.C. Sağlık Bakanlığı ve Türk Eczacıları Birliği (TEB) denetiminde her gün düzenli olarak atanmaktadır.',
    oneri_kaynaklar: [
      { ad: 'E-Devlet Nöbetçi Eczane Sorgulama', url: 'https://www.turkiye.gov.tr/saglik-nobetci-eczane-sorgulama' },
      { ad: 'Türk Eczacıları Birliği (TEB)', url: 'https://www.teb.org.tr' }
    ]
  });
});

// 22. Renk Analizi & Palet Üretici
registerRoute('/renk', (req, res) => {
  let { hex } = req.query;

  if (!hex) {
    hex = Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0');
  } else {
    hex = hex.replace('#', '').trim();
    if (!/^[0-9A-Fa-f]{6}$/.test(hex)) {
      hex = '6366f1';
    }
  }

  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  const brightness = Math.round((r * 299 + g * 587 + b * 114) / 1000);
  const kontrastMetin = brightness > 125 ? '#000000' : '#ffffff';

  const palet = [
    `#${hex}`,
    `#${Math.min(255, r + 30).toString(16).padStart(2, '0')}${Math.min(255, g + 30).toString(16).padStart(2, '0')}${Math.min(255, b + 30).toString(16).padStart(2, '0')}`,
    `#${Math.max(0, r - 30).toString(16).padStart(2, '0')}${Math.max(0, g - 30).toString(16).padStart(2, '0')}${Math.max(0, b - 30).toString(16).padStart(2, '0')}`,
    `#${b.toString(16).padStart(2, '0')}${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}`,
    `#${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}${r.toString(16).padStart(2, '0')}`
  ];

  res.json({
    ok: true,
    hex: `#${hex.toUpperCase()}`,
    rgb: { r, g, b, str: `rgb(${r}, ${g}, ${b})` },
    kontrast_yazi_rengi: kontrastMetin,
    parlaklik: brightness,
    palet: palet
  });
});

// 23. Metin İstatistik ve Analiz Aracı
function analyzeText(metin) {
  const text = (metin || '').trim();
  const karakterSayisi = text.length;
  const bosluksuzSayisi = text.replace(/\s+/g, '').length;
  const kelimeler = text ? text.split(/\s+/).filter(Boolean) : [];
  const kelimeSayisi = kelimeler.length;
  const cumleler = text ? text.split(/[.!?]+/).filter(s => s.trim().length > 0) : [];
  const cumleSayisi = cumleler.length;

  const sesliHarfler = (text.match(/[aeıioöuüAEIİOÖUÜ]/g) || []).length;
  const okumaDakika = kelimeSayisi > 0 ? (kelimeSayisi / 180).toFixed(2) : '0';

  return {
    karakter_sayisi: karakterSayisi,
    bosluksuz_karakter_sayisi: bosluksuzSayisi,
    kelime_sayisi: kelimeSayisi,
    cumle_sayisi: cumleSayisi,
    sesli_harf_sayisi: sesliHarfler,
    tahmini_okuma_dakika: parseFloat(okumaDakika)
  };
}

registerRoute('/metin-analiz', (req, res) => {
  const input = req.query.metin || req.body?.metin || '';
  if (!input) {
    return res.status(400).json({
      ok: false,
      error: 'Analiz edilecek bir metin girilmedi. Örnek: /metin-analiz?metin=merhaba%20dunya'
    });
  }

  res.json({
    ok: true,
    giris_metni: input.length > 100 ? input.substring(0, 100) + '...' : input,
    analiz: analyzeText(input)
  });
});

// 24. Base64 Kodlama / Çözme
registerRoute('/base64', (req, res) => {
  const { metin, islem } = req.query;
  if (!metin) {
    return res.status(400).json({
      ok: false,
      error: 'Lütfen işlem yapılacak metni girin. Örnek: /base64?metin=Alesta&islem=encode'
    });
  }

  const mod = (islem || 'encode').toLowerCase();

  try {
    if (mod === 'decode') {
      const decoded = Buffer.from(metin, 'base64').toString('utf-8');
      return res.json({
        ok: true,
        islem: 'decode',
        giris: metin,
        sonuc: decoded
      });
    } else {
      const encoded = Buffer.from(metin, 'utf-8').toString('base64');
      return res.json({
        ok: true,
        islem: 'encode',
        giris: metin,
        sonuc: encoded
      });
    }
  } catch (err) {
    res.status(500).json({ ok: false, error: 'Base64 işlemi başarısız: ' + err.message });
  }
});

// 25. İsimler Sözlüğü
registerRoute('/isim', (req, res) => {
  const { ara, cinsiyet, harf } = req.query;
  let list = NAMES;

  if (cinsiyet) {
    const c = cinsiyet.toLowerCase();
    list = list.filter(n => n.cinsiyet.toLowerCase() === c || n.cinsiyet === 'unisex');
  }

  if (harf) {
    const h = harf.toLowerCase('tr');
    list = list.filter(n => (n.isim || n.ad).toLowerCase('tr').startsWith(h));
  }

  if (ara) {
    const q = ara.toLowerCase('tr');
    list = list.filter(n => (n.isim || n.ad).toLowerCase('tr').includes(q) || n.anlam.toLowerCase('tr').includes(q));
  }

  if (list.length === 0) {
    return res.status(404).json({
      ok: false,
      error: 'Arama kriterlerinize uygun isim bulunamadı.'
    });
  }

  const rastgele = list[Math.floor(Math.random() * list.length)];
  res.json({
    ok: true,
    isim: rastgele.isim || rastgele.ad,
    anlam: rastgele.anlam,
    cinsiyet: rastgele.cinsiyet,
    koken: rastgele.koken,
    toplam_kayit: NAMES.length
  });
});

// 26. Sayı Okunuşu (Türkçe Metne Çevirme)
registerRoute('/sayi-oku', (req, res) => {
  const { sayi } = req.query;
  if (!sayi && sayi !== '0') {
    return res.status(400).json({
      ok: false,
      error: 'Lütfen okunacak bir sayı girin. Örnek: /sayi-oku?sayi=1923'
    });
  }

  try {
    const okunus = sayiyiYaziyaCevir(sayi);
    res.json({
      ok: true,
      sayi: sayi,
      okunus: okunus
    });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

// 27. Güvenli Rastgele Şifre Üretici
registerRoute('/sifre', (req, res) => {
  const uzunluk = Math.min(Math.max(4, parseInt(req.query.uzunluk, 10) || 16), 128);
  const includeNumbers = req.query.sayi !== 'false';
  const includeSymbols = req.query.sembol === 'true';
  const includeUpper = req.query.buyuk !== 'false';
  const includeLower = req.query.kucuk !== 'false';

  let chars = '';
  if (includeLower) chars += 'abcdefghijklmnopqrstuvwxyz';
  if (includeUpper) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (includeNumbers) chars += '0123456789';
  if (includeSymbols) chars += '!@#$%^&*()_+-=[]{}|;:,.<>?';

  if (!chars) chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

  let password = '';
  const bytes = crypto.randomBytes(uzunluk);
  for (let i = 0; i < uzunluk; i++) {
    password += chars[bytes[i] % chars.length];
  }

  res.json({
    ok: true,
    sifre: password,
    uzunluk: uzunluk,
    guvenlik_skoru: uzunluk >= 16 ? 'Çok Güçlü' : uzunluk >= 10 ? 'Güçlü' : 'Orta'
  });
});

// 28. UUID Üretici
registerRoute('/uuid', (req, res) => {
  const adet = Math.min(Math.max(1, parseInt(req.query.adet, 10) || 1), 50);
  const uuids = Array.from({ length: adet }, () => crypto.randomUUID());

  res.json({
    ok: true,
    adet: adet,
    uuid: uuids.length === 1 ? uuids[0] : uuids
  });
});

// 29. Canlı Radyolar
registerRoute('/radyo', (req, res) => {
  const { ara, tur, id } = req.query;
  let list = RADIOS;

  if (id) {
    const single = list.find(r => r.id === id);
    if (!single) return res.status(404).json({ ok: false, error: 'Radyo bulunamadı.' });
    return res.json({ ok: true, radyo: single });
  }

  if (tur) {
    const t = tur.toLowerCase('tr');
    list = list.filter(r => r.tur.toLowerCase('tr').includes(t));
  }

  if (ara) {
    const q = ara.toLowerCase('tr');
    list = list.filter(r => r.ad.toLowerCase('tr').includes(q) || r.tur.toLowerCase('tr').includes(q));
  }

  res.json({
    ok: true,
    toplam_radyo: list.length,
    radyolar: list
  });
});

// 30. Aşk & Uyum Ölçer
registerRoute('/ask-olcer', (req, res) => {
  const isim1 = (req.query.isim1 || '').trim();
  const isim2 = (req.query.isim2 || '').trim();

  if (!isim1 || !isim2) {
    return res.status(400).json({
      ok: false,
      error: 'Lütfen iki isim girin. Örnek: /ask-olcer?isim1=Mert&isim2=Selin'
    });
  }

  const sortedNames = [isim1.toLowerCase('tr'), isim2.toLowerCase('tr')].sort().join('&');
  const hash = crypto.createHash('md5').update(sortedNames).digest('hex');
  const yuzde = (parseInt(hash.substring(0, 4), 16) % 101);

  let durum = '';
  let emoji = '💖';
  let yorum = '';

  if (yuzde >= 90) {
    durum = 'Kusursuz Ruh İkizleri!';
    emoji = '💍';
    yorum = 'Yıldızlar bile bu uyum karşısında saygıyla eğiliyor. Birlikte dağları delebilirsiniz!';
  } else if (yuzde >= 75) {
    durum = 'Ateşli ve Çok Güçlü Çekim';
    emoji = '🔥';
    yorum = 'Aralarında karşı konulamaz bir enerji var, küçük kıvılcımlar büyük aşklara gebe!';
  } else if (yuzde >= 50) {
    durum = 'Güzel ve Dengeli Uyum';
    emoji = '✨';
    yorum = 'Birbirinizi tamamlıyorsunuz, doğru iletişimle her fırtınayı atlatabilirsiniz.';
  } else if (yuzde >= 25) {
    durum = 'Arkadaşlık Aşkı Geçebilir';
    emoji = '🤝';
    yorum = 'Romantik olmasa bile efsane bir kanka ikilisi olabilirsiniz.';
  } else {
    durum = 'Kutup Yıldızı Kadar Uzak';
    emoji = '🧊';
    yorum = 'Zıt kutuplar bazen birbirini çeker derler ama bu ilişki biraz sabır gerektirir!';
  }

  res.json({
    ok: true,
    isim1,
    isim2,
    yuzde,
    durum,
    emoji,
    yorum
  });
});

registerRoute('/uyum', (req, res) => {
  res.redirect(307, `${BASE_URL}/ask-olcer?${new URLSearchParams(req.query).toString()}`);
});

// 31. Bilmece & Zeka Sorusu
registerRoute('/bilmece', (req, res) => {
  const rastgele = RIDDLES[Math.floor(Math.random() * RIDDLES.length)];
  res.json({
    ok: true,
    soru: rastgele.soru,
    cevap: rastgele.cevap,
    ipucu: rastgele.ipucu,
    toplam_kayit: RIDDLES.length
  });
});

// 32. Film & Dizi Önerisi
registerRoute('/film', (req, res) => {
  const { ara, tur } = req.query;
  let list = MOVIES;

  if (tur) {
    const t = tur.toLowerCase('tr');
    list = list.filter(m => m.tur.toLowerCase('tr').includes(t));
  }
  if (ara) {
    const q = ara.toLowerCase('tr');
    list = list.filter(m => m.ad.toLowerCase('tr').includes(q) || m.yonetmen.toLowerCase('tr').includes(q));
  }

  if (list.length === 0) {
    return res.status(404).json({ ok: false, error: 'Aramanıza uygun film bulunamadı.' });
  }

  const secilen = list[Math.floor(Math.random() * list.length)];
  res.json({ ok: true, ...secilen, toplam_kayit: MOVIES.length });
});

// 33. Burç Özellikleri ve Yorumu
async function handleBurc(req, res) {
  const input = req.params.ad || req.query.burc || req.query.ad;
  if (!input) {
    return res.json({
      ok: true,
      burclar: HOROSCOPES.map(h => ({ kod: h.burc, ad: h.ad, tarih: h.tarih }))
    });
  }

  const query = input.toLowerCase('tr');
  const found = HOROSCOPES.find(h => h.burc === query || h.ad.toLowerCase('tr') === query);

  if (!found) {
    return res.status(404).json({
      ok: false,
      error: `"${input}" adında bir burç bulunamadı. Örnek: koç, boğa, ikizler, yengeç, aslan, başak, terazi, akrep, yay, oğlak, kova, balık`
    });
  }

  res.json({ ok: true, ...found });
}
registerRoute('/burc', handleBurc);
app.get('/burc/:ad', handleBurc);
app.get('/api/burc/:ad', handleBurc);

// 34. Espri & Şaka
registerRoute('/espri', (req, res) => {
  const { kategori } = req.query;
  let list = JOKES;

  if (kategori) {
    const k = kategori.toLowerCase();
    const filtered = list.filter(j => j.kategori.toLowerCase() === k);
    if (filtered.length > 0) list = filtered;
  }

  const secilen = list[Math.floor(Math.random() * list.length)];
  res.json({
    ok: true,
    espri: secilen.espri,
    kategori: secilen.kategori,
    toplam_kayit: JOKES.length
  });
});

// 35. Motivasyon Sözü
registerRoute('/motivasyon', (req, res) => {
  const { kategori } = req.query;
  let list = QUOTES;

  if (kategori) {
    const k = kategori.toLowerCase();
    const filtered = list.filter(q => q.kategori.toLowerCase() === k);
    if (filtered.length > 0) list = filtered;
  }

  const secilen = list[Math.floor(Math.random() * list.length)];
  res.json({
    ok: true,
    soz: secilen.soz,
    yazar: secilen.yazar,
    kategori: secilen.kategori,
    toplam_kayit: QUOTES.length
  });
});

// 36. Sistem Sağlığı ve Metrikler
registerRoute('/health', (req, res) => {
  res.json({
    ok: true,
    servis: API_TITLE,
    slug: API_SLUG,
    base_url: BASE_URL,
    discord: DISCORD_URL,
    durum: 'online',
    uptime_saniye: Math.floor(process.uptime()),
    aktif_endpoint_sayisi: ENDPOINTS.length,
    bellek: {
      rss_mb: Math.round(process.memoryUsage().rss / 1024 / 1024),
      heap_used_mb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024)
    },
    zaman: new Date().toISOString()
  });
});

// /info Endpoint
registerRoute('/info', (req, res) => {
  res.json({
    ok: true,
    name: API_TITLE,
    slug: API_SLUG,
    base_url: BASE_URL,
    discord: DISCORD_URL,
    total_endpoints: ENDPOINTS.length,
    endpoints: ENDPOINTS
  });
});

// Tanımsız Rotalar İçin Saf JSON 404
app.use((req, res) => {
  res.status(404).json({
    ok: false,
    error: 'Endpoint bulunamadı',
    istenen_yol: req.path,
    yardim: `Tüm aktif endpointleri ${BASE_URL} adresindeki web konsolundan veya ${BASE_URL}/info adresinden inceleyebilirsiniz.`
  });
});

// Sunucuyu Dinlemeye Başla (Vercel Serverless ortamında app.listen çağrılmaz)
if (!process.env.VERCEL) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[API] ${API_TITLE} dinleniyor: http://0.0.0.0:${PORT} (Canlı: ${BASE_URL})`);
  });
}

export default app;
