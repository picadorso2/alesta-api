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
      params: ep.params || '',
      example: ep.example,
      type: ep.type,
      yeni: Boolean(ep.yeni),
    }))
  ).replace(/</g, '\\u003c');

  const defaultEp = ENDPOINTS.find((e) => e.path === '/deprem') || ENDPOINTS[0];

  res.status(200).send(`<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>${API_TITLE} — API Referansı</title>
  <meta name="description" content="Discord botları ve web uygulamaları için ${ENDPOINTS.length} Türkçe REST ve PNG görsel API servisi." />
  <link rel="icon" type="image/jpeg" href="logo.jpg" />
  <link rel="apple-touch-icon" href="logo.jpg" />
  <meta property="og:title" content="${API_TITLE} — API Referansı" />
  <meta property="og:description" content="Discord botları ve web projeleri için JSON ve PNG API servisleri." />
  <meta property="og:image" content="${BASE_URL}/banner.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #09090b;
      --bg-sidebar: #0c0c0f;
      --bg-elevated: #111115;
      --bg-code: #060608;
      --border: #1e1e24;
      --border-strong: #2e2e38;
      --text: #f4f4f5;
      --text-muted: #a1a1aa;
      --text-dim: #63636e;
      --white: #ffffff;
      --green: #10b981;
      --green-dim: rgba(16, 185, 129, 0.12);
      --blue: #60a5fa;
      --blue-dim: rgba(96, 165, 250, 0.12);
      --red: #f87171;
      --red-dim: rgba(248, 113, 113, 0.12);
      --amber: #fbbf24;
      --amber-dim: rgba(251, 191, 36, 0.12);
      --radius: 8px;
      --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
    }

    *, *::before, *::after { box-sizing: border-box; }

    html {
      scroll-behavior: smooth;
      color-scheme: dark;
      -webkit-text-size-adjust: 100%;
    }

    body {
      margin: 0;
      padding: 0;
      background: var(--bg);
      color: var(--text);
      font-family: var(--font-sans);
      font-size: 14px;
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

    /* App Shell Layout */
    .shell {
      display: flex;
      min-height: 100vh;
      width: 100%;
    }

    /* Sidebar (Desktop fixed, Mobile drawer) */
    .sidebar {
      position: fixed;
      top: 0;
      left: 0;
      bottom: 0;
      width: 272px;
      background: var(--bg-sidebar);
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      z-index: 80;
      transform: translateX(-100%);
      transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .sidebar.open {
      transform: translateX(0);
    }

    .sidebar-backdrop {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.65);
      z-index: 70;
    }

    .sidebar-backdrop.open {
      display: block;
    }

    .sidebar-head {
      height: 54px;
      padding: 0 16px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-shrink: 0;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
    }

    .brand-logo {
      width: 24px;
      height: 24px;
      border-radius: 5px;
      object-fit: cover;
      border: 1px solid var(--border-strong);
      flex-shrink: 0;
    }

    .brand-name {
      font-weight: 600;
      font-size: 13.5px;
      letter-spacing: -0.015em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sidebar-close {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border-radius: 6px;
      color: var(--text-muted);
    }

    .sidebar-close:hover {
      background: var(--bg-elevated);
      color: var(--text);
    }

    .sidebar-search {
      padding: 12px 14px 8px;
      flex-shrink: 0;
    }

    .sidebar-input {
      width: 100%;
      height: 36px;
      padding: 0 10px;
      border-radius: 6px;
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--text);
      font-size: 16px;
      outline: none;
      transition: border-color 0.15s;
    }

    .sidebar-input::placeholder { color: var(--text-dim); font-size: 13px; }
    .sidebar-input:focus { border-color: var(--border-strong); }

    .sidebar-nav {
      flex: 1;
      overflow-y: auto;
      padding: 8px 10px 24px;
      scrollbar-width: thin;
      scrollbar-color: var(--border) transparent;
    }

    .nav-group {
      margin-bottom: 16px;
    }

    .nav-group-title {
      padding: 4px 8px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-dim);
    }

    .nav-item {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 8px;
      border-radius: 6px;
      font-size: 13px;
      color: var(--text-muted);
      text-align: left;
      transition: background-color 0.12s, color 0.12s;
    }

    .nav-item:hover {
      background: rgba(255, 255, 255, 0.04);
      color: var(--text);
    }

    .nav-item.active {
      background: var(--bg-elevated);
      color: var(--white);
      font-weight: 500;
    }

    .nav-item.hidden { display: none; }

    .nav-item-path {
      font-family: var(--font-mono);
      font-size: 12.5px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .nav-item-type {
      font-family: var(--font-mono);
      font-size: 10px;
      color: var(--text-dim);
      flex-shrink: 0;
    }

    /* Main Column */
    .main-col {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }

    .topbar {
      position: sticky;
      top: 0;
      z-index: 40;
      height: 54px;
      padding: 0 16px;
      background: rgba(9, 9, 11, 0.88);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .topbar-left {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .menu-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 34px;
      height: 34px;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--bg-elevated);
      color: var(--text);
      flex-shrink: 0;
    }

    .topbar-brand-mobile {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      font-weight: 600;
      font-size: 14px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .topbar-breadcrumb {
      display: none;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: var(--text-muted);
    }

    .topbar-breadcrumb strong {
      color: var(--text);
      font-weight: 500;
      font-family: var(--font-mono);
    }

    .topbar-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .status-dot-wrap {
      display: none;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--text-muted);
      padding-right: 4px;
    }

    .status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--green);
    }

    .btn-ghost {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 32px;
      padding: 0 10px;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--bg-elevated);
      color: var(--text-muted);
      font-size: 12.5px;
      font-weight: 500;
      transition: border-color 0.15s, color 0.15s;
      white-space: nowrap;
    }

    .btn-ghost:hover {
      border-color: var(--border-strong);
      color: var(--text);
    }

    .btn-ghost.copied {
      border-color: rgba(16, 185, 129, 0.45);
      color: var(--green);
    }

    .btn-run {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 38px;
      padding: 0 16px;
      border-radius: 6px;
      background: var(--white);
      color: #09090b;
      font-size: 13px;
      font-weight: 600;
      transition: opacity 0.15s;
      white-space: nowrap;
    }

    .btn-run:hover { opacity: 0.88; }

    .kbd {
      display: none;
      padding: 1px 5px;
      border-radius: 4px;
      border: 1px solid var(--border);
      background: var(--bg);
      font-family: var(--font-mono);
      font-size: 10px;
      color: var(--text-dim);
    }

    /* Content */
    .content {
      width: 100%;
      max-width: 900px;
      margin: 0 auto;
      padding: 28px 16px 56px;
    }

    .doc-intro {
      padding-bottom: 28px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 28px;
    }

    .doc-intro h1 {
      margin: 0 0 8px;
      font-size: clamp(22px, 4vw, 28px);
      font-weight: 600;
      letter-spacing: -0.025em;
    }

    .doc-intro p {
      margin: 0 0 18px;
      color: var(--text-muted);
      font-size: 14.5px;
      max-width: 620px;
    }

    .base-row {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 6px 6px 6px 12px;
      background: var(--bg-elevated);
      border: 1px solid var(--border);
      border-radius: var(--radius);
    }

    .base-url-val {
      font-family: var(--font-mono);
      font-size: 13px;
      color: var(--text);
      overflow-x: auto;
      white-space: nowrap;
      scrollbar-width: none;
    }

    .base-url-val::-webkit-scrollbar { display: none; }

    /* Endpoint Explorer (Active Reference + Playground) */
    .explorer {
      margin-bottom: 40px;
    }

    .explorer-head {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 16px;
    }

    .explorer-title-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
    }

    .method-tag {
      padding: 2px 7px;
      border-radius: 5px;
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 600;
      background: var(--green-dim);
      color: var(--green);
    }

    .explorer-path {
      margin: 0;
      font-family: var(--font-mono);
      font-size: 20px;
      font-weight: 600;
      color: var(--white);
      word-break: break-word;
    }

    .type-tag {
      padding: 2px 7px;
      border-radius: 5px;
      font-family: var(--font-mono);
      font-size: 11px;
      background: var(--blue-dim);
      color: var(--blue);
    }

    .explorer-desc {
      margin: 0;
      color: var(--text-muted);
      font-size: 14px;
    }

    /* Params Table */
    .params-box {
      margin-bottom: 18px;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      overflow: hidden;
    }

    .params-header {
      padding: 8px 12px;
      background: var(--bg-elevated);
      border-bottom: 1px solid var(--border);
      font-size: 11.5px;
      font-weight: 600;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .params-body {
      padding: 10px 12px;
      font-family: var(--font-mono);
      font-size: 12.5px;
      color: var(--text);
      word-break: break-word;
      background: var(--bg);
    }

    /* Interactive Request Panel */
    .playground {
      border: 1px solid var(--border);
      border-radius: var(--radius);
      background: var(--bg-elevated);
      overflow: hidden;
    }

    .playground-bar {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 10px;
      border-bottom: 1px solid var(--border);
    }

    .url-input {
      width: 100%;
      height: 38px;
      padding: 0 12px;
      border-radius: 6px;
      background: var(--bg-code);
      border: 1px solid var(--border);
      color: var(--text);
      font-family: var(--font-mono);
      font-size: 16px;
      outline: none;
    }

    .url-input:focus { border-color: var(--border-strong); }

    .playground-tabs-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 0 10px;
      border-bottom: 1px solid var(--border);
      background: var(--bg-sidebar);
      flex-wrap: wrap;
    }

    .pg-tabs {
      display: flex;
      align-items: center;
      gap: 2px;
      overflow-x: auto;
      scrollbar-width: none;
    }

    .pg-tabs::-webkit-scrollbar { display: none; }

    .pg-tab {
      padding: 10px 10px;
      font-size: 12.5px;
      font-weight: 500;
      color: var(--text-muted);
      border-bottom: 2px solid transparent;
      white-space: nowrap;
      transition: color 0.15s, border-color 0.15s;
    }

    .pg-tab:hover { color: var(--text); }

    .pg-tab.active {
      color: var(--white);
      border-bottom-color: var(--white);
    }

    .pg-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 0;
    }

    .status-pill {
      padding: 2px 8px;
      border-radius: 5px;
      font-family: var(--font-mono);
      font-size: 11.5px;
      background: var(--bg-code);
      border: 1px solid var(--border);
      color: var(--text-muted);
    }

    .status-pill.ok { color: var(--green); border-color: rgba(16, 185, 129, 0.35); background: var(--green-dim); }
    .status-pill.err { color: var(--red); border-color: rgba(248, 113, 113, 0.35); background: var(--red-dim); }
    .status-pill.loading { color: var(--amber); border-color: rgba(251, 191, 36, 0.35); background: var(--amber-dim); }

    .pg-body {
      background: var(--bg-code);
      padding: 14px;
    }

    .pg-panel { display: none; }
    .pg-panel.active { display: block; }

    .image-box {
      display: none;
      margin-bottom: 12px;
      padding: 12px;
      border: 1px solid var(--border);
      border-radius: 6px;
      background: var(--bg);
      text-align: center;
      overflow-x: auto;
    }

    .image-box.visible { display: block; }

    .image-box img,
    .image-box svg {
      max-width: 100%;
      height: auto;
      border-radius: 6px;
      display: inline-block;
    }

    pre.code-pre {
      margin: 0;
      font-family: var(--font-mono);
      font-size: 12.5px;
      line-height: 1.6;
      color: #d4d4d8;
      overflow-x: auto;
      max-height: 380px;
      max-width: 100%;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: thin;
      scrollbar-color: var(--border-strong) transparent;
    }

    .json-key { color: #93c5fd; }
    .json-str { color: #6ee7b7; }
    .json-num { color: #fcd34d; }
    .json-bool { color: #fca5a5; }
    .json-null { color: #71717a; }

    /* Endpoint Index List (No Card Grid!) */
    .index-section {
      padding-top: 28px;
      border-top: 1px solid var(--border);
    }

    .index-head {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-bottom: 16px;
    }

    .index-head h2 {
      margin: 0;
      font-size: 17px;
      font-weight: 600;
      letter-spacing: -0.015em;
    }

    .filter-row {
      display: flex;
      align-items: center;
      gap: 6px;
      overflow-x: auto;
      padding-bottom: 4px;
      margin-bottom: 12px;
      scrollbar-width: none;
    }

    .filter-row::-webkit-scrollbar { display: none; }

    .filter-btn {
      height: 30px;
      padding: 0 10px;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: transparent;
      color: var(--text-muted);
      font-size: 12px;
      font-weight: 500;
      white-space: nowrap;
      flex-shrink: 0;
      transition: all 0.12s;
    }

    .filter-btn:hover {
      color: var(--text);
      border-color: var(--border-strong);
    }

    .filter-btn.active {
      background: var(--text);
      border-color: var(--text);
      color: var(--bg);
    }

    .endpoint-list {
      border: 1px solid var(--border);
      border-radius: var(--radius);
      overflow: hidden;
      background: var(--bg);
    }

    .ep-row {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 12px 14px;
      border-bottom: 1px solid var(--border);
      transition: background-color 0.12s;
    }

    .ep-row:last-child { border-bottom: none; }
    .ep-row:hover { background: var(--bg-elevated); }
    .ep-row.hidden { display: none; }

    .ep-row-main {
      display: flex;
      align-items: baseline;
      gap: 10px;
      min-width: 0;
      flex-wrap: wrap;
    }

    .ep-row-path {
      font-family: var(--font-mono);
      font-size: 13.5px;
      font-weight: 600;
      color: var(--white);
      word-break: break-word;
    }

    .ep-row-desc {
      font-size: 13px;
      color: var(--text-muted);
      line-height: 1.45;
    }

    .ep-row-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .empty-row {
      display: none;
      padding: 28px 16px;
      text-align: center;
      color: var(--text-dim);
      font-size: 13px;
    }

    /* Footer */
    .doc-footer {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 8px;
      font-size: 12.5px;
      color: var(--text-dim);
    }

    .doc-footer a:hover { color: var(--text-muted); }

    /* Command Palette */
    .cmd-backdrop {
      position: fixed;
      inset: 0;
      z-index: 120;
      background: rgba(0, 0, 0, 0.72);
      backdrop-filter: blur(4px);
      display: none;
      align-items: flex-start;
      justify-content: center;
      padding: 72px 16px 16px;
    }

    .cmd-backdrop.open { display: flex; }

    .cmd-dialog {
      width: 100%;
      max-width: 520px;
      background: var(--bg-elevated);
      border: 1px solid var(--border-strong);
      border-radius: 10px;
      overflow: hidden;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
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
      color: var(--text);
      font-size: 16px;
      min-width: 0;
    }

    .cmd-list {
      max-height: 320px;
      overflow-y: auto;
      padding: 6px;
    }

    .cmd-item {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 10px;
      border-radius: 6px;
      text-align: left;
    }

    .cmd-item:hover,
    .cmd-item.selected { background: rgba(255, 255, 255, 0.06); }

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
      color: var(--white);
    }

    .cmd-item-desc {
      font-size: 12px;
      color: var(--text-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* Toast */
    .toast {
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%) translateY(12px);
      background: var(--white);
      color: #09090b;
      padding: 7px 14px;
      border-radius: 6px;
      font-size: 12.5px;
      font-weight: 600;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.16s, transform 0.16s;
      z-index: 150;
      max-width: calc(100vw - 32px);
    }

    .toast.show {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }

    /* Responsive Breakpoints */
    @media (min-width: 640px) {
      .kbd { display: inline-flex; }

      .base-row {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }

      .playground-bar {
        flex-direction: row;
        align-items: center;
      }

      .url-input { flex: 1; font-size: 13px; }

      .index-head {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }

      .ep-row {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
      }

      .doc-footer {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }
    }

    @media (min-width: 960px) {
      .sidebar {
        position: sticky;
        top: 0;
        height: 100vh;
        transform: translateX(0);
        flex-shrink: 0;
      }

      .sidebar-backdrop,
      .sidebar-close,
      .menu-btn,
      .topbar-brand-mobile {
        display: none !important;
      }

      .topbar-breadcrumb,
      .status-dot-wrap {
        display: flex;
      }

      .content {
        padding: 36px 32px 64px;
      }
    }
  </style>
</head>
<body>

  <div id="sidebarBackdrop" class="sidebar-backdrop" onclick="closeSidebar()"></div>

  <div class="shell">
    <aside id="sidebar" class="sidebar" aria-label="Endpoint menüsü">
      <div class="sidebar-head">
        <a href="#" class="brand">
          <img src="logo.jpg" alt="${API_TITLE}" class="brand-logo" />
          <span class="brand-name">${API_TITLE}</span>
        </a>
        <button class="sidebar-close" onclick="closeSidebar()" aria-label="Menüyü kapat">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>

      <div class="sidebar-search">
        <input type="search" id="sidebarFilter" class="sidebar-input" placeholder="Menüde filtrele..." oninput="filterSidebar()" />
      </div>

      <nav class="sidebar-nav" id="sidebarNav">
        ${categories
          .map(
            (cat) => `
        <div class="nav-group" data-group="${escapeHtml(cat)}">
          <div class="nav-group-title">${escapeHtml(cat)}</div>
          ${ENDPOINTS.filter((ep) => ep.kategori === cat)
            .map(
              (ep) => `
          <button class="nav-item ${ep.path === defaultEp.path ? 'active' : ''}" data-path="${escapeHtml(ep.path)}" onclick="selectEndpoint('${escapeHtml(ep.path)}', true)">
            <span class="nav-item-path">${escapeHtml(ep.path)}</span>
            <span class="nav-item-type">${ep.type === 'image' ? 'PNG' : 'JSON'}</span>
          </button>`
            )
            .join('')}
        </div>`
          )
          .join('')}
      </nav>
    </aside>

    <div class="main-col">
      <header class="topbar">
        <div class="topbar-left">
          <button class="menu-btn" onclick="openSidebar()" aria-label="Menüyü aç">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>
          </button>
          <span class="topbar-brand-mobile">${API_TITLE}</span>
          <div class="topbar-breadcrumb">
            <span>API Referansı</span>
            <span>/</span>
            <strong id="crumbPath">${escapeHtml(defaultEp.path)}</strong>
          </div>
        </div>

        <div class="topbar-right">
          <span class="status-dot-wrap"><span class="status-dot"></span>Çevrimiçi</span>
          <button class="btn-ghost" onclick="openCmd()">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <span>Ara</span>
            <span class="kbd">⌘K</span>
          </button>
          <a href="${DISCORD_URL}" target="_blank" rel="noopener" class="btn-ghost">Discord</a>
        </div>
      </header>

      <main class="content">
        <section class="doc-intro">
          <h1>${API_TITLE}</h1>
          <p>Discord botları ve web uygulamaları için ${ENDPOINTS.length} adet ücretsiz, CORS açık Türkçe JSON ve PNG görsel servisi.</p>

          <div class="base-row">
            <div class="base-url-val">${BASE_URL}</div>
            <button class="btn-ghost" onclick="copyText('${BASE_URL}', 'Base URL kopyalandı', this)">Base URL Kopyala</button>
          </div>
        </section>

        <section id="playgroundSection" class="explorer">
          <div class="explorer-head">
            <div class="explorer-title-row">
              <span id="epMethod" class="method-tag">${escapeHtml(defaultEp.method)}</span>
              <h2 id="epPath" class="explorer-path">${escapeHtml(defaultEp.path)}</h2>
              <span id="epTypeBadge" class="type-tag">${defaultEp.type === 'image' ? 'PNG' : 'JSON'}</span>
            </div>
            <p id="epDesc" class="explorer-desc">${escapeHtml(defaultEp.description)}</p>
          </div>

          <div class="params-box">
            <div class="params-header">Sorgu Parametreleri</div>
            <div id="epParams" class="params-body">${escapeHtml(defaultEp.params || 'Gerekli parametre yok')}</div>
          </div>

          <div class="playground">
            <div class="playground-bar">
              <input type="url" id="customUrlInput" class="url-input" value="${escapeHtml(defaultEp.example)}" aria-label="İstek URL" onkeydown="if(event.key==='Enter') sendLiveRequest()" />
              <button class="btn-run" onclick="sendLiveRequest()">Çalıştır</button>
            </div>

            <div class="playground-tabs-bar">
              <div class="pg-tabs">
                <button class="pg-tab active" id="pg-tab-response" onclick="switchPgTab('response')">Yanıt</button>
                <button class="pg-tab" id="pg-tab-discord" onclick="switchPgTab('discord')">Discord.js</button>
                <button class="pg-tab" id="pg-tab-python" onclick="switchPgTab('python')">Python</button>
                <button class="pg-tab" id="pg-tab-curl" onclick="switchPgTab('curl')">cURL</button>
              </div>
              <div class="pg-meta">
                <span id="statusBadge" class="status-pill">Hazır</span>
                <button class="btn-ghost" style="height:26px;padding:0 8px;font-size:11.5px;" onclick="copyActiveTab(this)">Kopyala</button>
              </div>
            </div>

            <div class="pg-body">
              <div id="pg-panel-response" class="pg-panel active">
                <div id="imagePreviewContainer" class="image-box">
                  <div id="imageRenderArea"></div>
                </div>
                <pre id="testOutput" class="code-pre">Yanıtı görmek için "Çalıştır" butonuna tıklayın veya aşağıdan başka bir endpoint seçin.</pre>
              </div>

              <div id="pg-panel-discord" class="pg-panel">
                <pre id="codeDiscord" class="code-pre"></pre>
              </div>

              <div id="pg-panel-python" class="pg-panel">
                <pre id="codePython" class="code-pre"></pre>
              </div>

              <div id="pg-panel-curl" class="pg-panel">
                <pre id="codeCurl" class="code-pre"></pre>
              </div>
            </div>
          </div>
        </section>

        <section id="katalog" class="index-section">
          <div class="index-head">
            <h2>Tüm Endpointler (${ENDPOINTS.length})</h2>
            <input type="search" id="indexSearch" class="sidebar-input" style="max-width:280px;" placeholder="Listede ara..." oninput="filterIndex()" />
          </div>

          <div class="filter-row" id="categoryTabs">
            <button class="filter-btn active" onclick="setIndexCategory('hepsi', this)">Tümü</button>
            ${categories
              .map(
                (cat) => `
            <button class="filter-btn" onclick="setIndexCategory('${escapeHtml(cat)}', this)">${escapeHtml(cat)}</button>`
              )
              .join('')}
          </div>

          <div class="endpoint-list" id="endpointList">
            ${ENDPOINTS.map(
              (ep) => `
            <div class="ep-row" data-kategori="${escapeHtml(ep.kategori)}" data-search="${escapeHtml((ep.path + ' ' + ep.description + ' ' + (ep.params || '')).toLowerCase())}">
              <div style="min-width:0;flex:1;">
                <div class="ep-row-main">
                  <span class="method-tag">${escapeHtml(ep.method)}</span>
                  <span class="ep-row-path">${escapeHtml(ep.path)}</span>
                  <span class="type-tag">${ep.type === 'image' ? 'PNG' : 'JSON'}</span>
                </div>
                <div class="ep-row-desc">${escapeHtml(ep.description)}</div>
              </div>
              <div class="ep-row-actions">
                <button class="btn-ghost" onclick="copyText('${escapeHtml(ep.example)}', 'URL kopyalandı', this)">Kopyala</button>
                <button class="btn-ghost" style="color:var(--white);" onclick="selectEndpoint('${escapeHtml(ep.path)}', true)">Test Et →</button>
              </div>
            </div>`
            ).join('')}
            <div id="emptyState" class="empty-row">Arama kriterine uygun endpoint bulunamadı.</div>
          </div>
        </section>

        <footer class="doc-footer">
          <span>${API_TITLE} &middot; ${BASE_URL}</span>
          <span><a href="${DISCORD_URL}" target="_blank" rel="noopener">Discord Topluluğu</a></span>
        </footer>
      </main>
    </div>
  </div>

  <div id="cmdBackdrop" class="cmd-backdrop" onclick="if(event.target===this) closeCmd()">
    <div class="cmd-dialog" role="dialog" aria-modal="true" aria-label="Hızlı endpoint arama">
      <div class="cmd-input-row">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="color:var(--text-dim);flex-shrink:0;"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" id="cmdInput" class="cmd-input" placeholder="Endpoint ara..." oninput="renderCmdList()" onkeydown="handleCmdKey(event)" />
        <button class="btn-ghost" style="height:26px;padding:0 8px;font-size:11px;" onclick="closeCmd()">ESC</button>
      </div>
      <div id="cmdList" class="cmd-list"></div>
    </div>
  </div>

  <div id="toast" class="toast" role="status" aria-live="polite"></div>

  <script>
    const LIVE_BASE = '${BASE_URL}';
    const ALL_ENDPOINTS = ${endpointsMetaJson};
    let currentEndpoint = ALL_ENDPOINTS.find((e) => e.path === '${escapeHtml(defaultEp.path)}') || ALL_ENDPOINTS[0];
    let activePgTab = 'response';
    let indexCategory = 'hepsi';
    let rawOutputText = '';
    let toastTimer = null;
    let cmdIndex = 0;
    let cmdFiltered = ALL_ENDPOINTS;

    function openSidebar() {
      document.getElementById('sidebar').classList.add('open');
      document.getElementById('sidebarBackdrop').classList.add('open');
    }

    function closeSidebar() {
      document.getElementById('sidebar').classList.remove('open');
      document.getElementById('sidebarBackdrop').classList.remove('open');
    }

    function filterSidebar() {
      const q = document.getElementById('sidebarFilter').value.toLowerCase().trim();
      document.querySelectorAll('#sidebarNav .nav-group').forEach((group) => {
        let anyVisible = false;
        group.querySelectorAll('.nav-item').forEach((item) => {
          const path = (item.getAttribute('data-path') || '').toLowerCase();
          const show = !q || path.includes(q);
          item.classList.toggle('hidden', !show);
          if (show) anyVisible = true;
        });
        group.style.display = anyVisible ? 'block' : 'none';
      });
    }

    function selectEndpoint(path, shouldRun) {
      const ep = ALL_ENDPOINTS.find((e) => e.path === path);
      if (!ep) return;
      currentEndpoint = ep;

      document.getElementById('epMethod').textContent = ep.method;
      document.getElementById('epPath').textContent = ep.path;
      document.getElementById('crumbPath').textContent = ep.path;
      document.getElementById('epTypeBadge').textContent = ep.type === 'image' ? 'PNG' : 'JSON';
      document.getElementById('epDesc').textContent = ep.description;
      document.getElementById('epParams').textContent = ep.params || 'Gerekli parametre yok';
      document.getElementById('customUrlInput').value = ep.example;

      document.querySelectorAll('#sidebarNav .nav-item').forEach((el) => {
        el.classList.toggle('active', el.getAttribute('data-path') === ep.path);
      });

      updateCodeSnippets();
      closeSidebar();

      if (shouldRun) {
        switchPgTab('response');
        document.getElementById('playgroundSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
        sendLiveRequest(ep.type);
      }
    }

    function updateCodeSnippets() {
      const url = document.getElementById('customUrlInput').value.trim() || currentEndpoint.example;
      const isImg = currentEndpoint.type === 'image';

      const discordCode = isImg
        ? "import { AttachmentBuilder } from 'discord.js';\\n\\nconst res = await fetch('" + url + "');\\nconst buffer = Buffer.from(await res.arrayBuffer());\\nconst file = new AttachmentBuilder(buffer, { name: 'gorsel.png' });\\n\\nawait interaction.reply({ files: [file] });"
        : "const res = await fetch('" + url + "');\\nconst data = await res.json();\\nconsole.log(data);";

      const pythonCode = isImg
        ? 'import requests\\n\\nres = requests.get("' + url + '", timeout=5)\\nwith open("cikti.png", "wb") as f:\\n    f.write(res.content)'
        : 'import requests\\n\\ndata = requests.get("' + url + '", timeout=5).json()\\nprint(data)';

      const curlCode = isImg
        ? 'curl -s "' + url + '" -o cikti.png'
        : 'curl -s "' + url + '"';

      document.getElementById('codeDiscord').textContent = discordCode;
      document.getElementById('codePython').textContent = pythonCode;
      document.getElementById('codeCurl').textContent = curlCode;
    }

    function switchPgTab(tab) {
      activePgTab = tab;
      document.querySelectorAll('.pg-tab').forEach((b) => b.classList.remove('active'));
      document.getElementById('pg-tab-' + tab).classList.add('active');
      document.querySelectorAll('.pg-panel').forEach((p) => p.classList.remove('active'));
      document.getElementById('pg-panel-' + tab).classList.add('active');
    }

    function resolveFetchUrl(rawUrl) {
      if (rawUrl.startsWith(LIVE_BASE) && window.location.hostname !== 'pcord.xyz') {
        return rawUrl.replace(LIVE_BASE, '') || '/';
      }
      return rawUrl;
    }

    function highlightJson(jsonStr) {
      const escaped = jsonStr.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return escaped.replace(
        /("(\\\\u[a-zA-Z0-9]{4}|\\\\[^u]|[^\\\\"])*"(\\s*:)?|\\b(true|false|null)\\b|-?\\d+(?:\\.\\d*)?(?:[eE][+\\-]?\\d+)?)/g,
        (match) => {
          let cls = 'json-num';
          if (/^"/.test(match)) cls = /:$/.test(match) ? 'json-key' : 'json-str';
          else if (/true|false/.test(match)) cls = 'json-bool';
          else if (/null/.test(match)) cls = 'json-null';
          return '<span class="' + cls + '">' + match + '</span>';
        }
      );
    }

    async function sendLiveRequest(forcedType) {
      const rawUrl = document.getElementById('customUrlInput').value.trim();
      if (!rawUrl) return;

      updateCodeSnippets();
      switchPgTab('response');

      const fetchUrl = resolveFetchUrl(rawUrl);
      const statusBadge = document.getElementById('statusBadge');
      const testOutput = document.getElementById('testOutput');
      const imageContainer = document.getElementById('imagePreviewContainer');
      const imageRender = document.getElementById('imageRenderArea');

      statusBadge.textContent = 'Yükleniyor...';
      statusBadge.className = 'status-pill loading';
      testOutput.textContent = 'İstek gönderiliyor...';
      rawOutputText = '';
      imageContainer.classList.remove('visible');
      imageRender.innerHTML = '';

      const startTime = performance.now();

      try {
        const res = await fetch(fetchUrl);
        const duration = Math.round(performance.now() - startTime);
        const contentType = res.headers.get('content-type') || '';

        statusBadge.textContent = 'HTTP ' + res.status + ' · ' + duration + ' ms';
        statusBadge.className = res.ok ? 'status-pill ok' : 'status-pill err';

        if (contentType.includes('image') || contentType.includes('svg') || (forcedType === 'image' && res.ok)) {
          if (contentType.includes('svg')) {
            const svgText = await res.text();
            rawOutputText = svgText;
            testOutput.textContent = svgText;
            imageRender.innerHTML = svgText;
          } else {
            const blob = await res.blob();
            const blobUrl = URL.createObjectURL(blob);
            rawOutputText = '[PNG Görsel · ' + blob.size + ' bayt · ' + (contentType || 'image/png') + ']';
            testOutput.textContent = rawOutputText;
            imageRender.innerHTML = '<img src="' + blobUrl + '" alt="PNG Önizleme" />';
          }
          imageContainer.classList.add('visible');
        } else {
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
        statusBadge.className = 'status-pill err';
        rawOutputText = 'Hata: ' + err.message;
        testOutput.textContent = rawOutputText;
      }
    }

    function setIndexCategory(cat, btn) {
      indexCategory = cat;
      document.querySelectorAll('#categoryTabs .filter-btn').forEach((b) => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      filterIndex();
    }

    function filterIndex() {
      const q = document.getElementById('indexSearch').value.toLowerCase().trim();
      let count = 0;
      document.querySelectorAll('#endpointList .ep-row').forEach((row) => {
        const cat = row.getAttribute('data-kategori');
        const haystack = row.getAttribute('data-search') || '';
        const show = (indexCategory === 'hepsi' || cat === indexCategory) && (!q || haystack.includes(q));
        row.classList.toggle('hidden', !show);
        if (show) count++;
      });
      document.getElementById('emptyState').style.display = count === 0 ? 'block' : 'none';
    }

    function showToast(msg) {
      const toast = document.getElementById('toast');
      toast.textContent = msg;
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
    }

    function copyText(text, msg, btnEl) {
      navigator.clipboard.writeText(text).then(() => {
        showToast(msg || 'Kopyalandı');
        if (btnEl) {
          const orig = btnEl.textContent;
          btnEl.textContent = 'Kopyalandı';
          btnEl.classList.add('copied');
          setTimeout(() => {
            btnEl.textContent = orig;
            btnEl.classList.remove('copied');
          }, 1400);
        }
      }).catch(() => showToast('Kopyalanamadı'));
    }

    function copyActiveTab(btnEl) {
      if (activePgTab === 'response') {
        copyText(rawOutputText || document.getElementById('testOutput').textContent, 'Yanıt kopyalandı', btnEl);
      } else if (activePgTab === 'discord') {
        copyText(document.getElementById('codeDiscord').textContent, 'Kod kopyalandı', btnEl);
      } else if (activePgTab === 'python') {
        copyText(document.getElementById('codePython').textContent, 'Kod kopyalandı', btnEl);
      } else {
        copyText(document.getElementById('codeCurl').textContent, 'Kod kopyalandı', btnEl);
      }
    }

    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openCmd();
      } else if (e.key === 'Escape') {
        closeCmd();
        closeSidebar();
      }
    });

    function openCmd() {
      document.getElementById('cmdBackdrop').classList.add('open');
      const input = document.getElementById('cmdInput');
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
        list.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-dim);font-size:13px;">Sonuç bulunamadı.</div>';
        return;
      }
      list.innerHTML = cmdFiltered.slice(0, 12).map((ep, idx) => \`
        <button class="cmd-item \${idx === cmdIndex ? 'selected' : ''}" onclick="pickCmd(\${idx})">
          <div class="cmd-item-left">
            <span class="cmd-item-path">\${ep.path}</span>
            <span class="cmd-item-desc">\${ep.description}</span>
          </div>
          <span class="type-tag">\${ep.type === 'image' ? 'PNG' : 'JSON'}</span>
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
        pickCmd(cmdIndex);
      }
    }

    function pickCmd(idx) {
      const ep = cmdFiltered[idx];
      if (!ep) return;
      closeCmd();
      selectEndpoint(ep.path, true);
    }

    updateCodeSnippets();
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
