// ALESTA SYSTEM — Sade ve Modern Geliştirici Portalı (GET /)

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

  const defaultEp = ENDPOINTS.find((e) => e.path === '/karsilama') || ENDPOINTS[0];

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>${API_TITLE} — Geliştirici Portalı</title>
  <meta name="description" content="Discord botları ve web uygulamaları için ${ENDPOINTS.length} adet ücretsiz, CORS açık Türkçe JSON ve PNG görsel API servisi." />
  <link rel="icon" type="image/jpeg" href="logo.jpg" />
  <link rel="apple-touch-icon" href="logo.jpg" />
  <meta property="og:title" content="${API_TITLE} — Geliştirici Portalı" />
  <meta property="og:description" content="Discord botları ve web projeleri için JSON ve PNG API servisleri." />
  <meta property="og:image" content="${BASE_URL}/banner.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #08090c;
      --bg-sidebar: #0b0d12;
      --surface: #0f1218;
      --surface-2: #151922;
      --code-bg: #07080b;
      --border: rgba(255, 255, 255, 0.075);
      --border-strong: rgba(255, 255, 255, 0.14);
      --text: #f1f5f9;
      --text-muted: #94a3b8;
      --text-dim: #64748b;
      --accent: #38bdf8;
      --accent-soft: rgba(56, 189, 248, 0.11);
      --accent-border: rgba(56, 189, 248, 0.28);
      --green: #10b981;
      --green-soft: rgba(16, 185, 129, 0.12);
      --red: #f43f5e;
      --red-soft: rgba(244, 63, 94, 0.12);
      --amber: #f59e0b;
      --amber-soft: rgba(245, 158, 11, 0.12);
      --radius: 10px;
      --radius-lg: 14px;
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
        radial-gradient(900px 420px at 58% -120px, rgba(56, 189, 248, 0.08), transparent 70%),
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
    ::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.22); }

    .shell {
      display: flex;
      min-height: 100vh;
      width: 100%;
    }

    /* Sidebar */
    .sidebar {
      position: fixed;
      inset: 0 auto 0 0;
      width: 268px;
      background: var(--bg-sidebar);
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      z-index: 80;
      transform: translateX(-100%);
      transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .sidebar.open { transform: translateX(0); }

    .sidebar-backdrop {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.65);
      backdrop-filter: blur(2px);
      z-index: 70;
    }

    .sidebar-backdrop.open { display: block; }

    .sidebar-head {
      height: 58px;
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
      gap: 10px;
      min-width: 0;
    }

    .brand-logo {
      width: 26px;
      height: 26px;
      border-radius: 7px;
      object-fit: cover;
      border: 1px solid var(--border-strong);
      flex-shrink: 0;
    }

    .brand-text {
      display: flex;
      flex-direction: column;
      min-width: 0;
      line-height: 1.2;
    }

    .brand-name {
      font-weight: 700;
      font-size: 13px;
      letter-spacing: -0.015em;
      color: var(--text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .brand-sub {
      font-size: 10.5px;
      color: var(--text-dim);
      font-weight: 500;
    }

    .icon-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border-radius: 7px;
      color: var(--text-muted);
      transition: background 0.15s, color 0.15s;
    }

    .icon-btn:hover { background: var(--surface-2); color: var(--text); }

    .sidebar-search {
      padding: 12px 14px 8px;
      flex-shrink: 0;
    }

    .field-input {
      width: 100%;
      height: 36px;
      padding: 0 11px;
      border-radius: 8px;
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--text);
      font-size: 13px;
      outline: none;
      transition: border-color 0.15s, box-shadow 0.15s;
    }

    .field-input::placeholder { color: var(--text-dim); }
    .field-input:focus {
      border-color: var(--accent-border);
      box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.08);
    }

    .sidebar-nav {
      flex: 1;
      overflow-y: auto;
      padding: 6px 10px 24px;
    }

    .nav-group { margin-bottom: 16px; }

    .nav-group-title {
      padding: 6px 8px 5px;
      font-size: 10.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.07em;
      color: var(--text-dim);
    }

    .nav-item {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 7px 9px;
      border-radius: 7px;
      text-align: left;
      color: var(--text-muted);
      font-size: 12.5px;
      transition: background 0.14s, color 0.14s;
    }

    .nav-item:hover {
      background: rgba(255, 255, 255, 0.035);
      color: var(--text);
    }

    .nav-item.active {
      background: var(--accent-soft);
      color: #ffffff;
    }

    .nav-item.hidden { display: none; }

    .nav-item-path {
      font-family: var(--font-mono);
      font-size: 12px;
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .nav-item-type {
      font-family: var(--font-mono);
      font-size: 10px;
      font-weight: 600;
      padding: 1px 6px;
      border-radius: 4px;
      color: var(--text-dim);
      background: rgba(255, 255, 255, 0.04);
      flex-shrink: 0;
    }

    .nav-item.active .nav-item-type {
      color: var(--accent);
      background: rgba(56, 189, 248, 0.14);
    }

    /* Main Column */
    .main-col {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }

    /* Topbar */
    .topbar {
      position: sticky;
      top: 0;
      z-index: 40;
      height: 58px;
      padding: 0 20px;
      background: rgba(8, 9, 12, 0.82);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .topbar-left, .topbar-right {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .topbar-brand-mobile {
      font-weight: 700;
      font-size: 13.5px;
      letter-spacing: -0.015em;
      white-space: nowrap;
    }

    .topbar-breadcrumb {
      display: none;
      align-items: center;
      gap: 8px;
      font-size: 12.5px;
      color: var(--text-dim);
    }

    .topbar-breadcrumb strong {
      color: var(--text);
      font-family: var(--font-mono);
      font-weight: 600;
      font-size: 12.5px;
    }

    .status-pill-live {
      display: none;
      align-items: center;
      gap: 6px;
      height: 28px;
      padding: 0 10px;
      border-radius: 99px;
      background: var(--green-soft);
      border: 1px solid rgba(16, 185, 129, 0.24);
      color: #6ee7b7;
      font-size: 11.5px;
      font-weight: 600;
    }

    .status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--green);
    }

    .btn-ghost {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 32px;
      padding: 0 11px;
      border-radius: 8px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text-muted);
      font-size: 12.5px;
      font-weight: 600;
      transition: background 0.15s, border-color 0.15s, color 0.15s;
      white-space: nowrap;
    }

    .btn-ghost:hover {
      background: var(--surface-2);
      border-color: var(--border-strong);
      color: var(--text);
    }

    .btn-ghost.copied {
      color: #6ee7b7;
      border-color: rgba(16, 185, 129, 0.35);
    }

    .kbd {
      display: none;
      align-items: center;
      padding: 1px 5px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid var(--border);
      font-family: var(--font-mono);
      font-size: 10.5px;
      color: var(--text-dim);
    }

    /* Content Container */
    .content {
      width: 100%;
      max-width: 1040px;
      margin: 0 auto;
      padding: 28px 18px 64px;
    }

    /* Compact Hero */
    .hero {
      padding-bottom: 24px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 24px;
    }

    .hero-top {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .hero h1 {
      margin: 0;
      font-size: clamp(24px, 3vw, 32px);
      font-weight: 800;
      letter-spacing: -0.03em;
      line-height: 1.15;
      color: #ffffff;
    }

    .hero-desc {
      margin: 8px 0 0;
      color: var(--text-muted);
      font-size: 14.5px;
      max-width: 640px;
    }

    .hero-meta-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-top: 14px;
    }

    .meta-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 26px;
      padding: 0 10px;
      border-radius: 6px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text-muted);
      font-size: 12px;
      font-weight: 500;
    }

    .meta-chip strong {
      color: var(--text);
      font-weight: 700;
    }

    .base-bar {
      margin-top: 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 8px 8px 8px 14px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
    }

    .base-bar-left {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .base-label {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-dim);
      flex-shrink: 0;
    }

    .base-url-val {
      font-family: var(--font-mono);
      font-size: 12.5px;
      color: var(--text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* Interactive Studio Card */
    .studio {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      overflow: hidden;
      margin-bottom: 32px;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.28);
    }

    .studio-head {
      padding: 18px 20px;
      border-bottom: 1px solid var(--border);
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.025) 0%, rgba(255, 255, 255, 0) 100%);
    }

    .studio-title-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
    }

    .method-tag {
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 5px;
      background: var(--accent-soft);
      color: var(--accent);
      border: 1px solid var(--accent-border);
      letter-spacing: 0.03em;
    }

    .studio-path {
      margin: 0;
      font-family: var(--font-mono);
      font-size: 17px;
      font-weight: 700;
      color: #ffffff;
      letter-spacing: -0.01em;
    }

    .type-tag {
      font-family: var(--font-mono);
      font-size: 10.5px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 5px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border);
      color: var(--text-muted);
    }

    .type-tag.new {
      background: var(--green-soft);
      border-color: rgba(16, 185, 129, 0.28);
      color: #6ee7b7;
    }

    .studio-desc {
      margin: 8px 0 0;
      font-size: 13.5px;
      color: var(--text-muted);
    }

    /* Dynamic Param Builder */
    .param-builder {
      padding: 14px 20px;
      border-bottom: 1px solid var(--border);
      background: rgba(255, 255, 255, 0.012);
    }

    .param-builder-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 10px;
    }

    .param-builder-title {
      font-size: 11.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-dim);
    }

    .param-raw-note {
      font-family: var(--font-mono);
      font-size: 11.5px;
      color: var(--text-dim);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 65%;
    }

    .param-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
      gap: 10px;
    }

    .param-field {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .param-label {
      font-family: var(--font-mono);
      font-size: 11.5px;
      font-weight: 600;
      color: var(--text-muted);
    }

    .param-input, .param-select {
      width: 100%;
      height: 34px;
      padding: 0 10px;
      border-radius: 7px;
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--text);
      font-size: 12.5px;
      outline: none;
      transition: border-color 0.15s;
    }

    .param-input:focus, .param-select:focus {
      border-color: var(--accent-border);
    }

    .param-empty {
      font-size: 12.5px;
      color: var(--text-dim);
    }

    .preset-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-bottom: 12px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--border);
    }

    .preset-label {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-dim);
      margin-right: 4px;
    }

    .preset-btn {
      height: 28px;
      padding: 0 10px;
      border-radius: 6px;
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--text-muted);
      font-size: 12px;
      font-weight: 600;
      transition: all 0.14s;
      white-space: nowrap;
    }

    .preset-btn:hover {
      border-color: var(--border-strong);
      color: var(--text);
    }

    .preset-btn.active {
      background: var(--accent-soft);
      border-color: var(--accent-border);
      color: var(--accent);
    }

    /* Request Bar */
    .request-bar {
      padding: 12px 20px;
      border-bottom: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 8px;
      background: var(--surface-2);
    }

    .url-input {
      width: 100%;
      height: 38px;
      padding: 0 12px;
      border-radius: 8px;
      background: var(--code-bg);
      border: 1px solid var(--border);
      color: var(--text);
      font-family: var(--font-mono);
      font-size: 12.5px;
      outline: none;
    }

    .url-input:focus { border-color: var(--accent-border); }

    .btn-run {
      height: 38px;
      padding: 0 18px;
      border-radius: 8px;
      background: var(--accent);
      color: #041019;
      font-size: 13px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      transition: filter 0.15s, transform 0.1s;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .btn-run:hover { filter: brightness(1.08); }
    .btn-run:active { transform: translateY(1px); }

    /* Tabs Bar */
    .studio-tabs-bar {
      padding: 0 16px;
      height: 44px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      background: var(--surface);
      overflow-x: auto;
    }

    .pg-tabs {
      display: flex;
      align-items: center;
      gap: 4px;
      height: 100%;
    }

    .pg-tab {
      position: relative;
      height: 100%;
      padding: 0 12px;
      font-size: 12.5px;
      font-weight: 600;
      color: var(--text-muted);
      white-space: nowrap;
      transition: color 0.15s;
    }

    .pg-tab:hover { color: var(--text); }
    .pg-tab.active { color: #ffffff; }
    .pg-tab.active::after {
      content: '';
      position: absolute;
      left: 8px;
      right: 8px;
      bottom: 0;
      height: 2px;
      background: var(--accent);
      border-radius: 2px 2px 0 0;
    }

    .pg-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .status-pill {
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 5px;
      background: rgba(255, 255, 255, 0.05);
      color: var(--text-muted);
    }

    .status-pill.ok { background: var(--green-soft); color: #6ee7b7; }
    .status-pill.err { background: var(--red-soft); color: #fda4af; }
    .status-pill.loading { background: var(--amber-soft); color: #fcd34d; }

    /* Output Area */
    .pg-body {
      background: var(--code-bg);
    }

    .pg-panel { display: none; }
    .pg-panel.active { display: block; }

    .image-box {
      display: none;
      padding: 20px;
      border-bottom: 1px solid var(--border);
      background:
        radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.06), transparent 65%),
        #090b10;
      text-align: center;
    }

    .image-box.visible { display: block; }

    .image-box img, .image-box svg {
      max-width: 100%;
      height: auto;
      border-radius: 10px;
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55);
      display: inline-block;
    }

    .image-actions {
      margin-top: 12px;
      display: flex;
      justify-content: center;
      gap: 8px;
    }

    .code-pre {
      margin: 0;
      padding: 16px 20px;
      font-family: var(--font-mono);
      font-size: 12.5px;
      line-height: 1.65;
      color: #cbd5e1;
      overflow-x: auto;
      max-height: 380px;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .json-key { color: #93c5fd; }
    .json-str { color: #86efac; }
    .json-num { color: #fcd34d; }
    .json-bool { color: #f9a8d4; }
    .json-null { color: #94a3b8; }

    /* Endpoint Index */
    .index-section { margin-top: 8px; }

    .index-head {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-bottom: 14px;
    }

    .index-head h2 {
      margin: 0;
      font-size: 17px;
      font-weight: 700;
      letter-spacing: -0.02em;
    }

    .filter-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 14px;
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
      background: var(--text);
      color: #08090c;
      border-color: var(--text);
    }

    .endpoint-list {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      overflow: hidden;
    }

    .ep-row {
      display: flex;
      flex-direction: column;
      border-bottom: 1px solid var(--border);
      transition: background 0.14s;
    }

    .ep-row:last-of-type { border-bottom: none; }
    .ep-row.hidden { display: none; }

    .ep-row-head {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 14px 18px;
      cursor: pointer;
    }

    .ep-row-head:hover { background: rgba(255, 255, 255, 0.02); }

    .ep-row-main {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }

    .ep-row-path {
      font-family: var(--font-mono);
      font-size: 13.5px;
      font-weight: 600;
      color: #ffffff;
    }

    .ep-row-desc {
      margin-top: 4px;
      font-size: 13px;
      color: var(--text-muted);
      line-height: 1.5;
    }

    .ep-row-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .ep-chevron {
      color: var(--text-dim);
      transition: transform 0.18s ease;
      margin-left: 2px;
    }

    .ep-row.expanded .ep-chevron {
      transform: rotate(180deg);
      color: var(--accent);
    }

    .ep-drawer {
      display: none;
      padding: 0 18px 18px;
      border-top: 1px solid var(--border);
      background: rgba(7, 8, 11, 0.55);
    }

    .ep-row.expanded .ep-drawer {
      display: block;
    }

    .ep-drawer-section {
      margin-top: 14px;
    }

    .ep-drawer-label {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-dim);
      margin-bottom: 8px;
    }

    .ep-param-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .ep-param-chip {
      font-family: var(--font-mono);
      font-size: 11.5px;
      padding: 4px 9px;
      border-radius: 6px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--text);
    }

    .ep-gallery {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 12px;
    }

    .ep-gallery-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
      text-align: left;
      transition: border-color 0.15s, transform 0.15s;
      display: flex;
      flex-direction: column;
    }

    .ep-gallery-card:hover {
      border-color: var(--accent-border);
      transform: translateY(-2px);
    }

    .ep-gallery-thumb {
      width: 100%;
      aspect-ratio: 16 / 8;
      object-fit: cover;
      background: #08090c;
      display: block;
    }

    .ep-gallery-meta {
      padding: 8px 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-size: 12px;
      font-weight: 600;
      color: var(--text);
      border-top: 1px solid var(--border);
    }

    .ep-gallery-meta span:last-child {
      font-family: var(--font-mono);
      font-size: 10.5px;
      color: var(--accent);
    }

    .ep-url-preview {
      font-family: var(--font-mono);
      font-size: 12px;
      padding: 8px 10px;
      border-radius: 7px;
      background: var(--code-bg);
      border: 1px solid var(--border);
      color: var(--text-muted);
      word-break: break-all;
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

    .doc-footer a:hover { color: var(--text); }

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
      max-width: 540px;
      background: var(--surface);
      border: 1px solid var(--border-strong);
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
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
      font-size: 14.5px;
      min-width: 0;
    }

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
      gap: 10px;
      padding: 9px 10px;
      border-radius: 8px;
      text-align: left;
    }

    .cmd-item:hover, .cmd-item.selected { background: rgba(255, 255, 255, 0.06); }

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
      color: #ffffff;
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
      background: #ffffff;
      color: #08090c;
      padding: 8px 14px;
      border-radius: 8px;
      font-size: 12.5px;
      font-weight: 700;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.16s, transform 0.16s;
      z-index: 150;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
    }

    .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

    @media (min-width: 640px) {
      .kbd { display: inline-flex; }
      .base-bar {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }
      .request-bar {
        flex-direction: row;
        align-items: center;
      }
      .url-input { flex: 1; }
      .index-head {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }
      .ep-row-head {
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
      .sidebar-backdrop, .sidebar-close, .menu-btn, .topbar-brand-mobile {
        display: none !important;
      }
      .topbar-breadcrumb, .status-pill-live {
        display: flex;
      }
      .content {
        padding: 34px 36px 72px;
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
          <div class="brand-text">
            <span class="brand-name">${API_TITLE}</span>
            <span class="brand-sub">v2.5 · ${ENDPOINTS.length} Endpoint</span>
          </div>
        </a>
        <button class="icon-btn sidebar-close" onclick="closeSidebar()" aria-label="Menüyü kapat">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>

      <div class="sidebar-search">
        <input type="search" id="sidebarFilter" class="field-input" placeholder="Endpoint filtrele..." oninput="filterSidebar()" />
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
          <button class="icon-btn menu-btn" onclick="openSidebar()" aria-label="Menüyü aç">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>
          </button>
          <span class="topbar-brand-mobile">${API_TITLE}</span>
          <div class="topbar-breadcrumb">
            <span>API Referansı</span>
            <span>/</span>
            <strong id="crumbPath">${escapeHtml(defaultEp.path)}</strong>
          </div>
        </div>

        <div class="topbar-right">
          <span class="status-pill-live"><span class="status-dot"></span>Çevrimiçi</span>
          <button class="btn-ghost" onclick="openCmd()">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <span>Ara</span>
            <span class="kbd">⌘K</span>
          </button>
          <a href="${DISCORD_URL}" target="_blank" rel="noopener" class="btn-ghost">Discord</a>
        </div>
      </header>

      <main class="content">
        <section class="hero">
          <div class="hero-top">
            <div>
              <h1>${API_TITLE}</h1>
              <p class="hero-desc">Discord botları ve web projeleri için hızlı, anahtarsız ve CORS açık Türkçe JSON &amp; PNG görsel API servisleri.</p>
              <div class="hero-meta-row">
                <span class="meta-chip"><strong>${ENDPOINTS.length}</strong> Aktif Servis</span>
                <span class="meta-chip"><strong>JSON</strong> &amp; <strong>PNG</strong> Çıktı</span>
                <span class="meta-chip">Ücretsiz · CORS Açık</span>
              </div>
            </div>

            <div class="base-bar">
              <div class="base-bar-left">
                <span class="base-label">Base URL</span>
                <span class="base-url-val">${BASE_URL}</span>
              </div>
              <button class="btn-ghost" onclick="copyText('${BASE_URL}', 'Base URL kopyalandı', this)">Kopyala</button>
            </div>
          </div>
        </section>

        <section id="playgroundSection" class="studio" aria-label="Canlı API Stüdyosu">
          <div class="studio-head">
            <div class="studio-title-row">
              <span id="epMethod" class="method-tag">${escapeHtml(defaultEp.method)}</span>
              <h2 id="epPath" class="studio-path">${escapeHtml(defaultEp.path)}</h2>
              <span id="epTypeBadge" class="type-tag">${defaultEp.type === 'image' ? 'PNG' : 'JSON'}</span>
            </div>
            <p id="epDesc" class="studio-desc">${escapeHtml(defaultEp.description)}</p>
          </div>

          <div class="param-builder">
            <div class="param-builder-head">
              <span class="param-builder-title">Parametreler</span>
              <span id="epParams" class="param-raw-note">${escapeHtml(defaultEp.params || 'Parametre gerekmiyor')}</span>
            </div>
            <div id="presetBar" class="preset-bar" style="display:none;"></div>
            <div id="paramGrid" class="param-grid"></div>
          </div>

          <div class="request-bar">
            <input type="url" id="customUrlInput" class="url-input" value="${escapeHtml(defaultEp.example)}" aria-label="İstek URL" oninput="onManualUrlInput()" onkeydown="if(event.key==='Enter') sendLiveRequest()" />
            <button class="btn-run" onclick="sendLiveRequest()">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
              <span>Çalıştır</span>
            </button>
          </div>

          <div class="studio-tabs-bar">
            <div class="pg-tabs">
              <button class="pg-tab active" id="pg-tab-response" onclick="switchPgTab('response')">Yanıt</button>
              <button class="pg-tab" id="pg-tab-discord" onclick="switchPgTab('discord')">Discord.js</button>
              <button class="pg-tab" id="pg-tab-python" onclick="switchPgTab('python')">Python</button>
              <button class="pg-tab" id="pg-tab-curl" onclick="switchPgTab('curl')">cURL</button>
            </div>
            <div class="pg-meta">
              <span id="statusBadge" class="status-pill">Hazır</span>
              <button class="btn-ghost" style="height:26px;padding:0 9px;font-size:11.5px;" onclick="copyActiveTab(this)">Kopyala</button>
            </div>
          </div>

          <div class="pg-body">
            <div id="pg-panel-response" class="pg-panel active">
              <div id="imagePreviewContainer" class="image-box">
                <div id="imageRenderArea"></div>
                <div class="image-actions">
                  <a id="openImageLink" href="#" target="_blank" rel="noopener" class="btn-ghost" style="height:28px;font-size:12px;">Yeni Sekmede Aç</a>
                </div>
              </div>
              <pre id="testOutput" class="code-pre">Yanıt yükleniyor...</pre>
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
        </section>

        <section id="katalog" class="index-section">
          <div class="index-head">
            <h2>Tüm Endpointler (${ENDPOINTS.length})</h2>
            <input type="search" id="indexSearch" class="field-input" style="max-width:280px;" placeholder="Endpoint veya parametre ara..." oninput="filterIndex()" />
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
            <div class="ep-row" data-path="${escapeHtml(ep.path)}" data-kategori="${escapeHtml(ep.kategori)}" data-search="${escapeHtml((ep.path + ' ' + ep.description + ' ' + (ep.params || '')).toLowerCase())}">
              <div class="ep-row-head" onclick="toggleEndpointDrawer('${escapeHtml(ep.path)}')">
                <div style="min-width:0;flex:1;">
                  <div class="ep-row-main">
                    <span class="method-tag">${escapeHtml(ep.method)}</span>
                    <span class="ep-row-path">${escapeHtml(ep.path)}</span>
                    <span class="type-tag ${ep.yeni ? 'new' : ''}">${ep.type === 'image' ? 'PNG' : 'JSON'}${ep.yeni ? ' · YENİ' : ''}</span>
                  </div>
                  <div class="ep-row-desc">${escapeHtml(ep.description)}</div>
                </div>
                <div class="ep-row-actions" onclick="event.stopPropagation()">
                  <button class="btn-ghost" onclick="copyText('${escapeHtml(ep.example)}', 'URL kopyalandı', this)">Kopyala</button>
                  <button class="btn-ghost" style="color:#ffffff;" onclick="selectEndpoint('${escapeHtml(ep.path)}', true)">Test Et →</button>
                  <button class="icon-btn ep-chevron" onclick="toggleEndpointDrawer('${escapeHtml(ep.path)}')" aria-label="Detayları aç/kapat">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="6 9 12 15 18 9"/></svg>
                  </button>
                </div>
              </div>
              <div class="ep-drawer" id="drawer-${escapeHtml(ep.path.replace(/[^a-zA-Z0-9_-]/g, '_'))}"></div>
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
        <input type="text" id="cmdInput" class="cmd-input" placeholder="Endpoint ara... (örn: /karsilama, /deprem)" oninput="renderCmdList()" onkeydown="handleCmdKey(event)" />
        <button class="btn-ghost" style="height:26px;padding:0 8px;font-size:11px;" onclick="closeCmd()">ESC</button>
      </div>
      <div id="cmdList" class="cmd-list"></div>
    </div>
  </div>

  <div id="toast" class="toast" role="status" aria-live="polite"></div>

  <script>
    const LIVE_BASE = '${BASE_URL}';
    const ASSET_ORIGIN = window.location.hostname === 'pcord.xyz' ? LIVE_BASE : window.location.origin;
    const ALL_ENDPOINTS = ${endpointsMetaJson};
    let currentEndpoint = ALL_ENDPOINTS.find((e) => e.path === '${escapeHtml(defaultEp.path)}') || ALL_ENDPOINTS[0];
    let activePgTab = 'response';
    let indexCategory = 'hepsi';
    let rawOutputText = '';
    let toastTimer = null;
    let cmdIndex = 0;
    let cmdFiltered = ALL_ENDPOINTS;

    const ENUM_OPTIONS = {
      tip: ['giris', 'cikis'],
      tema: ['', 'uzay', 'neon', 'altin', 'kizil', 'minimal'],
      format: ['png', 'svg', 'json'],
      durum: ['caliyor', 'durakladi']
    };

    const ENDPOINT_PRESETS = {
      '/karsilama': [
        {
          label: 'Hoş Geldin (HG) · Uzay',
          params: { tip: 'giris', tema: 'uzay', isim: 'Ahmet', etiket: '@ahmet', sunucu: 'ALESTA', uye_sayisi: '150. Üye', avatar: ASSET_ORIGIN + '/logo.jpg', arkaplan: '', mesaj: '', format: 'png' }
        },
        {
          label: 'Güle Güle (BB) · Kızıl',
          params: { tip: 'cikis', tema: 'kizil', isim: 'Özgür Yılmaz', etiket: '@ozgur', sunucu: 'ALESTA', uye_sayisi: '149 Üye', avatar: ASSET_ORIGIN + '/logo.jpg', arkaplan: '', mesaj: '', format: 'png' }
        },
        {
          label: 'Neon Tema',
          params: { tip: 'giris', tema: 'neon', isim: 'Kaan Demir', etiket: '@kaandemir', sunucu: 'CYBER ARENA', uye_sayisi: '512. Üye', avatar: '', arkaplan: '', mesaj: 'Aramıza hoş geldin, kuralları okumayı unutma!', format: 'png' }
        },
        {
          label: 'Altın VIP',
          params: { tip: 'giris', tema: 'altin', isim: 'Alesta VIP', etiket: '@vip', sunucu: 'ALESTA LOUNGE', uye_sayisi: '88. Üye', avatar: ASSET_ORIGIN + '/logo.jpg', arkaplan: '', mesaj: '', format: 'png' }
        },
        {
          label: 'Minimal',
          params: { tip: 'giris', tema: 'minimal', isim: 'Deniz Kaya', etiket: '', sunucu: 'DEV STUDIO', uye_sayisi: '340. Üye', avatar: '', arkaplan: '', mesaj: '', format: 'png' }
        },
        {
          label: 'Özel Arka Planlı',
          params: { tip: 'giris', tema: 'uzay', isim: 'Deniz Kaya', etiket: '@denizkaya', sunucu: 'ALESTA GAMING', uye_sayisi: '340. Üye', avatar: ASSET_ORIGIN + '/logo.jpg', arkaplan: ASSET_ORIGIN + '/banner.png', mesaj: '', format: 'png' }
        }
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
        { label: 'Standart QR', params: { metin: LIVE_BASE, boyut: '300', format: 'png' } }
      ]
    };

    function buildRelativeEndpointUrl(epPath, paramsObj) {
      const sp = new URLSearchParams();
      Object.keys(paramsObj || {}).forEach((k) => {
        const v = (paramsObj[k] || '').trim();
        if (v) sp.set(k, v);
      });
      const qs = sp.toString();
      const base = (window.location.hostname === 'pcord.xyz' ? '/apialestatr' : '') + epPath;
      return qs ? (base + '?' + qs) : base;
    }

    function toggleEndpointDrawer(path) {
      const ep = ALL_ENDPOINTS.find((e) => e.path === path);
      if (!ep) return;
      const safeId = 'drawer-' + path.replace(/[^a-zA-Z0-9_-]/g, '_');
      const row = document.querySelector('#endpointList .ep-row[data-path="' + path + '"]');
      const drawer = document.getElementById(safeId);
      if (!row || !drawer) return;

      const willOpen = !row.classList.contains('expanded');
      row.classList.toggle('expanded', willOpen);
      if (!willOpen || drawer.getAttribute('data-loaded') === '1') return;

      const paramList = ep.params
        ? ep.params.split(',').map((p) => p.trim()).filter(Boolean)
        : [];

      let html = '<div class="ep-drawer-section">' +
        '<div class="ep-drawer-label">Parametreler</div>' +
        (paramList.length
          ? '<div class="ep-param-chips">' + paramList.map((p) => '<span class="ep-param-chip">' + p + '</span>').join('') + '</div>'
          : '<div style="font-size:12.5px;color:var(--text-dim);">Ek parametre gerekmiyor.</div>') +
        '</div>';

      const presets = ENDPOINT_PRESETS[ep.path];
      if (ep.type === 'image' && presets && presets.length) {
        html += '<div class="ep-drawer-section">' +
          '<div class="ep-drawer-label">Tüm Görsel Temalar &amp; Önizlemeler (Seçmek için tıkla)</div>' +
          '<div class="ep-gallery">' +
          presets.map((p, idx) => {
            const imgSrc = buildRelativeEndpointUrl(ep.path, p.params);
            return '<button type="button" class="ep-gallery-card" data-gallery-path="' + ep.path + '" data-gallery-idx="' + idx + '">' +
              '<img class="ep-gallery-thumb" loading="lazy" src="' + imgSrc + '" alt="' + p.label + '" />' +
              '<div class="ep-gallery-meta"><span>' + p.label + '</span><span>Stüdyoda Aç →</span></div>' +
              '</button>';
          }).join('') +
          '</div></div>';
      }

      html += '<div class="ep-drawer-section">' +
        '<div class="ep-drawer-label">Örnek İstek URL</div>' +
        '<div class="ep-url-preview">' + ep.example + '</div>' +
        '</div>';

      drawer.innerHTML = html;
      drawer.querySelectorAll('.ep-gallery-card').forEach((card) => {
        card.addEventListener('click', () => {
          const p = card.getAttribute('data-gallery-path');
          const i = parseInt(card.getAttribute('data-gallery-idx'), 10);
          applyGalleryPreset(p, i);
        });
      });
      drawer.setAttribute('data-loaded', '1');
    }

    function applyGalleryPreset(path, idx) {
      selectEndpoint(path, false);
      const btns = document.querySelectorAll('#presetBar .preset-btn');
      applyPreset(idx, btns[idx] || null);
      document.getElementById('playgroundSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function renderPresets(ep) {
      const bar = document.getElementById('presetBar');
      const list = ENDPOINT_PRESETS[ep.path];
      if (!list || !list.length) {
        bar.style.display = 'none';
        bar.innerHTML = '';
        return;
      }
      bar.style.display = 'flex';
      bar.innerHTML = '<span class="preset-label">Hazır Şablonlar</span>' +
        list.map((p, idx) =>
          '<button type="button" class="preset-btn ' + (idx === 0 ? 'active' : '') + '" onclick="applyPreset(' + idx + ', this)">' + p.label + '</button>'
        ).join('');
    }

    function applyPreset(idx, btnEl) {
      const list = ENDPOINT_PRESETS[currentEndpoint.path];
      if (!list || !list[idx]) return;
      const preset = list[idx];

      document.querySelectorAll('#presetBar .preset-btn').forEach((b) => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');

      document.querySelectorAll('#paramGrid [data-param]').forEach((el) => {
        const k = el.getAttribute('data-param');
        if (Object.prototype.hasOwnProperty.call(preset.params, k)) {
          el.value = preset.params[k];
        }
      });

      rebuildUrlFromParams();
      sendLiveRequest(currentEndpoint.type);
    }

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

    function renderParamBuilder(ep) {
      renderPresets(ep);
      const grid = document.getElementById('paramGrid');
      const keys = parseParamKeys(ep);
      if (!keys.length) {
        grid.innerHTML = '<div class="param-empty">Bu endpoint için ek sorgu parametresi gerekmiyor.</div>';
        return;
      }

      let existingParams = new URLSearchParams();
      try {
        existingParams = new URL(ep.example).searchParams;
      } catch {}

      grid.innerHTML = '';
      keys.forEach((key) => {
        const wrap = document.createElement('div');
        wrap.className = 'param-field';

        const label = document.createElement('label');
        label.className = 'param-label';
        label.textContent = key;
        wrap.appendChild(label);

        const val = existingParams.get(key) || '';
        const enumList = ep.type === 'image' ? ENUM_OPTIONS[key] : null;

        let control;
        if (enumList) {
          control = document.createElement('select');
          control.className = 'param-select';
          enumList.forEach((optVal) => {
            const opt = document.createElement('option');
            opt.value = optVal;
            opt.textContent = optVal === '' ? '(otomatik)' : optVal;
            if (optVal === val) opt.selected = true;
            control.appendChild(opt);
          });
          control.addEventListener('change', rebuildUrlFromParams);
        } else {
          control = document.createElement('input');
          control.type = 'text';
          control.className = 'param-input';
          control.value = val;
          control.placeholder = key + '...';
          control.addEventListener('input', rebuildUrlFromParams);
          control.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') sendLiveRequest();
          });
        }

        control.setAttribute('data-param', key);
        wrap.appendChild(control);
        grid.appendChild(wrap);
      });
    }

    function rebuildUrlFromParams() {
      const baseEndpoint = LIVE_BASE + currentEndpoint.path;
      const params = new URLSearchParams();
      document.querySelectorAll('#paramGrid [data-param]').forEach((el) => {
        const k = el.getAttribute('data-param');
        const v = (el.value || '').trim();
        if (v) params.set(k, v);
      });
      const qs = params.toString();
      document.getElementById('customUrlInput').value = qs ? (baseEndpoint + '?' + qs) : baseEndpoint;
      updateCodeSnippets();
    }

    function onManualUrlInput() {
      updateCodeSnippets();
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
      document.getElementById('epParams').textContent = ep.params || 'Parametre gerekmiyor';
      document.getElementById('customUrlInput').value = ep.example;

      renderParamBuilder(ep);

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
      const openImageLink = document.getElementById('openImageLink');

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
          openImageLink.href = fetchUrl;
          if (contentType.includes('svg')) {
            const svgText = await res.text();
            rawOutputText = svgText;
            testOutput.textContent = svgText;
            imageRender.innerHTML = svgText;
          } else {
            const blob = await res.blob();
            const blobUrl = URL.createObjectURL(blob);
            rawOutputText = '[PNG Görsel · ' + (blob.size / 1024).toFixed(1) + ' KB · ' + (contentType || 'image/png') + ']';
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
      list.innerHTML = cmdFiltered.slice(0, 12).map((ep, idx) =>
        '<button class="cmd-item ' + (idx === cmdIndex ? 'selected' : '') + '" onclick="pickCmd(' + idx + ')">' +
          '<div class="cmd-item-left">' +
            '<span class="cmd-item-path">' + ep.path + '</span>' +
            '<span class="cmd-item-desc">' + ep.description + '</span>' +
          '</div>' +
          '<span class="type-tag">' + (ep.type === 'image' ? 'PNG' : 'JSON') + '</span>' +
        '</button>'
      ).join('');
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

    renderParamBuilder(currentEndpoint);
    updateCodeSnippets();
    sendLiveRequest(currentEndpoint.type);
  </script>
</body>
</html>`;
}
