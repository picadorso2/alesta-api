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
    description: 'Discord sunucuları için dinamik hoş geldin / güle güle karşılama kartı görseli (Varsayılan saf PNG). Kusursuz oturan profil resmi çemberi.',
    params: 'isim, sunucu, tip (giris/cikis), uye_sayisi, avatar, format (png/svg/json)',
    example: `${BASE_URL}/karsilama?isim=Ahmet&sunucu=Alesta&tip=giris&uye_sayisi=150.%20Üye`,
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
  const categories = [...new Set(ENDPOINTS.map((e) => e.kategori))];
  const categoryCounts = categories.reduce((acc, cat) => {
    acc[cat] = ENDPOINTS.filter((e) => e.kategori === cat).length;
    return acc;
  }, {});

  const escapeHtml = (str = '') =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const endpointsMetaJson = JSON.stringify(
    ENDPOINTS.map((ep) => ({
      method: ep.method,
      path: ep.path,
      kategori: ep.kategori,
      description: ep.description,
      example: ep.example,
      type: ep.type,
    }))
  ).replace(/</g, '\\u003c');

  res.status(200).send(`<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>${API_TITLE} — Türkçe REST &amp; PNG API</title>
  <meta name="description" content="Discord botları ve web uygulamaları için ${ENDPOINTS.length} Türkçe REST ve doğrudan PNG görsel API servisi." />
  <link rel="icon" type="image/jpeg" href="logo.jpg" />
  <link rel="apple-touch-icon" href="logo.jpg" />
  <meta property="og:title" content="${API_TITLE} — API Dokümantasyonu" />
  <meta property="og:description" content="Discord botları ve web projeleri için JSON ve doğrudan PNG görsel API servisleri." />
  <meta property="og:image" content="${BASE_URL}/banner.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,600;6..72,700;6..72,800&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #ffffff;
      --surface: #ffffff;
      --surface-soft: #f7f8fa;
      --ink: #0f1115;
      --ink-muted: #525866;
      --ink-dim: #868c98;
      --blue: #0018f9;
      --blue-hover: #0012cc;
      --blue-soft: rgba(0, 24, 249, 0.08);
      --lime: #a3f73e;
      --lime-soft: #e9fcd0;
      --border: #e4e6ec;
      --border-ink: #111111;
      --code-bg: #0f1117;
      --green: #16a34a;
      --red: #dc2626;
      --amber: #d97706;
      --radius: 10px;
      --ease: cubic-bezier(0.16, 1, 0.3, 1);
      --font-serif: 'Newsreader', Georgia, serif;
      --font-sans: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
    }

    *, *::before, *::after {
      box-sizing: border-box;
    }

    html {
      scroll-behavior: smooth;
      -webkit-text-size-adjust: 100%;
    }

    body {
      margin: 0;
      padding: 0;
      background-color: var(--bg);
      color: var(--ink);
      font-family: var(--font-sans);
      font-size: 15px;
      line-height: 1.6;
      overflow-x: hidden;
      -webkit-font-smoothing: antialiased;
    }

    a { color: inherit; text-decoration: none; }

    button {
      font-family: inherit;
      cursor: pointer;
      border: none;
      background: none;
      color: inherit;
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }

    input { font-family: inherit; }

    .container {
      width: 100%;
      max-width: 1140px;
      margin: 0 auto;
      padding: 0 16px;
    }

    @keyframes fadeUp {
      from { opacity: 0; transform: translateY(12px); }
      to { opacity: 1; transform: translateY(0); }
    }

    @keyframes floatSlow {
      0%, 100% { transform: translateY(0px) rotate(-2deg); }
      50% { transform: translateY(-6px) rotate(-2deg); }
    }

    @keyframes floatSlowRight {
      0%, 100% { transform: translateY(0px) rotate(2deg); }
      50% { transform: translateY(-5px) rotate(2deg); }
    }

    @keyframes shimmer {
      0% { transform: translateX(-100%); }
      100% { transform: translateX(250%); }
    }

    .reveal {
      animation: fadeUp 0.6s var(--ease) both;
    }

    /* Header */
    .site-header {
      position: sticky;
      top: 0;
      z-index: 50;
      background: rgba(255, 255, 255, 0.9);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border-bottom: 1px solid transparent;
      transition: border-color 0.25s var(--ease), box-shadow 0.25s var(--ease);
    }

    .site-header.scrolled {
      border-bottom-color: var(--border);
      box-shadow: 0 4px 20px rgba(15, 17, 21, 0.04);
    }

    .header-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 68px;
      gap: 12px;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
      flex: 1;
      overflow: hidden;
    }

    .brand-mark {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background: var(--blue);
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .brand-name {
      font-family: var(--font-sans);
      font-weight: 700;
      font-size: 16px;
      letter-spacing: -0.025em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      color: var(--ink);
    }

    .nav-desktop {
      display: none;
      align-items: center;
      gap: 6px;
    }

    .nav-link {
      padding: 8px 12px;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 500;
      color: var(--ink);
      transition: color 0.16s var(--ease), background-color 0.16s var(--ease);
    }

    .nav-link:hover {
      color: var(--blue);
      background: var(--surface-soft);
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .cmd-trigger {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 38px;
      padding: 0 10px;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--ink-muted);
      font-size: 13px;
      font-weight: 500;
      transition: border-color 0.18s var(--ease), color 0.18s var(--ease);
    }

    .cmd-trigger:hover {
      border-color: var(--ink);
      color: var(--ink);
    }

    .cmd-trigger-label { display: none; }

    .kbd {
      display: none;
      padding: 1px 5px;
      border-radius: 4px;
      border: 1px solid var(--border);
      background: var(--surface-soft);
      font-family: var(--font-mono);
      font-size: 10px;
      color: var(--ink-muted);
    }

    .btn-nav-link {
      display: none;
      padding: 8px 12px;
      font-size: 14px;
      font-weight: 600;
      color: var(--ink);
      transition: color 0.16s;
    }

    .btn-nav-link:hover {
      color: var(--blue);
    }

    .btn-blue {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      min-height: 40px;
      padding: 0 18px;
      border-radius: 6px;
      background: var(--blue);
      color: #ffffff;
      font-size: 14px;
      font-weight: 600;
      transition: background-color 0.18s var(--ease), transform 0.15s var(--ease), box-shadow 0.18s var(--ease);
      white-space: nowrap;
    }

    .btn-blue:hover {
      background: var(--blue-hover);
      box-shadow: 0 6px 18px rgba(0, 24, 249, 0.22);
    }

    .btn-blue:active {
      transform: scale(0.97);
    }

    .btn-outline-blue {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      min-height: 40px;
      padding: 0 18px;
      border-radius: 6px;
      background: #ffffff;
      border: 1.5px solid var(--blue);
      color: var(--blue);
      font-size: 14px;
      font-weight: 600;
      transition: background-color 0.18s var(--ease), transform 0.15s var(--ease);
      white-space: nowrap;
    }

    .btn-outline-blue:hover {
      background: var(--blue-soft);
    }

    .btn-outline-blue:active {
      transform: scale(0.97);
    }

    .btn-secondary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-height: 38px;
      padding: 0 12px;
      border-radius: 6px;
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--ink);
      font-size: 13px;
      font-weight: 500;
      transition: border-color 0.18s var(--ease), background-color 0.18s var(--ease), transform 0.15s var(--ease);
      white-space: nowrap;
    }

    .btn-secondary:hover {
      border-color: var(--ink);
      background: var(--surface-soft);
    }

    .btn-secondary:active {
      transform: scale(0.97);
    }

    .btn-secondary.copied {
      border-color: var(--green);
      color: var(--green);
    }

    .btn-menu {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 38px;
      height: 38px;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--ink);
    }

    .mobile-nav-wrap {
      display: grid;
      grid-template-rows: 0fr;
      opacity: 0;
      transition: grid-template-rows 0.28s var(--ease), opacity 0.22s var(--ease);
      border-top: 1px solid transparent;
      background: #ffffff;
    }

    .mobile-nav-wrap.open {
      grid-template-rows: 1fr;
      opacity: 1;
      border-top-color: var(--border);
    }

    .mobile-nav-inner {
      overflow: hidden;
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 0 16px;
    }

    .mobile-nav-wrap.open .mobile-nav-inner {
      padding: 10px 16px 16px;
    }

    .mobile-nav-inner a {
      padding: 11px 12px;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 600;
      color: var(--ink);
    }

    .mobile-nav-inner a:hover,
    .mobile-nav-inner a:active {
      background: var(--surface-soft);
      color: var(--blue);
    }

    /* Editorial Hero */
    .hero {
      padding: 40px 0 48px;
      text-align: center;
      border-bottom: 1px solid var(--border);
      overflow: hidden;
    }

    .hero-title {
      font-family: var(--font-serif);
      font-weight: 700;
      font-size: clamp(34px, 6.2vw, 62px);
      line-height: 1.08;
      letter-spacing: -0.025em;
      color: var(--ink);
      max-width: 780px;
      margin: 0 auto 18px;
    }

    .hero-sub {
      max-width: 580px;
      margin: 0 auto 28px;
      font-size: 15.5px;
      line-height: 1.65;
      color: var(--ink-muted);
    }

    .hero-cta-row {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      justify-content: center;
      gap: 10px;
      max-width: 400px;
      margin: 0 auto 36px;
    }

    /* Hero Visual Stage (Inspired by Zubaz Phone + Floating Badges) */
    .hero-stage {
      position: relative;
      max-width: 920px;
      margin: 0 auto;
      padding-top: 8px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
    }

    .hero-arrow {
      display: none;
    }

    .badge-lime {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 9px 14px;
      background: var(--lime);
      color: var(--ink);
      border: 1.5px solid var(--border-ink);
      border-radius: 8px;
      font-size: 13px;
      font-weight: 700;
      box-shadow: 4px 4px 0 var(--border-ink);
    }

    .badge-lime-icon {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: var(--ink);
      color: var(--lime);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 700;
    }

    .badge-card-white {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 10px 14px;
      background: #ffffff;
      color: var(--ink);
      border: 1.5px solid var(--border-ink);
      border-radius: 10px;
      font-size: 13px;
      font-weight: 600;
      box-shadow: 4px 4px 0 var(--border-ink);
    }

    .hero-device {
      width: 100%;
      max-width: 390px;
      background: var(--blue);
      color: #ffffff;
      border: 3px solid var(--border-ink);
      border-radius: 26px;
      padding: 18px;
      text-align: left;
      box-shadow: 8px 8px 0 var(--border-ink);
    }

    .device-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11px;
      font-family: var(--font-mono);
      opacity: 0.85;
      margin-bottom: 14px;
    }

    .device-pill {
      width: 68px;
      height: 16px;
      border-radius: 999px;
      background: var(--border-ink);
      margin: 0 auto;
    }

    .device-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      opacity: 0.78;
      margin-bottom: 4px;
    }

    .device-stat {
      font-family: var(--font-serif);
      font-size: 30px;
      font-weight: 700;
      line-height: 1.1;
      margin-bottom: 14px;
    }

    .device-url-box {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 10px 12px;
      background: rgba(255, 255, 255, 0.14);
      border: 1px solid rgba(255, 255, 255, 0.28);
      border-radius: 10px;
      margin-bottom: 12px;
    }

    .device-url-text {
      font-family: var(--font-mono);
      font-size: 12px;
      color: #ffffff;
      overflow-x: auto;
      white-space: nowrap;
      scrollbar-width: none;
    }

    .device-url-text::-webkit-scrollbar { display: none; }

    .device-copy-btn {
      padding: 5px 10px;
      border-radius: 6px;
      background: var(--lime);
      color: var(--ink);
      font-size: 11.5px;
      font-weight: 700;
      flex-shrink: 0;
      transition: transform 0.12s;
    }

    .device-copy-btn:active { transform: scale(0.95); }

    .device-mini-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }

    .device-mini-item {
      background: rgba(255, 255, 255, 0.12);
      border-radius: 8px;
      padding: 8px;
      text-align: center;
    }

    .device-mini-item strong {
      display: block;
      font-size: 13px;
      font-weight: 700;
    }

    .device-mini-item span {
      font-size: 10.5px;
      opacity: 0.8;
    }

    .floating-badges-mobile {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 10px;
    }

    /* Sections */
    .section {
      padding: 48px 0;
      border-bottom: 1px solid var(--border);
    }

    .section-soft {
      background: var(--surface-soft);
    }

    .section-head {
      display: flex;
      flex-direction: column;
      gap: 16px;
      margin-bottom: 24px;
    }

    .section-title {
      margin: 0;
      font-family: var(--font-serif);
      font-size: clamp(24px, 4vw, 32px);
      font-weight: 700;
      letter-spacing: -0.02em;
      line-height: 1.15;
    }

    .section-sub {
      margin: 6px 0 0;
      font-size: 14.5px;
      color: var(--ink-muted);
    }

    /* Search & Filter */
    .search-wrap {
      position: relative;
      width: 100%;
    }

    .search-icon {
      position: absolute;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--ink-dim);
      pointer-events: none;
    }

    .input-field {
      width: 100%;
      min-height: 44px;
      padding: 10px 14px;
      border-radius: 8px;
      background: #ffffff;
      border: 1.5px solid var(--border);
      color: var(--ink);
      font-size: 16px;
      outline: none;
      transition: border-color 0.18s var(--ease), box-shadow 0.18s var(--ease);
    }

    .input-field::placeholder { color: var(--ink-dim); }

    .input-field:focus {
      border-color: var(--blue);
      box-shadow: 0 0 0 3px var(--blue-soft);
    }

    .search-input { padding-left: 38px; }

    .tabs-scroll {
      display: flex;
      align-items: center;
      gap: 8px;
      overflow-x: auto;
      padding-bottom: 4px;
      margin-bottom: 22px;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
    }

    .tabs-scroll::-webkit-scrollbar { display: none; }

    .cat-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 38px;
      padding: 0 14px;
      border-radius: 6px;
      background: #ffffff;
      border: 1px solid var(--border);
      color: var(--ink-muted);
      font-size: 13px;
      font-weight: 600;
      white-space: nowrap;
      flex-shrink: 0;
      transition: all 0.18s var(--ease);
    }

    .cat-btn:hover {
      border-color: var(--ink);
      color: var(--ink);
    }

    .cat-btn.active {
      background: var(--blue);
      border-color: var(--blue);
      color: #ffffff;
    }

    .cat-count {
      font-size: 11px;
      opacity: 0.75;
    }

    /* Endpoint Grid */
    .endpoint-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 14px;
    }

    .endpoint-card {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 14px;
      padding: 20px;
      background: #ffffff;
      border: 1.5px solid var(--border);
      border-radius: var(--radius);
      min-width: 0;
      transition: border-color 0.2s var(--ease), box-shadow 0.2s var(--ease), transform 0.2s var(--ease);
    }

    .endpoint-card:hover {
      border-color: var(--border-ink);
      box-shadow: 4px 4px 0 var(--border-ink);
      transform: translate(-1px, -1px);
    }

    .endpoint-card.hidden { display: none; }

    .card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }

    .badge-row {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .method-badge {
      padding: 2px 8px;
      border-radius: 5px;
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 700;
      background: var(--lime);
      border: 1px solid var(--border-ink);
      color: var(--ink);
    }

    .type-badge {
      padding: 2px 8px;
      border-radius: 5px;
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 600;
      background: var(--blue-soft);
      color: var(--blue);
    }

    .new-badge {
      padding: 2px 7px;
      border-radius: 5px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      background: var(--ink);
      color: #ffffff;
    }

    .cat-tag {
      font-size: 11.5px;
      font-weight: 500;
      color: var(--ink-dim);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 150px;
    }

    .ep-path {
      font-family: var(--font-mono);
      font-size: 15px;
      font-weight: 600;
      color: var(--ink);
      word-break: break-word;
      margin: 0;
    }

    .ep-desc {
      margin: 6px 0 0;
      font-size: 13.5px;
      color: var(--ink-muted);
      line-height: 1.5;
    }

    .ep-params {
      padding: 10px 12px;
      background: var(--surface-soft);
      border: 1px solid var(--border);
      border-radius: 7px;
      font-family: var(--font-mono);
      font-size: 11.5px;
      color: var(--ink-muted);
      word-break: break-word;
    }

    .ep-params-label {
      display: block;
      font-family: var(--font-sans);
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--ink-dim);
      margin-bottom: 3px;
    }

    .card-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      padding-top: 12px;
      border-top: 1px solid var(--border);
    }

    .btn-test {
      flex: 1;
      min-height: 38px;
      padding: 0 12px;
      border-radius: 6px;
      background: var(--blue);
      color: #ffffff;
      font-size: 13px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      transition: background-color 0.16s var(--ease), transform 0.14s var(--ease);
    }

    .btn-test:hover { background: var(--blue-hover); }
    .btn-test:active { transform: scale(0.97); }

    .empty-state {
      display: none;
      padding: 36px 16px;
      text-align: center;
      color: var(--ink-muted);
      background: #ffffff;
      border: 1.5px dashed var(--border);
      border-radius: var(--radius);
      font-size: 14px;
    }

    /* Test Console */
    .console-card {
      position: relative;
      overflow: hidden;
      background: #ffffff;
      border: 1.5px solid var(--border-ink);
      border-radius: var(--radius);
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      box-shadow: 6px 6px 0 var(--border-ink);
    }

    .console-progress {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      overflow: hidden;
      opacity: 0;
      transition: opacity 0.2s;
    }

    .console-progress.active { opacity: 1; }

    .console-progress::after {
      content: '';
      display: block;
      width: 40%;
      height: 100%;
      background: linear-gradient(90deg, transparent, var(--blue), transparent);
      animation: shimmer 1.1s infinite linear;
    }

    .console-header {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .status-badge {
      display: inline-flex;
      align-items: center;
      align-self: flex-start;
      padding: 4px 10px;
      border-radius: 6px;
      font-family: var(--font-mono);
      font-size: 12px;
      font-weight: 600;
      background: var(--surface-soft);
      border: 1px solid var(--border);
      color: var(--ink-muted);
    }

    .status-badge.ok {
      color: var(--green);
      border-color: rgba(22, 163, 74, 0.35);
      background: rgba(22, 163, 74, 0.08);
    }

    .status-badge.err {
      color: var(--red);
      border-color: rgba(220, 38, 38, 0.35);
      background: rgba(220, 38, 38, 0.08);
    }

    .status-badge.loading {
      color: var(--blue);
      border-color: rgba(0, 24, 249, 0.3);
      background: var(--blue-soft);
    }

    .console-bar {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .console-url-input {
      font-family: var(--font-mono);
      font-size: 14px;
    }

    .output-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 12px;
      color: var(--ink-muted);
      font-family: var(--font-mono);
    }

    .image-preview {
      display: none;
      padding: 16px;
      background: var(--code-bg);
      border-radius: 8px;
      text-align: center;
      overflow-x: auto;
    }

    .image-preview.visible {
      display: block;
      animation: fadeUp 0.28s var(--ease) both;
    }

    .image-preview img,
    .image-preview svg {
      max-width: 100%;
      height: auto;
      border-radius: 7px;
      display: inline-block;
    }

    pre.code-output {
      margin: 0;
      padding: 16px;
      background: var(--code-bg);
      border-radius: 8px;
      font-family: var(--font-mono);
      font-size: 12.5px;
      line-height: 1.6;
      color: #e4e4e7;
      overflow-x: auto;
      max-height: 420px;
      max-width: 100%;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: thin;
      scrollbar-color: rgba(255,255,255,0.2) transparent;
    }

    .json-key { color: #93c5fd; }
    .json-str { color: #a3f73e; }
    .json-num { color: #fcd34d; }
    .json-bool { color: #fca5a5; }
    .json-null { color: #a1a1aa; }

    /* Code Examples */
    .code-card {
      background: #ffffff;
      border: 1.5px solid var(--border);
      border-radius: var(--radius);
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .code-tabs {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }

    .code-panel {
      display: none;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
    }

    .code-panel.active {
      display: flex;
      animation: fadeUp 0.25s var(--ease) both;
    }

    .code-panel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      font-size: 13px;
      color: var(--ink-muted);
    }

    /* Footer */
    .site-footer {
      padding: 32px 0 40px;
      background: #ffffff;
      font-size: 13.5px;
      color: var(--ink-muted);
    }

    .footer-inner {
      display: flex;
      flex-direction: column;
      gap: 12px;
      align-items: flex-start;
    }

    .footer-links {
      display: flex;
      flex-wrap: wrap;
      gap: 18px;
    }

    .footer-links a:hover { color: var(--blue); }

    /* Command Palette Modal */
    .cmd-backdrop {
      position: fixed;
      inset: 0;
      z-index: 120;
      background: rgba(15, 17, 21, 0.45);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      display: none;
      align-items: flex-start;
      justify-content: center;
      padding: 72px 16px 16px;
    }

    .cmd-backdrop.open { display: flex; }

    .cmd-dialog {
      width: 100%;
      max-width: 560px;
      background: #ffffff;
      border: 2px solid var(--border-ink);
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 8px 8px 0 var(--border-ink);
      animation: fadeUp 0.22s var(--ease) both;
    }

    .cmd-input-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 14px;
      border-bottom: 1px solid var(--border);
    }

    .cmd-input {
      flex: 1;
      background: transparent;
      border: none;
      outline: none;
      color: var(--ink);
      font-size: 16px;
      min-width: 0;
    }

    .cmd-input::placeholder { color: var(--ink-dim); }

    .cmd-list {
      max-height: 340px;
      overflow-y: auto;
      padding: 6px;
    }

    .cmd-item {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 12px;
      border-radius: 7px;
      text-align: left;
      transition: background-color 0.12s;
    }

    .cmd-item:hover,
    .cmd-item.selected {
      background: var(--surface-soft);
    }

    .cmd-item-left {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .cmd-item-path {
      font-family: var(--font-mono);
      font-size: 13px;
      font-weight: 600;
      color: var(--ink);
    }

    .cmd-item-desc {
      font-size: 12px;
      color: var(--ink-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .cmd-empty {
      padding: 24px 12px;
      text-align: center;
      font-size: 13px;
      color: var(--ink-dim);
    }

    /* Toast */
    .toast {
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%) translateY(16px);
      background: var(--ink);
      color: #ffffff;
      padding: 10px 16px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s var(--ease), transform 0.2s var(--ease);
      z-index: 150;
      max-width: calc(100vw - 32px);
      text-align: center;
      box-shadow: 0 12px 30px rgba(15, 17, 21, 0.25);
    }

    .toast.show {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }

    /* Responsive Breakpoints */
    @media (min-width: 640px) {
      .container { padding: 0 24px; }
      .cmd-trigger-label, .kbd { display: inline-flex; }

      .hero-cta-row {
        flex-direction: row;
        align-items: center;
        max-width: none;
      }

      .section-head {
        flex-direction: row;
        align-items: flex-end;
        justify-content: space-between;
      }

      .search-wrap { width: 310px; }

      .endpoint-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .console-header {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }

      .console-bar {
        flex-direction: row;
        align-items: center;
      }

      .console-bar .input-field { flex: 1; }

      .footer-inner {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }
    }

    @media (min-width: 768px) {
      .nav-desktop { display: flex; }
      .btn-nav-link { display: inline-flex; }
      .btn-menu, .mobile-nav-wrap { display: none !important; }
      .hero { padding: 64px 0 64px; }
    }

    @media (min-width: 900px) {
      .hero-stage {
        padding: 18px 0 12px;
      }

      .floating-badges-mobile {
        display: block;
      }

      .hero-arrow {
        display: block;
        position: absolute;
        left: 24px;
        top: -10px;
        color: var(--ink);
        pointer-events: none;
      }

      .badge-lime-float {
        position: absolute;
        left: 36px;
        top: 96px;
        animation: floatSlow 5.5s ease-in-out infinite;
      }

      .badge-white-float {
        position: absolute;
        right: 36px;
        top: 64px;
        animation: floatSlowRight 6s ease-in-out infinite;
      }
    }

    @media (min-width: 1024px) {
      .endpoint-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: 0.01ms !important;
        transition-duration: 0.01ms !important;
      }
    }
  </style>
</head>
<body>

  <header id="siteHeader" class="site-header">
    <div class="container header-inner">
      <a href="#" class="brand">
        <span class="brand-mark" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z"/></svg>
        </span>
        <span class="brand-name">${API_TITLE}</span>
      </a>

      <nav class="nav-desktop" aria-label="Ana menü">
        <a href="#katalog" class="nav-link">API Kataloğu</a>
        <a href="#test-alani" class="nav-link">Test Konsolu</a>
        <a href="#rehber" class="nav-link">Kod Örnekleri</a>
      </nav>

      <div class="header-actions">
        <button class="cmd-trigger" onclick="openCmd()" aria-label="Hızlı arama">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <span class="cmd-trigger-label">Ara</span>
          <span class="kbd">⌘K</span>
        </button>
        <a href="${DISCORD_URL}" target="_blank" rel="noopener" class="btn-nav-link">Discord</a>
        <a href="#katalog" class="btn-blue">Başla</a>
        <button id="mobileMenuBtn" class="btn-menu" onclick="toggleMobileMenu()" aria-label="Menüyü aç" aria-expanded="false">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>
        </button>
      </div>
    </div>

    <div id="mobileNav" class="mobile-nav-wrap">
      <nav class="mobile-nav-inner" aria-label="Mobil menü">
        <a href="#katalog" onclick="closeMobileMenu()">API Kataloğu (${ENDPOINTS.length})</a>
        <a href="#test-alani" onclick="closeMobileMenu()">Canlı Test Konsolu</a>
        <a href="#rehber" onclick="closeMobileMenu()">Kod Örnekleri</a>
        <a href="${DISCORD_URL}" target="_blank" rel="noopener" onclick="closeMobileMenu()">Discord Topluluğu</a>
      </nav>
    </div>
  </header>

  <main>
    <section class="hero">
      <div class="container">
        <div class="reveal">
          <h1 class="hero-title">Botlarınız için API altyapısını<br/>her zamankinden hızlı yönetin</h1>
          <p class="hero-sub">
            ALESTA SYSTEM, Discord botları ve web projeleri için gerçek zamanlı JSON veri servisleri ile doğrudan PNG görsel kartlarını tek bir noktada sunar.
          </p>

          <div class="hero-cta-row">
            <a href="#test-alani" class="btn-blue">Canlı Test Konsolunu Aç</a>
            <a href="#katalog" class="btn-outline-blue">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
              <span>${ENDPOINTS.length} Endpointi İncele</span>
            </a>
          </div>
        </div>

        <div class="hero-stage reveal">
          <svg class="hero-arrow" width="140" height="82" viewBox="0 0 140 82" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M8 10 C 20 55, 65 65, 82 40 C 92 25, 68 18, 66 36 C 64 56, 98 66, 130 56" />
            <path d="M120 48 L132 56 L122 66" />
          </svg>

          <div class="hero-device">
            <div class="device-top">
              <span>ALESTA v2.6</span>
              <div class="device-pill"></div>
              <span>CORS ON</span>
            </div>

            <div class="device-label">Aktif Servis Altyapısı</div>
            <div class="device-stat">${ENDPOINTS.length} Endpoint</div>

            <div class="device-url-box">
              <div class="device-url-text">${BASE_URL}</div>
              <button class="device-copy-btn" onclick="copyText('${BASE_URL}', 'Base URL kopyalandı', this)">Kopyala</button>
            </div>

            <div class="device-mini-grid">
              <div class="device-mini-item">
                <strong>JSON</strong>
                <span>Canlı Veri</span>
              </div>
              <div class="device-mini-item">
                <strong>PNG</strong>
                <span>Kart Motoru</span>
              </div>
              <div class="device-mini-item">
                <strong>200 OK</strong>
                <span>Ücretsiz</span>
              </div>
            </div>
          </div>

          <div class="floating-badges-mobile">
            <div class="badge-lime badge-lime-float">
              <span class="badge-lime-icon">✓</span>
              <span>${ENDPOINTS.length} Aktif Endpoint</span>
            </div>
            <div class="badge-card-white badge-white-float">
              <span style="width:10px;height:10px;border-radius:50%;background:var(--green);display:inline-block;"></span>
              <span>Saf PNG &amp; JSON Hazır</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="katalog" class="section section-soft">
      <div class="container">
        <div class="section-head">
          <div>
            <h2 class="section-title">API Kataloğu</h2>
            <p class="section-sub">İhtiyacınız olan servisi seçip canlı test edin veya örnek adresi kopyalayın.</p>
          </div>
          <div class="search-wrap">
            <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="search" id="searchInput" class="input-field search-input" placeholder="Endpoint ara (ör. deprem, level)" oninput="applyFilters()" />
          </div>
        </div>

        <div class="tabs-scroll" id="categoryTabs">
          <button class="cat-btn active" onclick="setCategory('hepsi', this)">
            Tümü <span class="cat-count">${ENDPOINTS.length}</span>
          </button>
          ${categories
            .map(
              (cat) => `
          <button class="cat-btn" onclick="setCategory('${escapeHtml(cat)}', this)">
            ${escapeHtml(cat)} <span class="cat-count">${categoryCounts[cat]}</span>
          </button>`
            )
            .join('')}
        </div>

        <div class="endpoint-grid" id="endpointGrid">
          ${ENDPOINTS.map(
            (ep) => `
          <article class="endpoint-card" data-kategori="${escapeHtml(ep.kategori)}" data-search="${escapeHtml((ep.path + ' ' + ep.description + ' ' + (ep.params || '')).toLowerCase())}">
            <div style="display:flex;flex-direction:column;gap:12px;min-width:0;">
              <div class="card-top">
                <div class="badge-row">
                  <span class="method-badge">${escapeHtml(ep.method)}</span>
                  <span class="type-badge">${ep.type === 'image' ? 'PNG' : 'JSON'}</span>
                  ${ep.yeni ? '<span class="new-badge">Yeni</span>' : ''}
                </div>
                <span class="cat-tag">${escapeHtml(ep.kategori)}</span>
              </div>

              <div style="min-width:0;">
                <h3 class="ep-path">${escapeHtml(ep.path)}</h3>
                <p class="ep-desc">${escapeHtml(ep.description)}</p>
              </div>

              <div class="ep-params">
                <span class="ep-params-label">Parametreler</span>
                ${escapeHtml(ep.params || 'Yok')}
              </div>
            </div>

            <div class="card-actions">
              <button class="btn-test" onclick="quickTest('${escapeHtml(ep.example)}', '${ep.type}')">
                Test Et
              </button>
              <button class="btn-secondary" onclick="copyText('${escapeHtml(ep.example)}', 'Örnek URL kopyalandı', this)" title="Örnek URL kopyala">
                Kopyala
              </button>
            </div>
          </article>`
          ).join('')}
        </div>

        <div id="emptyState" class="empty-state">
          Arama kriterine uygun endpoint bulunamadı.
        </div>
      </div>
    </section>

    <section id="test-alani" class="section">
      <div class="container">
        <div class="section-head">
          <div>
            <h2 class="section-title">Canlı Test Konsolu</h2>
            <p class="section-sub">Herhangi bir endpoint adresini girip gerçek zamanlı JSON veya PNG yanıtını görün.</p>
          </div>
        </div>

        <div class="console-card">
          <div id="consoleProgress" class="console-progress"></div>

          <div class="console-header">
            <span style="font-size:13px;color:var(--ink-muted);font-weight:600;">İstek URL</span>
            <span id="statusBadge" class="status-badge">Hazır</span>
          </div>

          <div class="console-bar">
            <input type="url" id="customUrlInput" class="input-field console-url-input" value="${BASE_URL}/deprem?limit=3" aria-label="Test edilecek API URL" onkeydown="if(event.key==='Enter') sendLiveRequest()" />
            <button class="btn-blue" onclick="sendLiveRequest()">
              İstek Gönder
            </button>
          </div>

          <div class="output-toolbar">
            <span>Yanıt: <strong id="outputType" style="color:var(--ink);">Bekleniyor</strong></span>
            <button class="btn-secondary" style="min-height:32px;padding:0 10px;font-size:12px;" onclick="copyOutput(this)">
              Yanıtı Kopyala
            </button>
          </div>

          <div id="imagePreviewContainer" class="image-preview">
            <div id="imageRenderArea"></div>
          </div>

          <pre id="testOutput" class="code-output">Test etmek için yukarıdaki bir karttan "Test Et" butonuna basın veya adres girip "İstek Gönder"e tıklayın.</pre>
        </div>
      </div>
    </section>

    <section id="rehber" class="section section-soft">
      <div class="container">
        <div class="section-head">
          <div>
            <h2 class="section-title">Kod Örnekleri</h2>
            <p class="section-sub">Discord.js v14, Python, JavaScript ve cURL ile hızlı entegrasyon.</p>
          </div>
        </div>

        <div class="code-card">
          <div class="code-tabs">
            <button class="cat-btn active" id="tab-discord-js" onclick="switchCodeTab('discord-js')">Discord.js v14</button>
            <button class="cat-btn" id="tab-python" onclick="switchCodeTab('python')">Python</button>
            <button class="cat-btn" id="tab-javascript" onclick="switchCodeTab('javascript')">JavaScript</button>
            <button class="cat-btn" id="tab-curl" onclick="switchCodeTab('curl')">cURL</button>
          </div>

          <div id="code-discord-js" class="code-panel active">
            <div class="code-panel-head">
              <span>JSON veri çekme ve doğrudan PNG kartı gönderme (Node.js 18+):</span>
              <button class="btn-secondary" style="min-height:32px;padding:0 10px;font-size:12px;" onclick="copyCode('pre-discord-js', this)">Kodu Kopyala</button>
            </div>
            <pre id="pre-discord-js" class="code-output"><code>import { AttachmentBuilder, EmbedBuilder } from 'discord.js';

// 1. JSON API örneği (/deprem)
const res = await fetch('${BASE_URL}/deprem?limit=1');
const data = await res.json();
if (data.ok && data.depremler?.length) {
  const son = data.depremler[0];
  const embed = new EmbedBuilder()
    .setTitle('Son Deprem')
    .setDescription(\`\${son.yer} — \${son.buyukluk} ML\`);
  await interaction.reply({ embeds: [embed] });
}

// 2. Doğrudan PNG görsel örneği (/karsilama)
const imgRes = await fetch('${BASE_URL}/karsilama?isim=Ahmet&sunucu=Alesta&tip=giris');
const buffer = Buffer.from(await imgRes.arrayBuffer());
const file = new AttachmentBuilder(buffer, { name: 'karsilama.png' });
await interaction.followUp({ files: [file] });</code></pre>
          </div>

          <div id="code-python" class="code-panel">
            <div class="code-panel-head">
              <span>Python requests ile JSON okuma ve PNG kaydetme:</span>
              <button class="btn-secondary" style="min-height:32px;padding:0 10px;font-size:12px;" onclick="copyCode('pre-python', this)">Kodu Kopyala</button>
            </div>
            <pre id="pre-python" class="code-output"><code>import requests

BASE_URL = "${BASE_URL}"

# JSON isteği
deprem = requests.get(f"{BASE_URL}/deprem?limit=1", timeout=5).json()
print(deprem)

# PNG görsel indirme
img = requests.get(f"{BASE_URL}/karsilama?isim=Ahmet&sunucu=Alesta", timeout=5)
with open("karsilama.png", "wb") as f:
    f.write(img.content)</code></pre>
          </div>

          <div id="code-javascript" class="code-panel">
            <div class="code-panel-head">
              <span>Native fetch ile hava durumu verisi çekme:</span>
              <button class="btn-secondary" style="min-height:32px;padding:0 10px;font-size:12px;" onclick="copyCode('pre-javascript', this)">Kodu Kopyala</button>
            </div>
            <pre id="pre-javascript" class="code-output"><code>const res = await fetch('${BASE_URL}/hava?sehir=istanbul', {
  signal: AbortSignal.timeout(5000)
});
const data = await res.json();
console.log(data);</code></pre>
          </div>

          <div id="code-curl" class="code-panel">
            <div class="code-panel-head">
              <span>Terminal üzerinden JSON ve PNG testi:</span>
              <button class="btn-secondary" style="min-height:32px;padding:0 10px;font-size:12px;" onclick="copyCode('pre-curl', this)">Kodu Kopyala</button>
            </div>
            <pre id="pre-curl" class="code-output"><code># JSON yanıtı
curl -s "${BASE_URL}/deprem?limit=1"

# PNG kartı kaydetme
curl -s "${BASE_URL}/karsilama?isim=Ali&sunucu=Alesta" -o karsilama.png</code></pre>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <div><strong style="color:var(--ink);">${API_TITLE}</strong> &middot; ${BASE_URL}</div>
      <div class="footer-links">
        <a href="#katalog">API Kataloğu</a>
        <a href="#test-alani">Test Konsolu</a>
        <a href="#rehber">Kod Örnekleri</a>
        <a href="${DISCORD_URL}" target="_blank" rel="noopener">Discord</a>
      </div>
    </div>
  </footer>

  <div id="cmdBackdrop" class="cmd-backdrop" onclick="if(event.target===this) closeCmd()">
    <div class="cmd-dialog" role="dialog" aria-modal="true" aria-label="Hızlı endpoint arama">
      <div class="cmd-input-row">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="color:var(--ink-dim);flex-shrink:0;"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" id="cmdInput" class="cmd-input" placeholder="Endpoint ara ve test et..." oninput="renderCmdList()" onkeydown="handleCmdKey(event)" />
        <button class="btn-secondary" style="min-height:28px;padding:0 8px;font-size:11px;" onclick="closeCmd()">ESC</button>
      </div>
      <div id="cmdList" class="cmd-list"></div>
    </div>
  </div>

  <div id="toast" class="toast" role="status" aria-live="polite"></div>

  <script>
    const LIVE_BASE = '${BASE_URL}';
    const ALL_ENDPOINTS = ${endpointsMetaJson};
    let activeCategory = 'hepsi';
    let toastTimer = null;
    let rawOutputText = '';
    let cmdIndex = 0;
    let cmdFiltered = ALL_ENDPOINTS;

    window.addEventListener('scroll', () => {
      document.getElementById('siteHeader').classList.toggle('scrolled', window.scrollY > 8);
    }, { passive: true });

    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openCmd();
      } else if (e.key === 'Escape') {
        closeCmd();
      }
    });

    function openCmd() {
      const backdrop = document.getElementById('cmdBackdrop');
      const input = document.getElementById('cmdInput');
      backdrop.classList.add('open');
      input.value = '';
      cmdIndex = 0;
      renderCmdList();
      setTimeout(() => input.focus(), 20);
    }

    function closeCmd() {
      document.getElementById('cmdBackdrop').classList.remove('open');
    }

    function renderCmdList() {
      const q = document.getElementById('cmdInput').value.toLowerCase().trim();
      cmdFiltered = ALL_ENDPOINTS.filter((ep) =>
        !q || ep.path.toLowerCase().includes(q) || ep.description.toLowerCase().includes(q) || ep.kategori.toLowerCase().includes(q)
      );
      if (cmdIndex >= cmdFiltered.length) cmdIndex = 0;

      const list = document.getElementById('cmdList');
      if (!cmdFiltered.length) {
        list.innerHTML = '<div class="cmd-empty">Eşleşen endpoint bulunamadı.</div>';
        return;
      }

      list.innerHTML = cmdFiltered.slice(0, 12).map((ep, idx) => \`
        <button class="cmd-item \${idx === cmdIndex ? 'selected' : ''}" onclick="selectCmd(\${idx})">
          <div class="cmd-item-left">
            <span class="cmd-item-path">\${ep.path}</span>
            <span class="cmd-item-desc">\${ep.description}</span>
          </div>
          <span class="type-badge">\${ep.type === 'image' ? 'PNG' : 'JSON'}</span>
        </button>
      \`).join('');
    }

    function handleCmdKey(e) {
      const max = Math.min(cmdFiltered.length, 12);
      if (!max) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        cmdIndex = (cmdIndex + 1) % max;
        renderCmdList();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        cmdIndex = (cmdIndex - 1 + max) % max;
        renderCmdList();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        selectCmd(cmdIndex);
      }
    }

    function selectCmd(idx) {
      const ep = cmdFiltered[idx];
      if (!ep) return;
      closeCmd();
      quickTest(ep.example, ep.type);
    }

    function showToast(message) {
      const toast = document.getElementById('toast');
      toast.textContent = message;
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
    }

    function copyText(text, msg, btnEl) {
      navigator.clipboard.writeText(text).then(() => {
        showToast(msg || 'Panoya kopyalandı');
        if (btnEl) {
          const orig = btnEl.textContent;
          btnEl.textContent = 'Kopyalandı ✓';
          btnEl.classList.add('copied');
          setTimeout(() => {
            btnEl.textContent = orig;
            btnEl.classList.remove('copied');
          }, 1500);
        }
      }).catch(() => {
        showToast('Kopyalama başarısız');
      });
    }

    function toggleMobileMenu() {
      const nav = document.getElementById('mobileNav');
      const btn = document.getElementById('mobileMenuBtn');
      const isOpen = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }

    function closeMobileMenu() {
      const nav = document.getElementById('mobileNav');
      const btn = document.getElementById('mobileMenuBtn');
      nav.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    }

    function setCategory(cat, btn) {
      activeCategory = cat;
      document.querySelectorAll('#categoryTabs .cat-btn').forEach((el) => el.classList.remove('active'));
      if (btn) btn.classList.add('active');
      applyFilters();
    }

    function applyFilters() {
      const query = document.getElementById('searchInput').value.toLowerCase().trim();
      const cards = document.querySelectorAll('.endpoint-card');
      let visibleCount = 0;

      cards.forEach((card) => {
        const cardCat = card.getAttribute('data-kategori');
        const haystack = card.getAttribute('data-search') || '';
        const matchesCat = activeCategory === 'hepsi' || cardCat === activeCategory;
        const matchesQuery = !query || haystack.includes(query);

        if (matchesCat && matchesQuery) {
          card.classList.remove('hidden');
          visibleCount++;
        } else {
          card.classList.add('hidden');
        }
      });

      document.getElementById('emptyState').style.display = visibleCount === 0 ? 'block' : 'none';
    }

    function resolveFetchUrl(rawUrl) {
      if (rawUrl.startsWith(LIVE_BASE) && window.location.hostname !== 'pcord.xyz') {
        return rawUrl.replace(LIVE_BASE, '') || '/';
      }
      return rawUrl;
    }

    function highlightJson(jsonStr) {
      const escaped = jsonStr
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      return escaped.replace(
        /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
        (match) => {
          let cls = 'json-num';
          if (/^"/.test(match)) {
            cls = /:$/.test(match) ? 'json-key' : 'json-str';
          } else if (/true|false/.test(match)) {
            cls = 'json-bool';
          } else if (/null/.test(match)) {
            cls = 'json-null';
          }
          return '<span class="' + cls + '">' + match + '</span>';
        }
      );
    }

    function quickTest(exampleUrl, type) {
      document.getElementById('customUrlInput').value = exampleUrl;
      document.getElementById('test-alani').scrollIntoView({ behavior: 'smooth' });
      sendLiveRequest(type);
    }

    async function sendLiveRequest(forcedType) {
      const rawUrl = document.getElementById('customUrlInput').value.trim();
      if (!rawUrl) return;

      const fetchUrl = resolveFetchUrl(rawUrl);
      const statusBadge = document.getElementById('statusBadge');
      const testOutput = document.getElementById('testOutput');
      const imageContainer = document.getElementById('imagePreviewContainer');
      const imageRender = document.getElementById('imageRenderArea');
      const outputType = document.getElementById('outputType');
      const progress = document.getElementById('consoleProgress');

      statusBadge.textContent = 'İstek gönderiliyor...';
      statusBadge.className = 'status-badge loading';
      progress.classList.add('active');
      testOutput.textContent = 'Yanıt bekleniyor...';
      rawOutputText = '';
      imageContainer.classList.remove('visible');
      imageRender.innerHTML = '';

      const startTime = performance.now();

      try {
        const res = await fetch(fetchUrl);
        const duration = Math.round(performance.now() - startTime);
        const contentType = res.headers.get('content-type') || '';

        statusBadge.textContent = \`HTTP \${res.status} · \${duration} ms\`;
        statusBadge.className = res.ok ? 'status-badge ok' : 'status-badge err';

        if (contentType.includes('image') || contentType.includes('svg') || (forcedType === 'image' && res.ok)) {
          if (contentType.includes('svg')) {
            outputType.textContent = 'SVG';
            const svgText = await res.text();
            rawOutputText = svgText;
            testOutput.textContent = svgText;
            imageRender.innerHTML = svgText;
          } else {
            outputType.textContent = 'PNG';
            const blob = await res.blob();
            const blobUrl = URL.createObjectURL(blob);
            rawOutputText = \`[PNG Görsel · \${blob.size} bayt · \${contentType || 'image/png'}]\`;
            testOutput.textContent = rawOutputText;
            imageRender.innerHTML = \`<img src="\${blobUrl}" alt="PNG Önizleme" />\`;
          }
          imageContainer.classList.add('visible');
        } else {
          outputType.textContent = 'JSON';
          const text = await res.text();
          try {
            const formatted = JSON.stringify(JSON.parse(text), null, 2);
            rawOutputText = formatted;
            testOutput.innerHTML = highlightJson(formatted);
          } catch {
            rawOutputText = text;
            testOutput.textContent = text;
          }
        }
      } catch (err) {
        statusBadge.textContent = 'Hata';
        statusBadge.className = 'status-badge err';
        outputType.textContent = 'Bağlantı Hatası';
        rawOutputText = 'Hata: ' + err.message;
        testOutput.textContent = rawOutputText;
      } finally {
        progress.classList.remove('active');
      }
    }

    function switchCodeTab(tabId) {
      document.querySelectorAll('.code-tabs .cat-btn').forEach((b) => b.classList.remove('active'));
      document.getElementById('tab-' + tabId).classList.add('active');
      document.querySelectorAll('.code-panel').forEach((p) => p.classList.remove('active'));
      document.getElementById('code-' + tabId).classList.add('active');
    }

    function copyCode(preId, btnEl) {
      const text = document.getElementById(preId).textContent;
      copyText(text, 'Kod panoya kopyalandı', btnEl);
    }

    function copyOutput(btnEl) {
      const text = rawOutputText || document.getElementById('testOutput').textContent;
      copyText(text, 'Yanıt panoya kopyalandı', btnEl);
    }
  </script>
</body>
</html>`);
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

// 1. Karşılama Kartı Görseli (Giriş/Çıkış) - VARSAYILAN SAF PNG
registerRoute('/karsilama', async (req, res) => {
  try {
    const { isim, sunucu, tip, uye_sayisi, avatar, format } = req.query;

    if (format === 'json') {
      const svg = generateWelcomeCard({
        isim: isim || 'Değerli Üye',
        sunucu: sunucu || 'ALESTA',
        tip: tip || 'giris',
        uye_sayisi: uye_sayisi || '150. Üye',
        avatar: avatar || ''
      });
      return res.json({
        ok: true,
        tip: tip || 'giris',
        isim: isim || 'Değerli Üye',
        sunucu: sunucu || 'ALESTA',
        uye_sayisi: uye_sayisi || '150. Üye',
        format: 'json',
        svg: svg
      });
    }

    // Avatar URL'sini Resvg için Data URI'ye çevir
    const processedAvatar = avatar ? await urlToDataUri(avatar) : '';
    const svg = generateWelcomeCard({
      isim: isim || 'Değerli Üye',
      sunucu: sunucu || 'ALESTA',
      tip: tip || 'giris',
      uye_sayisi: uye_sayisi || '150. Üye',
      avatar: processedAvatar || avatar || ''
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
      kisiler: BIOGRAPHIES.map(b => ({ id: b.id, isim: b.isim, unvan: b.unvan }))
    });
  }

  const q = kisi.toLowerCase('tr');
  const found = BIOGRAPHIES.find(b => b.id.toLowerCase() === q || b.isim.toLowerCase('tr').includes(q));

  if (!found) {
    return res.status(404).json({
      ok: false,
      error: `"${kisi}" hakkında kayıt bulunamadı. Mevcut kişiler: ${BIOGRAPHIES.map(b => b.id).join(', ')}`
    });
  }

  res.json({ ok: true, ...found });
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

  const key = `${gun}-${ay}`;
  const olaylar = HISTORY_EVENTS[key] || HISTORY_EVENTS['29-10'] || [
    { yil: 1923, olay: 'Türkiye Büyük Millet Meclisi Cumhuriyeti ilan etti.' }
  ];

  res.json({
    ok: true,
    gun,
    ay,
    tarih_str: `${gun}/${ay}`,
    olaylar_sayisi: olaylar.length,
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
    list = list.filter(n => n.ad.toLowerCase('tr').startsWith(h));
  }

  if (ara) {
    const q = ara.toLowerCase('tr');
    list = list.filter(n => n.ad.toLowerCase('tr').includes(q) || n.anlam.toLowerCase('tr').includes(q));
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
    isim: rastgele.ad,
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
