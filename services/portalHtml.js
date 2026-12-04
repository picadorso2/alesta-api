// ALESTA SERVICES — Aşırı Sade, Ortalanmış RGB Hero & Satır İçi Test Edilebilir API Portalı

export function renderPortalHtml({ API_TITLE, BASE_URL, DISCORD_URL, ENDPOINTS }) {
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

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>Alesta Services — API Dokümantasyonu</title>
  <meta name="description" content="Discord botları ve web projeleri için ${ENDPOINTS.length} ücretsiz Türkçe JSON ve PNG görsel API servisi." />
  <link rel="icon" type="image/jpeg" href="logo.jpg" />
  <link rel="apple-touch-icon" href="logo.jpg" />
  <meta property="og:title" content="Alesta Services — API Dokümantasyonu" />
  <meta property="og:description" content="Discord botları ve web projeleri için sade, hızlı JSON ve PNG API servisleri." />
  <meta property="og:image" content="${BASE_URL}/banner.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #07080b;
      --surface: #0e1016;
      --surface-2: #141720;
      --code-bg: #06070a;
      --border: rgba(255, 255, 255, 0.08);
      --border-strong: rgba(255, 255, 255, 0.16);
      --text: #f8fafc;
      --text-muted: #94a3b8;
      --text-dim: #64748b;
      --accent: #38bdf8;
      --green: #10b981;
      --red: #f43f5e;
      --amber: #f59e0b;
      --font-sans: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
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
      background:
        radial-gradient(700px 320px at 50% -40px, rgba(56, 189, 248, 0.07), transparent 70%),
        var(--bg);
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
    input, select { font-family: inherit; }

    ::-webkit-scrollbar { width: 6px; height: 6px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.12); border-radius: 99px; }

    .wrap {
      width: 100%;
      max-width: 880px;
      margin: 0 auto;
      padding: 0 18px 80px;
    }

    /* Ortalanmış Sade Hero */
    .hero {
      min-height: 52vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 64px 0 48px;
    }

    .status-chip {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      height: 28px;
      padding: 0 12px;
      border-radius: 99px;
      background: rgba(16, 185, 129, 0.1);
      border: 1px solid rgba(16, 185, 129, 0.24);
      color: #6ee7b7;
      font-size: 12px;
      font-weight: 600;
      margin-bottom: 22px;
    }

    .status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--green);
    }

    .hero-title {
      margin: 0;
      font-size: clamp(34px, 6.5vw, 54px);
      font-weight: 800;
      letter-spacing: -0.035em;
      line-height: 1.15;
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: 12px;
    }

    /* Alesta etrafında dönen ince RGB LED şerit */
    @keyframes ledSpin {
      0% { transform: translate(-50%, -50%) rotate(0deg); }
      100% { transform: translate(-50%, -50%) rotate(360deg); }
    }

    .rgb-led {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 3px 18px 5px;
      border-radius: 12px;
      overflow: hidden;
      color: #ffffff;
      z-index: 1;
    }

    .rgb-led::before {
      content: '';
      position: absolute;
      top: 50%;
      left: 50%;
      width: 260px;
      height: 260px;
      background: conic-gradient(
        from 0deg,
        #ff2e7e 0deg 60deg,
        #38bdf8 60deg 120deg,
        #10b981 120deg 180deg,
        #f59e0b 180deg 240deg,
        #8b5cf6 240deg 300deg,
        #ff2e7e 300deg 360deg
      );
      animation: ledSpin 3.2s linear infinite;
      z-index: -2;
    }

    .rgb-led::after {
      content: '';
      position: absolute;
      inset: 2px;
      border-radius: 10px;
      background: #090b10;
      z-index: -1;
    }

    /* Services yazısının içinde dolanan siyah noktalar */
    @keyframes dotsFlow {
      0% { background-position: 0 0, 6px 6px; }
      100% { background-position: 24px 12px, 30px 18px; }
    }

    .services-dots {
      display: inline-block;
      color: transparent;
      background-color: #f8fafc;
      background-image:
        radial-gradient(circle, #07080b 2.2px, transparent 2.5px),
        radial-gradient(circle, #07080b 1.7px, transparent 2px);
      background-size: 12px 12px;
      background-position: 0 0, 6px 6px;
      -webkit-background-clip: text;
      background-clip: text;
      -webkit-text-stroke: 1px rgba(255, 255, 255, 0.25);
      animation: dotsFlow 2.4s linear infinite;
    }

    .hero-sub {
      margin: 18px 0 0;
      max-width: 520px;
      font-size: 15px;
      color: var(--text-muted);
      line-height: 1.6;
    }

    .hero-actions {
      margin-top: 28px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 12px;
    }

    .btn-discord {
      height: 44px;
      padding: 0 20px;
      border-radius: 11px;
      background: #5865F2;
      color: #ffffff;
      font-size: 13.5px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 9px;
      box-shadow: 0 8px 24px rgba(88, 101, 242, 0.32);
      border: 1px solid rgba(255, 255, 255, 0.16);
      transition: background 0.16s, transform 0.12s, box-shadow 0.16s;
    }

    .btn-discord:hover {
      background: #4752c4;
      box-shadow: 0 10px 28px rgba(88, 101, 242, 0.45);
      transform: translateY(-1px);
    }

    .btn-discord:active { transform: translateY(0); }

    .btn-discord svg {
      width: 19px;
      height: 15px;
      flex-shrink: 0;
      display: block;
    }

    .btn-secondary {
      height: 44px;
      padding: 0 20px;
      border-radius: 11px;
      background: var(--surface);
      border: 1px solid var(--border-strong);
      color: #ffffff;
      font-size: 13.5px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      transition: background 0.15s, border-color 0.15s;
    }

    .btn-secondary:hover {
      background: var(--surface-2);
      border-color: rgba(255, 255, 255, 0.25);
    }

    .base-pill {
      margin-top: 22px;
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 6px 8px 6px 14px;
      border-radius: 99px;
      background: var(--surface);
      border: 1px solid var(--border);
      max-width: 100%;
    }

    .base-pill code {
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--text-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .btn-mini {
      height: 26px;
      padding: 0 10px;
      border-radius: 99px;
      background: rgba(255, 255, 255, 0.06);
      color: var(--text);
      font-size: 11.5px;
      font-weight: 600;
      flex-shrink: 0;
      transition: background 0.15s;
    }

    .btn-mini:hover { background: rgba(255, 255, 255, 0.12); }

    /* Dokümantasyon Bölümü */
    .docs-section {
      padding-top: 20px;
    }

    .docs-toolbar {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-bottom: 14px;
    }

    .docs-head-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    .docs-head-row h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 700;
      letter-spacing: -0.02em;
    }

    .search-input {
      width: 100%;
      max-width: 280px;
      height: 36px;
      padding: 0 12px;
      border-radius: 9px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text);
      font-size: 13px;
      outline: none;
      transition: border-color 0.15s;
    }

    .search-input::placeholder { color: var(--text-dim); }
    .search-input:focus { border-color: rgba(56, 189, 248, 0.45); }

    .filter-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .filter-btn {
      height: 30px;
      padding: 0 12px;
      border-radius: 7px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text-muted);
      font-size: 12px;
      font-weight: 600;
      transition: all 0.14s;
    }

    .filter-btn:hover { color: var(--text); border-color: var(--border-strong); }
    .filter-btn.active {
      background: #ffffff;
      color: #07080b;
      border-color: #ffffff;
    }

    /* Sade Endpoint Listesi */
    .api-list {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      overflow: hidden;
    }

    .api-item {
      border-bottom: 1px solid var(--border);
    }

    .api-item:last-of-type { border-bottom: none; }
    .api-item.hidden { display: none; }

    .api-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 15px 18px;
      cursor: pointer;
      transition: background 0.14s;
    }

    .api-row:hover { background: rgba(255, 255, 255, 0.025); }

    .api-row-left {
      min-width: 0;
      flex: 1;
    }

    .api-row-top {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }

    .method-badge {
      font-family: var(--font-mono);
      font-size: 10.5px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 5px;
      background: rgba(56, 189, 248, 0.12);
      color: var(--accent);
      border: 1px solid rgba(56, 189, 248, 0.25);
    }

    .api-path {
      font-family: var(--font-mono);
      font-size: 14px;
      font-weight: 600;
      color: #ffffff;
    }

    .type-badge {
      font-family: var(--font-mono);
      font-size: 10px;
      font-weight: 600;
      padding: 2px 6px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.05);
      color: var(--text-muted);
    }

    .type-badge.new {
      background: rgba(16, 185, 129, 0.12);
      color: #6ee7b7;
    }

    .api-desc {
      margin-top: 4px;
      font-size: 13px;
      color: var(--text-muted);
      line-height: 1.45;
    }

    .api-row-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .arrow-btn {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid var(--border);
      color: var(--text-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: all 0.16s;
    }

    .arrow-btn:hover {
      background: rgba(255, 255, 255, 0.08);
      color: #ffffff;
    }

    .api-item.open .arrow-btn {
      background: rgba(56, 189, 248, 0.14);
      border-color: rgba(56, 189, 248, 0.35);
      color: var(--accent);
    }

    .api-item.open .arrow-btn svg {
      transform: rotate(180deg);
    }

    .arrow-btn svg {
      transition: transform 0.18s ease;
    }

    /* Açılır İnteraktif Panel */
    .api-panel {
      display: none;
      padding: 16px 18px 20px;
      border-top: 1px solid var(--border);
      background: #090b10;
    }

    .api-item.open .api-panel {
      display: block;
    }

    .panel-block {
      margin-bottom: 14px;
    }

    .panel-block:last-child { margin-bottom: 0; }

    .panel-label {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-dim);
      margin-bottom: 8px;
    }

    /* Hazır Temalar / Şablonlar */
    .preset-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .preset-chip {
      height: 28px;
      padding: 0 11px;
      border-radius: 7px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text-muted);
      font-size: 12px;
      font-weight: 600;
      transition: all 0.14s;
    }

    .preset-chip:hover {
      border-color: var(--border-strong);
      color: #ffffff;
    }

    .preset-chip.active {
      background: rgba(56, 189, 248, 0.14);
      border-color: rgba(56, 189, 248, 0.4);
      color: var(--accent);
    }

    /* Galeri Önizleme (Görsel API'ler için) */
    .gallery-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
      gap: 10px;
    }

    .gallery-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 9px;
      overflow: hidden;
      text-align: left;
      transition: border-color 0.15s, transform 0.15s;
      display: flex;
      flex-direction: column;
    }

    .gallery-card:hover {
      border-color: rgba(56, 189, 248, 0.45);
      transform: translateY(-2px);
    }

    .gallery-card img {
      width: 100%;
      aspect-ratio: 16 / 7.5;
      object-fit: cover;
      background: #06070a;
      display: block;
    }

    .gallery-card-foot {
      padding: 7px 10px;
      font-size: 11.5px;
      font-weight: 600;
      color: var(--text);
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-top: 1px solid var(--border);
    }

    .gallery-card-foot span:last-child {
      color: var(--accent);
      font-size: 11px;
    }

    /* Parametre Formu */
    .param-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
      gap: 9px;
    }

    .param-field {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .param-field label {
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 600;
      color: var(--text-muted);
    }

    .param-field input, .param-field select {
      width: 100%;
      height: 33px;
      padding: 0 9px;
      border-radius: 7px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text);
      font-size: 12.5px;
      outline: none;
    }

    .param-field input:focus, .param-field select:focus {
      border-color: rgba(56, 189, 248, 0.45);
    }

    /* İstek Çubuğu */
    .try-bar {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .try-url {
      flex: 1;
      min-width: 200px;
      height: 36px;
      padding: 0 11px;
      border-radius: 8px;
      background: var(--code-bg);
      border: 1px solid var(--border);
      color: var(--text);
      font-family: var(--font-mono);
      font-size: 12px;
      outline: none;
    }

    .btn-run {
      height: 36px;
      padding: 0 16px;
      border-radius: 8px;
      background: var(--accent);
      color: #041019;
      font-size: 12.5px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      white-space: nowrap;
    }

    .btn-run:hover { filter: brightness(1.08); }

    /* Çıktı & Kod Sekmeleri */
    .out-box {
      border: 1px solid var(--border);
      border-radius: 9px;
      overflow: hidden;
      background: var(--code-bg);
    }

    .out-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 0 12px;
      height: 38px;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      overflow-x: auto;
    }

    .out-tabs {
      display: flex;
      align-items: center;
      gap: 4px;
      height: 100%;
    }

    .out-tab {
      height: 100%;
      padding: 0 9px;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-muted);
      position: relative;
      white-space: nowrap;
    }

    .out-tab.active { color: #ffffff; }
    .out-tab.active::after {
      content: '';
      position: absolute;
      left: 6px;
      right: 6px;
      bottom: 0;
      height: 2px;
      background: var(--accent);
    }

    .out-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .status-badge {
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.06);
      color: var(--text-muted);
    }

    .status-badge.ok { background: rgba(16, 185, 129, 0.14); color: #6ee7b7; }
    .status-badge.err { background: rgba(244, 63, 94, 0.14); color: #fda4af; }

    .out-img-wrap {
      display: none;
      padding: 16px;
      text-align: center;
      border-bottom: 1px solid var(--border);
      background: #080a0f;
    }

    .out-img-wrap.visible { display: block; }
    .out-img-wrap img, .out-img-wrap svg {
      max-width: 100%;
      height: auto;
      border-radius: 8px;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.5);
    }

    .out-pre {
      margin: 0;
      padding: 14px;
      font-family: var(--font-mono);
      font-size: 12px;
      line-height: 1.6;
      color: #cbd5e1;
      max-height: 320px;
      overflow: auto;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .json-key { color: #93c5fd; }
    .json-str { color: #86efac; }
    .json-num { color: #fcd34d; }
    .json-bool { color: #f9a8d4; }
    .json-null { color: #94a3b8; }

    .empty-state {
      display: none;
      padding: 32px 16px;
      text-align: center;
      color: var(--text-dim);
      font-size: 13px;
    }

    .footer {
      margin-top: 48px;
      text-align: center;
      font-size: 12.5px;
      color: var(--text-dim);
    }

    .toast {
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%) translateY(12px);
      background: #ffffff;
      color: #07080b;
      padding: 8px 14px;
      border-radius: 8px;
      font-size: 12.5px;
      font-weight: 700;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.16s, transform 0.16s;
      z-index: 100;
    }

    .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
  </style>
</head>
<body>
  <div class="wrap">
    <header class="hero">
      <div class="status-chip"><span class="status-dot"></span>Tüm Servisler Çevrimiçi · ${ENDPOINTS.length} API</div>

      <h1 class="hero-title">
        <span class="rgb-led">Alesta</span>
        <span class="services-dots">Services</span>
      </h1>

      <p class="hero-sub">Discord botları ve web projeleri için anahtarsız, ücretsiz ve hızlı Türkçe JSON &amp; PNG görsel API servisleri.</p>

      <div class="hero-actions">
        <a href="${DISCORD_URL}" target="_blank" rel="noopener" class="btn-discord">
          <svg viewBox="0 0 127.14 96.36" fill="currentColor" aria-hidden="true"><path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,46,96.12,53,91.08,65.69,84.69,65.69Z"/></svg>
          <span>Discord Sunucusu</span>
        </a>
        <a href="#dokumantasyon" class="btn-secondary">
          <span>Dokümantasyon</span>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="6 9 12 15 18 9"/></svg>
        </a>
      </div>

      <div class="base-pill">
        <code id="baseUrlCode">${BASE_URL}</code>
        <button type="button" class="btn-mini" onclick="copyText('${BASE_URL}', 'Base URL kopyalandı')">Kopyala</button>
      </div>
    </header>

    <section id="dokumantasyon" class="docs-section">
      <div class="docs-toolbar">
        <div class="docs-head-row">
          <h2>API Dokümantasyonu (${ENDPOINTS.length})</h2>
          <input type="search" id="searchInput" class="search-input" placeholder="API ara... (örn: karsilama, deprem)" oninput="filterList()" />
        </div>
        <div class="filter-row" id="catFilters">
          <button type="button" class="filter-btn active" onclick="setCategory('hepsi', this)">Tümü</button>
          ${categories
            .map(
              (cat) => `
          <button type="button" class="filter-btn" onclick="setCategory('${escapeHtml(cat)}', this)">${escapeHtml(cat)}</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="api-list" id="apiList">
        ${ENDPOINTS.map(
          (ep, i) => `
        <div class="api-item" data-index="${i}" data-path="${escapeHtml(ep.path)}" data-cat="${escapeHtml(ep.kategori)}" data-search="${escapeHtml((ep.path + ' ' + ep.description + ' ' + (ep.params || '')).toLowerCase())}">
          <div class="api-row" data-toggle="${i}">
            <div class="api-row-left">
              <div class="api-row-top">
                <span class="method-badge">${escapeHtml(ep.method)}</span>
                <span class="api-path">${escapeHtml(ep.path)}</span>
                <span class="type-badge ${ep.yeni ? 'new' : ''}">${ep.type === 'image' ? 'PNG' : 'JSON'}${ep.yeni ? ' · YENİ' : ''}</span>
              </div>
              <div class="api-desc">${escapeHtml(ep.description)}</div>
            </div>
            <div class="api-row-right">
              <button type="button" class="arrow-btn" data-toggle="${i}" aria-label="Detayları aç">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
            </div>
          </div>
          <div class="api-panel" id="panel-${i}"></div>
        </div>`
        ).join('')}
        <div id="emptyState" class="empty-state">Aramanızla eşleşen API bulunamadı.</div>
      </div>
    </section>

    <footer class="footer">
      Alesta Services &middot; ${BASE_URL}
    </footer>
  </div>

  <div id="toast" class="toast" role="status" aria-live="polite"></div>

  <script>
    const LIVE_BASE = '${BASE_URL}';
    const ASSET_ORIGIN = window.location.hostname === 'pcord.xyz' ? LIVE_BASE : window.location.origin;
    const ALL_ENDPOINTS = ${endpointsMetaJson};
    let activeCategory = 'hepsi';
    let toastTimer = null;

    const ENUM_OPTIONS = {
      tip: ['giris', 'cikis'],
      tema: ['', 'uzay', 'neon', 'altin', 'kizil', 'minimal'],
      format: ['png', 'svg', 'json'],
      durum: ['caliyor', 'durakladi']
    };

    const ENDPOINT_PRESETS = {
      '/karsilama': [
        { label: 'Hoş Geldin (HG) · Uzay', params: { tip: 'giris', tema: 'uzay', isim: 'Ahmet', etiket: '@ahmet', sunucu: 'ALESTA', uye_sayisi: '150. Üye', avatar: ASSET_ORIGIN + '/logo.jpg', arkaplan: '', mesaj: '', format: 'png' } },
        { label: 'Güle Güle (BB) · Kızıl', params: { tip: 'cikis', tema: 'kizil', isim: 'Özgür Yılmaz', etiket: '@ozgur', sunucu: 'ALESTA', uye_sayisi: '149 Üye', avatar: ASSET_ORIGIN + '/logo.jpg', arkaplan: '', mesaj: '', format: 'png' } },
        { label: 'Neon', params: { tip: 'giris', tema: 'neon', isim: 'Kaan Demir', etiket: '@kaandemir', sunucu: 'CYBER ARENA', uye_sayisi: '512. Üye', avatar: '', arkaplan: '', mesaj: 'Aramıza hoş geldin!', format: 'png' } },
        { label: 'Altın VIP', params: { tip: 'giris', tema: 'altin', isim: 'Alesta VIP', etiket: '@vip', sunucu: 'ALESTA LOUNGE', uye_sayisi: '88. Üye', avatar: ASSET_ORIGIN + '/logo.jpg', arkaplan: '', mesaj: '', format: 'png' } },
        { label: 'Minimal', params: { tip: 'giris', tema: 'minimal', isim: 'Deniz Kaya', etiket: '', sunucu: 'DEV STUDIO', uye_sayisi: '340. Üye', avatar: '', arkaplan: '', mesaj: '', format: 'png' } },
        { label: 'Özel Arka Plan', params: { tip: 'giris', tema: 'uzay', isim: 'Deniz Kaya', etiket: '@denizkaya', sunucu: 'ALESTA GAMING', uye_sayisi: '340. Üye', avatar: ASSET_ORIGIN + '/logo.jpg', arkaplan: ASSET_ORIGIN + '/banner.png', mesaj: '', format: 'png' } }
      ],
      '/level': [
        { label: 'Standart Rank', params: { isim: 'Caner', level: '24', xp: '3420', max_xp: '5000', rank: '2', avatar: ASSET_ORIGIN + '/logo.jpg', format: 'png' } },
        { label: 'Zirve #1', params: { isim: 'Alesta Pro', level: '99', xp: '9500', max_xp: '10000', rank: '1', avatar: ASSET_ORIGIN + '/logo.jpg', format: 'png' } }
      ],
      '/spotify': [
        { label: 'Çalıyor', params: { sarki: 'Beni Kendinden Kurtar', sanatci: 'Duman', album: 'Seni Kendime Sakladım', sure: '03:45', gecen: '01:32', yuzde: '41', durum: 'caliyor', kapak: ASSET_ORIGIN + '/logo.jpg', format: 'png' } },
        { label: 'Durakladı', params: { sarki: 'Gülpembe', sanatci: 'Barış Manço', album: 'Sözüm Meclisten Dışarı', sure: '05:10', gecen: '02:50', yuzde: '55', durum: 'durakladi', kapak: '', format: 'png' } }
      ],
      '/banner-kart': [
        { label: 'İndigo', params: { baslik: 'YENİ GÜNCELLEME', altBaslik: 'v2.5 ile tüm görsel kartlar yenilendi!', etiket: 'DUYURU', tema: 'indigo', format: 'png' } },
        { label: 'Emerald', params: { baslik: 'ETKİNLİK BAŞLADI', altBaslik: 'Sunucumuzda ödüllü turnuva aktif!', etiket: 'AKTİF', tema: 'emerald', format: 'png' } },
        { label: 'Rose', params: { baslik: 'BAKIM BİLDİRİMİ', altBaslik: 'Sistem kısa süreli bakıma alınacaktır.', etiket: 'ÖNEMLİ', tema: 'rose', format: 'png' } }
      ],
      '/qr': [
        { label: 'Alesta QR', params: { metin: LIVE_BASE, boyut: '300', format: 'png' } }
      ]
    };

    function showToast(msg) {
      const t = document.getElementById('toast');
      t.textContent = msg;
      t.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
    }

    function copyText(text, msg) {
      navigator.clipboard.writeText(text).then(() => showToast(msg || 'Kopyalandı')).catch(() => showToast('Kopyalanamadı'));
    }

    function setCategory(cat, btn) {
      activeCategory = cat;
      document.querySelectorAll('#catFilters .filter-btn').forEach((b) => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      filterList();
    }

    function filterList() {
      const q = document.getElementById('searchInput').value.toLowerCase().trim();
      let count = 0;
      document.querySelectorAll('#apiList .api-item').forEach((el) => {
        const cat = el.getAttribute('data-cat');
        const hay = el.getAttribute('data-search') || '';
        const show = (activeCategory === 'hepsi' || cat === activeCategory) && (!q || hay.includes(q));
        el.classList.toggle('hidden', !show);
        if (show) count++;
      });
      document.getElementById('emptyState').style.display = count === 0 ? 'block' : 'none';
    }

    function parseParamKeys(ep) {
      const keys = [];
      const seen = new Set();
      try {
        const u = new URL(ep.example);
        u.searchParams.forEach((_, k) => {
          if (!seen.has(k)) {
            seen.add(k);
            keys.push(k);
          }
        });
      } catch {}
      if (ep.params) {
        const cleaned = ep.params.replace(/\\([^)]*\\)/g, '');
        cleaned.split(',').forEach((part) => {
          const name = part.trim().split(/\\s+/)[0];
          if (name && /^[a-zA-Z0-9_]+$/.test(name) && !seen.has(name)) {
            seen.add(name);
            keys.push(name);
          }
        });
      }
      return keys;
    }

    function buildRelativeUrl(epPath, paramsObj) {
      const sp = new URLSearchParams();
      Object.keys(paramsObj || {}).forEach((k) => {
        const v = (paramsObj[k] || '').trim();
        if (v) sp.set(k, v);
      });
      const qs = sp.toString();
      const prefix = window.location.hostname === 'pcord.xyz' ? '/apialestatr' : '';
      return qs ? (prefix + epPath + '?' + qs) : (prefix + epPath);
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

    function updatePanelSnippets(idx) {
      const ep = ALL_ENDPOINTS[idx];
      const urlInput = document.getElementById('url-' + idx);
      const url = urlInput ? urlInput.value.trim() : ep.example;
      const isImg = ep.type === 'image';

      const discordCode = isImg
        ? "import { AttachmentBuilder } from 'discord.js';\\n\\nconst res = await fetch('" + url + "');\\nconst buffer = Buffer.from(await res.arrayBuffer());\\nconst file = new AttachmentBuilder(buffer, { name: 'gorsel.png' });\\nawait interaction.reply({ files: [file] });"
        : "const res = await fetch('" + url + "');\\nconst data = await res.json();\\nconsole.log(data);";

      const pythonCode = isImg
        ? 'import requests\\n\\nres = requests.get("' + url + '", timeout=5)\\nwith open("cikti.png", "wb") as f:\\n    f.write(res.content)'
        : 'import requests\\n\\ndata = requests.get("' + url + '", timeout=5).json()\\nprint(data)';

      const curlCode = isImg ? 'curl -s "' + url + '" -o cikti.png' : 'curl -s "' + url + '"';

      document.getElementById('code-discord-' + idx).textContent = discordCode;
      document.getElementById('code-python-' + idx).textContent = pythonCode;
      document.getElementById('code-curl-' + idx).textContent = curlCode;
    }

    function rebuildPanelUrl(idx) {
      const ep = ALL_ENDPOINTS[idx];
      const base = LIVE_BASE + ep.path;
      const sp = new URLSearchParams();
      document.querySelectorAll('#panel-' + idx + ' [data-param]').forEach((el) => {
        const k = el.getAttribute('data-param');
        const v = (el.value || '').trim();
        if (v) sp.set(k, v);
      });
      const qs = sp.toString();
      document.getElementById('url-' + idx).value = qs ? (base + '?' + qs) : base;
      updatePanelSnippets(idx);
    }

    function switchOutTab(idx, tab) {
      const box = document.getElementById('outbox-' + idx);
      if (!box) return;
      box.querySelectorAll('.out-tab').forEach((t) => t.classList.toggle('active', t.getAttribute('data-tab') === tab));
      box.querySelectorAll('[data-tab-panel]').forEach((p) => {
        p.style.display = p.getAttribute('data-tab-panel') === tab ? 'block' : 'none';
      });
      box.setAttribute('data-active-tab', tab);
    }

    async function runPanelRequest(idx) {
      const ep = ALL_ENDPOINTS[idx];
      const rawUrl = document.getElementById('url-' + idx).value.trim() || ep.example;
      updatePanelSnippets(idx);
      switchOutTab(idx, 'response');

      const fetchUrl = resolveFetchUrl(rawUrl);
      const badge = document.getElementById('status-' + idx);
      const pre = document.getElementById('pre-' + idx);
      const imgWrap = document.getElementById('imgwrap-' + idx);

      badge.textContent = 'Yükleniyor...';
      badge.className = 'status-badge';
      pre.textContent = 'İstek gönderiliyor...';
      imgWrap.classList.remove('visible');
      imgWrap.innerHTML = '';

      const t0 = performance.now();
      try {
        const res = await fetch(fetchUrl);
        const ms = Math.round(performance.now() - t0);
        const ct = res.headers.get('content-type') || '';
        badge.textContent = 'HTTP ' + res.status + ' · ' + ms + ' ms';
        badge.className = res.ok ? 'status-badge ok' : 'status-badge err';

        if (ct.includes('image') || ct.includes('svg') || (ep.type === 'image' && res.ok)) {
          if (ct.includes('svg')) {
            const svgText = await res.text();
            imgWrap.innerHTML = svgText;
            pre.textContent = svgText;
          } else {
            const blob = await res.blob();
            const blobUrl = URL.createObjectURL(blob);
            imgWrap.innerHTML = '<img src="' + blobUrl + '" alt="Önizleme" />';
            pre.textContent = '[PNG Görsel · ' + (blob.size / 1024).toFixed(1) + ' KB]';
          }
          imgWrap.classList.add('visible');
        } else {
          const text = await res.text();
          try {
            const formatted = JSON.stringify(JSON.parse(text), null, 2);
            pre.innerHTML = highlightJson(formatted);
          } catch {
            pre.textContent = text;
          }
        }
      } catch (err) {
        badge.textContent = 'Hata';
        badge.className = 'status-badge err';
        pre.textContent = 'Hata: ' + err.message;
      }
    }

    function applyPanelPreset(idx, presetIdx) {
      const ep = ALL_ENDPOINTS[idx];
      const presets = ENDPOINT_PRESETS[ep.path];
      if (!presets || !presets[presetIdx]) return;
      const p = presets[presetIdx];

      document.querySelectorAll('#panel-' + idx + ' .preset-chip').forEach((c, i) => c.classList.toggle('active', i === presetIdx));
      document.querySelectorAll('#panel-' + idx + ' [data-param]').forEach((el) => {
        const k = el.getAttribute('data-param');
        if (Object.prototype.hasOwnProperty.call(p.params, k)) {
          el.value = p.params[k];
        }
      });
      rebuildPanelUrl(idx);
      runPanelRequest(idx);
    }

    function renderPanel(idx) {
      const ep = ALL_ENDPOINTS[idx];
      const panel = document.getElementById('panel-' + idx);
      if (!panel || panel.getAttribute('data-ready') === '1') return;

      const presets = ENDPOINT_PRESETS[ep.path] || [];
      const keys = parseParamKeys(ep);
      let existingParams = new URLSearchParams();
      try { existingParams = new URL(ep.example).searchParams; } catch {}

      let html = '';

      if (ep.type === 'image' && presets.length) {
        html += '<div class="panel-block">' +
          '<div class="panel-label">Tüm Görseller &amp; Temalar (Tıkla ve Dene)</div>' +
          '<div class="gallery-grid">' +
          presets.map((p, pIdx) => {
            const src = buildRelativeUrl(ep.path, p.params);
            return '<button type="button" class="gallery-card" data-preset-idx="' + pIdx + '">' +
              '<img loading="lazy" src="' + src + '" alt="' + p.label + '" />' +
              '<div class="gallery-card-foot"><span>' + p.label + '</span><span>Seç →</span></div>' +
              '</button>';
          }).join('') +
          '</div></div>';
      }

      if (presets.length) {
        html += '<div class="panel-block">' +
          '<div class="panel-label">Hazır Şablonlar</div>' +
          '<div class="preset-row">' +
          presets.map((p, pIdx) =>
            '<button type="button" class="preset-chip ' + (pIdx === 0 ? 'active' : '') + '" data-preset-idx="' + pIdx + '">' + p.label + '</button>'
          ).join('') +
          '</div></div>';
      }

      html += '<div class="panel-block"><div class="panel-label">Parametreler</div>';
      if (keys.length) {
        html += '<div class="param-grid" id="pgrid-' + idx + '"></div>';
      } else {
        html += '<div style="font-size:12.5px;color:var(--text-dim);">Bu endpoint için ekstra parametre gerekmiyor.</div>';
      }
      html += '</div>';

      html += '<div class="panel-block">' +
        '<div class="panel-label">Canlı İstek &amp; Deneme</div>' +
        '<div class="try-bar">' +
          '<input type="url" class="try-url" id="url-' + idx + '" value="' + ep.example.replace(/"/g, '&quot;') + '" />' +
          '<button type="button" class="btn-run" id="run-' + idx + '">Çalıştır</button>' +
        '</div>' +
      '</div>';

      html += '<div class="panel-block">' +
        '<div class="out-box" id="outbox-' + idx + '" data-active-tab="response">' +
          '<div class="out-head">' +
            '<div class="out-tabs">' +
              '<button type="button" class="out-tab active" data-tab="response">Yanıt</button>' +
              '<button type="button" class="out-tab" data-tab="discord">Discord.js</button>' +
              '<button type="button" class="out-tab" data-tab="python">Python</button>' +
              '<button type="button" class="out-tab" data-tab="curl">cURL</button>' +
            '</div>' +
            '<div class="out-meta">' +
              '<span class="status-badge" id="status-' + idx + '">Hazır</span>' +
              '<button type="button" class="btn-mini" id="copy-out-' + idx + '">Kopyala</button>' +
            '</div>' +
          '</div>' +
          '<div data-tab-panel="response">' +
            '<div class="out-img-wrap" id="imgwrap-' + idx + '"></div>' +
            '<pre class="out-pre" id="pre-' + idx + '">Yanıt yükleniyor...</pre>' +
          '</div>' +
          '<div data-tab-panel="discord" style="display:none;"><pre class="out-pre" id="code-discord-' + idx + '"></pre></div>' +
          '<div data-tab-panel="python" style="display:none;"><pre class="out-pre" id="code-python-' + idx + '"></pre></div>' +
          '<div data-tab-panel="curl" style="display:none;"><pre class="out-pre" id="code-curl-' + idx + '"></pre></div>' +
        '</div>' +
      '</div>';

      panel.innerHTML = html;

      // Parametre inputlarını DOM olarak oluştur
      const grid = document.getElementById('pgrid-' + idx);
      if (grid) {
        keys.forEach((key) => {
          const wrap = document.createElement('div');
          wrap.className = 'param-field';
          const lbl = document.createElement('label');
          lbl.textContent = key;
          wrap.appendChild(lbl);

          const val = existingParams.get(key) || '';
          const enumList = ep.type === 'image' ? ENUM_OPTIONS[key] : null;
          let ctrl;
          if (enumList) {
            ctrl = document.createElement('select');
            enumList.forEach((optVal) => {
              const o = document.createElement('option');
              o.value = optVal;
              o.textContent = optVal === '' ? '(otomatik)' : optVal;
              if (optVal === val) o.selected = true;
              ctrl.appendChild(o);
            });
            ctrl.addEventListener('change', () => rebuildPanelUrl(idx));
          } else {
            ctrl = document.createElement('input');
            ctrl.type = 'text';
            ctrl.value = val;
            ctrl.placeholder = key + '...';
            ctrl.addEventListener('input', () => rebuildPanelUrl(idx));
            ctrl.addEventListener('keydown', (e) => { if (e.key === 'Enter') runPanelRequest(idx); });
          }
          ctrl.setAttribute('data-param', key);
          wrap.appendChild(ctrl);
          grid.appendChild(wrap);
        });
      }

      // Event bağlamaları
      panel.querySelectorAll('.gallery-card, .preset-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pIdx = parseInt(btn.getAttribute('data-preset-idx'), 10);
          applyPanelPreset(idx, pIdx);
        });
      });

      document.getElementById('url-' + idx).addEventListener('input', () => updatePanelSnippets(idx));
      document.getElementById('url-' + idx).addEventListener('keydown', (e) => { if (e.key === 'Enter') runPanelRequest(idx); });
      document.getElementById('run-' + idx).addEventListener('click', () => runPanelRequest(idx));

      panel.querySelectorAll('.out-tab').forEach((tabBtn) => {
        tabBtn.addEventListener('click', () => switchOutTab(idx, tabBtn.getAttribute('data-tab')));
      });

      document.getElementById('copy-out-' + idx).addEventListener('click', () => {
        const box = document.getElementById('outbox-' + idx);
        const tab = box.getAttribute('data-active-tab') || 'response';
        const targetId = tab === 'response' ? ('pre-' + idx) : ('code-' + tab + '-' + idx);
        copyText(document.getElementById(targetId).textContent, 'Kopyalandı');
      });

      panel.setAttribute('data-ready', '1');
      updatePanelSnippets(idx);
      runPanelRequest(idx);
    }

    // Tüm ok ve satır tıklamalarını tek delegasyonla yönet
    document.getElementById('apiList').addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-toggle]');
      if (!trigger) return;
      e.stopPropagation();
      const idx = parseInt(trigger.getAttribute('data-toggle'), 10);
      const item = document.querySelector('#apiList .api-item[data-index="' + idx + '"]');
      if (!item) return;
      const willOpen = !item.classList.contains('open');
      item.classList.toggle('open', willOpen);
      if (willOpen) renderPanel(idx);
    });
  </script>
</body>
</html>`;
}
