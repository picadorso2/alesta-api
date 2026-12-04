// ALESTA SYSTEM - Görsel Kart Üretim Servisi (SVG & PNG Uyumlu)

// Yardımcı: SVG/XML güvenli metin kaçışı
function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Yardımcı: Uzun metinleri temiz kırpma
function truncateText(str, maxLen) {
  const clean = String(str ?? '').trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, Math.max(1, maxLen - 1)).trimEnd() + '…';
}

// Hazır Sinematik Karşılama Tema Paketleri
export const WELCOME_THEMES = {
  uzay: {
    id: 'uzay',
    bg0: '#040714',
    bg1: '#0c1535',
    bg2: '#050816',
    primary: '#38bdf8',
    secondary: '#818cf8',
    accent: '#22d3ee',
    pillBg: 'rgba(15, 23, 42, 0.72)',
    badgeText: '#e0f2fe',
    tint: '#1d4ed8',
    starColor: '#bae6fd'
  },
  neon: {
    id: 'neon',
    bg0: '#070516',
    bg1: '#1a0b33',
    bg2: '#050a18',
    primary: '#06b6d4',
    secondary: '#ec4899',
    accent: '#38bdf8',
    pillBg: 'rgba(17, 12, 34, 0.76)',
    badgeText: '#cffafe',
    tint: '#7e22ce',
    starColor: '#f5d0fe'
  },
  altin: {
    id: 'altin',
    bg0: '#090806',
    bg1: '#1f1709',
    bg2: '#0a0806',
    primary: '#f59e0b',
    secondary: '#fde68a',
    accent: '#fbbf24',
    pillBg: 'rgba(24, 19, 10, 0.76)',
    badgeText: '#fef3c7',
    tint: '#b45309',
    starColor: '#fde68a'
  },
  kizil: {
    id: 'kizil',
    bg0: '#100508',
    bg1: '#280a13',
    bg2: '#0c0507',
    primary: '#f43f5e',
    secondary: '#fb923c',
    accent: '#fda4af',
    pillBg: 'rgba(30, 10, 16, 0.76)',
    badgeText: '#ffe4e6',
    tint: '#be123c',
    starColor: '#fecdd3'
  },
  minimal: {
    id: 'minimal',
    bg0: '#090b10',
    bg1: '#151a24',
    bg2: '#0a0c12',
    primary: '#e2e8f0',
    secondary: '#94a3b8',
    accent: '#f8fafc',
    pillBg: 'rgba(15, 20, 30, 0.76)',
    badgeText: '#f1f5f9',
    tint: '#334155',
    starColor: '#e2e8f0'
  }
};

/**
 * Sinematik Karşılama Kartı (1024x450 — Hoş Geldin / Güle Güle)
 * 5 hazır sinematik tema paketi (uzay, neon, altin, kizil, minimal) + özel arkaplan URL desteği.
 */
export function generateWelcomeCard({
  isim = 'Değerli Üye',
  sunucu = 'ALESTA',
  tip = 'giris',
  avatar = '',
  uye_sayisi = '150. Üye',
  tema = '',
  arkaplan = '',
  mesaj = '',
  etiket = ''
}) {
  const isGiris = String(tip || 'giris').toLowerCase() !== 'cikis';
  const requestedTheme = String(tema || '').toLowerCase().trim();
  const activeThemeKey = WELCOME_THEMES[requestedTheme]
    ? requestedTheme
    : (isGiris ? 'uzay' : 'kizil');
  const T = WELCOME_THEMES[activeThemeKey];

  const cleanIsim = truncateText(isim || 'Değerli Üye', 26);
  const cleanSunucu = truncateText(sunucu || 'ALESTA', 24);
  const cleanUye = truncateText(uye_sayisi || '150. Üye', 20);
  const rawEtiket = String(etiket || '').trim();
  const cleanEtiket = rawEtiket
    ? truncateText(rawEtiket.startsWith('@') ? rawEtiket : `@${rawEtiket}`, 28)
    : '';
  const defaultMesaj = isGiris
    ? `${cleanSunucu} sunucusuna hoş geldin!`
    : `${cleanSunucu} sunucusundan ayrıldı.`;
  const cleanMesaj = truncateText(mesaj || defaultMesaj, 64);

  const safeIsim = escapeXml(cleanIsim);
  const safeSunucu = escapeXml(cleanSunucu);
  const safeUye = escapeXml(cleanUye);
  const safeEtiket = escapeXml(cleanEtiket);
  const safeMesaj = escapeXml(cleanMesaj);
  const statusLabel = isGiris ? 'HOŞ GELDİN' : 'GÜLE GÜLE';
  const statusColor = isGiris ? '#10b981' : '#f43f5e';
  const basHarf = escapeXml((cleanIsim || 'A').charAt(0).toUpperCase());

  const hasAvatar = Boolean(avatar && (avatar.startsWith('http') || avatar.startsWith('data:image')));
  const hasBg = Boolean(arkaplan && (arkaplan.startsWith('http') || arkaplan.startsWith('data:image')));

  // İsim uzunluğuna göre dinamik premium tipografi boyutu
  const nameFontSize = cleanIsim.length > 20 ? 30 : cleanIsim.length > 14 ? 36 : 42;

  // Etiket olup olmamasına göre dikey konumlandırma
  const nameY = cleanEtiket ? 276 : 284;
  const tagY = 304;
  const msgY = cleanEtiket ? 332 : 319;
  const pillsY = 360;

  // Alt bilgi kapsüllerinin dinamik genişlik ve ortalama hesabı
  const serverPillW = Math.min(340, Math.max(150, Math.round(cleanSunucu.length * 8.4 + 62)));
  const memberPillW = Math.min(280, Math.max(135, Math.round(cleanUye.length * 8.4 + 58)));
  const pillsGap = 14;
  const totalPillsW = serverPillW + pillsGap + memberPillW;
  const pillsStartX = Math.round((1024 - totalPillsW) / 2);
  const memberPillX = pillsStartX + serverPillW + pillsGap;

  // Üst durum rozeti genişliği
  const topPillW = isGiris ? 176 : 164;
  const topPillX = Math.round((1024 - topPillW) / 2);

  // Arka plan katmanı (Özel görsel veya temalı sinematik sahne)
  const backgroundLayer = hasBg
    ? `
      <image href="${escapeXml(arkaplan)}" x="0" y="0" width="1024" height="450" preserveAspectRatio="xMidYMid slice" />
      <rect width="1024" height="450" fill="${T.tint}" opacity="0.22" />
      <rect width="1024" height="450" fill="url(#cinematicPhotoScrim)" />
      <rect width="1024" height="450" fill="url(#vignetteGrad)" />
    `
    : `
      <rect width="1024" height="450" fill="url(#bgBaseGrad)" />
      <!-- Sinematik Aurora & Stüdyo Işık Katmanları -->
      <ellipse cx="180" cy="70" rx="340" ry="190" fill="${T.primary}" opacity="0.20" filter="url(#bigBlur)" />
      <ellipse cx="860" cy="95" rx="320" ry="200" fill="${T.secondary}" opacity="0.18" filter="url(#bigBlur)" />
      <ellipse cx="512" cy="420" rx="440" ry="150" fill="${T.primary}" opacity="0.14" filter="url(#bigBlur)" />
      <ellipse cx="512" cy="154" rx="220" ry="130" fill="${T.accent}" opacity="0.10" filter="url(#medBlur)" />

      <!-- İnce Sinematik Ufuk & Perspektif Çizgileri -->
      <line x1="80" y1="154" x2="944" y2="154" stroke="url(#horizonLine)" stroke-width="1" opacity="0.45" />
      <circle cx="512" cy="154" r="126" fill="none" stroke="${T.primary}" stroke-width="1" opacity="0.18" />
      <circle cx="512" cy="154" r="186" fill="none" stroke="${T.secondary}" stroke-width="1" stroke-dasharray="4,8" opacity="0.14" />
      <circle cx="512" cy="154" r="256" fill="none" stroke="${T.primary}" stroke-width="0.8" opacity="0.08" />

      <!-- Atmosferik Yıldız / Bokeh Parçacıkları -->
      <g fill="${T.starColor}">
        <circle cx="96" cy="84" r="1.8" opacity="0.55" />
        <circle cx="154" cy="188" r="1.2" opacity="0.35" />
        <circle cx="212" cy="64" r="2.2" opacity="0.45" />
        <circle cx="288" cy="122" r="1.4" opacity="0.4" />
        <circle cx="128" cy="316" r="1.8" opacity="0.35" />
        <circle cx="246" cy="362" r="1.3" opacity="0.3" />
        <circle cx="768" cy="78" r="1.6" opacity="0.5" />
        <circle cx="834" cy="136" r="2.3" opacity="0.42" />
        <circle cx="912" cy="92" r="1.4" opacity="0.48" />
        <circle cx="888" cy="284" r="1.7" opacity="0.35" />
        <circle cx="792" cy="348" r="1.3" opacity="0.32" />
        <circle cx="944" cy="212" r="1.2" opacity="0.38" />
      </g>
      <rect width="1024" height="450" fill="url(#vignetteGrad)" />
    `;

  // Avatar elemanı
  const avatarElement = hasAvatar
    ? `
      <circle cx="512" cy="154" r="68" fill="#0b0f1c" />
      <image href="${escapeXml(avatar)}" x="444" y="86" width="136" height="136" clip-path="url(#welcomeAvatarClip)" preserveAspectRatio="xMidYMid slice" />
      <circle cx="512" cy="154" r="68" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.5" />
    `
    : `
      <circle cx="512" cy="154" r="68" fill="url(#avatarFallbackGrad)" />
      <text x="512" y="174" font-family="'Plus Jakarta Sans', 'Liberation Sans', sans-serif" font-size="56" font-weight="800" fill="#ffffff" text-anchor="middle">${basHarf}</text>
      <circle cx="512" cy="154" r="68" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.5" />
    `;

  // Avatar sağ-alt köşe durum rozeti (+ / -)
  const avatarBadge = isGiris
    ? `
      <circle cx="561" cy="202" r="16" fill="#060913" />
      <circle cx="561" cy="202" r="12" fill="${statusColor}" />
      <path d="M556 202 H566 M561 197 V207" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" />
    `
    : `
      <circle cx="561" cy="202" r="16" fill="#060913" />
      <circle cx="561" cy="202" r="12" fill="${statusColor}" />
      <path d="M556 202 H566" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" />
    `;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="450" viewBox="0 0 1024 450">
    <defs>
      <clipPath id="cardClip">
        <rect width="1024" height="450" rx="28" />
      </clipPath>
      <clipPath id="welcomeAvatarClip">
        <circle cx="512" cy="154" r="68" />
      </clipPath>

      <linearGradient id="bgBaseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${T.bg0}" />
        <stop offset="50%" stop-color="${T.bg1}" />
        <stop offset="100%" stop-color="${T.bg2}" />
      </linearGradient>

      <linearGradient id="cinematicPhotoScrim" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#04060d" stop-opacity="0.46" />
        <stop offset="45%" stop-color="#04060d" stop-opacity="0.60" />
        <stop offset="100%" stop-color="#03050a" stop-opacity="0.88" />
      </linearGradient>

      <radialGradient id="vignetteGrad" cx="50%" cy="42%" r="72%">
        <stop offset="0%" stop-color="#000000" stop-opacity="0" />
        <stop offset="70%" stop-color="#000000" stop-opacity="0.18" />
        <stop offset="100%" stop-color="#000000" stop-opacity="0.62" />
      </radialGradient>

      <linearGradient id="frameBorderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${T.primary}" stop-opacity="0.72" />
        <stop offset="50%" stop-color="#ffffff" stop-opacity="0.22" />
        <stop offset="100%" stop-color="${T.secondary}" stop-opacity="0.65" />
      </linearGradient>

      <linearGradient id="topSpecular" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0" />
        <stop offset="50%" stop-color="#ffffff" stop-opacity="0.38" />
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
      </linearGradient>

      <linearGradient id="horizonLine" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${T.primary}" stop-opacity="0" />
        <stop offset="30%" stop-color="${T.primary}" stop-opacity="0.45" />
        <stop offset="50%" stop-color="#ffffff" stop-opacity="0.65" />
        <stop offset="70%" stop-color="${T.secondary}" stop-opacity="0.45" />
        <stop offset="100%" stop-color="${T.secondary}" stop-opacity="0" />
      </linearGradient>

      <linearGradient id="avatarRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${T.primary}" />
        <stop offset="50%" stop-color="${T.accent}" />
        <stop offset="100%" stop-color="${T.secondary}" />
      </linearGradient>

      <linearGradient id="avatarFallbackGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${T.primary}" />
        <stop offset="100%" stop-color="${T.secondary}" />
      </linearGradient>

      <linearGradient id="nameTextGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="100%" stop-color="#dbeafe" />
      </linearGradient>

      <filter id="bigBlur" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="52" />
      </filter>

      <filter id="medBlur" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="24" />
      </filter>

      <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="10" result="blur" />
        <feComposite in="SourceGraphic" in2="blur" operator="over" />
      </filter>
    </defs>

    <!-- Tüm Kart İçeriği -->
    <g clip-path="url(#cardClip)">
      <!-- 1. Sinematik Arka Plan -->
      ${backgroundLayer}

      <!-- 2. Üst Cam Yansıma Çizgisi -->
      <rect x="162" y="1" width="700" height="1.5" fill="url(#topSpecular)" />

      <!-- 3. Zarif Sinematik Köşe Vurguları -->
      <g stroke="${T.primary}" stroke-width="2" fill="none" opacity="0.45" stroke-linecap="round">
        <path d="M24 44 V26 Q24 24 26 24 H44" />
        <path d="M980 24 H998 Q1000 24 1000 26 V44" />
        <path d="M24 406 V424 Q24 426 26 426 H44" />
        <path d="M980 426 H998 Q1000 426 1000 424 V406" />
      </g>

      <!-- 4. Üst Durum Rozeti (HOŞ GELDİN / GÜLE GÜLE) -->
      <g transform="translate(${topPillX}, 26)">
        <rect width="${topPillW}" height="32" rx="16" fill="${T.pillBg}" stroke="${T.primary}" stroke-opacity="0.55" stroke-width="1.2" />
        <circle cx="22" cy="16" r="4.5" fill="${statusColor}" />
        <circle cx="22" cy="16" r="8" fill="${statusColor}" opacity="0.25" />
        <text x="${Math.round(topPillW / 2) + 8}" y="21" font-family="'Plus Jakarta Sans', 'Liberation Sans', sans-serif" font-size="12" font-weight="800" fill="${T.badgeText}" text-anchor="middle" letter-spacing="2.8">${statusLabel}</text>
      </g>

      <!-- 5. Merkez Büyük Avatar & Ambient Parıltı -->
      <circle cx="512" cy="154" r="82" fill="url(#avatarRingGrad)" opacity="0.28" filter="url(#medBlur)" />
      <circle cx="512" cy="154" r="80" fill="none" stroke="${T.primary}" stroke-width="1.2" stroke-dasharray="5,6" opacity="0.52" />
      <circle cx="512" cy="154" r="73" fill="none" stroke="url(#avatarRingGrad)" stroke-width="3.5" />
      ${avatarElement}
      ${avatarBadge}

      <!-- 6. Premium Tipografi (Kullanıcı Adı, Opsiyonel Etiket, Mesaj) -->
      <!-- İsim Gölgesi -->
      <text x="512" y="${nameY + 2}" font-family="'Plus Jakarta Sans', 'Liberation Sans', sans-serif" font-size="${nameFontSize}" font-weight="800" fill="#000000" opacity="0.55" text-anchor="middle" letter-spacing="-0.4">${safeIsim}</text>
      <!-- İsim Ana Metin -->
      <text x="512" y="${nameY}" font-family="'Plus Jakarta Sans', 'Liberation Sans', sans-serif" font-size="${nameFontSize}" font-weight="800" fill="url(#nameTextGrad)" text-anchor="middle" letter-spacing="-0.4">${safeIsim}</text>

      ${cleanEtiket ? `<text x="512" y="${tagY}" font-family="'Plus Jakarta Sans', 'Liberation Sans', sans-serif" font-size="15" font-weight="600" fill="${T.accent}" opacity="0.92" text-anchor="middle" letter-spacing="0.4">${safeEtiket}</text>` : ''}

      <!-- Alt Mesaj -->
      <text x="512" y="${msgY}" font-family="'Plus Jakarta Sans', 'Liberation Sans', sans-serif" font-size="17" font-weight="500" fill="#cbd5e1" text-anchor="middle">${safeMesaj}</text>

      <!-- 7. Alt Bilgi Şeridi (Buzlu Cam Kapsüller) -->
      <!-- Sunucu Kapsülü -->
      <g transform="translate(${pillsStartX}, ${pillsY})">
        <rect width="${serverPillW}" height="38" rx="19" fill="${T.pillBg}" stroke="rgba(255,255,255,0.16)" stroke-width="1.2" />
        <circle cx="22" cy="19" r="9" fill="${T.primary}" fill-opacity="0.18" />
        <path d="M22 13.5 L23.5 17.2 L27.5 17.5 L24.4 20 L25.4 23.8 L22 21.7 L18.6 23.8 L19.6 20 L16.5 17.5 L20.5 17.2 Z" fill="${T.primary}" />
        <text x="${Math.round((serverPillW + 24) / 2)}" y="24" font-family="'Plus Jakarta Sans', 'Liberation Sans', sans-serif" font-size="13.5" font-weight="700" fill="#f1f5f9" text-anchor="middle">${safeSunucu}</text>
      </g>

      <!-- Üye Sayısı Kapsülü -->
      <g transform="translate(${memberPillX}, ${pillsY})">
        <rect width="${memberPillW}" height="38" rx="19" fill="${T.pillBg}" stroke="${T.primary}" stroke-opacity="0.42" stroke-width="1.2" />
        <circle cx="22" cy="19" r="9" fill="${T.secondary}" fill-opacity="0.20" />
        <circle cx="22" cy="16.5" r="2.7" fill="${T.accent}" />
        <path d="M17.2 23.2 C17.6 20.8 19.6 19.8 22 19.8 C24.4 19.8 26.4 20.8 26.8 23.2" fill="none" stroke="${T.accent}" stroke-width="1.8" stroke-linecap="round" />
        <text x="${Math.round((memberPillW + 24) / 2)}" y="24" font-family="'Plus Jakarta Sans', 'Liberation Sans', sans-serif" font-size="13.5" font-weight="700" fill="#f8fafc" text-anchor="middle">${safeUye}</text>
      </g>

      <!-- 8. Zarif Köşe Filigranı -->
      <text x="972" y="416" font-family="'Plus Jakarta Sans', 'Liberation Sans', sans-serif" font-size="10.5" font-weight="700" fill="#94a3b8" opacity="0.42" text-anchor="end" letter-spacing="2.2">ALESTA API</text>
    </g>

    <!-- Dış Cam Çerçeve -->
    <rect x="1" y="1" width="1022" height="448" rx="27.5" fill="none" stroke="url(#frameBorderGrad)" stroke-width="1.6" />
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
