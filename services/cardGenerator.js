// ALESTA SYSTEM - Görsel Kart Üretim Servisi (SVG & PNG Uyumlu)

/**
 * Karşılama Kartı (Hoş geldin / Güle güle)
 * Profil resmi çemberi kusursuzlaştırılmıştır: Arka plan dolgusu + clipPath + iç koruyucu halka.
 */
export function generateWelcomeCard({
  isim = 'Kullanıcı',
  sunucu = 'ALESTA Sunucusu',
  tip = 'giris',
  avatar = '',
  uye_sayisi = '150. Üye'
}) {
  const isGiris = tip.toLowerCase() !== 'cikis';
  const baslik = isGiris ? 'HOŞ GELDİN!' : 'GÜLE GÜLE...';
  const altBaslik = isGiris 
    ? `${sunucu} sunucusuna katıldı` 
    : `${sunucu} sunucusundan ayrıldı`;
  const renk1 = isGiris ? '#3b82f6' : '#ef4444';
  const renk2 = isGiris ? '#8b5cf6' : '#f97316';
  const accent = isGiris ? '#10b981' : '#f43f5e';
  const basHarf = (isim || 'K').trim().charAt(0).toUpperCase();

  const hasAvatar = avatar && (avatar.startsWith('http') || avatar.startsWith('data:image'));

  // Kusursuz oturan profil çemberi
  const avatarElement = hasAvatar
    ? `<circle cx="120" cy="160" r="65" fill="#0f111a" />
       <clipPath id="avatarClip">
         <circle cx="120" cy="160" r="65" />
       </clipPath>
       <image href="${avatar}" x="55" y="95" width="130" height="130" clip-path="url(#avatarClip)" preserveAspectRatio="xMidYMid slice" />
       <circle cx="120" cy="160" r="65" fill="none" stroke="${renk2}" stroke-width="2.5" />`
    : `<circle cx="120" cy="160" r="65" fill="url(#avatarBg)" stroke="${renk1}" stroke-width="3" />
       <text x="120" y="180" font-family="'Plus Jakarta Sans', 'Segoe UI', sans-serif" font-size="54" font-weight="800" fill="#ffffff" text-anchor="middle">${basHarf}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="320" viewBox="0 0 800 320">
    <defs>
      <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0a0a0f" />
        <stop offset="50%" stop-color="#121324" />
        <stop offset="100%" stop-color="#090a10" />
      </linearGradient>
      <linearGradient id="cardBorder" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${renk1}" stop-opacity="0.8" />
        <stop offset="50%" stop-color="${renk2}" stop-opacity="0.3" />
        <stop offset="100%" stop-color="${renk1}" stop-opacity="0.1" />
      </linearGradient>
      <linearGradient id="titleGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="100%" stop-color="${renk1}" />
      </linearGradient>
      <linearGradient id="avatarBg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${renk1}" />
        <stop offset="100%" stop-color="${renk2}" />
      </linearGradient>
      <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="12" result="blur" />
        <feComposite in="SourceGraphic" in2="blur" operator="over" />
      </filter>
    </defs>

    <!-- Kart Arka Planı -->
    <rect width="800" height="320" rx="28" fill="url(#bgGrad)" />
    <rect width="796" height="316" x="2" y="2" rx="26" fill="none" stroke="url(#cardBorder)" stroke-width="2" />

    <!-- Parlama Efektleri -->
    <circle cx="700" cy="60" r="120" fill="${renk2}" opacity="0.12" filter="url(#glow)" />
    <circle cx="100" cy="250" r="100" fill="${renk1}" opacity="0.1" filter="url(#glow)" />

    <!-- Avatar Çerçevesi & Glow -->
    <circle cx="120" cy="160" r="72" fill="none" stroke="${renk1}" stroke-width="2" stroke-dasharray="6,4" opacity="0.6" />
    <circle cx="120" cy="160" r="67" fill="none" stroke="${renk2}" stroke-width="3" />
    
    <!-- Avatar İçeriği -->
    ${avatarElement}

    <!-- Metin Alanları -->
    <!-- Başlık -->
    <text x="230" y="110" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="34" font-weight="900" fill="url(#titleGrad)" letter-spacing="1.5">
      ${baslik}
    </text>

    <!-- Kullanıcı Adı -->
    <text x="230" y="160" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="28" font-weight="800" fill="#ffffff">
      ${isim}
    </text>

    <!-- Alt Başlık / Sunucu -->
    <text x="230" y="195" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="16" font-weight="500" fill="#94a3b8">
      ${altBaslik}
    </text>

    <!-- Rozet: Üye Sayısı -->
    <g transform="translate(230, 222)">
      <rect width="160" height="36" rx="10" fill="#1e293b" stroke="${accent}" stroke-width="1.2" opacity="0.9" />
      <circle cx="20" cy="18" r="5" fill="${accent}" />
      <text x="35" y="23" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="13" font-weight="700" fill="#e2e8f0">
        ${uye_sayisi}
      </text>
    </g>

    <!-- Sağ Alt Logo / Marka -->
    <text x="760" y="295" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="11" font-weight="700" fill="#64748b" text-anchor="end" letter-spacing="1">
      ⚡ ALESTA SYSTEM API
    </text>
  </svg>`;
}

/**
 * Seviye & Rank Kartı (XP Progress)
 * Profil resmi çemberi kusursuzlaştırılmıştır.
 */
export function generateLevelCard({
  isim = 'Oyuncu',
  level = 15,
  xp = 2450,
  max_xp = 3000,
  rank = 3,
  avatar = '',
  renk = '#6366f1'
}) {
  const parsedXp = parseInt(xp, 10) || 0;
  const parsedMax = parseInt(max_xp, 10) || 1000;
  const parsedLevel = parseInt(level, 10) || 1;
  const parsedRank = parseInt(rank, 10) || 1;
  const yuzde = Math.min(100, Math.max(0, Math.round((parsedXp / parsedMax) * 100)));
  const barWidth = Math.round((530 * yuzde) / 100);
  const basHarf = (isim || 'O').trim().charAt(0).toUpperCase();

  const hasAvatar = avatar && (avatar.startsWith('http') || avatar.startsWith('data:image'));

  // Kusursuz oturan avatar
  const avatarElement = hasAvatar
    ? `<circle cx="105" cy="125" r="55" fill="#0a0c16" />
       <clipPath id="rankAvatarClip">
         <circle cx="105" cy="125" r="55" />
       </clipPath>
       <image href="${avatar}" x="50" y="70" width="110" height="110" clip-path="url(#rankAvatarClip)" preserveAspectRatio="xMidYMid slice" />
       <circle cx="105" cy="125" r="55" fill="none" stroke="${renk}" stroke-width="2.5" />`
    : `<circle cx="105" cy="125" r="55" fill="url(#rankAvatarBg)" stroke="${renk}" stroke-width="3" />
       <text x="105" y="143" font-family="'Plus Jakarta Sans', 'Segoe UI', sans-serif" font-size="46" font-weight="800" fill="#ffffff" text-anchor="middle">${basHarf}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="250" viewBox="0 0 800 250">
    <defs>
      <linearGradient id="rankBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0a0c16" />
        <stop offset="100%" stop-color="#14172b" />
      </linearGradient>
      <linearGradient id="rankBarGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${renk}" />
        <stop offset="100%" stop-color="#ec4899" />
      </linearGradient>
      <linearGradient id="rankAvatarBg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${renk}" />
        <stop offset="100%" stop-color="#a855f7" />
      </linearGradient>
      <filter id="rankGlow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="8" result="blur" />
        <feComposite in="SourceGraphic" in2="blur" operator="over" />
      </filter>
    </defs>

    <!-- Kart Gövdesi -->
    <rect width="800" height="250" rx="24" fill="url(#rankBgGrad)" />
    <rect width="796" height="246" x="2" y="2" rx="22" fill="none" stroke="${renk}" stroke-opacity="0.3" stroke-width="2" />

    <!-- Avatar Dış Çerçeveler -->
    <circle cx="105" cy="125" r="62" fill="none" stroke="${renk}" stroke-width="2" stroke-dasharray="4,4" opacity="0.5" />
    <circle cx="105" cy="125" r="58" fill="none" stroke="${renk}" stroke-width="3" />
    ${avatarElement}

    <!-- İsim & Rozetler -->
    <text x="200" y="80" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="28" font-weight="800" fill="#ffffff">
      ${isim}
    </text>

    <!-- Rank & Level Rozetleri (Sağ Taraf) -->
    <g transform="translate(560, 50)">
      <text x="0" y="28" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="13" font-weight="700" fill="#94a3b8">RANK</text>
      <text x="45" y="28" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="26" font-weight="900" fill="#38bdf8">#${parsedRank}</text>

      <text x="110" y="28" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="13" font-weight="700" fill="#94a3b8">LEVEL</text>
      <text x="160" y="28" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="26" font-weight="900" fill="${renk}">${parsedLevel}</text>
    </g>

    <!-- XP İlerleme Çubuğu Alanı -->
    <g transform="translate(200, 140)">
      <!-- Arka Plan Barı -->
      <rect width="550" height="22" rx="11" fill="#1e293b" />
      <!-- Dolu Bar -->
      <rect width="${Math.max(barWidth, 12)}" height="22" rx="11" fill="url(#rankBarGrad)" filter="url(#rankGlow)" />
      
      <!-- XP Değerleri -->
      <text x="540" y="-10" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="13" font-weight="700" fill="#94a3b8" text-anchor="end">
        <tspan fill="#f1f5f9">${parsedXp.toLocaleString('tr-TR')}</tspan> / ${parsedMax.toLocaleString('tr-TR')} XP <tspan fill="#38bdf8">(%${yuzde})</tspan>
      </text>
    </g>

    <!-- Alt Bilgi -->
    <text x="200" y="200" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="12" font-weight="600" fill="#64748b">
      ALESTA SYSTEM • Otomatik Seviye Sistemi
    </text>
  </svg>`;
}

/**
 * Spotify Şimdi Çalıyor Kartı (SVG)
 */
export function generateSpotifyCard({
  sarki = 'Beni Kendinden Kurtar',
  sanatci = 'Duman',
  album = 'Seni Kendime Sakladım',
  sure = '03:45',
  gecen = '01:32',
  yuzde = 41,
  kapak = '',
  durum = 'caliyor'
}) {
  const parsedYuzde = Math.min(100, Math.max(0, parseInt(yuzde, 10) || 40));
  const barWidth = Math.round((520 * parsedYuzde) / 100);
  const isPlaying = durum.toLowerCase() === 'caliyor';

  const hasKapak = kapak && (kapak.startsWith('http') || kapak.startsWith('data:image'));

  const kapakElement = hasKapak
    ? `<clipPath id="albumClip">
         <rect x="35" y="35" width="140" height="140" rx="16" />
       </clipPath>
       <image href="${kapak}" x="35" y="35" width="140" height="140" clip-path="url(#albumClip)" preserveAspectRatio="xMidYMid slice" />
       <rect x="35" y="35" width="140" height="140" rx="16" fill="none" stroke="#1db954" stroke-opacity="0.4" stroke-width="2" />`
    : `<rect x="35" y="35" width="140" height="140" rx="16" fill="#181818" stroke="#1db954" stroke-width="2" />
       <circle cx="105" cy="105" r="40" fill="#121212" />
       <circle cx="105" cy="105" r="14" fill="#1db954" />
       <path d="M98 90 Q105 84 112 90 M94 100 Q105 92 116 100 M91 110 Q105 100 119 110" fill="none" stroke="#121212" stroke-width="2.5" stroke-linecap="round" />`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="210" viewBox="0 0 800 210">
    <defs>
      <linearGradient id="spotifyBg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0c0e14" />
        <stop offset="100%" stop-color="#141824" />
      </linearGradient>
      <linearGradient id="spotifyBar" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#1db954" />
        <stop offset="100%" stop-color="#1ed760" />
      </linearGradient>
      <filter id="spotGlow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="6" result="blur" />
        <feComposite in="SourceGraphic" in2="blur" operator="over" />
      </filter>
    </defs>

    <!-- Kart Gövdesi -->
    <rect width="800" height="210" rx="22" fill="url(#spotifyBg)" />
    <rect width="796" height="206" x="2" y="2" rx="20" fill="none" stroke="#1db954" stroke-opacity="0.35" stroke-width="1.8" />

    <!-- Albüm Kapağı -->
    ${kapakElement}

    <!-- Spotify Rozeti & Durum -->
    <g transform="translate(205, 38)">
      <rect width="118" height="24" rx="12" fill="#1db954" fill-opacity="0.15" stroke="#1db954" stroke-opacity="0.5" stroke-width="1" />
      <circle cx="14" cy="12" r="7" fill="#1db954" />
      <path d="M10 10 Q14 8 18 10 M11 12 Q14 10 17 12 M12 14 Q14 12 16 14" fill="none" stroke="#000" stroke-width="1.2" stroke-linecap="round" />
      <text x="27" y="16" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="11" font-weight="800" fill="#1ed760" letter-spacing="0.5">
        ${isPlaying ? 'ÇALIYOR' : 'DURAKLADI'}
      </text>
    </g>

    <!-- Sağ Üst Logo -->
    <text x="765" y="55" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="12" font-weight="700" fill="#64748b" text-anchor="end">
      ALESTA SPOTIFY
    </text>

    <!-- Şarkı Adı -->
    <text x="205" y="94" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="24" font-weight="800" fill="#ffffff">
      ${sarki.length > 32 ? sarki.substring(0, 32) + '...' : sarki}
    </text>

    <!-- Sanatçı & Albüm -->
    <text x="205" y="120" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="15" font-weight="600" fill="#94a3b8">
      ${sanatci} • <tspan fill="#64748b">${album}</tspan>
    </text>

    <!-- İlerleme Çubuğu -->
    <g transform="translate(205, 148)">
      <rect width="520" height="8" rx="4" fill="#2d3748" />
      <rect width="${Math.max(barWidth, 8)}" height="8" rx="4" fill="url(#spotifyBar)" filter="url(#spotGlow)" />
      <circle cx="${Math.max(barWidth, 8)}" cy="4" r="6" fill="#ffffff" filter="url(#spotGlow)" />
      
      <text x="0" y="24" font-family="'JetBrains Mono', 'Segoe UI', monospace" font-size="12" font-weight="600" fill="#94a3b8">${gecen}</text>
      <text x="520" y="24" font-family="'JetBrains Mono', 'Segoe UI', monospace" font-size="12" font-weight="600" fill="#94a3b8" text-anchor="end">${sure}</text>
    </g>
  </svg>`;
}

/**
 * Banner & Duyuru Kartı (SVG)
 */
export function generateBannerCard({
  baslik = 'DUYURU & BİLGİLENDİRME',
  altBaslik = 'Sunucumuzda yeni etkinlikler ve roller aktif edildi!',
  etiket = 'ÖNEMLİ',
  tema = 'indigo',
  ikon = '⚡'
}) {
  const temalar = {
    indigo: { c1: '#6366f1', c2: '#a855f7' },
    emerald: { c1: '#10b981', c2: '#06b6d4' },
    rose: { c1: '#f43f5e', c2: '#fb923c' },
    amber: { c1: '#f59e0b', c2: '#ef4444' }
  };
  const renk = temalar[tema] || temalar.indigo;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="230" viewBox="0 0 800 230">
    <defs>
      <linearGradient id="banBg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#090b14" />
        <stop offset="50%" stop-color="#11162b" />
        <stop offset="100%" stop-color="#090b14" />
      </linearGradient>
      <linearGradient id="banAccent" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${renk.c1}" />
        <stop offset="100%" stop-color="${renk.c2}" />
      </linearGradient>
      <filter id="banGlow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="10" result="blur" />
        <feComposite in="SourceGraphic" in2="blur" operator="over" />
      </filter>
    </defs>

    <!-- Kart Gövdesi -->
    <rect width="800" height="230" rx="22" fill="url(#banBg)" />
    <rect width="796" height="226" x="2" y="2" rx="20" fill="none" stroke="url(#banAccent)" stroke-opacity="0.4" stroke-width="2" />

    <!-- Sol Vurgu Çizgisi -->
    <rect x="0" y="30" width="6" height="170" rx="3" fill="url(#banAccent)" filter="url(#banGlow)" />

    <!-- İkon Dairesi -->
    <circle cx="90" cy="115" r="45" fill="#1e2238" stroke="url(#banAccent)" stroke-width="2" filter="url(#banGlow)" />
    <text x="90" y="128" font-family="'Plus Jakarta Sans', sans-serif" font-size="34" text-anchor="middle" fill="#ffffff">${ikon}</text>

    <!-- Etiket / Rozet -->
    <g transform="translate(165, 48)">
      <rect width="90" height="26" rx="13" fill="${renk.c1}" fill-opacity="0.2" stroke="${renk.c1}" stroke-width="1.2" />
      <text x="45" y="17" font-family="'Plus Jakarta Sans', sans-serif" font-size="11" font-weight="800" fill="${renk.c1}" text-anchor="middle" letter-spacing="1">
        ${etiket}
      </text>
    </g>

    <!-- Başlık -->
    <text x="165" y="112" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="28" font-weight="900" fill="#ffffff" letter-spacing="0.5">
      ${baslik}
    </text>

    <!-- Alt Başlık / Mesaj -->
    <text x="165" y="148" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="16" font-weight="500" fill="#94a3b8">
      ${altBaslik}
    </text>

    <!-- Sağ Alt Logo -->
    <text x="765" y="200" font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif" font-size="11" font-weight="700" fill="#64748b" text-anchor="end" letter-spacing="1">
      ⚡ ALESTA SYSTEM
    </text>
  </svg>`;
}
