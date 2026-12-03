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
  res.status(200).send(`<!DOCTYPE html>
<html lang="tr" class="scroll-smooth">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${API_TITLE} | 36+ Yeni Nesil Türkçe REST & Görsel API Platformu</title>
  <link rel="icon" type="image/jpeg" href="logo.jpg" />
  <link rel="apple-touch-icon" href="logo.jpg" />
  <meta property="og:title" content="${API_TITLE} | Türkçe REST & Görsel API Platformu" />
  <meta property="og:description" content="Discord Botları ve Web Uygulamaları için 36+ Yüksek Performanslı Türkçe REST ve Doğrudan PNG Görsel API" />
  <meta property="og:image" content="${BASE_URL}/banner.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="${BASE_URL}/banner.png" />
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css" />
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: {
            sans: ['"Plus Jakarta Sans"', 'sans-serif'],
            mono: ['"JetBrains Mono"', 'monospace'],
          },
          colors: {
            brand: {
              50: '#eef2ff',
              400: '#818cf8',
              500: '#6366f1',
              600: '#4f46e5',
              700: '#4338ca',
            },
            discord: '#5865F2',
          }
        }
      }
    }
  </script>
  <style>
    html, body {
      max-width: 100vw;
      overflow-x: hidden;
      background-color: #07090e;
      color: #f1f5f9;
      -webkit-tap-highlight-color: transparent;
    }
    .glass { background: rgba(15, 18, 30, 0.75); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); border: 1px solid rgba(255, 255, 255, 0.08); }
    .glass-card { background: rgba(18, 22, 36, 0.65); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.06); }
    .glass-card:hover { border-color: rgba(99, 102, 241, 0.4); transform: translateY(-2px); }
    .glow-purple { box-shadow: 0 0 40px -10px rgba(99, 102, 241, 0.3); }
    .glow-cyan { box-shadow: 0 0 40px -10px rgba(56, 189, 248, 0.3); }
    .custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: rgba(0,0,0,0.2); }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.18); border-radius: 999px; }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.35); }
    .no-scrollbar::-webkit-scrollbar { display: none; }
    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
    button, a { touch-action: manipulation; }
  </style>
</head>
<body class="min-h-screen flex flex-col selection:bg-brand-500 selection:text-white pb-20 md:pb-0">

  <!-- Arka Plan Efektleri -->
  <div class="fixed inset-0 overflow-hidden pointer-events-none -z-10">
    <div class="absolute -top-40 -left-40 w-72 sm:w-96 h-72 sm:h-96 bg-brand-600/20 rounded-full blur-[100px] sm:blur-[128px]"></div>
    <div class="absolute top-1/3 -right-40 w-72 sm:w-96 h-72 sm:h-96 bg-sky-600/15 rounded-full blur-[110px] sm:blur-[140px]"></div>
    <div class="absolute -bottom-40 left-1/3 w-72 sm:w-96 h-72 sm:h-96 bg-emerald-600/15 rounded-full blur-[100px] sm:blur-[130px]"></div>
  </div>

  <!-- Üst Menü (Navbar) -->
  <header class="sticky top-0 z-50 glass border-b border-white/5">
    <div class="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-4">
      <a href="#" class="flex items-center gap-2.5 sm:gap-3.5 group shrink-0">
        <div class="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-400 p-[1.5px] shadow-lg shadow-brand-500/25 group-hover:shadow-brand-500/50 transition duration-300">
          <img src="logo.jpg" alt="ALESTA Logo" class="w-full h-full object-cover rounded-xl sm:rounded-2xl group-hover:scale-105 transition duration-300" />
        </div>
        <div>
          <div class="flex items-center gap-1.5 sm:gap-2">
            <span class="text-base sm:text-xl font-extrabold tracking-tight text-white">${API_TITLE}</span>
            <span class="px-1.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold bg-brand-500/15 text-brand-400 border border-brand-500/30">v2.6 PNG</span>
          </div>
          <p class="text-[10px] sm:text-xs text-zinc-400 font-mono hidden sm:block">${BASE_URL}</p>
        </div>
      </a>

      <!-- Masaüstü Linkler -->
      <nav class="hidden md:flex items-center gap-1 font-medium text-sm text-zinc-300">
        <a href="#katalog" class="px-3 py-2 rounded-xl hover:text-white hover:bg-white/5 transition">API Kataloğu</a>
        <a href="#detayli-kullanim" class="px-3 py-2 rounded-xl text-brand-400 bg-brand-500/10 border border-brand-500/20 font-bold hover:bg-brand-500/20 transition flex items-center gap-1.5">
          <i class="fa-solid fa-book-bookmark text-xs"></i>
          <span>Detaylı API Kullanımı</span>
        </a>
        <a href="#test-alani" class="px-3 py-2 rounded-xl hover:text-white hover:bg-white/5 transition">Canlı Konsol</a>
        <a href="#rehber" class="px-3 py-2 rounded-xl hover:text-white hover:bg-white/5 transition">Kodlar</a>
        <a href="#hakkimizda" class="px-3 py-2 rounded-xl hover:text-white hover:bg-white/5 transition">Hakkımızda</a>
      </nav>

      <!-- Sağ Aksiyonlar -->
      <div class="flex items-center gap-2 sm:gap-3">
        <div class="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
          <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>36 API (Saf PNG Aktif)</span>
        </div>
        <a href="${DISCORD_URL}" target="_blank" class="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl bg-discord hover:bg-[#4752c4] text-white text-xs sm:text-sm font-semibold shadow-lg shadow-discord/30 active:scale-95 transition shrink-0">
          <i class="fa-brands fa-discord text-sm sm:text-base"></i>
          <span class="hidden xs:inline sm:inline">Discord</span>
        </a>
        <!-- Mobil Hamburger Butonu -->
        <button id="mobileMenuBtn" onclick="toggleMobileMenu()" aria-label="Menüyü Aç/Kapat" class="md:hidden w-10 h-10 rounded-xl glass border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white active:scale-95 transition cursor-pointer">
          <i class="fa-solid fa-bars text-base" id="mobileMenuIcon"></i>
        </button>
      </div>
    </div>

    <!-- Mobil Açılır Menü (Drawer) -->
    <div id="mobileMenuDropdown" class="hidden md:hidden border-t border-white/10 bg-[#090d18]/95 backdrop-blur-2xl px-4 py-4 space-y-2 transition-all duration-300 animate-fadeIn">
      <div class="flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 text-xs text-zinc-400 mb-2 font-mono">
        <span class="truncate">${BASE_URL}</span>
        <span class="text-emerald-400 flex items-center gap-1 font-bold shrink-0 ml-2"><i class="fa-solid fa-circle text-[8px] animate-pulse"></i> 36 PNG Online</span>
      </div>
      <a href="#katalog" onclick="toggleMobileMenu()" class="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold text-zinc-200 hover:bg-white/5 active:bg-brand-600/20 transition">
        <i class="fa-solid fa-layer-group text-brand-400 w-5"></i>
        <span>API Kataloğu (36 Servis)</span>
      </a>
      <a href="#detayli-kullanim" onclick="toggleMobileMenu()" class="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-bold text-brand-300 bg-brand-500/10 border border-brand-500/25 active:bg-brand-600/30 transition">
        <i class="fa-solid fa-book-bookmark text-brand-400 w-5"></i>
        <span>Detaylı API Kullanımı (Adım Adım Bot)</span>
      </a>
      <a href="#test-alani" onclick="toggleMobileMenu()" class="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold text-zinc-200 hover:bg-white/5 active:bg-brand-600/20 transition">
        <i class="fa-solid fa-terminal text-emerald-400 w-5"></i>
        <span>İnteraktif Canlı Konsol</span>
      </a>
      <a href="#rehber" onclick="toggleMobileMenu()" class="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold text-zinc-200 hover:bg-white/5 active:bg-brand-600/20 transition">
        <i class="fa-solid fa-code text-indigo-400 w-5"></i>
        <span>Hızlı Kod Örnekleri</span>
      </a>
      <a href="#hakkimizda" onclick="toggleMobileMenu()" class="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold text-zinc-200 hover:bg-white/5 active:bg-brand-600/20 transition">
        <i class="fa-solid fa-users text-sky-400 w-5"></i>
        <span>Hakkımızda & Topluluk</span>
      </a>
      <div class="pt-2 border-t border-white/5">
        <a href="${DISCORD_URL}" target="_blank" class="w-full py-3 rounded-xl bg-discord text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-discord/30 active:scale-95 transition">
          <i class="fa-brands fa-discord text-base"></i>
          <span>Discord Sunucumuza Katıl</span>
        </a>
      </div>
    </div>
  </header>

  <!-- Hero Bölümü -->
  <section class="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-12 sm:pb-16 text-center space-y-5 sm:space-y-7">
    <div class="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-300 text-[11px] sm:text-xs font-semibold">
      <i class="fa-solid fa-sparkles text-brand-400"></i>
      <span>36+ Yüksek Hızlı Türkçe REST & Doğrudan PNG Görsel API</span>
    </div>

    <!-- Tanıtım Banner Vitrini -->
    <div class="max-w-4xl mx-auto px-1 sm:px-2">
      <div class="relative rounded-2xl sm:rounded-3xl p-1 bg-gradient-to-r from-brand-500/40 via-sky-500/30 to-purple-600/40 shadow-xl sm:shadow-2xl shadow-brand-500/20 group overflow-hidden">
        <div class="absolute inset-0 bg-gradient-to-r from-brand-500/20 via-sky-500/20 to-purple-500/20 blur-xl sm:blur-2xl opacity-75 group-hover:opacity-100 transition duration-700 pointer-events-none"></div>
        <div class="relative rounded-[14px] sm:rounded-[22px] overflow-hidden bg-[#0a0d18] border border-white/10 shadow-inner">
          <img src="banner.png" alt="ALESTA API Tanıtım Bannerı" class="w-full h-auto object-cover transform group-hover:scale-[1.01] transition duration-500 select-none block" />
        </div>
      </div>
    </div>

    <!-- Resmi v2.6 Güncelleme Afişi İndirme Çubuğu -->
    <div class="max-w-4xl mx-auto px-1 sm:px-2">
      <div class="glass p-3 sm:p-4 rounded-2xl border border-brand-500/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-pink-500/15 text-pink-400 flex items-center justify-center shrink-0">
            <i class="fa-solid fa-bullhorn text-base"></i>
          </div>
          <div>
            <h4 class="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
              <span>v2.6 Resmi Güncelleme & Tanıtım Afişi</span>
              <span class="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">1200x675 HD PNG</span>
            </h4>
            <p class="text-[11px] text-zinc-400">Sunucunuzda yenilikleri duyurabileceğiniz hazır Discord tanıtım görseli.</p>
          </div>
        </div>
        <div class="flex items-center gap-2 w-full sm:w-auto">
          <a href="guncelleme-duyuru.png" target="_blank" class="flex-1 sm:flex-none px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition">
            <i class="fa-regular fa-eye"></i>
            <span>Görüntüle</span>
          </a>
          <a href="guncelleme-duyuru.png" download="alesta-v2.6-guncelleme.png" class="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-pink-600 hover:from-brand-500 hover:to-pink-500 text-white text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-pink-500/25 active:scale-95">
            <i class="fa-solid fa-download"></i>
            <span>Afişi İndir</span>
          </a>
        </div>
      </div>
    </div>

    <h1 class="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight text-white max-w-4xl mx-auto leading-tight pt-1">
      Discord Botları ve Web İçin <br/>
      <span class="bg-gradient-to-r from-brand-400 via-indigo-300 to-sky-400 bg-clip-text text-transparent">
        Doğrudan PNG Görsel & JSON Altyapısı
      </span>
    </h1>

    <p class="text-xs sm:text-base text-zinc-400 max-w-2xl mx-auto leading-relaxed px-2">
      Görsel apilerde SVG görüntülenme sorunları tamamen çözüldü! Artık tüm karşılama, level, spotify ve banner kartları Discord uyumlu <strong>saf PNG</strong> formatında dönmektedir.
    </p>

    <!-- Base URL Kopyalama Çubuğu -->
    <div class="max-w-2xl mx-auto p-1.5 sm:p-2 glass rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-2 shadow-2xl">
      <div class="flex items-center gap-2 sm:gap-3 px-3 py-2 text-xs sm:text-sm font-mono text-zinc-300 truncate w-full sm:w-auto text-left">
        <span class="text-zinc-500 select-none">Base URL:</span>
        <span class="text-indigo-300 font-semibold truncate break-all">${BASE_URL}</span>
      </div>
      <button onclick="navigator.clipboard.writeText('${BASE_URL}'); alert('Base URL panoya kopyalandı!');" class="w-full sm:w-auto px-5 py-3 sm:py-2.5 rounded-xl bg-white text-zinc-900 hover:bg-zinc-200 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shrink-0 active:scale-95">
        <i class="fa-regular fa-copy"></i>
        <span>Adresi Kopyala</span>
      </button>
    </div>

    <!-- İstatistik Kartları -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4 max-w-4xl mx-auto pt-4 sm:pt-6 text-left">
      <div class="glass p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border-white/5 space-y-1">
        <div class="text-zinc-400 text-[11px] sm:text-xs font-medium">Toplam Endpoint</div>
        <div class="text-xl sm:text-3xl font-extrabold text-white">36 Aktif API</div>
        <div class="text-[10px] sm:text-[11px] text-emerald-400 flex items-center gap-1"><i class="fa-solid fa-check"></i> Hepsi Çevrimiçi</div>
      </div>
      <div class="glass p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border-white/5 space-y-1">
        <div class="text-zinc-400 text-[11px] sm:text-xs font-medium">Görsel Formatı</div>
        <div class="text-xl sm:text-3xl font-extrabold text-white">Doğrudan PNG</div>
        <div class="text-[10px] sm:text-[11px] text-pink-400">Discord %100 Uyumlu</div>
      </div>
      <div class="glass p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border-white/5 space-y-1">
        <div class="text-zinc-400 text-[11px] sm:text-xs font-medium">Görsel Çember</div>
        <div class="text-xl sm:text-3xl font-extrabold text-white">%100 Tam Uyum</div>
        <div class="text-[10px] sm:text-[11px] text-sky-400">Sıfır Taşma / Kusursuz</div>
      </div>
      <div class="glass p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border-white/5 space-y-1">
        <div class="text-zinc-400 text-[11px] sm:text-xs font-medium">CORS & Hız</div>
        <div class="text-xl sm:text-3xl font-extrabold text-white">&lt; 25 ms</div>
        <div class="text-[10px] sm:text-[11px] text-brand-400">Her Ortamdan Açık</div>
      </div>
    </div>
  </section>

  <!-- ======================================================== -->
  <!-- ÖZEL BÖLÜM: DETAYLI API KULLANIMI (ADIM ADIM BOT REHBERİ) -->
  <!-- ======================================================== -->
  <section id="detayli-kullanim" class="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
    <div class="text-center space-y-3 max-w-3xl mx-auto">
      <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-500/15 text-brand-300 text-xs font-bold border border-brand-500/30">
        <i class="fa-solid fa-graduation-cap text-brand-400"></i>
        <span>Kapsamlı Entegrasyon Rehberi</span>
      </div>
      <h2 class="text-2xl sm:text-4xl font-black text-white tracking-tight">
        Detaylı API Kullanımı & Adım Adım Bot Entegrasyonu
      </h2>
      <p class="text-xs sm:text-base text-zinc-400 leading-relaxed">
        ALESTA SYSTEM API'lerini kendi Discord botunuza (<strong>discord.js v14</strong>) nasıl entegre edeceğinizi, hem JSON verilerini hem de doğrudan PNG kartlarını nasıl göndereceğinizi 5 temel adımda öğrenin.
      </p>
    </div>

    <!-- 5 Adımlı Entegrasyon Kartları Akışı -->
    <div class="space-y-6">

      <!-- Adım 1 -->
      <div class="glass rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-white/10 space-y-4 hover:border-brand-500/30 transition">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div class="flex items-center gap-3">
            <span class="w-9 h-9 rounded-xl bg-brand-600 text-white font-extrabold flex items-center justify-center text-sm shadow-lg shadow-brand-600/30">1</span>
            <div>
              <h3 class="text-base sm:text-lg font-bold text-white">Temel Bağlantı & Yerleşik Native Fetch Kullanımı</h3>
              <p class="text-xs text-zinc-400">Node.js 18+ ile ek kütüphaneye ihtiyaç duymadan doğrudan istek atma.</p>
            </div>
          </div>
          <span class="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-white/5 text-zinc-300 self-start sm:self-auto">Kurulum Gerektirmez</span>
        </div>
        <p class="text-xs sm:text-sm text-zinc-300 leading-relaxed">
          Tüm endpointlerimiz <code>https://pcord.xyz/apialestatr/&lt;endpoint&gt;</code> yapısında çalışır. Node.js 18 ve üzerinde global <code>fetch</code> fonksiyonu yerleşik olarak bulunur. Parametrelerde Türkçe karakter veya boşluk varsa mutlaka <code>encodeURIComponent()</code> ile sarmalayın.
        </p>
        <pre class="rounded-xl border border-zinc-800 bg-black/90 p-4 text-xs font-mono text-zinc-300 overflow-x-auto custom-scrollbar"><code>const BASE_URL = "https://pcord.xyz/apialestatr";

// Örnek basit JSON isteği
async function veriCek(endpoint, params = {}) {
  const query = new URLSearchParams(params).toString();
  const url = query ? \`\${BASE_URL}\${endpoint}?\${query}\` : \`\${BASE_URL}\${endpoint}\`;
  
  const response = await fetch(url);
  if (!response.ok) throw new Error(\`HTTP Hatası: \${response.status}\`);
  return await response.json();
}</code></pre>
      </div>

      <!-- Adım 2 -->
      <div class="glass rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-white/10 space-y-4 hover:border-indigo-500/30 transition">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div class="flex items-center gap-3">
            <span class="w-9 h-9 rounded-xl bg-indigo-600 text-white font-extrabold flex items-center justify-center text-sm shadow-lg shadow-indigo-600/30">2</span>
            <div>
              <h3 class="text-base sm:text-lg font-bold text-white">JSON API'lerini Discord Embed Haline Getirme (Slash Komutu)</h3>
              <p class="text-xs text-zinc-400">Deprem, Namaz, Hava Durumu, Espri ve Bilgi servislerini zengin mesaja dönüştürme.</p>
            </div>
          </div>
          <span class="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 self-start sm:self-auto">EmbedBuilder</span>
        </div>
        <p class="text-xs sm:text-sm text-zinc-300 leading-relaxed">
          Örneğin bir <code>/deprem</code> veya <code>/hava</code> slash komutunda veriyi çektikten sonra <code>new EmbedBuilder()</code> nesnesi ile Discord kullanıcılarına şık bir mesaj sunabilirsiniz:
        </p>
        <pre class="rounded-xl border border-zinc-800 bg-black/90 p-4 text-xs font-mono text-emerald-400 overflow-x-auto custom-scrollbar"><code>import { EmbedBuilder } from 'discord.js';

export async function execute(interaction) {
  await interaction.deferReply();

  try {
    const res = await fetch('https://pcord.xyz/apialestatr/deprem?limit=1');
    const data = await res.json();

    if (!data.ok || !data.depremler?.length) {
      return interaction.editReply('❌ Deprem verisi alınamadı.');
    }

    const son = data.depremler[0];
    const embed = new EmbedBuilder()
      .setColor('#ef4444')
      .setTitle('🚨 Son Deprem Bildirimi (Kandilli & AFAD)')
      .addFields(
        { name: '📍 Konum / Bölge', value: son.yer, inline: false },
        { name: '💥 Büyüklük', value: \`**\${son.buyukluk} ML**\`, inline: true },
        { name: '📉 Derinlik', value: \`\${son.derinlik_km} km\`, inline: true },
        { name: '🕒 Tarih & Saat', value: son.tarih, inline: true }
      )
      .setFooter({ text: 'ALESTA SYSTEM API', iconURL: 'https://pcord.xyz/apialestatr/logo.jpg' })
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
  } catch (error) {
    await interaction.editReply('⚠️ API bağlantısı sırasında bir sorun oluştu.');
  }
}</code></pre>
      </div>

      <!-- Adım 3 -->
      <div class="glass rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-white/10 space-y-4 hover:border-pink-500/30 transition">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div class="flex items-center gap-3">
            <span class="w-9 h-9 rounded-xl bg-pink-600 text-white font-extrabold flex items-center justify-center text-sm shadow-lg shadow-pink-600/30">3</span>
            <div>
              <h3 class="text-base sm:text-lg font-bold text-white">Doğrudan PNG Kartlarını Gönderme (AttachmentBuilder & Embed)</h3>
              <p class="text-xs text-zinc-400">SVG görüntülenme sorunu yok! Doğrudan saf PNG dosyası olarak Discord Embed içine yerleştirme.</p>
            </div>
          </div>
          <span class="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-pink-500/10 text-pink-300 border border-pink-500/30 self-start sm:self-auto">Saf PNG Dosyası</span>
        </div>
        <p class="text-xs sm:text-sm text-zinc-300 leading-relaxed">
          Görsel API'lerimiz (<code>/karsilama</code>, <code>/level</code>, <code>/spotify</code>, <code>/banner-kart</code>) artık varsayılan olarak doğrudan <strong>PNG Buffer</strong> döndürür. Bu sayede Discord botunuzda hem dosya eki olarak atabilir hem de doğrudan <code>embed.setImage('attachment://level.png')</code> içine gömebilirsiniz:
        </p>
        <pre class="rounded-xl border border-zinc-800 bg-black/90 p-4 text-xs font-mono text-zinc-300 overflow-x-auto custom-scrollbar"><code>import { AttachmentBuilder, EmbedBuilder } from 'discord.js';

// Level kartı komut örneği (Doğrudan PNG)
export async function rankKomutu(interaction) {
  await interaction.deferReply();

  const user = interaction.user;
  const avatarUrl = user.displayAvatarURL({ extension: 'png', size: 256 });
  
  const apiUrl = \`https://pcord.xyz/apialestatr/level?isim=\${encodeURIComponent(user.username)}&level=18&xp=3420&max_xp=4500&rank=3&avatar=\${encodeURIComponent(avatarUrl)}\`;

  const response = await fetch(apiUrl);
  const buffer = Buffer.from(await response.arrayBuffer());
  const attachment = new AttachmentBuilder(buffer, { name: 'level.png' });

  const embed = new EmbedBuilder()
    .setColor('#6366f1')
    .setTitle(\`🏆 \${user.username} Seviye Kartı\`)
    .setImage('attachment://level.png');

  await interaction.editReply({
    embeds: [embed],
    files: [attachment]
  });
}</code></pre>
      </div>

      <!-- Adım 4 -->
      <div class="glass rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-white/10 space-y-4 hover:border-emerald-500/30 transition">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div class="flex items-center gap-3">
            <span class="w-9 h-9 rounded-xl bg-emerald-600 text-white font-extrabold flex items-center justify-center text-sm shadow-lg shadow-emerald-600/30">4</span>
            <div>
              <h3 class="text-base sm:text-lg font-bold text-white">Canlı Sunucu Giriş-Çıkış Sistemi (guildMemberAdd Event)</h3>
              <p class="text-xs text-zinc-400">Yeni üye katıldığında profil resmini tam çembere oturtarak PNG karşılama mesajı atma.</p>
            </div>
          </div>
          <span class="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 self-start sm:self-auto">Otomasyon</span>
        </div>
        <p class="text-xs sm:text-sm text-zinc-300 leading-relaxed">
          Kullanıcının profil resmi çemberi API tarafında otomatik merkezlenir ve arka plan koruması ile çembere kusursuz oturur. Tek yapmanız gereken üye nesnesinden avatar URL'sini parametre olarak iletmektir:
        </p>
        <pre class="rounded-xl border border-zinc-800 bg-black/90 p-4 text-xs font-mono text-zinc-300 overflow-x-auto custom-scrollbar"><code>import { AttachmentBuilder } from 'discord.js';

client.on('guildMemberAdd', async (member) => {
  const kanal = member.guild.systemChannel || member.guild.channels.cache.find(c => c.name === 'hos-geldiniz');
  if (!kanal) return;

  try {
    const avatar = member.user.displayAvatarURL({ extension: 'png', size: 256 });
    const apiUrl = \`https://pcord.xyz/apialestatr/karsilama?isim=\${encodeURIComponent(member.user.username)}&sunucu=\${encodeURIComponent(member.guild.name)}&tip=giris&uye_sayisi=\${member.guild.memberCount}.%20Üye&avatar=\${encodeURIComponent(avatar)}\`;

    const res = await fetch(apiUrl);
    const buffer = Buffer.from(await res.arrayBuffer());
    const attachment = new AttachmentBuilder(buffer, { name: 'karsilama.png' });

    await kanal.send({
      content: \`👋 Hoş geldin \${member}! Sunucumuz seninle birlikte **\${member.guild.memberCount}** kişi oldu!\`,
      files: [attachment]
    });
  } catch (err) {
    console.error('Karşılama kartı gönderilemedi:', err);
  }
});</code></pre>
      </div>

      <!-- Adım 5 -->
      <div class="glass rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-white/10 space-y-4 hover:border-amber-500/30 transition">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div class="flex items-center gap-3">
            <span class="w-9 h-9 rounded-xl bg-amber-600 text-white font-extrabold flex items-center justify-center text-sm shadow-lg shadow-amber-600/30">5</span>
            <div>
              <h3 class="text-base sm:text-lg font-bold text-white">Hata Yönetimi & Zaman Aşımı (AbortSignal.timeout) Güvenliği</h3>
              <p class="text-xs text-zinc-400">Ağ gecikmelerinde botun askıda kalmasını veya çökmesini engelleyin.</p>
            </div>
          </div>
          <span class="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-300 border border-amber-500/30 self-start sm:self-auto">Best Practice</span>
        </div>
        <p class="text-xs sm:text-sm text-zinc-300 leading-relaxed">
          Büyük Discord botlarında dış isteklerin 3-5 saniye içinde yanıt vermemesi durumunda botun tıkanmaması için <code>signal: AbortSignal.timeout(5000)</code> kullanılması önerilir:
        </p>
        <pre class="rounded-xl border border-zinc-800 bg-black/90 p-4 text-xs font-mono text-amber-300 overflow-x-auto custom-scrollbar"><code>async function guvenliFetch(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(\`Durum: \${response.status}\`);
    return response;
  } catch (err) {
    if (err.name === 'TimeoutError') {
      console.warn('API isteği zaman aşımına uğradı!');
    }
    return null;
  }
}</code></pre>
      </div>

    </div>
  </section>

  <!-- Kategori & Arama Bölümü (API Kataloğu) -->
  <section id="katalog" class="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-5 sm:space-y-6">
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 border-b border-white/10 pb-4 sm:pb-6">
      <div>
        <h2 class="text-xl sm:text-3xl font-extrabold text-white">API Servis Kataloğu (36 Servis)</h2>
        <p class="text-xs sm:text-sm text-zinc-400 mt-1">İhtiyacınız olan servisi filtreleyin, canlı test edin veya Discord botunuza ekleyin.</p>
      </div>

      <!-- Arama Kutusu -->
      <div class="relative w-full md:w-80">
        <i class="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 text-xs"></i>
        <input type="text" id="searchInput" placeholder="API ara (karsilama, level, spotify, deprem)..." onkeyup="filterEndpoints()" class="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl pl-9 pr-4 py-2.5 sm:py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-brand-500 transition" />
      </div>
    </div>

    <!-- Kategori Butonları -->
    <div class="flex items-center gap-2 overflow-x-auto no-scrollbar py-1" id="categoryTabs">
      <button onclick="setCategory('hepsi')" class="cat-btn active px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold bg-brand-600 text-white transition shrink-0 cursor-pointer whitespace-nowrap">
        Tümü (36)
      </button>
      <button onclick="setCategory('Discord & Görsel')" class="cat-btn px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800 transition shrink-0 cursor-pointer whitespace-nowrap">
        🎨 Discord & Görsel (5 - Saf PNG)
      </button>
      <button onclick="setCategory('Bilgi & Kültür')" class="cat-btn px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800 transition shrink-0 cursor-pointer whitespace-nowrap">
        📚 Bilgi & Kültür (11)
      </button>
      <button onclick="setCategory('Finans & Ekonomi')" class="cat-btn px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800 transition shrink-0 cursor-pointer whitespace-nowrap">
        📈 Finans & Kripto (2)
      </button>
      <button onclick="setCategory('Araçlar & Yardımcılar')" class="cat-btn px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800 transition shrink-0 cursor-pointer whitespace-nowrap">
        🛠️ Araçlar & Yardımcılar (10)
      </button>
      <button onclick="setCategory('Eğlence & Sosyal')" class="cat-btn px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800 transition shrink-0 cursor-pointer whitespace-nowrap">
        🎭 Eğlence & Yaşam (8)
      </button>
    </div>

    <!-- Endpoint Kartları Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4" id="endpointGrid">
      ${ENDPOINTS.map((ep) => `
        <div class="endpoint-card relative glass-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between transition-all duration-200" data-kategori="${ep.kategori}" data-path="${ep.path}" data-desc="${ep.description.toLowerCase()}">
          ${ep.yeni ? `
            <div class="absolute -top-2.5 -right-2 z-10 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/40 flex items-center gap-1 border border-emerald-200 select-none tracking-wider">
              <i class="fa-solid fa-sparkles text-[8px]"></i> YENİ
            </div>
          ` : ''}
          <div class="space-y-3">
            <div class="flex items-center justify-between gap-2">
              <span class="px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                ${ep.method}
              </span>
              <span class="text-[9px] sm:text-[10px] font-medium px-2 py-0.5 rounded-md bg-white/5 text-zinc-400 border border-white/5 truncate max-w-[140px]">
                ${ep.kategori}
              </span>
            </div>

            <div>
              <div class="text-sm sm:text-base font-bold font-mono text-white flex items-center gap-1.5 flex-wrap">
                <span class="break-all">${ep.path}</span>
                ${ep.type === 'image' ? '<span class="text-[9px] text-pink-300 bg-pink-500/20 border border-pink-500/30 px-1.5 py-0.5 rounded font-sans font-bold">Saf PNG</span>' : ''}
              </div>
              <p class="text-xs text-zinc-400 mt-1 leading-relaxed">${ep.description}</p>
            </div>

            <div class="p-2 sm:p-2.5 rounded-xl bg-black/40 border border-white/5 text-[10px] sm:text-[11px] font-mono text-zinc-400 space-y-1">
              <div class="text-[9px] sm:text-[10px] uppercase font-bold text-zinc-500">Parametreler:</div>
              <div class="text-zinc-300 break-words">${ep.params || 'Gerekli parametre yok'}</div>
            </div>
          </div>

          <div class="pt-3 sm:pt-4 flex items-center gap-2 border-t border-white/5 mt-3 sm:mt-4">
            <button onclick="quickTest('${ep.example}', '${ep.type}')" class="flex-1 py-2.5 sm:py-2 px-3 rounded-xl bg-brand-600 hover:bg-brand-500 active:bg-brand-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-98">
              <i class="fa-solid fa-play text-[10px]"></i>
              <span>Canlı Test Et</span>
            </button>
            <button onclick="copyToClipboard('${ep.example}')" title="Örnek URL'yi Kopyala" class="py-2.5 sm:py-2 px-3.5 rounded-xl bg-white/5 hover:bg-white/10 active:bg-white/15 text-zinc-300 text-xs font-semibold flex items-center justify-center cursor-pointer transition active:scale-95 shrink-0">
              <i class="fa-regular fa-clone"></i>
            </button>
          </div>
        </div>
      `).join('')}
    </div>
  </section>

  <!-- Canlı Yanıt & Konsol Önizleme Bölümü -->
  <section id="test-alani" class="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-4">
    <div class="glass rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-4 sm:space-y-6 border border-white/10 shadow-2xl">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4 sm:pb-5">
        <div>
          <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[11px] sm:text-xs font-bold border border-emerald-500/30">
            <i class="fa-solid fa-terminal text-[10px]"></i>
            <span>İnteraktif Test Konsolu</span>
          </div>
          <h3 class="text-lg sm:text-2xl font-extrabold text-white mt-1">Canlı API İsteği & Görsel / JSON Yanıtı</h3>
        </div>
        <div id="statusBadge" class="text-[11px] sm:text-xs font-mono px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 self-start sm:self-auto">
          Hazır (İstek Bekleniyor)
        </div>
      </div>

      <!-- URL Giriş Çubuğu -->
      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div class="relative w-full">
          <input type="text" id="customUrlInput" value="${BASE_URL}/karsilama?isim=AlestaBot&sunucu=Alesta&tip=giris&uye_sayisi=100.%20Üye" class="w-full bg-black/60 border border-zinc-800 rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-mono text-zinc-200 focus:outline-none focus:border-brand-500 transition" />
        </div>
        <button onclick="sendLiveRequest()" class="w-full sm:w-auto px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-zinc-950 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition shrink-0 active:scale-98">
          <i class="fa-solid fa-bolt"></i>
          <span>İstek Gönder</span>
        </button>
      </div>

      <!-- Çıktı Görünümü (PNG / JSON) -->
      <div class="space-y-2">
        <div class="flex items-center justify-between text-[11px] sm:text-xs font-mono text-zinc-400">
          <span>Yanıt (<span id="outputType">Henüz test edilmedi</span>):</span>
          <button onclick="copyOutput()" class="text-brand-400 hover:underline cursor-pointer flex items-center gap-1 active:scale-95">
            <i class="fa-regular fa-copy"></i> Kopyala
          </button>
        </div>

        <!-- Görsel Önizleme Alanı (PNG / SVG) -->
        <div id="imagePreviewContainer" class="hidden p-3 sm:p-6 rounded-xl sm:rounded-2xl bg-black/70 border border-zinc-800 flex flex-col items-center justify-center min-h-[180px] sm:min-h-[220px]">
          <div class="text-[10px] sm:text-xs text-zinc-400 mb-2 sm:mb-3 font-mono flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>Canlı Görsel Önizlemesi (Doğrudan PNG):</span>
          </div>
          <div id="imageRenderArea" class="max-w-full overflow-x-auto flex items-center justify-center rounded-xl shadow-2xl p-2 bg-[#090b14]/50 border border-white/5"></div>
        </div>

        <!-- JSON Önizleme Alanı -->
        <pre id="testOutput" class="rounded-xl sm:rounded-2xl border border-zinc-800 bg-black/90 p-3 sm:p-5 text-[11px] sm:text-xs font-mono text-emerald-400 overflow-x-auto min-h-[140px] sm:min-h-[160px] max-h-[360px] sm:max-h-[480px] custom-scrollbar leading-relaxed">Bir endpointin yanındaki "Canlı Test Et" butonuna tıklayın veya yukarıdan URL girip "İstek Gönder" butonuna basın...</pre>
      </div>
    </div>
  </section>

  <!-- Hızlı Kod Parçacıkları (Rehber) -->
  <section id="rehber" class="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-4 sm:space-y-6">
    <div class="text-center space-y-2 max-w-3xl mx-auto">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/10 text-brand-300 text-[11px] sm:text-xs font-bold border border-brand-500/20">
        <i class="fa-solid fa-code"></i>
        <span>Hızlı Kod Örnekleri</span>
      </div>
      <h2 class="text-2xl sm:text-3xl font-extrabold text-white">Çoklu Dil ve Araç Desteği</h2>
      <p class="text-xs sm:text-sm text-zinc-400 px-2">Discord.js v14, Python, JavaScript ve cURL için hazır şablonlar.</p>
    </div>

    <div class="glass rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-4 border border-white/10 shadow-2xl">
      <div class="flex items-center gap-2 border-b border-white/10 pb-3 sm:pb-4 overflow-x-auto no-scrollbar">
        <button onclick="switchCodeTab('discord-js')" id="tab-discord-js" class="code-tab active px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold bg-discord text-white transition cursor-pointer shrink-0 whitespace-nowrap">
          <i class="fa-brands fa-discord mr-1.5"></i> Discord.js v14
        </button>
        <button onclick="switchCodeTab('python')" id="tab-python" class="code-tab px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold bg-zinc-900 text-zinc-400 hover:text-white transition cursor-pointer shrink-0 whitespace-nowrap">
          <i class="fa-brands fa-python mr-1.5"></i> Python
        </button>
        <button onclick="switchCodeTab('javascript')" id="tab-javascript" class="code-tab px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold bg-zinc-900 text-zinc-400 hover:text-white transition cursor-pointer shrink-0 whitespace-nowrap">
          <i class="fa-brands fa-js mr-1.5"></i> JavaScript
        </button>
        <button onclick="switchCodeTab('curl')" id="tab-curl" class="code-tab px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold bg-zinc-900 text-zinc-400 hover:text-white transition cursor-pointer shrink-0 whitespace-nowrap">
          <i class="fa-solid fa-terminal mr-1.5"></i> cURL
        </button>
      </div>

      <!-- Discord.js v14 -->
      <div id="code-discord-js" class="code-block space-y-3">
        <p class="text-xs text-zinc-400">Doğrudan PNG olarak gelen Karşılama kartını gönderme:</p>
        <pre class="rounded-2xl border border-zinc-800 bg-black/90 p-5 text-xs font-mono text-zinc-200 overflow-x-auto leading-relaxed custom-scrollbar"><code>import { AttachmentBuilder } from 'discord.js';

const res = await fetch('${BASE_URL}/karsilama?isim=Ahmet&sunucu=Alesta&tip=giris');
const buffer = Buffer.from(await res.arrayBuffer());
const file = new AttachmentBuilder(buffer, { name: 'karsilama.png' });

await interaction.reply({
  content: '🎉 Hoş geldin!',
  files: [file]
});</code></pre>
      </div>

      <!-- Python -->
      <div id="code-python" class="code-block hidden space-y-3">
        <p class="text-xs text-zinc-400">Python ile PNG kartını diske kaydetme veya Discord webhook'a atma:</p>
        <pre class="rounded-2xl border border-zinc-800 bg-black/90 p-5 text-xs font-mono text-zinc-200 overflow-x-auto leading-relaxed custom-scrollbar"><code>import requests

BASE_URL = "${BASE_URL}"

# Karşılama Kartını doğrudan PNG olarak indir
res = requests.get(f"{BASE_URL}/karsilama?isim=Ahmet&sunucu=Alesta")
with open("karsilama.png", "wb") as f:
    f.write(res.content)
print("PNG Kartı başarıyla indirildi!")</code></pre>
      </div>

      <!-- JavaScript -->
      <div id="code-javascript" class="code-block hidden space-y-3">
        <p class="text-xs text-zinc-400">Modern Node.js (18+) veya tarayıcı içi <code>fetch</code> kullanımı:</p>
        <pre class="rounded-2xl border border-zinc-800 bg-black/90 p-5 text-xs font-mono text-zinc-200 overflow-x-auto leading-relaxed custom-scrollbar"><code>// Hava Durumu Verisi Çekme
async function getirHava(sehir) {
  const res = await fetch(\`${BASE_URL}/hava?sehir=\${sehir}\`);
  const data = await res.json();
  console.log(\`\${data.sehir}: \${data.sicaklik}\${data.birim} (\${data.durum} \${data.ikon})\`);
}

getirHava('istanbul');</code></pre>
      </div>

      <!-- cURL -->
      <div id="code-curl" class="code-block hidden space-y-3">
        <p class="text-xs text-zinc-400">Terminalden doğrudan PNG görselini indirme:</p>
        <pre class="rounded-2xl border border-zinc-800 bg-black/90 p-5 text-xs font-mono text-zinc-200 overflow-x-auto leading-relaxed custom-scrollbar"><code># Karşılama Kartını PNG olarak kaydet
curl -s "${BASE_URL}/karsilama?isim=Ali" -o karsilama.png

# Spotify Kartını PNG olarak kaydet
curl -s "${BASE_URL}/spotify?sarki=Duman" -o spotify.png</code></pre>
      </div>
    </div>
  </section>

  <!-- Hakkımızda Bölümü & Discord Daveti -->
  <section id="hakkimizda" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
      <div class="space-y-6">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-300 text-xs font-bold border border-indigo-500/20">
          <i class="fa-solid fa-users"></i>
          <span>Biz Kimiz?</span>
        </div>
        <h2 class="text-3xl sm:text-4xl font-black text-white tracking-tight">
          ALESTA SYSTEM <br/>
          <span class="bg-gradient-to-r from-brand-400 to-sky-400 bg-clip-text text-transparent">
            Geliştiriciler İçin Kesintisiz API Çözümleri
          </span>
        </h2>
        <p class="text-zinc-400 text-sm sm:text-base leading-relaxed">
          ALESTA SYSTEM; Discord bot sahipleri, bağımsız yazılımcılar ve web projeleri için ihtiyaç duyulan tüm temel ve dinamik veri servislerini tek bir çatı altında toplayan yüksek performanslı bir Türkçe API platformudur.
        </p>
        <div class="space-y-3">
          <div class="flex items-start gap-3">
            <div class="w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
              <i class="fa-solid fa-check text-xs"></i>
            </div>
            <div>
              <h4 class="text-sm font-bold text-white">36+ Ücretsiz & Kesintisiz Endpoint</h4>
              <p class="text-xs text-zinc-400">Tüm endpointler CORS koruması olmadan dilediğiniz her ortamdan doğrudan tüketilebilir.</p>
            </div>
          </div>
          <div class="flex items-start gap-3">
            <div class="w-6 h-6 rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
              <i class="fa-solid fa-bolt text-xs"></i>
            </div>
            <div>
              <h4 class="text-sm font-bold text-white">Akıllı Bellek İçi Önbellek (Caching)</h4>
              <p class="text-xs text-zinc-400">Kandilli, AFAD, Diyanet ve döviz kurları akıllı önbellek ile 0ms hızında yanıtlanır.</p>
            </div>
          </div>
          <div class="flex items-start gap-3">
            <div class="w-6 h-6 rounded-lg bg-pink-500/15 text-pink-400 flex items-center justify-center shrink-0 mt-0.5">
              <i class="fa-solid fa-wand-magic-sparkles text-xs"></i>
            </div>
            <div>
              <h4 class="text-sm font-bold text-white">Doğrudan PNG Çıktısı (Resvg Motoru)</h4>
              <p class="text-xs text-zinc-400">Profil resmini çembere tam oturtan Karşılama, Level, Spotify ve Banner kartlarını saf PNG olarak üretir.</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Discord Sunucusu Özel Kartı -->
      <div class="relative glass rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-discord/30 glow-purple space-y-4 sm:space-y-6 overflow-hidden">
        <div class="absolute -right-12 -top-12 w-48 h-48 bg-discord/20 rounded-full blur-3xl pointer-events-none"></div>

        <div class="flex items-center gap-3.5 sm:gap-4">
          <div class="w-13 h-13 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-discord/20 p-1 border border-discord/40 shadow-lg shadow-discord/30 flex items-center justify-center shrink-0 overflow-hidden">
            <img src="logo.jpg" alt="Alesta Logo" class="w-full h-full object-cover rounded-lg sm:rounded-xl" />
          </div>
          <div>
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-discord/20 text-indigo-300 border border-discord/40">Resmi Topluluk</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Aktif</span>
            </div>
            <h3 class="text-base sm:text-xl font-extrabold text-white mt-1">ALESTA Discord Sunucusu</h3>
            <p class="text-xs text-zinc-400">Geliştiriciler ve bot sahipleri bir arada!</p>
          </div>
        </div>

        <p class="text-xs sm:text-sm text-zinc-300 leading-relaxed">
          Yeni API özellikleri önermek, botunuzu tanıtırken destek almak, güncellemelerden anında haberdar olmak ve diğer geliştiricilerle yardımlaşmak için Discord sunucumuza hemen katılın!
        </p>

        <div class="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-black/40 border border-white/5 space-y-1.5 sm:space-y-2">
          <div class="flex items-center justify-between text-[11px] sm:text-xs text-zinc-400">
            <span>Davet Bağlantısı:</span>
            <span class="text-emerald-400 flex items-center gap-1 font-semibold"><i class="fa-solid fa-circle text-[8px] animate-pulse"></i> Sınırsız / Aktif</span>
          </div>
          <div class="text-xs font-mono text-indigo-300 font-bold break-all">${DISCORD_URL}</div>
        </div>

        <a href="${DISCORD_URL}" target="_blank" class="w-full py-3.5 sm:py-4 rounded-xl sm:rounded-2xl bg-discord hover:bg-[#4752c4] active:bg-[#3c45a5] text-white font-bold text-xs sm:text-base flex items-center justify-center gap-2.5 shadow-xl shadow-discord/30 transition active:scale-98">
          <i class="fa-brands fa-discord text-lg sm:text-xl"></i>
          <span>Discord Sunucusuna Katıl</span>
        </a>
      </div>
    </div>
  </section>

  <!-- Footer -->
  <footer class="mt-auto border-t border-white/5 bg-black/60 py-8 sm:py-10 pb-24 md:pb-10">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500 text-center sm:text-left">
      <div class="flex items-center gap-2.5">
        <img src="logo.jpg" alt="ALESTA" class="w-6 h-6 rounded-lg object-cover border border-white/10" />
        <span class="font-bold text-zinc-300">${API_TITLE}</span>
        <span>— Tüm Hakları Saklıdır © 2026</span>
      </div>
      <div class="flex items-center justify-center gap-4 flex-wrap">
        <a href="#katalog" class="hover:text-zinc-300 transition py-1">API Kataloğu</a>
        <a href="#detayli-kullanim" class="hover:text-zinc-300 transition py-1">Entegrasyon</a>
        <a href="#hakkimizda" class="hover:text-zinc-300 transition py-1">Hakkımızda</a>
        <a href="${DISCORD_URL}" target="_blank" class="hover:text-discord transition flex items-center gap-1 py-1">
          <i class="fa-brands fa-discord"></i> Discord
        </a>
      </div>
    </div>
  </footer>

  <!-- Sabit Mobil Alt Gezinme Çubuğu -->
  <nav class="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#090d18]/95 backdrop-blur-xl border-t border-white/10 px-2 py-2 flex items-center justify-around text-center shadow-2xl">
    <a href="#katalog" class="flex flex-col items-center gap-1 text-zinc-400 hover:text-brand-400 active:scale-90 transition px-2 py-1">
      <i class="fa-solid fa-layer-group text-sm"></i>
      <span class="text-[10px] font-medium">API'ler</span>
    </a>
    <a href="#detayli-kullanim" class="flex flex-col items-center gap-1 text-zinc-400 hover:text-brand-400 active:scale-90 transition px-2 py-1">
      <i class="fa-solid fa-book-bookmark text-sm"></i>
      <span class="text-[10px] font-medium">Bot Rehberi</span>
    </a>
    <a href="#test-alani" class="flex flex-col items-center gap-1 text-zinc-400 hover:text-emerald-400 active:scale-90 transition px-2 py-1">
      <i class="fa-solid fa-bolt text-sm"></i>
      <span class="text-[10px] font-medium">Canlı Test</span>
    </a>
    <a href="${DISCORD_URL}" target="_blank" class="flex flex-col items-center gap-1 text-zinc-400 hover:text-discord active:scale-90 transition px-2 py-1">
      <i class="fa-brands fa-discord text-sm"></i>
      <span class="text-[10px] font-medium">Discord</span>
    </a>
  </nav>

  <!-- Yüzen Yukarı Çık Butonu -->
  <button id="scrollTopBtn" onclick="window.scrollTo({ top: 0, behavior: 'smooth' })" class="fixed right-4 bottom-20 md:bottom-6 z-40 w-11 h-11 rounded-2xl glass border border-white/10 text-white shadow-xl flex items-center justify-center opacity-0 pointer-events-none transition-all duration-300 active:scale-90 hover:bg-white/10">
    <i class="fa-solid fa-arrow-up text-xs"></i>
  </button>

  <!-- İstemci Tarafı JavaScript -->
  <script>
    const BASE_URL = window.location.origin;

    function toggleMobileMenu() {
      const menu = document.getElementById('mobileMenuDropdown');
      const icon = document.getElementById('mobileMenuIcon');
      if (menu.classList.contains('hidden')) {
        menu.classList.remove('hidden');
        icon.className = 'fa-solid fa-xmark text-lg text-rose-400';
      } else {
        menu.classList.add('hidden');
        icon.className = 'fa-solid fa-bars text-base';
      }
    }

    window.addEventListener('scroll', () => {
      const btn = document.getElementById('scrollTopBtn');
      if (window.scrollY > 300) {
        btn.classList.remove('opacity-0', 'pointer-events-none');
        btn.classList.add('opacity-100');
      } else {
        btn.classList.add('opacity-0', 'pointer-events-none');
        btn.classList.remove('opacity-100');
      }
    });

    function setCategory(cat) {
      document.querySelectorAll('.cat-btn').forEach(btn => {
        btn.classList.remove('bg-brand-600', 'text-white');
        btn.classList.add('bg-zinc-900', 'text-zinc-400');
      });
      event.target.classList.remove('bg-zinc-900', 'text-zinc-400');
      event.target.classList.add('bg-brand-600', 'text-white');

      const cards = document.querySelectorAll('.endpoint-card');
      cards.forEach(card => {
        if (cat === 'hepsi' || card.getAttribute('data-kategori') === cat) {
          card.classList.remove('hidden');
        } else {
          card.classList.add('hidden');
        }
      });
    }

    function filterEndpoints() {
      const query = document.getElementById('searchInput').value.toLowerCase().trim();
      const cards = document.querySelectorAll('.endpoint-card');
      cards.forEach(card => {
        const path = card.getAttribute('data-path').toLowerCase();
        const desc = card.getAttribute('data-desc').toLowerCase();
        if (path.includes(query) || desc.includes(query)) {
          card.classList.remove('hidden');
        } else {
          card.classList.add('hidden');
        }
      });
    }

    function quickTest(exampleUrl, type) {
      document.getElementById('customUrlInput').value = exampleUrl;
      const testArea = document.getElementById('test-alani');
      testArea.scrollIntoView({ behavior: 'smooth' });
      sendLiveRequest(type);
    }

    async function sendLiveRequest(forcedType) {
      const url = document.getElementById('customUrlInput').value.trim();
      const statusBadge = document.getElementById('statusBadge');
      const testOutput = document.getElementById('testOutput');
      const imageContainer = document.getElementById('imagePreviewContainer');
      const imageRender = document.getElementById('imageRenderArea');
      const outputType = document.getElementById('outputType');

      statusBadge.textContent = 'İstek Gönderiliyor...';
      statusBadge.className = 'text-xs font-mono px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 animate-pulse';
      testOutput.textContent = 'Yanıt bekleniyor...';
      imageContainer.classList.add('hidden');

      const startTime = performance.now();

      try {
        const res = await fetch(url);
        const duration = Math.round(performance.now() - startTime);
        const contentType = res.headers.get('content-type') || '';

        statusBadge.textContent = \`HTTP \${res.status} (\${duration} ms)\`;
        statusBadge.className = res.ok 
          ? 'text-xs font-mono px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400' 
          : 'text-xs font-mono px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400';

        if (contentType.includes('image') || contentType.includes('svg') || forcedType === 'image') {
          if (contentType.includes('svg')) {
            outputType.textContent = 'Görsel / SVG Verisi';
            const svgText = await res.text();
            testOutput.textContent = svgText;
            imageRender.innerHTML = svgText;
          } else {
            outputType.textContent = 'Doğrudan PNG Görsel Dosyası';
            const blob = await res.blob();
            const blobUrl = URL.createObjectURL(blob);
            testOutput.textContent = \`[Doğrudan Saf PNG Görseli - Boyut: \${blob.size} Bayt - Content-Type: image/png]\`;
            imageRender.innerHTML = \`<img src="\${blobUrl}" alt="PNG Önizleme" class="max-w-full rounded-xl shadow-2xl block" />\`;
          }
          imageContainer.classList.remove('hidden');
        } else {
          outputType.textContent = 'JSON Verisi';
          const jsonText = await res.text();
          try {
            const parsed = JSON.parse(jsonText);
            testOutput.textContent = JSON.stringify(parsed, null, 2);
          } catch {
            testOutput.textContent = jsonText;
          }
        }
      } catch (err) {
        statusBadge.textContent = 'Bağlantı Hatası';
        statusBadge.className = 'text-xs font-mono px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400';
        testOutput.textContent = 'Hata: ' + err.message;
      }
    }

    function switchCodeTab(tabId) {
      document.querySelectorAll('.code-tab').forEach(b => {
        b.classList.remove('bg-discord', 'text-white', 'bg-brand-600');
        b.classList.add('bg-zinc-900', 'text-zinc-400');
      });
      document.getElementById('tab-' + tabId).classList.remove('bg-zinc-900', 'text-zinc-400');
      document.getElementById('tab-' + tabId).classList.add('bg-brand-600', 'text-white');

      document.querySelectorAll('.code-block').forEach(el => el.classList.add('hidden'));
      document.getElementById('code-' + tabId).classList.remove('hidden');
    }

    function copyToClipboard(text) {
      navigator.clipboard.writeText(text);
      alert('Kopyalandı: ' + text);
    }

    function copyOutput() {
      const text = document.getElementById('testOutput').textContent;
      navigator.clipboard.writeText(text);
      alert('Çıktı panoya kopyalandı!');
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
