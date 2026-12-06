// Getpin Ads Guard — Clean Swiss-Fintech Mobile-First Agency & Client Portal UI

export function renderDashboardHtml({ brand = 'Getpin Ads Guard', agency = 'Getpin Dijital' } = {}) {
  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="#FFFFFF" />
  <title>${brand} — ${agency}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #F5F6F8;
      --surface: #FFFFFF;
      --surface-2: #F9FAFB;
      --line: #E5E7EB;
      --line-strong: #D1D5DB;
      --ink: #0F172A;
      --ink-2: #334155;
      --muted: #64748B;
      --obsidian: #111827;
      --green: #059669;
      --green-bg: #ECFDF5;
      --green-bd: #A7F3D0;
      --red: #DC2626;
      --red-bg: #FEF2F2;
      --red-bd: #FECACA;
      --amber: #B45309;
      --amber-bg: #FFFBEB;
      --amber-bd: #FDE68A;
      --blue: #1D4ED8;
      --blue-bg: #EFF6FF;
      --blue-bd: #BFDBFE;
      --r-sm: 8px;
      --r: 12px;
      --r-lg: 16px;
      --shadow-xs: 0 1px 2px rgba(15, 23, 42, 0.04);
      --shadow-sm: 0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.03);
    }

    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    html, body {
      margin: 0; padding: 0; min-height: 100%;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: var(--bg);
      color: var(--ink);
      -webkit-font-smoothing: antialiased;
      font-feature-settings: 'cv02', 'cv03', 'cv04', 'cv11';
    }
    .mono { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace; }
    .hidden { display: none !important; }

    /* ── Login ─────────────────────────────────────────────────────────────── */
    .login-wrap {
      min-height: 100dvh; display: flex; flex-direction: column;
      align-items: center; justify-content: center; padding: 20px;
    }
    .login-card {
      width: 100%; max-width: 390px; background: var(--surface);
      border: 1px solid var(--line); border-radius: var(--r-lg);
      padding: 32px 24px; box-shadow: var(--shadow-sm);
    }
    .brand-mark {
      display: inline-flex; align-items: center; gap: 10px;
    }
    .logo-box {
      width: 34px; height: 34px; border-radius: 9px; background: var(--obsidian);
      color: #FFF; display: grid; place-items: center; flex-shrink: 0;
    }
    .brand-name { font-weight: 700; font-size: 0.98rem; letter-spacing: -0.02em; color: var(--ink); line-height: 1.15; }
    .brand-sub { font-size: 0.75rem; color: var(--muted); line-height: 1.25; }
    .login-card h1 { margin: 22px 0 6px; font-size: 1.35rem; font-weight: 700; letter-spacing: -0.025em; }
    .login-card .lead { margin: 0 0 22px; font-size: 0.88rem; color: var(--muted); line-height: 1.5; }
    .field { margin-bottom: 14px; }
    .field label {
      display: block; font-size: 0.78rem; font-weight: 600; color: var(--ink-2);
      margin-bottom: 6px;
    }
    .input, select {
      width: 100%; height: 46px; padding: 0 13px; border-radius: 10px;
      background: var(--surface); border: 1px solid var(--line-strong);
      color: var(--ink); font-size: 16px; /* prevents iOS zoom */
      font-family: inherit; outline: none; transition: border-color .15s, box-shadow .15s;
    }
    .input:focus, select:focus {
      border-color: var(--obsidian);
      box-shadow: 0 0 0 3px rgba(17, 24, 39, 0.08);
    }
    .pw-wrap { position: relative; display: flex; align-items: center; }
    .pw-wrap .input { padding-right: 44px; }
    .pw-toggle {
      position: absolute; right: 6px; width: 34px; height: 34px; border-radius: 8px;
      border: none; background: transparent; color: var(--muted); cursor: pointer;
      display: inline-flex; align-items: center; justify-content: center; padding: 0;
    }
    .pw-toggle:hover { color: var(--ink); background: var(--surface-2); }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 7px;
      height: 40px; padding: 0 14px; border-radius: 10px; border: 1px solid transparent;
      font-size: 0.86rem; font-weight: 600; font-family: inherit; cursor: pointer;
      transition: background .14s, border-color .14s, opacity .14s;
      text-decoration: none; white-space: nowrap;
    }
    .btn:active { opacity: 0.85; }
    .btn-primary { background: var(--obsidian); color: #FFF; }
    .btn-primary:hover { background: #1F2937; }
    .btn-outline { background: var(--surface); border-color: var(--line-strong); color: var(--ink); }
    .btn-outline:hover { background: var(--surface-2); }
    .btn-danger-soft { background: var(--red-bg); border-color: var(--red-bd); color: var(--red); }
    .btn-danger-soft:hover { background: #FEE2E2; }
    .btn-sm { height: 34px; padding: 0 11px; font-size: 0.8rem; border-radius: 8px; }
    .btn-lg { height: 46px; font-size: 0.94rem; width: 100%; }
    .err-box {
      background: var(--red-bg); border: 1px solid var(--red-bd); color: var(--red);
      padding: 10px 12px; border-radius: 10px; font-size: 0.84rem; font-weight: 500; margin-bottom: 14px;
    }
    .login-footer { margin-top: 18px; font-size: 0.78rem; color: var(--muted); text-align: center; }

    /* ── Top Header ────────────────────────────────────────────────────────── */
    .topbar {
      position: sticky; top: 0; z-index: 40;
      background: rgba(255, 255, 255, 0.94);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--line);
    }
    .topbar-inner {
      max-width: 1380px; margin: 0 auto; padding: 10px 16px;
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
    }
    .top-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .top-right { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
    .status-chip {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 4px 10px; border-radius: 999px; font-size: 0.74rem; font-weight: 600;
      background: var(--green-bg); color: var(--green); border: 1px solid var(--green-bd);
    }
    .live-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--green); }
    .icon-btn {
      width: 36px; height: 36px; padding: 0; border-radius: 9px;
      background: var(--surface); border: 1px solid var(--line); color: var(--ink-2);
      display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
    }
    .icon-btn:hover { background: var(--surface-2); }

    /* Account Switcher & Admin Toolbar */
    .subbar {
      background: var(--surface); border-bottom: 1px solid var(--line);
    }
    .subbar-inner {
      max-width: 1380px; margin: 0 auto; padding: 10px 16px;
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
    }
    .acc-select-wrap { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 200px; max-width: 320px; }
    .acc-select-wrap select { height: 38px; font-size: 0.88rem; font-weight: 600; padding: 0 10px; }
    .admin-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }

    /* ── Main Container ────────────────────────────────────────────────────── */
    .container {
      max-width: 1380px; margin: 0 auto;
      padding: 16px 16px calc(86px + env(safe-area-inset-bottom));
    }
    @media (min-width: 769px) {
      .container { padding: 24px 20px 60px; }
    }

    .attack-banner {
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      padding: 12px 14px; border-radius: var(--r); margin-bottom: 14px;
      background: var(--red-bg); border: 1px solid var(--red-bd); color: #991B1B;
      font-size: 0.84rem; font-weight: 600;
    }

    /* ── Executive Hero + KPI Layout (Mobile-First!) ───────────────────────── */
    .summary-layout {
      display: grid; grid-template-columns: 1fr; gap: 12px; margin-bottom: 18px;
    }
    @media (min-width: 900px) {
      .summary-layout { grid-template-columns: 1.15fr 1.85fr; gap: 14px; }
    }

    .hero-kpi {
      background: var(--obsidian); color: #FFFFFF;
      border-radius: var(--r-lg); padding: 20px;
      display: flex; flex-direction: column; justify-content: space-between;
      box-shadow: var(--shadow-sm);
    }
    .hero-kpi-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
    .hero-kpi-label { font-size: 0.78rem; font-weight: 500; color: #94A3B8; }
    .hero-kpi-tag {
      font-size: 0.7rem; font-weight: 600; padding: 3px 8px; border-radius: 999px;
      background: rgba(16, 185, 129, 0.16); color: #6EE7B7;
    }
    .hero-kpi-val {
      font-size: 2.15rem; font-weight: 700; letter-spacing: -0.035em; line-height: 1.05;
      color: #FFFFFF; margin-bottom: 12px;
    }
    .hero-breakdown {
      display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
      padding-top: 12px; border-top: 1px solid rgba(255, 255, 255, 0.12);
      font-size: 0.78rem; color: #CBD5E1;
    }
    .hero-breakdown strong { color: #FFFFFF; font-weight: 600; }

    .kpi-grid {
      display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px;
    }
    @media (min-width: 900px) {
      .kpi-grid { gap: 12px; }
    }
    .kpi {
      background: var(--surface); border: 1px solid var(--line);
      border-radius: var(--r); padding: 14px 15px; box-shadow: var(--shadow-xs);
    }
    .kpi-label {
      font-size: 0.74rem; color: var(--muted); font-weight: 500; margin-bottom: 6px;
      display: flex; align-items: center; justify-content: space-between; gap: 6px;
    }
    .info-q {
      width: 18px; height: 18px; border-radius: 999px; border: 1px solid var(--line-strong);
      background: var(--surface-2); color: var(--muted); font-size: 0.7rem; font-weight: 700;
      display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
      flex-shrink: 0; padding: 0; line-height: 1; font-family: inherit;
    }
    .info-q:hover { border-color: var(--ink); color: var(--ink); }
    .hero-kpi .info-q {
      background: rgba(255, 255, 255, 0.1); border-color: rgba(255, 255, 255, 0.25); color: #E2E8F0;
    }
    .hero-kpi .info-q:hover { background: rgba(255, 255, 255, 0.2); color: #FFF; }

    /* Mobile-friendly Info Sheet / Modal */
    .info-backdrop {
      position: fixed; inset: 0; z-index: 100; background: rgba(15, 23, 42, 0.45);
      display: flex; align-items: flex-end; justify-content: center; padding: 14px;
    }
    @media (min-width: 640px) { .info-backdrop { align-items: center; } }
    .info-modal {
      width: 100%; max-width: 430px; background: var(--surface); border: 1px solid var(--line);
      border-radius: 16px; padding: 20px; box-shadow: 0 24px 50px rgba(15, 23, 42, 0.25);
    }
    .info-modal h3 { margin: 0 0 8px; font-size: 1rem; font-weight: 700; color: var(--ink); }
    .info-modal p { margin: 0 0 12px; font-size: 0.86rem; color: var(--ink-2); line-height: 1.55; }
    .info-formula {
      background: var(--surface-2); border: 1px solid var(--line); border-radius: 10px;
      padding: 11px 13px; font-size: 0.8rem; color: var(--ink); line-height: 1.55; margin-bottom: 14px;
    }
    .kpi-val { font-size: 1.38rem; font-weight: 700; letter-spacing: -0.025em; line-height: 1.15; color: var(--ink); }
    .kpi-val.is-red { color: var(--red); }
    .kpi-val.is-green { color: var(--green); }
    .kpi-sub { font-size: 0.74rem; color: var(--muted); margin-top: 4px; line-height: 1.3; }
    .bar-track { height: 4px; background: var(--line); border-radius: 99px; margin-top: 8px; overflow: hidden; }
    .bar-fill { height: 100%; background: var(--obsidian); border-radius: 99px; }

    /* ── Desktop Tabs (hidden on mobile where Bottom Nav takes over) ───────── */
    .desktop-tabs {
      display: none; gap: 6px; margin-bottom: 14px;
      border-bottom: 1px solid var(--line); padding-bottom: 10px;
    }
    @media (min-width: 769px) { .desktop-tabs { display: flex; } }
    .tab-btn {
      background: transparent; border: 1px solid transparent; color: var(--muted);
      padding: 7px 14px; border-radius: 8px; font-weight: 600; font-size: 0.85rem;
      cursor: pointer; font-family: inherit; transition: all .14s;
    }
    .tab-btn:hover { color: var(--ink); background: var(--surface); }
    .tab-btn.active { background: var(--obsidian); color: #FFF; }

    /* ── Mobile Bottom Navigation Bar ──────────────────────────────────────── */
    .mobile-nav {
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 50;
      background: rgba(255, 255, 255, 0.96); backdrop-filter: blur(12px);
      border-top: 1px solid var(--line);
      padding: 6px 10px calc(6px + env(safe-area-inset-bottom));
      display: flex; justify-content: space-around; gap: 4px;
    }
    @media (min-width: 769px) { .mobile-nav { display: none; } }
    .mnav-btn {
      flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 3px; padding: 6px 4px; border-radius: 10px; border: none; background: transparent;
      color: var(--muted); font-family: inherit; font-size: 0.7rem; font-weight: 600; cursor: pointer;
    }
    .mnav-btn.active { color: var(--obsidian); background: var(--bg); }
    .mnav-btn svg { width: 20px; height: 20px; }

    /* ── Panels, Search & Manual Ban ───────────────────────────────────────── */
    .panel {
      background: var(--surface); border: 1px solid var(--line);
      border-radius: var(--r-lg); box-shadow: var(--shadow-xs);
      overflow: hidden; margin-bottom: 14px;
    }
    .panel-head {
      padding: 14px 16px; border-bottom: 1px solid var(--line);
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
    }
    .panel-title { font-size: 0.95rem; font-weight: 700; color: var(--ink); }
    .panel-sub { font-size: 0.76rem; color: var(--muted); margin-top: 2px; }
    .panel-body { padding: 16px; }

    .toolbar-row {
      padding: 12px 16px; border-bottom: 1px solid var(--line); background: var(--surface-2);
      display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
    }
    .toolbar-row .input { height: 38px; font-size: 0.86rem; flex: 1; min-width: 150px; }

    .filter-bar {
      padding: 10px 16px; border-bottom: 1px solid var(--line); background: var(--surface-2);
      display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
    }
    .select-sm {
      width: auto; max-width: 100%; flex: 0 0 auto;
      height: 34px; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: 8px;
      background: var(--surface); color: var(--ink); font-family: inherit; font-size: 0.79rem; font-weight: 500;
      cursor: pointer; outline: none;
    }
    .select-sm:focus { border-color: var(--obsidian); }
    .filter-spacer { flex: 1; min-width: 8px; }
    .count-pill {
      display: inline-flex; align-items: center; height: 28px; padding: 0 9px; border-radius: 99px;
      background: var(--surface); border: 1px solid var(--line-strong); color: var(--ink-2);
      font-size: 0.74rem; font-weight: 600; white-space: nowrap;
    }
    .aud-box {
      margin-top: 8px; padding-top: 8px; border-top: 1px dashed rgba(15, 23, 42, 0.14);
    }
    .aud-head {
      display: flex; justify-content: space-between; align-items: center; gap: 6px;
      font-size: 0.71rem; color: var(--ink-2); margin-bottom: 5px;
    }
    .aud-track {
      height: 6px; background: rgba(15, 23, 42, 0.1); border-radius: 99px; overflow: hidden;
    }
    .aud-fill {
      height: 100%; border-radius: 99px; transition: width 0.35s ease;
    }
    .aud-fill.is-amber { background: var(--amber); }
    .aud-fill.is-red { background: var(--red); }
    .aud-fill.is-green { background: var(--green); }
    .aud-sub {
      margin-top: 4px; font-size: 0.7rem; font-weight: 600; color: var(--ink-2);
    }
    .aud-sub.is-active { color: var(--green); }

    /* ── Desktop Table vs Mobile Cards ─────────────────────────────────────── */
    .desktop-table-wrap { display: none; width: 100%; overflow-x: auto; }
    .mobile-cards { display: flex; flex-direction: column; }
    @media (min-width: 769px) {
      .desktop-table-wrap { display: block; }
      .mobile-cards { display: none; }
    }

    table { width: 100%; border-collapse: collapse; font-size: 0.79rem; }
    th {
      text-align: left; padding: 9px 9px; font-size: 0.7rem; font-weight: 600;
      color: var(--muted); text-transform: uppercase; letter-spacing: 0.03em;
      background: var(--surface-2); border-bottom: 1px solid var(--line);
    }
    th.sortable { cursor: pointer; user-select: none; white-space: nowrap; transition: color .14s; }
    th.sortable:hover { color: var(--ink); }
    th.sortable.is-sorted { color: var(--ink); }
    .sort-ind { margin-left: 4px; font-size: 0.68rem; color: var(--ink); }
    td { padding: 9px 9px; border-bottom: 1px solid var(--line); vertical-align: middle; }
    .col-ip { min-width: 192px; max-width: 210px; overflow-wrap: anywhere; word-break: break-word; font-size: 0.76rem; }
    .col-reason { max-width: 260px; line-height: 1.35; overflow-wrap: anywhere; }
    .reason-main { color: var(--ink-2); font-weight: 500; }
    .reason-meta { font-size: 0.71rem; color: var(--muted); margin-top: 3px; line-height: 1.35; }
    .col-paths { max-width: 150px; overflow-wrap: anywhere; font-size: 0.73rem; color: var(--muted); }
    .col-date { white-space: nowrap; font-size: 0.75rem; color: var(--muted); }
    .col-act { white-space: nowrap; text-align: right; }
    tr:last-child td { border-bottom: none; }
    tbody tr:hover td { background: var(--surface-2); }

    /* Mobile Record Card */
    .m-card {
      padding: 14px 16px; border-bottom: 1px solid var(--line);
      display: flex; flex-direction: column; gap: 8px;
    }
    .m-card:last-child { border-bottom: none; }
    .m-card-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .m-ip { font-size: 0.94rem; font-weight: 600; color: var(--ink); letter-spacing: -0.01em; }
    .m-ip.is-blocked { color: var(--red); }
    .m-reason { font-size: 0.82rem; color: var(--ink-2); line-height: 1.4; }
    .m-meta {
      display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
      font-size: 0.75rem; color: var(--muted);
    }
    .m-tags { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .m-paths { font-size: 0.73rem; color: var(--muted); word-break: break-all; }

    /* Badges */
    .badge {
      display: inline-flex; align-items: center; gap: 4px;
      padding: 3px 8px; border-radius: 6px; font-size: 0.72rem; font-weight: 600; white-space: nowrap;
    }
    .b-red { background: var(--red-bg); color: var(--red); border: 1px solid var(--red-bd); }
    .b-green { background: var(--green-bg); color: var(--green); border: 1px solid var(--green-bd); }
    .b-amber { background: var(--amber-bg); color: var(--amber); border: 1px solid var(--amber-bd); }
    .b-blue { background: var(--blue-bg); color: var(--blue); border: 1px solid var(--blue-bd); }
    .b-gray { background: #F1F5F9; color: #475569; border: 1px solid #E2E8F0; }

    .code-box {
      background: #F8FAFC; border: 1px solid var(--line-strong); border-radius: 10px;
      padding: 12px 14px; font-size: 0.78rem; color: var(--ink);
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      word-break: break-all;
    }
    .form-grid { display: grid; grid-template-columns: 1fr; gap: 12px; }
    @media (min-width: 769px) { .form-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }

    .empty { text-align: center; padding: 34px 16px; color: var(--muted); font-size: 0.86rem; }
    .toast {
      position: fixed; left: 50%; bottom: calc(74px + env(safe-area-inset-bottom));
      transform: translateX(-50%); z-index: 90;
      background: var(--obsidian); color: #FFF; padding: 10px 16px;
      border-radius: 10px; font-size: 0.83rem; font-weight: 500;
      box-shadow: 0 10px 25px rgba(15, 23, 42, 0.25); max-width: 90vw; text-align: center;
    }
    @media (min-width: 769px) {
      .toast { left: auto; right: 20px; bottom: 20px; transform: none; }
    }
  </style>
</head>
<body>
  <!-- LOGIN VIEW -->
  <div id="login-view" class="login-wrap">
    <div class="login-card">
      <div class="brand-mark">
        <div class="logo-box">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
        </div>
        <div>
          <div class="brand-name">${brand}</div>
          <div class="brand-sub">${agency}</div>
        </div>
      </div>
      <h1>Hesabınıza Giriş Yapın</h1>
      <p class="lead">Kampanyanızdaki engellenen sahte tıklamaları ve koruma durumunu canlı izleyin.</p>
      <div id="login-err" class="err-box hidden"></div>
      <form id="login-form">
        <div class="field">
          <label for="u-in">Kullanıcı Adı</label>
          <input id="u-in" class="input" type="text" autocomplete="username" autocapitalize="none" placeholder="Kullanıcı adınız" required />
        </div>
        <div class="field">
          <label for="p-in">Şifre</label>
          <div class="pw-wrap">
            <input id="p-in" class="input" type="password" autocomplete="current-password" placeholder="••••••••" required />
            <button type="button" id="pw-toggle" class="pw-toggle" aria-label="Şifreyi Göster / Gizle" title="Şifreyi Göster / Gizle">
              <svg id="eye-open" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              <svg id="eye-off" class="hidden" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
            </button>
          </div>
        </div>
        <button id="login-btn" type="submit" class="btn btn-primary btn-lg" style="margin-top:6px;">Giriş Yap</button>
      </form>
    </div>
    <div class="login-footer">${agency} • Google Ads Tıklama Koruma Sistemi</div>
  </div>

  <!-- APP VIEW -->
  <div id="app-view" class="hidden">
    <header class="topbar">
      <div class="topbar-inner">
        <div class="top-left">
          <div class="logo-box" style="width:32px;height:32px;border-radius:8px;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
          </div>
          <div style="min-width:0;">
            <div id="header-account-title" class="brand-name" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${brand}</div>
            <div id="role-subtitle" class="brand-sub">${agency}</div>
          </div>
        </div>
        <div class="top-right">
          <span class="status-chip"><span class="live-dot"></span> Canlı</span>
          <button id="btn-refresh" class="icon-btn" title="Yenile" aria-label="Yenile">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>
          </button>
          <button id="btn-logout" class="icon-btn" title="Çıkış" aria-label="Çıkış">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          </button>
        </div>
      </div>
    </header>

    <!-- Admin Subbar (Account Switcher + Quick Actions) -->
    <div id="admin-subbar" class="subbar hidden">
      <div class="subbar-inner">
        <div class="acc-select-wrap">
          <select id="account-select" aria-label="Hesap Seç"></select>
        </div>
        <div class="admin-actions">
          <button id="btn-preview-client" class="btn btn-outline btn-sm">Müşteri Görünümü</button>
          <button id="btn-sync" class="btn btn-primary btn-sm">Senkronize Et</button>
          <a id="btn-csv" class="btn btn-outline btn-sm" href="#">İade CSV</a>
        </div>
      </div>
    </div>

    <main class="container">
      <div id="attack-banner" class="attack-banner hidden">
        <span>Bu Hesapta Aktif Saldırı Dalgası — Hesap Bazlı Sıkı Mod (45+ puan anında ban) devrede.</span>
        <span id="attack-until" class="mono" style="font-size:0.78rem;"></span>
      </div>

      <div id="ads-err-banner" class="err-box hidden"></div>

      <!-- Executive Summary: Hero Savings + 2x2 KPIs -->
      <section class="summary-layout">
        <div class="hero-kpi">
          <div>
            <div class="hero-kpi-top">
              <span class="hero-kpi-label" style="display:inline-flex;align-items:center;gap:6px;">
                Kurtarılan Tahmini Bütçe (30 Gün)
                <button type="button" class="info-q" onclick="openInfo('saved')" aria-label="Nasıl hesaplanır?">?</button>
              </span>
              <span class="hero-kpi-tag">3 Katmanlı Ortak Kalkan</span>
            </div>
            <div id="k-saved" class="hero-kpi-val">—</div>
          </div>
          <div class="hero-breakdown">
            <span>Google Filtre: <strong id="k-saved-google">—</strong></span>
            <span>IP Kalkanı: <strong id="k-saved-getpin">—</strong></span>
            <span>Ort. TBM: <strong id="k-avg-cpc">—</strong></span>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi">
            <div class="kpi-label"><span>Aktif Banlı IP</span><button type="button" class="info-q" onclick="openInfo('blocked')" aria-label="Bilgi">?</button></div>
            <div id="k-blocked" class="kpi-val is-red">—</div>
            <div id="k-blocked-sub" class="kpi-sub">500 kota • 3 Havuzlu Akıllı FIFO</div>
            <div class="bar-track"><div id="k-blocked-bar" class="bar-fill" style="width:0%"></div></div>
          </div>
          <div class="kpi">
            <div class="kpi-label"><span>Engellenen Sahte Tık</span><button type="button" class="info-q" onclick="openInfo('invalid')" aria-label="Bilgi">?</button></div>
            <div id="k-invalid" class="kpi-val">—</div>
            <div id="k-invalid-sub" class="kpi-sub">Son 30 gün</div>
          </div>
          <div class="kpi">
            <div class="kpi-label"><span>Geçersiz Tık Oranı</span><button type="button" class="info-q" onclick="openInfo('rate')" aria-label="Bilgi">?</button></div>
            <div id="k-rate" class="kpi-val">—</div>
            <div id="k-rate-sub" class="kpi-sub">Son 7g: —</div>
          </div>
          <div class="kpi">
            <div class="kpi-label"><span>90g İzlenen IP</span><button type="button" class="info-q" onclick="openInfo('tracked')" aria-label="Bilgi">?</button></div>
            <div id="k-tracked" class="kpi-val is-green">—</div>
            <div id="k-tracked-sub" class="kpi-sub">0 gerçek arama müşterisi</div>
          </div>
        </div>
      </section>

      <!-- 3-Tier Concentric Defense Live Strip -->
      <section class="panel" style="margin-bottom:14px;padding:14px 16px;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
          <div style="font-size:0.84rem;font-weight:700;color:var(--ink);">3 Katmanlı Ortak Savunma Mimarisi (90 Gün Hafıza • IPv6 /64 • Çoklu Hesap Ortak Etiket)</div>
          <span id="k-perm-badge" class="badge b-gray mono">Kalıcı Kasa: 0 IP</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;">
          <div style="padding:10px 12px;border-radius:10px;background:var(--blue-bg);border:1px solid var(--blue-bd);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <span style="font-size:0.78rem;font-weight:700;color:var(--blue);">Katman 1 • Anlık IP Kalkanı</span>
              <strong id="t-c1" class="mono" style="font-size:0.86rem;color:var(--blue);">0</strong>
            </div>
            <div style="font-size:0.73rem;color:var(--ink-2);line-height:1.4;">&lt;3 sn aramasız kaçış &amp; Saldırı Modu • Tarayıcıya leke sürmez, 500 kotasında ilk döner.</div>
          </div>
          <div style="padding:10px 12px;border-radius:10px;background:var(--amber-bg);border:1px solid var(--amber-bd);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <span style="font-size:0.78rem;font-weight:700;color:var(--amber);">Katman 2 • 30 Gün Kilidi</span>
              <strong id="t-c2" class="mono" style="font-size:0.86rem;color:var(--amber);">0</strong>
            </div>
            <div style="font-size:0.73rem;color:var(--ink-2);line-height:1.4;">90g içinde 2. tık, Sabit Wi-Fi (1. tık), Sayfa gezintisi • Tüm hesaplarda 30g + IP ban.</div>
            <div class="aud-box">
              <div class="aud-head">
                <span>Google Ads Kitle (Min. 100)</span>
                <strong id="aud-t2-text" class="mono">— / 100</strong>
              </div>
              <div class="aud-track"><div id="aud-t2-bar" class="aud-fill is-amber" style="width:0%"></div></div>
              <div id="aud-t2-sub" class="aud-sub">Kitle bilgisi yükleniyor...</div>
            </div>
          </div>
          <div style="padding:10px 12px;border-radius:10px;background:var(--red-bg);border:1px solid var(--red-bd);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <span style="font-size:0.78rem;font-weight:700;color:var(--red);">Katman 3 • 540 Gün Çelik Kasa</span>
              <strong id="t-c3" class="mono" style="font-size:0.86rem;color:var(--red);">0</strong>
            </div>
            <div style="font-size:0.73rem;color:var(--ink-2);line-height:1.4;">Bot, VPN, Uçak Modu, Sabit Wi-Fi 2. tık, 3+ tık, Çoklu Hesap • 1,5 yıl kurtuluş yok.</div>
            <div class="aud-box">
              <div class="aud-head">
                <span>Google Ads Kitle (Min. 100)</span>
                <strong id="aud-t3-text" class="mono">— / 100</strong>
              </div>
              <div class="aud-track"><div id="aud-t3-bar" class="aud-fill is-red" style="width:0%"></div></div>
              <div id="aud-t3-sub" class="aud-sub">Kitle bilgisi yükleniyor...</div>
            </div>
          </div>
        </div>
      </section>

      <!-- Desktop Tabs -->
      <div class="desktop-tabs">
        <button class="tab-btn active" data-tab="blocked">Banlı IP'ler (<span id="t-blocked-c">0</span>)</button>
        <button class="tab-btn" data-tab="traffic">Canlı Trafik (<span id="t-traffic-c">0</span>)</button>
        <button id="tab-leads-btn" class="tab-btn hidden" data-tab="leads">Aramalar &amp; Ciro (<span id="t-leads-c">0</span>)</button>
        <button id="tab-admin-btn" class="tab-btn hidden" data-tab="admin">Müşteri &amp; Kurulum</button>
      </div>

      <!-- TAB 1: Blocked IPs -->
      <section id="tab-blocked" class="panel">
        <div class="panel-head">
          <div>
            <div class="panel-title">Google Ads Aktif Engelli IP'ler</div>
            <div class="panel-sub" id="camp-meta">Yükleniyor...</div>
          </div>
          <input id="search-blocked" class="input" style="height:36px;max-width:240px;font-size:0.84rem;" placeholder="IP, şehir veya sebep ara..." />
        </div>

        <div class="filter-bar">
          <select id="filter-b-scope" class="select-sm" aria-label="Kapsam filtresi">
            <option value="local">Bu Hesap (0)</option>
            <option value="all">Ortak Ağ Dahil Tümü (0)</option>
            <option value="network">Sadece Ortak Ağ (0)</option>
          </select>
          <select id="filter-b-tier" class="select-sm" aria-label="Katman filtresi">
            <option value="all">Tüm Katmanlar</option>
            <option value="1">Katman 1 (Anlık IP)</option>
            <option value="2">Katman 2 (30g)</option>
            <option value="3">Katman 3 (540g)</option>
          </select>
          <select id="filter-b-net" class="select-sm" aria-label="Ağ filtresi">
            <option value="all">Tüm Ağlar</option>
            <option value="MOBILE">Mobil Veri</option>
            <option value="FIXED_WIFI">Sabit Hat / Wi-Fi</option>
            <option value="VPN_DC">VPN / Veri Merkezi</option>
            <option value="FOREIGN">Yurt Dışı</option>
            <option value="IPV6">IPv6 /64 Bloğu</option>
            <option value="OTHER">Diğer Operatör</option>
          </select>
          <select id="filter-b-source" class="select-sm admin-col hidden" aria-label="Kaynak hesap filtresi">
            <option value="all">Tüm Kaynaklar</option>
          </select>
          <select id="filter-b-date" class="select-sm" aria-label="Tarih filtresi">
            <option value="all">Tüm Tarihler</option>
            <option value="today">Bugün</option>
            <option value="7d">Son 7 Gün</option>
            <option value="30d">Son 30 Gün</option>
          </select>
          <select id="sort-blocked" class="select-sm" aria-label="Sıralama">
            <option value="newest">Tarih: En Yeni ↓</option>
            <option value="oldest">Tarih: En Eski ↑</option>
            <option value="tier_desc">Katman: Yüksek → Düşük</option>
            <option value="tier_asc">Katman: Düşük → Yüksek</option>
            <option value="risk_desc">Risk: Yüksek → Düşük</option>
            <option value="risk_asc">Risk: Düşük → Yüksek</option>
            <option value="clicks_desc">Tık: Çok → Az</option>
            <option value="clicks_asc">Tık: Az → Çok</option>
            <option value="ip_asc">IP: A → Z</option>
            <option value="ip_desc">IP: Z → A</option>
            <option value="net_asc">Ağ: A → Z</option>
            <option value="net_desc">Ağ: Z → A</option>
            <option class="admin-opt" value="source_asc">Kaynak: A → Z</option>
            <option class="admin-opt" value="source_desc">Kaynak: Z → A</option>
          </select>
          <div class="filter-spacer"></div>
          <span id="blocked-count-pill" class="count-pill mono">0 kayıt</span>
          <button id="btn-reset-blocked" type="button" class="btn btn-outline btn-sm">Sıfırla</button>
          <button id="btn-export-blocked" type="button" class="btn btn-outline btn-sm">CSV İndir</button>
        </div>

        <div id="manual-ban-box" class="toolbar-row hidden">
          <input id="manual-ip" class="input mono" placeholder="Manuel IP banla (ör. 1.2.3.4)" />
          <input id="manual-reason" class="input" placeholder="Sebep (opsiyonel)" />
          <button id="btn-manual-ban" class="btn btn-danger-soft btn-sm">IP Banla</button>
        </div>

        <div class="desktop-table-wrap">
          <table>
            <thead>
              <tr>
                <th class="sortable" data-sort-b="ip">IP / Blok<span class="sort-ind"></span></th>
                <th class="sortable" data-sort-b="tier">Katman<span class="sort-ind"></span></th>
                <th class="sortable admin-col hidden" data-sort-b="source">Kaynak<span class="sort-ind"></span></th>
                <th class="sortable" data-sort-b="net">Ağ<span class="sort-ind"></span></th>
                <th>Konum</th>
                <th class="sortable" data-sort-b="clicks">Tık<span class="sort-ind"></span></th>
                <th class="sortable" data-sort-b="risk">Risk<span class="sort-ind"></span></th>
                <th>Sebep</th>
                <th class="sortable" data-sort-b="date">Tarih<span class="sort-ind"></span></th>
                <th class="admin-col hidden">İşlem</th>
              </tr>
            </thead>
            <tbody id="blocked-tbody"><tr><td colspan="10" class="empty">Yükleniyor...</td></tr></tbody>
          </table>
        </div>
        <div id="blocked-cards" class="mobile-cards"><div class="empty">Yükleniyor...</div></div>
      </section>

      <!-- TAB 2: Traffic -->
      <section id="tab-traffic" class="panel hidden">
        <div class="panel-head">
          <div>
            <div class="panel-title">Canlı Reklam Trafiği (90 Gün Hafıza)</div>
            <div class="panel-sub">Yalnızca seçili hesabın trafiğini gösterir; telefon araması (tel:) yapan müşteriler korunur.</div>
          </div>
          <input id="search-traffic" class="input" style="height:36px;max-width:240px;font-size:0.84rem;" placeholder="IP, sayfa veya sebep ara..." />
        </div>

        <div class="filter-bar">
          <select id="filter-t-status" class="select-sm" aria-label="Durum filtresi">
            <option value="all">Tüm Durumlar</option>
            <option value="customer">Katman 0 • Müşteri</option>
            <option value="watching">İzleniyor (Temiz)</option>
            <option value="banned">Sadece Banlılar</option>
            <option value="tier1">Katman 1 (Anlık IP)</option>
            <option value="tier2">Katman 2 (30g)</option>
            <option value="tier3">Katman 3 (540g)</option>
          </select>
          <select id="filter-t-net" class="select-sm" aria-label="Ağ filtresi">
            <option value="all">Tüm Ağlar</option>
            <option value="MOBILE">Mobil Veri</option>
            <option value="FIXED_WIFI">Sabit Hat / Wi-Fi</option>
            <option value="VPN_DC">VPN / Veri Merkezi</option>
            <option value="FOREIGN">Yurt Dışı</option>
            <option value="IPV6">IPv6 /64 Bloğu</option>
            <option value="OTHER">Diğer Operatör</option>
          </select>
          <select id="filter-t-date" class="select-sm" aria-label="Tarih filtresi">
            <option value="all">Tüm Tarihler (90g)</option>
            <option value="today">Bugün</option>
            <option value="7d">Son 7 Gün</option>
            <option value="30d">Son 30 Gün</option>
          </select>
          <select id="sort-traffic" class="select-sm" aria-label="Sıralama">
            <option value="newest">Tarih: En Yeni ↓</option>
            <option value="oldest">Tarih: En Eski ↑</option>
            <option value="risk_desc">Risk: Yüksek → Düşük</option>
            <option value="risk_asc">Risk: Düşük → Yüksek</option>
            <option value="clicks_desc">Tık: Çok → Az</option>
            <option value="clicks_asc">Tık: Az → Çok</option>
            <option value="tier_desc">Durum: Yüksek Katman → Düşük</option>
            <option value="tier_asc">Durum: Düşük Katman → Yüksek</option>
            <option value="dwell_asc">Süre: En Kısa → Uzun</option>
            <option value="dwell_desc">Süre: En Uzun → Kısa</option>
            <option value="ip_asc">IP: A → Z</option>
            <option value="ip_desc">IP: Z → A</option>
            <option value="net_asc">Ağ: A → Z</option>
            <option value="net_desc">Ağ: Z → A</option>
            <option class="admin-opt" value="source_asc">Kaynak: A → Z</option>
            <option class="admin-opt" value="source_desc">Kaynak: Z → A</option>
          </select>
          <div class="filter-spacer"></div>
          <span id="traffic-count-pill" class="count-pill mono">0 kayıt</span>
          <button id="btn-reset-traffic" type="button" class="btn btn-outline btn-sm">Sıfırla</button>
          <button id="btn-export-traffic" type="button" class="btn btn-outline btn-sm">CSV İndir</button>
        </div>

        <div class="desktop-table-wrap">
          <table>
            <thead>
              <tr>
                <th class="sortable" data-sort-t="ip">IP Adresi<span class="sort-ind"></span></th>
                <th class="sortable" data-sort-t="tier">Durum<span class="sort-ind"></span></th>
                <th class="sortable" data-sort-t="net">Ağ<span class="sort-ind"></span></th>
                <th class="sortable" data-sort-t="clicks">Tık / Süre<span class="sort-ind"></span></th>
                <th class="sortable" data-sort-t="risk">Risk<span class="sort-ind"></span></th>
                <th>Sebep</th>
                <th>Sayfalar</th>
                <th class="sortable" data-sort-t="date">Tarih<span class="sort-ind"></span></th>
                <th class="admin-col hidden">İşlem</th>
              </tr>
            </thead>
            <tbody id="traffic-tbody"><tr><td colspan="9" class="empty">Henüz kayıt yok.</td></tr></tbody>
          </table>
        </div>
        <div id="traffic-cards" class="mobile-cards"><div class="empty">Henüz kayıt yok.</div></div>
      </section>

      <!-- TAB 2B: Leads & Closed-Job Revenue (ROAS) — Enabled accounts only (Gebze) -->
      <section id="tab-leads" class="panel hidden">
        <div class="panel-head">
          <div>
            <div class="panel-title">Aramalar, Kapanan İşler &amp; Ciro (ROAS)</div>
            <div class="panel-sub">Site aramaları (tel:) ve direkt Google aramaları (CALLS) tek ekranda; onaylanan site aramaları Google Ads Offline Conversion olarak işlenir.</div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <button id="btn-sync-calls" type="button" class="btn btn-outline btn-sm admin-col hidden">Direkt Aramaları Tara</button>
          </div>
        </div>

        <div class="panel-body" style="padding-bottom:10px;border-bottom:1px solid var(--line);background:var(--surface-2);">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;">
            <div style="background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:12px;">
              <div style="font-size:0.74rem;color:var(--muted);font-weight:600;">Takip Edilen Arama</div>
              <div id="ld-k-total" class="kpi-val mono" style="margin-top:4px;">0</div>
              <div id="ld-k-sub" class="kpi-sub">Site: 0 • Direkt: 0</div>
            </div>
            <div style="background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:12px;">
              <div style="font-size:0.74rem;color:var(--muted);font-weight:600;">Kapanan İş / Boş (90g)</div>
              <div id="ld-k-won" class="kpi-val is-green mono" style="margin-top:4px;">0 iş</div>
              <div id="ld-k-lost" class="kpi-sub">Boş: 0 • Bekleyen: 0</div>
            </div>
            <div style="background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:12px;">
              <div style="font-size:0.74rem;color:var(--muted);font-weight:600;">Onaylı Ciro &amp; ROAS (30g)</div>
              <div id="ld-k-rev" class="kpi-val is-green mono" style="margin-top:4px;">₺0</div>
              <div id="ld-k-roas" class="kpi-sub">ROAS: —</div>
            </div>
            <div style="background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:12px;">
              <div style="font-size:0.74rem;color:var(--muted);font-weight:600;">Google Ads Offline Aktarım</div>
              <div id="ld-k-ads" class="kpi-val mono" style="margin-top:4px;">0</div>
              <div id="ld-k-ads-sub" class="kpi-sub">Sırada bekleyen: 0</div>
            </div>
          </div>

          <div id="ld-kw-wrap" class="hidden" style="margin-top:12px;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:10px 12px;">
            <div style="font-size:0.76rem;font-weight:700;color:var(--ink);margin-bottom:6px;">Kelime / Sayfa Bazlı İş Performansı</div>
            <div id="ld-kw-list" style="display:flex;flex-wrap:wrap;gap:6px;"></div>
          </div>
        </div>

        <div class="filter-bar">
          <select id="filter-l-status" class="select-sm" aria-label="Arama durumu filtresi">
            <option value="all">Tüm Aramalar</option>
            <option value="pending">Onay Bekleyenler</option>
            <option value="won">İş Aldım (Onaylı)</option>
            <option value="lost">Boş / Fiyat Sordu</option>
          </select>
          <select id="filter-l-source" class="select-sm" aria-label="Kaynak filtresi">
            <option value="all">Tüm Kaynaklar</option>
            <option value="site_tel">Site Araması (tel:)</option>
            <option value="ads_call">Direkt Reklam (CALLS)</option>
          </select>
          <div class="filter-spacer"></div>
          <span id="leads-count-pill" class="count-pill mono">0 arama</span>
        </div>

        <div class="desktop-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tarih / Saat</th>
                <th>Kaynak</th>
                <th>Kelime / Sayfa</th>
                <th>Durum &amp; Ciro</th>
                <th>Google Ads</th>
                <th>Hızlı İşaretle</th>
              </tr>
            </thead>
            <tbody id="leads-tbody"><tr><td colspan="6" class="empty">Henüz takip edilen arama yok.</td></tr></tbody>
          </table>
        </div>
        <div id="leads-cards" class="mobile-cards"><div class="empty">Henüz takip edilen arama yok.</div></div>
      </section>

      <!-- TAB 3: Admin Client & Script Manager -->
      <section id="tab-admin" class="hidden">
        <div class="panel">
          <div class="panel-head">
            <div>
              <div class="panel-title">Site Kurulum Kodu</div>
              <div class="panel-sub">Müşteri sitesinde &lt;/body&gt; öncesi 1 satır olarak eklenir.</div>
            </div>
          </div>
          <div class="panel-body">
            <div class="code-box">
              <code id="embed-code" class="mono"></code>
              <button id="btn-copy-embed" class="btn btn-primary btn-sm">Kopyala</button>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <div class="panel-title">Telegram Bot &amp; Kapanan İş Ayarları — <span id="tg-acc-name">Seçili Hesap</span></div>
              <div class="panel-sub">Tek ajans botu tüm müşterilere hizmet verir; her müşteri için kendi Telegram Chat ID'sini yukarıdan hesabı seçip girin.</div>
            </div>
            <span id="tg-status-badge" class="badge b-gray">Kontrol ediliyor...</span>
          </div>
          <div class="panel-body">
            <div style="font-size:0.77rem;color:var(--ink-2);line-height:1.5;margin-bottom:12px;padding:10px 12px;background:var(--surface-2);border:1px solid var(--line);border-radius:10px;">
              <strong>Kurulum:</strong> 1) Ajans için <strong>tek sefer</strong> <code>@BotFather</code> → <code>/newbot</code> ile bot token'ı alıp aşağıya yapıştırın ve <strong>Kaydet &amp; Webhook Bağla</strong>'ya basın. 2) Her müşteri (veya siz) o bota Telegram'dan <code>/start</code> yazar → bot o kişinin <strong>Chat ID</strong>'sini verir. 3) Yukarıdan ilgili müşteriyi seçip Chat ID'yi yapıştırın ve <strong>Test Mesajı Gönder</strong>'e basın.
            </div>
            <form id="tg-config-form">
              <div class="form-grid">
                <div class="field">
                  <label>Ajans Telegram Bot Token (<span id="tg-token-hint" class="mono">Tanımlı değil</span>)</label>
                  <input id="tg-bot-token" class="input mono" type="password" placeholder="123456789:ABCdef... (tek seferlik)" />
                </div>
                <div class="field">
                  <label><span id="tg-chat-label">Müşteri</span> Telegram Chat ID</label>
                  <input id="tg-chat-id" class="input mono" placeholder="Örn. 987654321" />
                </div>
                <div class="field">
                  <label>Offline Dönüşüm Aksiyonu (İkincil)</label>
                  <input id="tg-offline-id" class="input mono" readonly placeholder="Otomatik oluşturulacak" />
                </div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
                <button type="submit" class="btn btn-primary btn-sm" style="height:38px;">Kaydet &amp; Webhook Bağla</button>
                <button id="btn-tg-test" type="button" class="btn btn-outline btn-sm" style="height:38px;">Test Mesajı Gönder</button>
                <button id="btn-tg-weekly" type="button" class="btn btn-outline btn-sm" style="height:38px;">Haftalık Karneyi Şimdi Gönder</button>
                <button id="btn-ensure-offline" type="button" class="btn btn-outline btn-sm" style="height:38px;">Offline Aksiyonu Doğrula</button>
                <button id="btn-check-upload-auth" type="button" class="btn btn-outline btn-sm" style="height:38px;">Ads Aktarım Yetkisini Test Et</button>
              </div>
            </form>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <div class="panel-title">Seçili Müşteri Giriş Bilgilerini Güncelle</div>
              <div class="panel-sub">Yukarıda seçili olan hesabın kullanıcı adı ve şifresini tek tıkla değiştirin.</div>
            </div>
            <span id="qc-acc-badge" class="badge b-blue">—</span>
          </div>
          <div class="panel-body">
            <form id="quick-cred-form">
              <div class="form-grid">
                <div class="field"><label>Yeni Kullanıcı Adı</label><input id="qc-user" class="input mono" placeholder="kullaniciadi" required /></div>
                <div class="field"><label>Yeni Şifre (boş bırakılırsa değişmez)</label><input id="qc-pass" class="input" type="text" placeholder="Yeni şifre yazın" /></div>
                <div class="field" style="display:flex;align-items:flex-end;"><button type="submit" class="btn btn-primary btn-lg" style="height:46px;">Giriş Bilgilerini Güncelle</button></div>
              </div>
            </form>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <div class="panel-title">Müşteri Ekle / Gelişmiş Düzenle</div>
              <div class="panel-sub">Yeni müşteri eklemek veya mevcut müşterinin tüm ayarlarını düzenlemek için kullanın.</div>
            </div>
          </div>
          <div class="panel-body">
            <form id="client-form">
              <div class="form-grid">
                <div class="field"><label>Kısa ID</label><input id="cf-id" class="input mono" placeholder="kartal" required /></div>
                <div class="field"><label>Müşteri Adı</label><input id="cf-name" class="input" placeholder="Kartal Çekici" required /></div>
                <div class="field"><label>Web Sitesi</label><input id="cf-domain" class="input" placeholder="kartalcekici.com" /></div>
                <div class="field"><label>Customer ID</label><input id="cf-cid" class="input mono" placeholder="123-456-7890" required /></div>
                <div class="field"><label>Campaign ID</label><input id="cf-camp" class="input mono" placeholder="24538258041" required /></div>
                <div class="field"><label>Google Ads AW Etiketi</label><input id="cf-aw" class="input mono" placeholder="AW-18592243052" /></div>
                <div class="field"><label>Güvenli İller</label><input id="cf-regions" class="input" placeholder="İstanbul, Kocaeli" /></div>
                <div class="field"><label>Müşteri Kullanıcı Adı</label><input id="cf-user" class="input mono" placeholder="kartal" required /></div>
                <div class="field"><label>Müşteri Şifresi</label><input id="cf-pass" class="input" placeholder="Yeni şifre" /></div>
                <div class="field" style="display:flex;align-items:flex-end;"><button type="submit" class="btn btn-primary btn-lg" style="height:46px;">Kaydet</button></div>
              </div>
            </form>
            <div class="desktop-table-wrap" style="margin-top:16px;">
              <table>
                <thead><tr><th>ID</th><th>Müşteri</th><th>Domain</th><th>Customer ID</th><th>AW Etiket</th><th>Giriş Adı</th><th class="col-act">İşlem</th></tr></thead>
                <tbody id="clients-tbody"></tbody>
              </table>
            </div>
            <div id="clients-cards" class="mobile-cards" style="margin-top:14px;border-top:1px solid var(--line);"></div>
          </div>
        </div>
      </section>
    </main>

    <!-- Mobile Bottom Navigation -->
    <nav class="mobile-nav" aria-label="Alt Menü">
      <button class="mnav-btn active" data-tab="blocked">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="9" y1="9" x2="15" y2="15"/><line x1="15" y1="9" x2="9" y2="15"/></svg>
        <span>Banlı IP (<span id="m-blocked-c">0</span>)</span>
      </button>
      <button class="mnav-btn" data-tab="traffic">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
        <span>Trafik (<span id="m-traffic-c">0</span>)</span>
      </button>
      <button id="mnav-leads-btn" class="mnav-btn hidden" data-tab="leads">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
        <span>Aramalar (<span id="m-leads-c">0</span>)</span>
      </button>
      <button id="mnav-admin-btn" class="mnav-btn hidden" data-tab="admin">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        <span>Yönetim</span>
      </button>
    </nav>
  </div>

  <div id="info-backdrop" class="info-backdrop hidden" onclick="if(event.target===this)closeInfo()">
    <div class="info-modal" role="dialog" aria-modal="true">
      <h3 id="info-title">Bilgi</h3>
      <p id="info-desc"></p>
      <div id="info-formula" class="info-formula mono hidden"></div>
      <button type="button" class="btn btn-primary btn-lg" style="height:40px;" onclick="closeInfo()">Anladım</button>
    </div>
  </div>

  <div id="toast" class="toast hidden"></div>

  <script>
    let ME = null;
    let CURRENT_ACC = null;
    let LAST_DATA = null;
    let CLIENT_PREVIEW = false;
    let AUTH_TOKEN = '';
    try { AUTH_TOKEN = sessionStorage.getItem('gp_guard_tok') || ''; } catch {}

    const $ = (id) => document.getElementById(id);

    $('pw-toggle').addEventListener('click', () => {
      const inp = $('p-in');
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      $('eye-open').classList.toggle('hidden', show);
      $('eye-off').classList.toggle('hidden', !show);
    });

    function showToast(msg) {
      const t = $('toast');
      t.textContent = msg;
      t.classList.remove('hidden');
      clearTimeout(window.__toastT);
      window.__toastT = setTimeout(() => t.classList.add('hidden'), 3000);
    }

    window.closeInfo = function () {
      $('info-backdrop').classList.add('hidden');
    };

    window.openInfo = function (key) {
      const s = LAST_DATA?.summary || {};
      const cpc = Number(s.avgCpc || 0).toFixed(2);
      const inv = Number(s.googleInvalidClicks30d || 0);
      const blk = Number(s.activeBlockedIps || 0);
      const localBlk = Number(s.localBlockedIps != null ? s.localBlockedIps : blk);
      const netBlk = Math.max(0, blk - localBlk);
      const gSaved = Number(s.googleSavedTry || 0).toLocaleString('tr-TR');
      const pSaved = Number(s.getpinSavedTry || 0).toLocaleString('tr-TR');
      const tot = Number(s.estimatedSavedTry || 0).toLocaleString('tr-TR');

      const map = {
        saved: {
          title: 'Kurtarılan Tahmini Bütçe Nasıl Hesaplanır?',
          desc: 'Son 30 günde bu hesabın bütçesinden boşa çıkması önlenen tahmini tutardır: (1) Google Ads tarafından geçersiz sayılıp faturalanmayan tıklamalar, (2) Yalnızca bu hesaptan yakalanan yerel banlı IP adreslerinin önlenen tekrar tıklamaları (diğer sitelerden gelen ortak ağ banları bütçeyi şişirmemek için dahil edilmez).',
          formula:
            'Google Filtre: ' + inv + ' sahte tık × ₺' + cpc + ' Ort. TBM = ₺' + gSaved + '\\n' +
            'IP Kalkanı:    ' + localBlk + ' yerel banlı IP × 2 önlenen tık × ₺' + cpc + ' = ₺' + pSaved + '\\n' +
            'Toplam Tahmini Koruma = ₺' + tot
        },
        blocked: {
          title: 'Bu Hesap Banlı IP & Ortak Ağ 500 Kotası',
          desc: 'Ana sayı bu siteden yakalanan yerel saldırgan IP sayısını gösterir. Ortak Ağ Kalkanı sayesinde diğer yönetilen sitelerde yakalanan saldırganlar da Google Ads kampanyanızda proaktif engellenir. 500 kota dolduğunda önce Katman 1 geçici mobil IP\\x27ler (IPv4 ve mobil IPv6 /64), sonra Katman 2 mobil IP\\x27ler döner; Katman 3, Sabit Wi-Fi ve VPN blokları VIP kasada korunur.',
          formula: 'Bu Hesap: ' + localBlk + ' IP (K1: ' + (s.localTier1Count || 0) + ' · K2: ' + (s.localTier2Count || 0) + ' · K3: ' + (s.localTier3Count || 0) + ')\\nOrtak Ağ Kalkanı: +' + netBlk + ' IP • Google Ads Aktif Toplam: ' + blk + ' / ' + (s.maxIpBlocks || 500) + ' (VIP Havuz: ' + (s.permanentPoolCount || 0) + ' IP)'
        },
        invalid: {
          title: 'Engellenen Sahte Tık (Son 30 Gün)',
          desc: 'Son 30 günde botlar, otomatik yazılımlar veya mükerrer saldırılar nedeniyle Google Ads tarafından geçersiz sayılıp reklam bütçenizden düşülmeyen (ücretsiz engellenen) tıklama sayısıdır.',
          formula: 'Son 30 gün: ' + inv + ' sahte tık engellendi (Geçerli tıklama: ' + (s.googleValidClicks30d || 0) + ')'
        },
        rate: {
          title: 'Geçersiz Tık Oranı (%)',
          desc: 'Reklamınıza gelen tüm tıklamaların yüzde kaçının sahte/geçersiz olduğunu gösterir. Bu oran yüksekse sektörde yoğun rakip veya bot tıklaması var demektir; IP Kalkanı bu trafiği temizlemek için devrededir.',
          formula: 'Formül: Geçersiz Tık ÷ (Geçerli Tık + Geçersiz Tık) = %' + ((s.googleInvalidRate30d || 0) * 100).toFixed(1)
        },
        tracked: {
          title: '90 Gün İzlenen IP & Gerçek Arama Müşterisi',
          desc: 'Son 90 günde reklamınızdan gelen tüm ziyaretçiler ortak hafızada izlenir. Yalnızca telefon araması (tel:) butonuna basan gerçek müşteriler korunur (WhatsApp dokunulmazlık vermez; arama butonunu suistimal edenler Katman 3\\x27e yükseltilir).',
          formula: '90g İzlenen: ' + (s.totalTrackedIps || 0) + ' IP • Gerçek arama müşterisi: ' + (s.safeCustomers || 0)
        }
      };

      const item = map[key];
      if (!item) return;
      $('info-title').textContent = item.title;
      $('info-desc').textContent = item.desc;
      if (item.formula) {
        $('info-formula').style.whiteSpace = 'pre-line';
        $('info-formula').textContent = item.formula;
        $('info-formula').classList.remove('hidden');
      } else {
        $('info-formula').classList.add('hidden');
      }
      $('info-backdrop').classList.remove('hidden');
    };

    function esc(s) {
      return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }

    function fmtDate(ms) {
      if (!ms) return '—';
      try {
        return new Date(ms).toLocaleString('tr-TR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' });
      } catch { return '—'; }
    }

    function netBadge(type, label) {
      const map = { VPN_DC: 'b-red', FOREIGN: 'b-red', MOBILE: 'b-blue', FIXED_WIFI: 'b-amber', OTHER: 'b-gray' };
      return '<span class="badge ' + (map[type] || 'b-gray') + '">' + esc(label || type) + '</span>';
    }

    function scoreBadge(score) {
      const cls = score >= 60 ? 'b-red' : score >= 35 ? 'b-amber' : 'b-green';
      return '<span class="badge ' + cls + ' mono">' + score + '/100</span>';
    }

    function tierBadge(tier, converted, bannedInAds) {
      if (converted) return '<span class="badge b-green">Katman 0 · Müşteri</span>';
      if (!bannedInAds) return '<span class="badge b-gray">90g İzleme</span>';
      const t = Number(tier || 0);
      if (t >= 3) return '<span class="badge b-red">Katman 3 · 540g</span>';
      if (t === 2) return '<span class="badge b-amber">Katman 2 · 30g</span>';
      return '<span class="badge b-blue">Katman 1 · Anlık IP</span>';
    }

    async function api(url, opts = {}) {
      const headers = { 'content-type': 'application/json', ...(opts.headers || {}) };
      if (AUTH_TOKEN) headers['authorization'] = 'Bearer ' + AUTH_TOKEN;
      const resp = await fetch(url, {
        credentials: 'same-origin',
        ...opts,
        headers
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(data.error || ('HTTP ' + resp.status));
      return data;
    }

    function isAdminUi() {
      return ME && ME.role === 'admin' && !CLIENT_PREVIEW;
    }

    function applyRoleUi() {
      const isActualAdmin = Boolean(ME && ME.role === 'admin');
      const admin = isAdminUi();
      $('admin-subbar').classList.toggle('hidden', !isActualAdmin);
      $('btn-preview-client').textContent = CLIENT_PREVIEW ? 'Ajans Modu' : 'Müşteri Görünümü';
      $('btn-sync').classList.toggle('hidden', !admin);
      $('btn-csv').classList.toggle('hidden', !admin);
      $('tab-admin-btn').classList.toggle('hidden', !admin);
      $('mnav-admin-btn').classList.toggle('hidden', !admin);
      $('manual-ban-box').classList.toggle('hidden', !admin);
      document.querySelectorAll('.admin-col').forEach(el => el.classList.toggle('hidden', !admin));
      document.querySelectorAll('.admin-opt').forEach(opt => {
        opt.hidden = !admin;
        opt.disabled = !admin;
      });
      if (!admin && $('sort-blocked') && ($('sort-blocked').value === 'source_asc' || $('sort-blocked').value === 'source_desc')) {
        $('sort-blocked').value = 'newest';
      }
      if (!admin && !$('tab-admin').classList.contains('hidden')) {
        switchTab('blocked');
      }
      $('role-subtitle').textContent = admin ? '${agency} • Ajans Paneli' : '${agency} • Koruma Raporu';
    }

    function switchTab(name, skipScroll) {
      document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
      ['blocked', 'traffic', 'leads', 'admin'].forEach(t => {
        if ($('tab-' + t)) $('tab-' + t).classList.toggle('hidden', t !== name);
      });
      try { localStorage.setItem('gp_guard_last_tab', name); } catch {}
      if (!skipScroll) window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    document.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    function matchDateFilter(ts, mode) {
      if (mode === 'all') return true;
      if (!ts) return false;
      const now = Date.now();
      if (mode === 'today') {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        return ts >= d.getTime();
      }
      if (mode === '7d') return ts >= now - 7 * 86400000;
      if (mode === '30d') return ts >= now - 30 * 86400000;
      return true;
    }

    function matchNetFilter(item, mode) {
      if (mode === 'all') return true;
      if (mode === 'IPV6') return String(item.ip || '').includes(':');
      if (mode === 'FOREIGN') return (item.country || 'TR') !== 'TR';
      return (item.netType || 'OTHER') === mode;
    }

    function displayReasons(reasons) {
      const admin = isAdminUi();
      const parts = [];
      for (const raw of (Array.isArray(reasons) ? reasons : [])) {
        for (const chunk of String(raw || '').split(/\\s*·\\s*/)) {
          let s = String(chunk || '').trim();
          s = s.replace(/^Katman\\s+[123]:\\s*/i, '');
          s = s.replace(/^Ortak (?:Koruma )?Ağı?(?:\\s*\\([^)]+\\))?:\\s*/i, '');
          s = s.replace(/^Katman\\s+[123]:\\s*/i, '');
          s = s.replace(/\\s+\\)/g, ')').replace(/Hizmetl\\)/gi, 'Hizmetleri)').replace(/\\s{2,}/g, ' ').trim();
          if (!s || /^deneme$/i.test(s)) continue;
          if (!admin) {
            s = s.replace(/Çoklu Hesap Gezintisi\\s*\\([^)]+\\)/gi, 'Çoklu Hesap Gezintisi');
          }
          parts.push(s);
        }
      }
      const deduped = [];
      let sawFb = false;
      for (const p of parts) {
        if (/^Hızlı Kaçış/i.test(p)) {
          if (sawFb) continue;
          sawFb = true;
        }
        if (deduped.indexOf(p) === -1) deduped.push(p);
      }
      return deduped;
    }

    function sameIpOrPrefix(a, b) {
      const sa = String(a || '').trim().toLowerCase();
      const sb = String(b || '').trim().toLowerCase();
      if (!sa || !sb) return false;
      if (sa === sb) return true;
      if (sa.endsWith('::/64') && sb.includes(':')) {
        const p = sa.slice(0, -5);
        return sb.startsWith(p);
      }
      if (sb.endsWith('::/64') && sa.includes(':')) {
        const p = sb.slice(0, -5);
        return sa.startsWith(p);
      }
      return false;
    }

    function buildReasonMetaLines(item, primary) {
      const htmlLines = [];
      const textLines = [];
      const hist = Array.isArray(item && item.deviceHistory) ? item.deviceHistory.filter(h => h && h.ip) : [];
      if (hist.length >= 2) {
        const firstDev = hist[0];
        if (!sameIpOrPrefix(firstDev.ip, item.ip)) {
          const tsStr = firstDev.ts ? (' (' + fmtDate(firstDev.ts) + ')') : '';
          htmlLines.push('İlk cihaz IP: <span class="mono">' + esc(firstDev.ip) + '</span>' + esc(tsStr));
          textLines.push('İlk cihaz IP: ' + firstDev.ip + tsStr);
        } else {
          const otherDev = hist.find(h => !sameIpOrPrefix(h.ip, firstDev.ip)) || hist[1];
          const firstTsStr = firstDev.ts ? fmtDate(firstDev.ts) : '—';
          const otherTsStr = otherDev && otherDev.ts ? (' (' + fmtDate(otherDev.ts) + ')') : '';
          htmlLines.push('İlk giriş: ' + esc(firstTsStr) + ' · 2. IP: <span class="mono">' + esc(otherDev.ip) + '</span>' + esc(otherTsStr));
          textLines.push('İlk giriş: ' + firstTsStr + ' · 2. IP: ' + otherDev.ip + otherTsStr);
        }
      }
      const clicks = Number((item && item.clicks) || 0);
      const isRepeat = clicks >= 2 || /Mükerrer|Aramasız Tıklama/i.test(primary || '');
      const firstClickAt = Number((item && item.firstClickAt) || 0);
      if (isRepeat && firstClickAt > 0) {
        const lastTs = Number((item && (item.lastSeen || item.bannedAt)) || 0);
        if (lastTs > 0 && Math.abs(lastTs - firstClickAt) >= 60000) {
          const line = 'İlk tık: ' + fmtDate(firstClickAt) + ' · Son: ' + fmtDate(lastTs);
          htmlLines.push(esc(line));
          textLines.push(line);
        } else {
          const line = 'İlk tık: ' + fmtDate(firstClickAt);
          htmlLines.push(esc(line));
          textLines.push(line);
        }
      }
      return { htmlLines, textLines };
    }

    function renderReasonHtml(item) {
      const list = displayReasons(item && item.reasons);
      const primary = list[0] || '—';
      const meta = buildReasonMetaLines(item, primary);
      let out = '<div class="reason-main">' + esc(primary) + '</div>';
      for (const line of meta.htmlLines) {
        out += '<div class="reason-meta">' + line + '</div>';
      }
      return out;
    }

    function getPrimaryReasonText(item) {
      const list = displayReasons(item && item.reasons);
      return list[0] || '—';
    }

    function getReasonMetaText(item) {
      return buildReasonMetaLines(item, getPrimaryReasonText(item)).textLines.join(' | ');
    }

    function cmpTs(ta, tb, asc) {
      const a = Number(ta || 0);
      const b = Number(tb || 0);
      if (!a && !b) return 0;
      if (!a) return 1;
      if (!b) return -1;
      return asc ? (a - b) : (b - a);
    }

    function updateSortHeaders() {
      const bVal = $('sort-blocked') ? $('sort-blocked').value : 'newest';
      const tVal = $('sort-traffic') ? $('sort-traffic').value : 'newest';
      const mapSpec = (val) => {
        if (val === 'newest') return ['date', '↓'];
        if (val === 'oldest') return ['date', '↑'];
        const parts = String(val || '').split('_');
        return [parts[0] || 'date', parts[1] === 'asc' ? '↑' : '↓'];
      };
      const [bCol, bDir] = mapSpec(bVal);
      const [tCol, tDir] = mapSpec(tVal);

      document.querySelectorAll('th[data-sort-b]').forEach(th => {
        const active = th.dataset.sortB === bCol;
        th.classList.toggle('is-sorted', active);
        const ind = th.querySelector('.sort-ind');
        if (ind) ind.textContent = active ? bDir : '';
      });
      document.querySelectorAll('th[data-sort-t]').forEach(th => {
        const active = th.dataset.sortT === tCol;
        th.classList.toggle('is-sorted', active);
        const ind = th.querySelector('.sort-ind');
        if (ind) ind.textContent = active ? tDir : '';
      });
    }

    function toggleColumnSort(selectId, col) {
      const sel = $(selectId);
      if (!sel) return;
      const cur = sel.value;
      let next = '';
      if (col === 'date') {
        next = cur === 'newest' ? 'oldest' : 'newest';
      } else if (col === 'ip' || col === 'net' || col === 'source') {
        next = cur === (col + '_asc') ? (col + '_desc') : (col + '_asc');
      } else {
        next = cur === (col + '_desc') ? (col + '_asc') : (col + '_desc');
      }
      sel.value = next;
      renderLists();
    }

    function getFilteredBlocked() {
      if (!LAST_DATA) return [];
      const admin = isAdminUi();
      const qB = ($('search-blocked').value || '').trim().toLowerCase();
      const scopeF = $('filter-b-scope') ? $('filter-b-scope').value : 'local';
      const tierF = $('filter-b-tier').value;
      const netF = $('filter-b-net').value;
      const srcF = (admin && $('filter-b-source')) ? $('filter-b-source').value : 'all';
      const dateF = $('filter-b-date').value;
      const sortF = $('sort-blocked').value;

      const list = LAST_DATA.blockedIps.filter(b => {
        if (srcF === 'all') {
          if (scopeF === 'local' && !b.isLocal) return false;
          if (scopeF === 'network' && b.isLocal) return false;
        }
        if (qB) {
          const devIps = Array.isArray(b.deviceHistory) ? b.deviceHistory.map(h => h.ip).join(' ') : '';
          const hay = (b.ip + ' ' + devIps + ' ' + (b.city || '') + ' ' + (b.country || '') + ' ' + (b.netLabel || '') + ' ' + (admin ? (b.sourceAccountName || '') : '') + ' ' + displayReasons(b.reasons).join(' ')).toLowerCase();
          if (!hay.includes(qB)) return false;
        }
        if (tierF !== 'all' && String(b.tier || 1) !== tierF) return false;
        if (!matchNetFilter(b, netF)) return false;
        if (srcF !== 'all' && (b.sourceAccountName || '') !== srcF) return false;
        if (!matchDateFilter(b.lastSeen || b.bannedAt, dateF)) return false;
        return true;
      });

      list.sort((a, b) => {
        const ta = a.lastSeen || a.bannedAt || 0;
        const tb = b.lastSeen || b.bannedAt || 0;
        if (sortF === 'oldest') return cmpTs(ta, tb, true);
        if (sortF === 'tier_desc') return (b.tier || 0) - (a.tier || 0) || cmpTs(ta, tb, false);
        if (sortF === 'tier_asc') return (a.tier || 0) - (b.tier || 0) || cmpTs(ta, tb, false);
        if (sortF === 'risk_desc') return (b.riskScore || 0) - (a.riskScore || 0) || cmpTs(ta, tb, false);
        if (sortF === 'risk_asc') return (a.riskScore || 0) - (b.riskScore || 0) || cmpTs(ta, tb, false);
        if (sortF === 'clicks_desc') return (b.clicks || 0) - (a.clicks || 0) || cmpTs(ta, tb, false);
        if (sortF === 'clicks_asc') return (a.clicks || 0) - (b.clicks || 0) || cmpTs(ta, tb, false);
        if (sortF === 'ip_asc') return String(a.ip || '').localeCompare(String(b.ip || ''));
        if (sortF === 'ip_desc') return String(b.ip || '').localeCompare(String(a.ip || ''));
        if (sortF === 'net_asc') return String(a.netLabel || '').localeCompare(String(b.netLabel || ''), 'tr');
        if (sortF === 'net_desc') return String(b.netLabel || '').localeCompare(String(a.netLabel || ''), 'tr');
        if (sortF === 'source_asc') return String(a.sourceAccountName || '').localeCompare(String(b.sourceAccountName || ''), 'tr');
        if (sortF === 'source_desc') return String(b.sourceAccountName || '').localeCompare(String(a.sourceAccountName || ''), 'tr');
        return cmpTs(ta, tb, false);
      });
      return list;
    }

    function getFilteredTraffic() {
      if (!LAST_DATA) return [];
      const qT = ($('search-traffic').value || '').trim().toLowerCase();
      const stF = $('filter-t-status').value;
      const netF = $('filter-t-net').value;
      const dateF = $('filter-t-date').value;
      const sortF = $('sort-traffic').value;

      const list = LAST_DATA.trackedIps.filter(t => {
        if (qT) {
          const devIps = Array.isArray(t.deviceHistory) ? t.deviceHistory.map(h => h.ip).join(' ') : '';
          const hay = (t.ip + ' ' + devIps + ' ' + (t.city || '') + ' ' + (t.netLabel || '') + ' ' + (t.paths || []).join(' ') + ' ' + displayReasons(t.reasons).join(' ')).toLowerCase();
          if (!hay.includes(qT)) return false;
        }
        if (stF === 'customer' && !t.converted) return false;
        if (stF === 'watching' && (t.converted || t.bannedInAds || (t.tier || 0) > 0)) return false;
        if (stF === 'banned' && !t.bannedInAds) return false;
        if (stF === 'tier1' && (t.converted || (t.tier || 0) !== 1)) return false;
        if (stF === 'tier2' && (t.converted || (t.tier || 0) !== 2)) return false;
        if (stF === 'tier3' && (t.converted || (t.tier || 0) < 3)) return false;
        if (!matchNetFilter(t, netF)) return false;
        if (!matchDateFilter(t.lastSeen, dateF)) return false;
        return true;
      });

      list.sort((a, b) => {
        if (sortF === 'oldest') return cmpTs(a.lastSeen, b.lastSeen, true);
        if (sortF === 'risk_desc') return (b.riskScore || 0) - (a.riskScore || 0) || cmpTs(a.lastSeen, b.lastSeen, false);
        if (sortF === 'risk_asc') return (a.riskScore || 0) - (b.riskScore || 0) || cmpTs(a.lastSeen, b.lastSeen, false);
        if (sortF === 'clicks_desc') return (b.clicks || 0) - (a.clicks || 0) || cmpTs(a.lastSeen, b.lastSeen, false);
        if (sortF === 'clicks_asc') return (a.clicks || 0) - (b.clicks || 0) || cmpTs(a.lastSeen, b.lastSeen, false);
        if (sortF === 'tier_desc') return (b.tier || 0) - (a.tier || 0) || cmpTs(a.lastSeen, b.lastSeen, false);
        if (sortF === 'tier_asc') return (a.tier || 0) - (b.tier || 0) || cmpTs(a.lastSeen, b.lastSeen, false);
        if (sortF === 'dwell_asc') {
          const da = a.dwellMs > 0 ? a.dwellMs : 9999999;
          const db = b.dwellMs > 0 ? b.dwellMs : 9999999;
          return da - db;
        }
        if (sortF === 'dwell_desc') return (b.dwellMs || 0) - (a.dwellMs || 0);
        if (sortF === 'ip_asc') return String(a.ip || '').localeCompare(String(b.ip || ''));
        if (sortF === 'ip_desc') return String(b.ip || '').localeCompare(String(a.ip || ''));
        if (sortF === 'net_asc') return String(a.netLabel || '').localeCompare(String(b.netLabel || ''), 'tr');
        if (sortF === 'net_desc') return String(b.netLabel || '').localeCompare(String(a.netLabel || ''), 'tr');
        return cmpTs(a.lastSeen, b.lastSeen, false);
      });
      return list;
    }

    function downloadCsv(filename, headers, rows) {
      const escCsv = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
      const lines = [headers.map(escCsv).join(',')].concat(rows.map(r => r.map(escCsv).join(',')));
      const blob = new Blob(['\\uFEFF' + lines.join('\\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function renderAudienceProgress(prefix, aud, defaultColorClass) {
      const txtEl = $('aud-' + prefix + '-text');
      const barEl = $('aud-' + prefix + '-bar');
      const subEl = $('aud-' + prefix + '-sub');
      if (!txtEl || !barEl || !subEl) return;
      if (!aud) {
        txtEl.textContent = '— / 100';
        barEl.style.width = '0%';
        barEl.className = 'aud-fill ' + defaultColorClass;
        subEl.textContent = 'Google Ads kitle verisi alınamadı';
        subEl.className = 'aud-sub';
        return;
      }
      const size = Number(aud.size || 0);
      const displaySize = Number(aud.displaySize || 0);
      const target = Number(aud.target || 100);
      const rem = Math.max(0, target - size);
      const pct = Math.min(100, Math.round((size / target) * 100));
      const dispNote = displaySize > 0 ? (' • Görüntülü: ' + displaySize.toLocaleString('tr-TR')) : '';
      barEl.style.width = pct + '%';
      if (size >= target) {
        txtEl.textContent = size.toLocaleString('tr-TR') + ' kişi';
        barEl.className = 'aud-fill is-green';
        subEl.textContent = 'Kitle hariç tutması AKTİF (100+ barajı geçildi)' + dispNote;
        subEl.className = 'aud-sub is-active';
      } else {
        txtEl.textContent = size + ' / ' + target;
        barEl.className = 'aud-fill ' + defaultColorClass;
        subEl.textContent = 'Aktif olmasına ' + rem + ' kişi kaldı (Arama min. 100)' + dispNote;
        subEl.className = 'aud-sub';
      }
    }

    function renderLists() {
      if (!LAST_DATA) return;
      const admin = isAdminUi();
      const blocked = getFilteredBlocked();
      const tracked = getFilteredTraffic();
      updateSortHeaders();

      const totalB = LAST_DATA.blockedIps.length;
      const localTotalB = Number((LAST_DATA.summary && LAST_DATA.summary.localBlockedIps) != null ? LAST_DATA.summary.localBlockedIps : totalB);
      const scopeValNow = $('filter-b-scope') ? $('filter-b-scope').value : 'local';
      const totalT = LAST_DATA.trackedIps.length;
      if ($('blocked-count-pill')) {
        if (scopeValNow === 'local' && blocked.length === localTotalB) {
          $('blocked-count-pill').textContent = localTotalB + ' yerel kayıt';
        } else if (blocked.length === totalB) {
          $('blocked-count-pill').textContent = totalB + ' kayıt';
        } else {
          $('blocked-count-pill').textContent = blocked.length + ' / ' + totalB + ' kayıt';
        }
      }
      if ($('traffic-count-pill')) {
        $('traffic-count-pill').textContent = tracked.length === totalT
          ? (totalT + ' kayıt')
          : (tracked.length + ' / ' + totalT + ' kayıt');
      }

      // Blocked Desktop Table + Mobile Cards
      if (!blocked.length) {
        const scopeVal = $('filter-b-scope') ? $('filter-b-scope').value : 'local';
        const netCount = Number((LAST_DATA.summary && LAST_DATA.summary.networkBlockedIps) || 0);
        const emptyMsg = (scopeVal === 'local' && netCount > 0)
          ? ('Bu hesapta henüz yerel engellenen IP yok. Ortak Ağ Kalkanı ile +' + netCount + ' saldırgan IP Google Ads\\x27te aktif engelli (görmek için Kapsam filtresini "Ortak Ağ Dahil Tümü" seçin).')
          : 'Eşleşen engelli IP bulunamadı.';
        $('blocked-tbody').innerHTML = '<tr><td colspan="10" class="empty">' + emptyMsg + '</td></tr>';
        $('blocked-cards').innerHTML = '<div class="empty">' + emptyMsg + '</div>';
      } else {
        $('blocked-tbody').innerHTML = blocked.map(b => \`
          <tr>
            <td class="mono col-ip" style="font-weight:600;color:var(--red);">\${esc(b.ip)}</td>
            <td>\${tierBadge(b.tier, false, true)}</td>
            <td class="admin-col \${admin ? '' : 'hidden'}"><span class="badge b-gray">\${esc(b.sourceAccountName || '—')}</span></td>
            <td>\${netBadge(b.netType, b.netLabel)}</td>
            <td>\${esc(b.city ? b.city + ', ' + b.country : b.country)}</td>
            <td class="mono">\${b.clicks || '—'}</td>
            <td>\${scoreBadge(b.riskScore)}</td>
            <td class="col-reason">\${renderReasonHtml(b)}</td>
            <td class="mono col-date">\${fmtDate(b.lastSeen || b.bannedAt)}</td>
            <td class="col-act admin-col \${admin ? '' : 'hidden'}">
              <button class="btn btn-outline btn-sm" onclick="doUnban('\${esc(b.ip)}')">Kaldır</button>
            </td>
          </tr>
        \`).join('');

        $('blocked-cards').innerHTML = blocked.map(b => \`
          <div class="m-card">
            <div class="m-card-top">
              <span class="m-ip is-blocked mono">\${esc(b.ip)}</span>
              \${tierBadge(b.tier, false, true)}
            </div>
            <div class="m-reason">\${renderReasonHtml(b)}</div>
            <div class="m-meta">
              <div class="m-tags">
                \${admin && b.sourceAccountName ? '<span class="badge b-gray">Kaynak: ' + esc(b.sourceAccountName) + '</span>' : ''}
                \${scoreBadge(b.riskScore)}
                \${netBadge(b.netType, b.netLabel)}
                <span>\${esc(b.city ? b.city + ', ' + b.country : b.country)}</span>
                <span>• \${b.clicks || 1} tık</span>
              </div>
              <span class="mono">\${fmtDate(b.lastSeen || b.bannedAt)}</span>
            </div>
            \${admin ? '<div style="margin-top:4px;"><button class="btn btn-outline btn-sm" style="width:100%;" onclick="doUnban(\\'' + esc(b.ip) + '\\')">Engeli Kaldır</button></div>' : ''}
          </div>
        \`).join('');
      }

      // Traffic Desktop Table + Mobile Cards
      if (!tracked.length) {
        $('traffic-tbody').innerHTML = '<tr><td colspan="9" class="empty">Henüz trafik kaydı yok.</td></tr>';
        $('traffic-cards').innerHTML = '<div class="empty">Henüz trafik kaydı yok.</div>';
      } else {
        $('traffic-tbody').innerHTML = tracked.map(t => {
          const st = tierBadge(t.tier, t.converted, t.bannedInAds);
          const dwell = t.dwellMs ? (t.dwellMs / 1000).toFixed(1) + ' sn' : '—';
          const actIp = t.banActionIp || t.ip;
          return \`
            <tr>
              <td class="mono col-ip" style="font-weight:600;">\${esc(t.ip)}</td>
              <td>\${st}</td>
              <td>\${netBadge(t.netType, t.netLabel)}</td>
              <td class="mono" style="white-space:nowrap;">\${t.clicks}x / \${dwell}</td>
              <td>\${scoreBadge(t.riskScore)}</td>
              <td class="col-reason">\${renderReasonHtml(t)}</td>
              <td class="mono col-paths">\${esc((t.paths || []).join(', ') || '—')}</td>
              <td class="mono col-date">\${fmtDate(t.lastSeen)}</td>
              <td class="col-act admin-col \${admin ? '' : 'hidden'}">
                \${t.bannedInAds
                  ? '<button class="btn btn-outline btn-sm" onclick="doUnban(\\'' + esc(actIp) + '\\')">Kaldır</button>'
                  : '<button class="btn btn-danger-soft btn-sm" onclick="doBan(\\'' + esc(t.ip) + '\\')">Banla</button>'}
              </td>
            </tr>
          \`;
        }).join('');

        $('traffic-cards').innerHTML = tracked.map(t => {
          const st = tierBadge(t.tier, t.converted, t.bannedInAds);
          const dwell = t.dwellMs ? ' • ' + (t.dwellMs / 1000).toFixed(1) + ' sn' : '';
          const actIp = t.banActionIp || t.ip;
          return \`
            <div class="m-card">
              <div class="m-card-top">
                <span class="m-ip mono">\${esc(t.ip)}</span>
                \${st}
              </div>
              <div class="m-reason">\${renderReasonHtml(t)}</div>
              \${(t.paths || []).length ? '<div class="m-paths mono">' + esc(t.paths.join(', ')) + '</div>' : ''}
              <div class="m-meta">
                <div class="m-tags">
                  \${scoreBadge(t.riskScore)}
                  \${netBadge(t.netType, t.netLabel)}
                  <span>\${t.clicks}x\${dwell}</span>
                </div>
                <span class="mono">\${fmtDate(t.lastSeen)}</span>
              </div>
              \${admin ? '<div style="margin-top:4px;">' + (t.bannedInAds
                ? '<button class="btn btn-outline btn-sm" style="width:100%;" onclick="doUnban(\\'' + esc(actIp) + '\\')">Engeli Kaldır</button>'
                : '<button class="btn btn-danger-soft btn-sm" style="width:100%;" onclick="doBan(\\'' + esc(t.ip) + '\\')">Google Ads\\x27ten Banla</button>') + '</div>' : ''}
            </div>
          \`;
        }).join('');
      }
    }

    async function loadDashboard(accId) {
      CURRENT_ACC = accId;
      try { localStorage.setItem('gp_guard_last_acc', accId); } catch {}
      try {
        const nextHash = '#acc=' + encodeURIComponent(accId);
        if (window.location.hash !== nextHash) history.replaceState(null, '', nextHash);
      } catch {}
      if ($('account-select') && $('account-select').value !== accId) {
        $('account-select').value = accId;
      }
      $('btn-csv').href = '/api/refund-csv/' + encodeURIComponent(accId) + (AUTH_TOKEN ? ('?token=' + encodeURIComponent(AUTH_TOKEN)) : '');
      $('embed-code').textContent = '<script src="' + window.location.origin + '/guard.js?site=' + accId + '" defer><\\/script>';

      const data = await api('/api/dashboard/' + encodeURIComponent(accId));
      LAST_DATA = data;
      const s = data.summary;

      $('header-account-title').textContent = data.account.name;
      $('ads-err-banner').classList.toggle('hidden', !data.adsError);
      if (data.adsError) $('ads-err-banner').textContent = 'Google Ads Uyarı: ' + data.adsError;

      $('attack-banner').classList.toggle('hidden', !data.attackModeActive);
      if (data.attackModeActive) $('attack-until').textContent = 'Bitiş: ' + fmtDate(data.attackModeUntil);

      $('k-saved').textContent = '₺' + (s.estimatedSavedTry || 0).toLocaleString('tr-TR');
      $('k-saved-google').textContent = '₺' + (s.googleSavedTry || 0).toLocaleString('tr-TR');
      $('k-saved-getpin').textContent = '₺' + (s.getpinSavedTry || 0).toLocaleString('tr-TR');
      $('k-avg-cpc').textContent = '₺' + (s.avgCpc || 0).toFixed(0);

      const localBlk = Number(s.localBlockedIps != null ? s.localBlockedIps : s.activeBlockedIps || 0);
      const netBlk = Number(s.networkBlockedIps || 0);
      $('k-blocked').textContent = String(localBlk) + ' IP';
      if ($('k-blocked-sub')) {
        $('k-blocked-sub').textContent = netBlk > 0
          ? ('Google Ads kota: ' + s.activeBlockedIps + ' / ' + s.maxIpBlocks + ' • +' + netBlk + ' ortak ağ')
          : ('Google Ads kota: ' + s.activeBlockedIps + ' / ' + s.maxIpBlocks);
      }
      $('k-blocked-bar').style.width = Math.min(100, Math.round((s.activeBlockedIps / s.maxIpBlocks) * 100)) + '%';
      $('k-invalid').textContent = (s.googleInvalidClicks30d || 0).toLocaleString('tr-TR');
      $('k-invalid-sub').textContent = 'Geçerli tık: ' + (s.googleValidClicks30d || 0);
      $('k-rate').textContent = '%' + ((s.googleInvalidRate30d || 0) * 100).toFixed(1);
      $('k-rate-sub').textContent = 'Son 7g: ' + (s.googleInvalidClicks7d || 0) + ' sahte tık';
      $('k-tracked').textContent = s.totalTrackedIps + ' IP';
      $('k-tracked-sub').textContent = s.safeCustomers + ' gerçek arama müşterisi';
      const fmtTierCount = (loc, tot) => {
        const diff = Math.max(0, Number(tot || 0) - Number(loc || 0));
        return diff > 0 ? (String(loc || 0) + ' (+' + diff + ' ağ)') : String(loc || 0);
      };
      if ($('t-c1')) $('t-c1').textContent = fmtTierCount(s.localTier1Count, s.tier1Count);
      if ($('t-c2')) $('t-c2').textContent = fmtTierCount(s.localTier2Count, s.tier2Count);
      if ($('t-c3')) $('t-c3').textContent = fmtTierCount(s.localTier3Count, s.tier3Count);
      if ($('k-perm-badge')) {
        const locVip = Number(s.localPermanentPoolCount || 0);
        const netVip = Math.max(0, Number(s.permanentPoolCount || 0) - locVip);
        $('k-perm-badge').textContent = netVip > 0
          ? ('VIP Havuz: ' + locVip + ' yerel (+' + netVip + ' ağ)')
          : ('VIP Havuz (K3 + Sabit Hat): ' + locVip + ' IP');
      }
      renderAudienceProgress('t2', data.audiences && data.audiences.tier2, 'is-amber');
      renderAudienceProgress('t3', data.audiences && data.audiences.tier3, 'is-red');

      $('camp-meta').textContent = data.account.domain + ' • CID ' + data.account.customerId + (data.account.awTagId ? ' • ' + data.account.awTagId : '');
      $('t-blocked-c').textContent = localBlk;
      $('t-traffic-c').textContent = data.trackedIps.length;
      $('m-blocked-c').textContent = localBlk;
      $('m-traffic-c').textContent = data.trackedIps.length;

      if ($('filter-b-scope')) {
        const prevScope = $('filter-b-scope').value || 'local';
        $('filter-b-scope').innerHTML =
          '<option value="local">Bu Hesap (' + localBlk + ')</option>' +
          '<option value="all">Ortak Ağ Dahil Tümü (' + data.blockedIps.length + ')</option>' +
          '<option value="network">Sadece Ortak Ağ (' + netBlk + ')</option>';
        $('filter-b-scope').value = ['local', 'all', 'network'].includes(prevScope) ? prevScope : 'local';
      }

      if ($('filter-b-source')) {
        const prevSrc = $('filter-b-source').value || 'all';
        const sources = [...new Set(data.blockedIps.map(b => b.sourceAccountName).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
        $('filter-b-source').innerHTML = '<option value="all">Tüm Kaynaklar</option>'
          + sources.map(s => '<option value="' + esc(s) + '">' + esc(s) + '</option>').join('');
        if (sources.includes(prevSrc)) $('filter-b-source').value = prevSrc;
      }

      renderLists();
      renderLeads();

      const hasLeads = Boolean(data.account && data.account.leadTrackingEnabled);
      if ($('tab-leads-btn')) $('tab-leads-btn').classList.toggle('hidden', !hasLeads);
      if ($('mnav-leads-btn')) $('mnav-leads-btn').classList.toggle('hidden', !hasLeads);
      if (!hasLeads && $('tab-leads') && !$('tab-leads').classList.contains('hidden')) {
        switchTab('blocked', true);
      }

      if (isAdminUi()) {
        loadTelegramPanel();
      }

      if ($('qc-acc-badge')) $('qc-acc-badge').textContent = data.account.name + ' (' + data.account.id + ')';
      if ($('qc-user')) $('qc-user').value = data.account.clientUsername || data.account.id || '';
      if ($('qc-pass')) $('qc-pass').value = '';

      if (ME && ME.accounts) {
        $('clients-tbody').innerHTML = ME.accounts.map(a => \`
          <tr>
            <td class="mono">\${esc(a.id)}</td>
            <td style="font-weight:600;">\${esc(a.name)}</td>
            <td class="mono" style="color:var(--muted);">\${esc(a.domain)}</td>
            <td class="mono">\${esc(a.customerId)}</td>
            <td class="mono">\${esc(a.awTagId || '—')}</td>
            <td class="mono">\${esc(a.clientUsername || a.id)}</td>
            <td class="col-act"><button type="button" class="btn btn-outline btn-sm" onclick="fillClientForm('\${esc(a.id)}')">Düzenle</button></td>
          </tr>
        \`).join('');
        $('clients-cards').innerHTML = ME.accounts.map(a => \`
          <div class="m-card">
            <div class="m-card-top">
              <span style="font-weight:700;">\${esc(a.name)}</span>
              <span class="badge b-gray mono">\${esc(a.clientUsername || a.id)}</span>
            </div>
            <div class="m-meta">
              <span class="mono">\${esc(a.domain)}</span>
              <span class="mono">CID \${esc(a.customerId)}</span>
            </div>
            <div style="margin-top:4px;"><button type="button" class="btn btn-outline btn-sm" style="width:100%;" onclick="fillClientForm('\${esc(a.id)}')">Bilgileri Forma Doldur</button></div>
          </div>
        \`).join('');
      }
    }

    function renderLeads() {
      if (!LAST_DATA) return;
      const enabled = Boolean(LAST_DATA.account && LAST_DATA.account.leadTrackingEnabled);
      const items = Array.isArray(LAST_DATA.leads) ? LAST_DATA.leads : [];
      const sum = LAST_DATA.leadSummary || {};

      if ($('t-leads-c')) $('t-leads-c').textContent = sum.totalLeads || items.length || 0;
      if ($('m-leads-c')) $('m-leads-c').textContent = sum.totalLeads || items.length || 0;
      if (!enabled) return;

      if ($('ld-k-total')) $('ld-k-total').textContent = String(sum.totalLeads || 0);
      if ($('ld-k-sub')) $('ld-k-sub').textContent = 'Site: ' + (sum.siteTelCount || 0) + ' • Direkt: ' + (sum.adsCallCount || 0);
      if ($('ld-k-won')) $('ld-k-won').textContent = (sum.wonCount || 0) + ' iş';
      if ($('ld-k-lost')) $('ld-k-lost').textContent = 'Boş: ' + (sum.lostCount || 0) + ' • Bekleyen: ' + (sum.pendingCount || 0);
      if ($('ld-k-rev')) $('ld-k-rev').textContent = '₺' + Number(sum.revenue30dTry || 0).toLocaleString('tr-TR');
      if ($('ld-k-roas')) $('ld-k-roas').textContent = sum.roas30d > 0 ? ('ROAS: ' + sum.roas30d + 'x (30g)') : 'ROAS: Veri birikiyor';
      if ($('ld-k-ads')) $('ld-k-ads').textContent = (sum.adsUploadedCount || 0) + ' aktarıldı';
      if ($('ld-k-ads-sub')) $('ld-k-ads-sub').textContent = (sum.adsNeedsAuthCount ? ('Yetki bekleyen: ' + sum.adsNeedsAuthCount + ' • ') : '') + 'Sırada bekleyen: ' + (sum.adsPendingUploadCount || 0);

      const kwStats = Array.isArray(sum.keywordStats) ? sum.keywordStats : [];
      if ($('ld-kw-wrap') && $('ld-kw-list')) {
        $('ld-kw-wrap').classList.toggle('hidden', !kwStats.length);
        $('ld-kw-list').innerHTML = kwStats.map(k => \`
          <span class="badge \${k.won > 0 ? 'b-green' : 'b-gray'}" style="font-size:0.74rem;padding:4px 8px;">
            \${esc(k.keyword)} · \${k.calls} arama · \${k.won} iş\${k.revenueTry > 0 ? (' · ₺' + Number(k.revenueTry).toLocaleString('tr-TR')) : ''}
          </span>
        \`).join('');
      }

      const fSt = $('filter-l-status') ? $('filter-l-status').value : 'all';
      const fSrc = $('filter-l-source') ? $('filter-l-source').value : 'all';
      const filtered = items.filter(it => {
        if (fSt !== 'all' && it.status !== fSt) return false;
        if (fSrc !== 'all' && it.source !== fSrc) return false;
        return true;
      });
      if ($('leads-count-pill')) $('leads-count-pill').textContent = filtered.length + ' arama';

      const statusBadge = (it) => {
        if (it.status === 'won') return '<span class="badge b-green">✅ İş · ₺' + Number(it.valueTry || 0).toLocaleString('tr-TR') + '</span>';
        if (it.status === 'fake') return '<span class="badge b-red">🚫 Sahte (IP Banlı)</span>';
        if (it.status === 'lost') return '<span class="badge b-red">❌ Boş / Fiyat</span>';
        if (it.status === 'skipped') return '<span class="badge b-gray">🤷 Atlandı</span>';
        return '<span class="badge b-amber">⏳ Onay Bekliyor</span>';
      };

      const adsBadge = (it) => {
        if (it.source === 'ads_call') return '<span class="badge b-gray">Direkt Rapor</span>';
        if (it.adsUploaded) return '<span class="badge b-green">Ads\\'e İşlendi</span>';
        if (it.adsNeedsAuth) return '<span class="badge b-amber" title="Data Manager yetkisi verilince otomatik aktarılır">Yetki Bekliyor</span>';
        if (it.adsUploadPending) return '<span class="badge b-amber" title="' + esc(it.adsUploadError || '') + '">Sırada</span>';
        if (it.adsUploadError) return '<span class="badge b-red" title="' + esc(it.adsUploadError) + '">Hata</span>';
        if (it.hasClickId) return '<span class="badge b-blue">GCLID Hazır</span>';
        return '<span class="badge b-gray">GCLID Yok</span>';
      };

      const srcBadge = (it) => it.source === 'ads_call'
        ? '<span class="badge b-blue">📞 Direkt CALLS</span>'
        : '<span class="badge b-green">🌐 Site tel:</span>';

      if ($('leads-tbody')) {
        $('leads-tbody').innerHTML = filtered.length ? filtered.map(it => {
          const defVal = it.valueTry > 0 ? it.valueTry : 1500;
          const kwHtml = it.keyword
            ? '<div style="font-weight:600;">' + esc(it.keyword) + '</div><div style="font-size:0.74rem;color:var(--muted);">' + esc(it.adGroup || it.pageLabel || '') + '</div>'
            : '<div style="font-weight:600;">' + esc(it.pageLabel || it.path || 'Ana Sayfa') + '</div>';
          return \`
            <tr>
              <td class="mono" style="white-space:nowrap;">\${esc(it.date || '')}<div style="font-size:0.74rem;color:var(--muted);">\${esc(it.hourLabel || '')}</div></td>
              <td>\${srcBadge(it)}</td>
              <td>\${kwHtml}</td>
              <td>\${statusBadge(it)}</td>
              <td>\${adsBadge(it)}</td>
              <td style="white-space:nowrap;">
                <div style="display:flex;gap:4px;align-items:center;">
                  <input id="ld-val-\${esc(it.id)}" type="number" min="0" step="100" value="\${defVal}" class="input mono" style="width:82px;height:30px;padding:0 6px;font-size:0.78rem;" />
                  <button type="button" class="btn btn-primary btn-sm" style="height:30px;padding:0 8px;" onclick="markLead('\${esc(it.id)}','won')">İş Aldım</button>
                  <button type="button" class="btn btn-outline btn-sm" style="height:30px;padding:0 8px;" onclick="markLead('\${esc(it.id)}','lost')">Boş</button>
                </div>
              </td>
            </tr>
          \`;
        }).join('') : '<tr><td colspan="6" class="empty">Seçili filtrede arama kaydı yok.</td></tr>';
      }

      if ($('leads-cards')) {
        $('leads-cards').innerHTML = filtered.length ? filtered.map(it => {
          const defVal = it.valueTry > 0 ? it.valueTry : 1500;
          return \`
            <div class="m-card">
              <div class="m-card-top">
                <span class="mono" style="font-weight:700;">\${esc(it.date || '')} · \${esc(it.hourLabel || '')}</span>
                \${statusBadge(it)}
              </div>
              <div class="m-meta" style="margin-top:4px;">
                \${srcBadge(it)}
                \${adsBadge(it)}
              </div>
              <div style="font-size:0.84rem;font-weight:600;margin-top:6px;">\${esc(it.keyword || it.pageLabel || 'Genel')}</div>
              <div style="display:flex;gap:6px;margin-top:8px;">
                <input id="ld-mval-\${esc(it.id)}" type="number" min="0" step="100" value="\${defVal}" class="input mono" style="width:92px;height:34px;padding:0 8px;font-size:0.82rem;" />
                <button type="button" class="btn btn-primary btn-sm" style="flex:1;height:34px;" onclick="markLead('\${esc(it.id)}','won',true)">✅ İş Aldım</button>
                <button type="button" class="btn btn-outline btn-sm" style="height:34px;" onclick="markLead('\${esc(it.id)}','lost',true)">❌ Boş</button>
              </div>
            </div>
          \`;
        }).join('') : '<div class="empty">Seçili filtrede arama kaydı yok.</div>';
      }
    }

    window.markLead = async function (leadId, status, isMobile) {
      const inp = $(isMobile ? ('ld-mval-' + leadId) : ('ld-val-' + leadId));
      const val = inp ? Number(inp.value || 1500) : 1500;
      try {
        const res = await api('/api/leads/' + encodeURIComponent(CURRENT_ACC) + '/' + encodeURIComponent(leadId), {
          method: 'POST',
          body: JSON.stringify({ status, valueTry: status === 'won' ? val : 0 })
        });
        if (status === 'won') {
          const extra = res.lead && res.lead.adsUploaded
            ? ' · Google Ads Offline aktarıldı!'
            : (res.lead && res.lead.adsUploadPending ? ' · Google Ads sıraya alındı.' : '');
          showToast('✅ ₺' + val.toLocaleString('tr-TR') + ' iş kaydedildi' + extra);
        } else {
          showToast('❌ Boş arama olarak işaretlendi.');
        }
        await loadDashboard(CURRENT_ACC);
      } catch (e) { showToast('Hata: ' + e.message); }
    };

    async function loadTelegramPanel() {
      if (!isAdminUi()) return;
      try {
        const cfg = await api('/api/telegram/config');
        const curAcc = (ME?.accounts || []).find(a => a.id === CURRENT_ACC) || LAST_DATA?.account;
        if ($('tg-acc-name') && curAcc) $('tg-acc-name').textContent = curAcc.name;
        if ($('tg-chat-label') && curAcc) $('tg-chat-label').textContent = curAcc.name;
        if ($('tg-token-hint')) {
          $('tg-token-hint').textContent = cfg.hasToken
            ? ('Bağlı: ' + cfg.tokenMasked + (cfg.configuredFromEnv ? ' (secret)' : ''))
            : 'Tanımlı değil';
        }
        if ($('tg-chat-id') && curAcc) $('tg-chat-id').value = curAcc.telegramChatId || '';
        if ($('tg-offline-id') && curAcc) $('tg-offline-id').value = curAcc.offlineConversionActionId || 'Hazır (ilk onayda veya doğrula ile bağlanır)';
        if ($('tg-status-badge')) {
          const ready = cfg.hasToken && curAcc && curAcc.telegramChatId;
          $('tg-status-badge').className = 'badge ' + (ready ? 'b-green' : 'b-amber');
          $('tg-status-badge').textContent = ready ? ((curAcc?.name || 'Hesap') + ' Telegram Aktif ✅') : 'Token / Chat ID Bekliyor';
        }
      } catch {}
    }

    window.fillClientForm = function (accId) {
      const a = (ME?.accounts || []).find(x => x.id === accId);
      if (!a) return;
      $('cf-id').value = a.id || '';
      $('cf-name').value = a.name || '';
      $('cf-domain').value = a.domain || '';
      $('cf-cid').value = a.customerId || '';
      $('cf-camp').value = a.campaignId || '';
      if ($('cf-aw')) $('cf-aw').value = a.awTagId || '';
      $('cf-regions').value = (a.safeRegions || []).join(', ');
      $('cf-user').value = a.clientUsername || a.id || '';
      $('cf-pass').value = '';
      $('cf-pass').focus();
      showToast(a.name + ' bilgileri forma dolduruldu.');
    };

    window.doBan = async function (ip) {
      try {
        await api('/api/ban/' + encodeURIComponent(CURRENT_ACC), {
          method: 'POST',
          body: JSON.stringify({ ip, reason: 'Manuel Ajans Engeli' })
        });
        showToast(ip + ' tüm hesaplarda engellendi.');
        await loadDashboard(CURRENT_ACC);
      } catch (e) { showToast('Hata: ' + e.message); }
    };

    window.doUnban = async function (ip) {
      if (!confirm(ip + ' engelini tüm hesaplardan kaldırmak istiyor musunuz?')) return;
      try {
        await api('/api/unban/' + encodeURIComponent(CURRENT_ACC), {
          method: 'POST',
          body: JSON.stringify({ ip })
        });
        showToast(ip + ' engeli tüm hesaplardan kaldırıldı.');
        await loadDashboard(CURRENT_ACC);
      } catch (e) { showToast('Hata: ' + e.message); }
    };

    async function bootApp() {
      try {
        ME = await api('/api/me');
        $('login-view').classList.add('hidden');
        $('app-view').classList.remove('hidden');

        const sel = $('account-select');
        sel.innerHTML = ME.accounts.map(a => '<option value="' + esc(a.id) + '">' + esc(a.name) + '</option>').join('');
        applyRoleUi();

        let savedTab = '';
        try { savedTab = localStorage.getItem('gp_guard_last_tab') || ''; } catch {}
        if (savedTab === 'traffic' || savedTab === 'blocked' || savedTab === 'leads' || (savedTab === 'admin' && isAdminUi())) {
          switchTab(savedTab, true);
        }

        if (ME.accounts.length) {
          let preferredId = '';
          const hashMatch = String(window.location.hash || '').match(/acc=([a-zA-Z0-9_-]+)/);
          if (hashMatch && hashMatch[1]) preferredId = decodeURIComponent(hashMatch[1]);
          if (!preferredId) {
            try { preferredId = localStorage.getItem('gp_guard_last_acc') || ''; } catch {}
          }
          const validAcc = ME.accounts.find(a => a.id === preferredId) || ME.accounts[0];
          sel.value = validAcc.id;
          await loadDashboard(validAcc.id);
        }
      } catch {
        $('login-view').classList.remove('hidden');
        $('app-view').classList.add('hidden');
      }
    }

    $('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = $('login-err');
      const btn = $('login-btn');
      errBox.classList.add('hidden');
      btn.disabled = true;
      btn.textContent = 'Giriş yapılıyor...';
      try {
        const res = await api('/api/login', {
          method: 'POST',
          body: JSON.stringify({ username: $('u-in').value.trim(), password: $('p-in').value })
        });
        if (res.token) {
          AUTH_TOKEN = res.token;
          try { sessionStorage.setItem('gp_guard_tok', res.token); } catch {}
        }
        await bootApp();
      } catch (err) {
        errBox.textContent = err.message || 'Kullanıcı adı veya şifre hatalı.';
        errBox.classList.remove('hidden');
        $('p-in').focus();
      } finally {
        btn.disabled = false;
        btn.textContent = 'Giriş Yap';
      }
    });

    $('btn-logout').addEventListener('click', async () => {
      try { await api('/api/logout', { method: 'POST' }); } catch {}
      ME = null; CLIENT_PREVIEW = false; LAST_DATA = null; AUTH_TOKEN = '';
      try { sessionStorage.removeItem('gp_guard_tok'); } catch {}
      $('app-view').classList.add('hidden');
      $('login-view').classList.remove('hidden');
    });

    $('account-select').addEventListener('change', (e) => loadDashboard(e.target.value));
    $('btn-refresh').addEventListener('click', () => loadDashboard(CURRENT_ACC));
    $('search-blocked').addEventListener('input', renderLists);
    $('search-traffic').addEventListener('input', renderLists);
    ['filter-b-scope', 'filter-b-tier', 'filter-b-net', 'filter-b-source', 'filter-b-date', 'sort-blocked', 'filter-t-status', 'filter-t-net', 'filter-t-date', 'sort-traffic'].forEach(id => {
      if ($(id)) $(id).addEventListener('change', renderLists);
    });
    ['filter-l-status', 'filter-l-source'].forEach(id => {
      if ($(id)) $(id).addEventListener('change', renderLeads);
    });

    if ($('btn-sync-calls')) {
      $('btn-sync-calls').addEventListener('click', async () => {
        showToast('Google Ads direkt aramaları taranıyor...');
        try {
          const r = await api('/api/leads/' + encodeURIComponent(CURRENT_ACC) + '/sync-calls', { method: 'POST' });
          showToast('Tarama tamam: +' + (r.newDirectCalls || 0) + ' direkt arama, ' + (r.offlineUploadsSucceeded || 0) + ' Ads aktarımı, ' + (r.telegramSent || 0) + ' Telegram.');
          await loadDashboard(CURRENT_ACC);
        } catch (e) { showToast('Hata: ' + e.message); }
      });
    }

    if ($('tg-config-form')) {
      $('tg-config-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await api('/api/telegram/config', {
            method: 'POST',
            body: JSON.stringify({
              action: 'register_webhook',
              accountId: CURRENT_ACC,
              botToken: $('tg-bot-token').value.trim(),
              telegramChatId: $('tg-chat-id').value.trim()
            })
          });
          $('tg-bot-token').value = '';
          const meRes = await api('/api/me');
          if (meRes.accounts) ME.accounts = meRes.accounts;
          showToast(res.webhookUrl ? 'Telegram kaydedildi & webhook bağlandı!' : 'Ayarlar kaydedildi.');
          await loadTelegramPanel();
        } catch (err) { showToast('Hata: ' + err.message); }
      });
    }

    if ($('btn-tg-test')) {
      $('btn-tg-test').addEventListener('click', async () => {
        try {
          await api('/api/telegram/config', {
            method: 'POST',
            body: JSON.stringify({
              action: 'test',
              accountId: CURRENT_ACC,
              botToken: $('tg-bot-token').value.trim(),
              telegramChatId: $('tg-chat-id').value.trim()
            })
          });
          const meRes = await api('/api/me');
          if (meRes.accounts) ME.accounts = meRes.accounts;
          await loadTelegramPanel();
          showToast('✅ Test mesajı Telegram sohbetine gönderildi!');
        } catch (err) { showToast('Hata: ' + err.message); }
      });
    }

    if ($('btn-tg-weekly')) {
      $('btn-tg-weekly').addEventListener('click', async () => {
        try {
          await api('/api/telegram/config', {
            method: 'POST',
            body: JSON.stringify({ action: 'send_weekly', accountId: CURRENT_ACC })
          });
          showToast('✅ Haftalık Kalkan & Ciro Karnesi Telegram\\'a gönderildi!');
        } catch (err) { showToast('Hata: ' + err.message); }
      });
    }

    if ($('btn-check-upload-auth')) {
      $('btn-check-upload-auth').addEventListener('click', async () => {
        try {
          const r = await api('/api/telegram/config', {
            method: 'POST',
            body: JSON.stringify({ action: 'check_upload_auth', accountId: CURRENT_ACC })
          });
          showToast(r.authorized ? '✅ Google Ads aktarım yetkisi TAMAM — bekleyen işler otomatik gönderilecek.' : '🔐 Yetki yok: ' + (r.detail || 'datamanager scope eksik'));
        } catch (err) { showToast('Hata: ' + err.message); }
      });
    }

    if ($('btn-ensure-offline')) {
      $('btn-ensure-offline').addEventListener('click', async () => {
        try {
          const r = await api('/api/telegram/config', {
            method: 'POST',
            body: JSON.stringify({ action: 'ensure_offline_action', accountId: CURRENT_ACC })
          });
          const meRes = await api('/api/me');
          if (meRes.accounts) ME.accounts = meRes.accounts;
          showToast('✅ Offline dönüşüm aksiyonu hazır (ID: ' + (r.offlineAction?.id || '') + ')');
          await loadTelegramPanel();
        } catch (err) { showToast('Hata: ' + err.message); }
      });
    }

    $('btn-reset-blocked').addEventListener('click', () => {
      $('search-blocked').value = '';
      if ($('filter-b-scope')) $('filter-b-scope').value = 'local';
      $('filter-b-tier').value = 'all';
      $('filter-b-net').value = 'all';
      if ($('filter-b-source')) $('filter-b-source').value = 'all';
      $('filter-b-date').value = 'all';
      $('sort-blocked').value = 'newest';
      renderLists();
    });

    $('btn-reset-traffic').addEventListener('click', () => {
      $('search-traffic').value = '';
      $('filter-t-status').value = 'all';
      $('filter-t-net').value = 'all';
      $('filter-t-date').value = 'all';
      $('sort-traffic').value = 'newest';
      renderLists();
    });

    $('btn-export-blocked').addEventListener('click', () => {
      const admin = isAdminUi();
      const rows = getFilteredBlocked().map(b => {
        const base = [
          b.ip,
          'Katman ' + (b.tier || 1),
          b.netLabel || b.netType || '',
          b.city ? (b.city + ', ' + b.country) : (b.country || ''),
          b.clicks || 0,
          b.riskScore || 0,
          getPrimaryReasonText(b),
          getReasonMetaText(b),
          fmtDate(b.lastSeen || b.bannedAt)
        ];
        if (admin) base.splice(2, 0, b.sourceAccountName || '');
        return base;
      });
      if (!rows.length) return showToast('Dışa aktarılacak kayıt yok.');
      const headers = admin
        ? ['IP / Blok', 'Katman', 'Kaynak Hesap', 'Ağ', 'Konum', 'Tık', 'Risk', 'Sebep', 'İlk Tık / Cihaz Geçmişi', 'Tarih']
        : ['IP / Blok', 'Katman', 'Ağ', 'Konum', 'Tık', 'Risk', 'Sebep', 'İlk Tık / Cihaz Geçmişi', 'Tarih'];
      downloadCsv(
        'ads-guard-banli-' + (CURRENT_ACC || 'liste') + '.csv',
        headers,
        rows
      );
      showToast(rows.length + ' banlı kayıt CSV olarak indirildi.');
    });

    $('btn-export-traffic').addEventListener('click', () => {
      const rows = getFilteredTraffic().map(t => [
        t.ip,
        t.converted ? 'Katman 0 (Müşteri)' : (t.bannedInAds ? ('Katman ' + (t.tier || 1) + ' (Banlı)') : 'İzleniyor'),
        t.netLabel || t.netType || '',
        t.clicks || 0,
        t.dwellMs ? (t.dwellMs / 1000).toFixed(1) + ' sn' : '-',
        t.riskScore || 0,
        getPrimaryReasonText(t),
        getReasonMetaText(t),
        (t.paths || []).join(' | '),
        fmtDate(t.lastSeen)
      ]);
      if (!rows.length) return showToast('Dışa aktarılacak kayıt yok.');
      downloadCsv(
        'ads-guard-trafik-' + (CURRENT_ACC || 'liste') + '.csv',
        ['IP Adresi', 'Durum', 'Ağ', 'Tık', 'Süre', 'Risk', 'Sebep', 'İlk Tık / Cihaz Geçmişi', 'Sayfalar', 'Tarih'],
        rows
      );
      showToast(rows.length + ' trafik kaydı CSV olarak indirildi.');
    });

    document.querySelectorAll('th[data-sort-b]').forEach(th => {
      th.addEventListener('click', () => toggleColumnSort('sort-blocked', th.dataset.sortB));
    });
    document.querySelectorAll('th[data-sort-t]').forEach(th => {
      th.addEventListener('click', () => toggleColumnSort('sort-traffic', th.dataset.sortT));
    });

    $('btn-preview-client').addEventListener('click', () => {
      CLIENT_PREVIEW = !CLIENT_PREVIEW;
      applyRoleUi();
      renderLists();
      renderLeads();
    });

    $('btn-sync').addEventListener('click', async () => {
      showToast('Tüm ağ senkronize ediliyor...');
      try {
        const res = await api('/api/sync-all', { method: 'POST' });
        showToast('Ortak ağ senkronize: ' + (res.totalNetworkIps || 0) + ' IP tüm hesaplara eşitlendi.');
        await loadDashboard(CURRENT_ACC);
      } catch (e) { showToast('Hata: ' + e.message); }
    });

    $('btn-manual-ban').addEventListener('click', async () => {
      const ip = $('manual-ip').value.trim();
      const reason = $('manual-reason').value.trim() || 'Manuel Ajans Engeli';
      if (!ip) return showToast('IP adresi girin.');
      try {
        await api('/api/ban/' + encodeURIComponent(CURRENT_ACC), {
          method: 'POST',
          body: JSON.stringify({ ip, reason })
        });
        $('manual-ip').value = '';
        $('manual-reason').value = '';
        showToast(ip + ' tüm hesaplarda engellendi.');
        await loadDashboard(CURRENT_ACC);
      } catch (e) { showToast('Hata: ' + e.message); }
    });

    $('quick-cred-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const cur = LAST_DATA?.account;
      if (!cur) return showToast('Önce bir hesap seçin.');
      const newUser = $('qc-user').value.trim().toLowerCase();
      const newPass = $('qc-pass').value.trim();
      if (!newUser) return showToast('Kullanıcı adı boş olamaz.');
      try {
        await api('/api/accounts', {
          method: 'POST',
          body: JSON.stringify({
            id: cur.id,
            name: cur.name,
            domain: cur.domain || '',
            customerId: cur.customerId,
            campaignId: cur.campaignId,
            awTagId: cur.awTagId || '',
            safeRegions: cur.safeRegions || [],
            clientUsername: newUser,
            clientPassword: newPass
          })
        });
        $('qc-pass').value = '';
        showToast(cur.name + ' giriş bilgileri güncellendi.');
        await bootApp();
      } catch (err) { showToast('Hata: ' + err.message); }
    });

    $('btn-copy-embed').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText($('embed-code').textContent);
        showToast('Kurulum kodu kopyalandı.');
      } catch { showToast('Kopyalanamadı.'); }
    });

    $('client-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await api('/api/accounts', {
          method: 'POST',
          body: JSON.stringify({
            id: $('cf-id').value,
            name: $('cf-name').value,
            domain: $('cf-domain').value,
            customerId: $('cf-cid').value,
            campaignId: $('cf-camp').value,
            awTagId: $('cf-aw') ? $('cf-aw').value : '',
            safeRegions: $('cf-regions').value,
            clientUsername: $('cf-user').value,
            clientPassword: $('cf-pass').value
          })
        });
        ME.accounts = res.accounts;
        const sel = $('account-select');
        sel.innerHTML = ME.accounts.map(a => '<option value="' + esc(a.id) + '">' + esc(a.name) + '</option>').join('');
        sel.value = CURRENT_ACC;
        $('cf-pass').value = '';
        if (res.initialSync && !res.initialSync.error) {
          showToast('Müşteri kaydedildi · ' + (res.initialSync.addedCount || 0) + '/' + (res.initialSync.totalNetworkIps || 0) + ' ortak karaliste IP otomatik banlandı!');
        } else {
          showToast('Müşteri kaydedildi.');
        }
        await loadDashboard(CURRENT_ACC);
      } catch (err) { showToast('Hata: ' + err.message); }
    });

    bootApp();
  </script>
</body>
</html>`;
}
