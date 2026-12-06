// Generates the 1-line client website protection script served at /guard.js?site=<id>
// v3.0 — 3-Tier Concentric Defense, 90-Day Dual-Storage Memory & Multi-Account AW-Tag Broadcast

export function renderGuardScript(origin, siteId, primaryAwTag = '', allAwTags = []) {
  const safeOrigin = String(origin || '').replace(/\/+$/, '');
  const safeSite = String(siteId || 'gebze').replace(/[^a-zA-Z0-9_-]/g, '');
  const cleanTags = [...new Set(
    [primaryAwTag, ...(Array.isArray(allAwTags) ? allAwTags : [])]
      .map(t => String(t || '').trim())
      .filter(t => /^AW-\d+$/.test(t))
  )];
  const bootTag = cleanTags[0] || '';

  return `/* Getpin Ads Guard v3.0 — 3-Tier Concentric Shield (${safeSite}) */
(function () {
  'use strict';
  var SITE_ID = ${JSON.stringify(safeSite)};
  var ENDPOINT = ${JSON.stringify(`${safeOrigin}/collect`)};
  var BOOT_AW = ${JSON.stringify(bootTag)};
  var ALL_AW_TAGS = ${JSON.stringify(cleanTags)};
  var DEV_KEY = 'gp_guard_dev_v1';
  var STATE_KEY = 'gp_guard_st90_' + SITE_ID;
  var PAID_KEY = 'gp_guard_paid_' + SITE_ID;
  var ATTR_KEY = 'gp_guard_attr_' + SITE_ID;
  var LAST_GCLID_KEY = 'gp_guard_last_gclid_' + SITE_ID;
  var WINDOW_MS = 90 * 24 * 60 * 60 * 1000; // 90 Days
  var DEBOUNCE_MS = 800;

  var enteredAt = Date.now();
  var scrolled = false;
  var interacted = false;
  var telClicked = false;
  var leaveSent = false;
  var deviceId = '';
  var firedTier = 0;
  var cgnatTimer = null;
  var configuredTags = {};
  var gtagScriptInjected = false;

  function genId() {
    var rnd = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-6);
    return 'dev_' + rnd;
  }

  function openGuardDb(cb) {
    if (!window.indexedDB) return cb(null);
    try {
      var req = indexedDB.open('gp_guard_db', 1);
      req.onupgradeneeded = function (ev) {
        var db = ev.target.result;
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
      };
      req.onsuccess = function (ev) { cb(ev.target.result); };
      req.onerror = function () { cb(null); };
    } catch (e) { cb(null); }
  }

  function loadDeviceAndState(cb) {
    var lsDev = '';
    var lsState = null;
    try { lsDev = localStorage.getItem(DEV_KEY) || ''; } catch (e) {}
    try { lsState = JSON.parse(localStorage.getItem(STATE_KEY) || 'null'); } catch (e) {}

    openGuardDb(function (db) {
      if (!db) {
        deviceId = lsDev || genId();
        try { localStorage.setItem(DEV_KEY, deviceId); } catch (e) {}
        return cb(deviceId, lsState || { stamps: [], telAt: 0, tier: 0 }, null);
      }
      try {
        var tx = db.transaction('meta', 'readwrite');
        var store = tx.objectStore('meta');
        var gDev = store.get('dev');
        var gSt = store.get(STATE_KEY);
        var idbDev = '';
        var idbSt = null;
        var doneCount = 0;
        function checkDone() {
          doneCount++;
          if (doneCount < 2) return;
          deviceId = idbDev || lsDev || genId();
          var merged = idbSt || lsState || { stamps: [], telAt: 0, tier: 0 };
          if (lsState && idbSt) {
            var allStamps = (lsState.stamps || []).concat(idbSt.stamps || []);
            merged.stamps = allStamps.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort();
            merged.telAt = Math.max(lsState.telAt || 0, idbSt.telAt || 0);
            merged.tier = Math.max(lsState.tier || 0, idbSt.tier || 0);
          }
          try { localStorage.setItem(DEV_KEY, deviceId); } catch (e) {}
          try { store.put(deviceId, 'dev'); } catch (e) {}
          cb(deviceId, merged, db);
        }
        gDev.onsuccess = function () { idbDev = gDev.result || ''; checkDone(); };
        gDev.onerror = checkDone;
        gSt.onsuccess = function () { idbSt = gSt.result || null; checkDone(); };
        gSt.onerror = checkDone;
      } catch (e) {
        deviceId = lsDev || genId();
        try { localStorage.setItem(DEV_KEY, deviceId); } catch (e2) {}
        cb(deviceId, lsState || { stamps: [], telAt: 0, tier: 0 }, null);
      }
    });
  }

  function persistLocalState(st, db) {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(st)); } catch (e) {}
    if (db) {
      try {
        var tx = db.transaction('meta', 'readwrite');
        tx.objectStore('meta').put(st, STATE_KEY);
      } catch (e) {}
    }
  }

  // Guaranteed gtag dispatcher + Multi-Tag Preload & Broadcast across ALL managed Google Ads accounts!
  var preloadedScripts = {};
  function preloadAllAwScripts() {
    try {
      window.dataLayer = window.dataLayer || [];
      if (typeof window.gtag !== 'function') {
        window.gtag = function () { window.dataLayer.push(arguments); };
      }
      var hasJsInit = false;
      for (var d = 0; d < window.dataLayer.length; d++) {
        if (window.dataLayer[d] && window.dataLayer[d][0] === 'js') { hasJsInit = true; break; }
      }
      if (!hasJsInit) window.gtag('js', new Date());

      var targets = ALL_AW_TAGS && ALL_AW_TAGS.length ? ALL_AW_TAGS : (BOOT_AW ? [BOOT_AW] : []);
      for (var i = 0; i < targets.length; i++) {
        var aw = targets[i];
        if (!configuredTags[aw]) {
          configuredTags[aw] = true;
          window.gtag('config', aw, { send_page_view: false });
        }
        if (!preloadedScripts[aw]) {
          preloadedScripts[aw] = true;
          var hasTagScript = document.querySelector('script[src*="googletagmanager.com/gtag/js"][src*="' + aw + '"]');
          if (!hasTagScript) {
            var s = document.createElement('script');
            s.async = true;
            s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(aw);
            (document.head || document.documentElement).appendChild(s);
          }
        }
      }
      gtagScriptInjected = true;
    } catch (e) {}
  }

  function ensureGtagAndBroadcast(eventName, extraParams) {
    try {
      preloadAllAwScripts();
      var targets = ALL_AW_TAGS && ALL_AW_TAGS.length ? ALL_AW_TAGS : (BOOT_AW ? [BOOT_AW] : []);
      if (!targets.length) {
        window.gtag('event', eventName, Object.assign({ transport_type: 'beacon' }, extraParams || {}));
        return;
      }

      for (var i = 0; i < targets.length; i++) {
        var aw = targets[i];
        window.gtag('event', eventName, Object.assign({
          send_to: aw,
          transport_type: 'beacon',
          source_site: SITE_ID
        }, extraParams || {}));
      }
    } catch (e) {}
  }

  function broadcastTier(tierNum, reasonTag) {
    if (tierNum <= firedTier) return;
    if (tierNum >= 3) {
      firedTier = 3;
      ensureGtagAndBroadcast('ads_guard_tier3_540d', {
        guard_tier: 3,
        guard_reason: reasonTag || 'tier3_540d',
        landing_path: window.location.pathname
      });
      ensureGtagAndBroadcast('suspected_click_fraud', {
        guard_tier: 3,
        landing_path: window.location.pathname
      });
    } else if (tierNum === 2) {
      firedTier = 2;
      ensureGtagAndBroadcast('ads_guard_tier2_30d', {
        guard_tier: 2,
        guard_reason: reasonTag || 'tier2_30d',
        landing_path: window.location.pathname
      });
    }
  }

  function isAutomatedBrowser() {
    try {
      if (navigator.webdriver === true) return true;
      if (window._phantom || window.callPhantom || window.__nightmare) return true;
      if (navigator.languages && navigator.languages.length === 0) return true;
      if (typeof screen !== 'undefined' && (screen.width === 0 || screen.height === 0)) return true;
    } catch (e) {}
    return false;
  }

  var params = new URLSearchParams(window.location.search);
  var rawGclid = params.get('gclid') || '';
  var rawWbraid = params.get('wbraid') || '';
  var rawGbraid = params.get('gbraid') || '';
  var gclid = rawGclid || rawWbraid || rawGbraid || '';
  var utmTerm = params.get('utm_term') || '';
  var isPaid = Boolean(
    gclid ||
    params.has('gad_source') ||
    (params.get('utm_medium') || '').toLowerCase() === 'cpc'
  );

  function saveAttribution() {
    try {
      sessionStorage.setItem(ATTR_KEY, JSON.stringify({
        gclid: rawGclid,
        wbraid: rawWbraid,
        gbraid: rawGbraid,
        term: utmTerm,
        landingPath: window.location.pathname,
        ts: Date.now()
      }));
    } catch (e) {}
  }

  function loadAttribution() {
    try {
      return JSON.parse(sessionStorage.getItem(ATTR_KEY) || 'null') || {};
    } catch (e) {
      return {};
    }
  }

  function buildBody(type, extra) {
    var attr = loadAttribution();
    var effRawGclid = rawGclid || attr.gclid || '';
    var effWbraid = rawWbraid || attr.wbraid || '';
    var effGbraid = rawGbraid || attr.gbraid || '';
    var effAnyGclid = gclid || effRawGclid || effWbraid || effGbraid || '';
    return JSON.stringify(Object.assign({
      site: SITE_ID,
      type: type,
      path: window.location.pathname,
      landingPath: attr.landingPath || window.location.pathname,
      gclid: effAnyGclid,
      rawGclid: effRawGclid,
      wbraid: effWbraid,
      gbraid: effGbraid,
      term: utmTerm || attr.term || '',
      deviceId: deviceId
    }, extra || {}));
  }

  function sendFireAndForget(type, extra) {
    try {
      var body = buildBody(type, extra);
      if (navigator.sendBeacon) {
        navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain;charset=UTF-8' }));
      } else {
        fetch(ENDPOINT, { method: 'POST', mode: 'cors', body: body, keepalive: true }).catch(function () {});
      }
    } catch (e) {}
  }

  function sendTwoWay(type, extra, onRes) {
    try {
      var body = buildBody(type, extra);
      fetch(ENDPOINT, {
        method: 'POST',
        mode: 'cors',
        headers: { 'content-type': 'text/plain;charset=UTF-8' },
        body: body,
        keepalive: true
      })
        .then(function (r) { return r.json(); })
        .then(function (data) { if (onRes) onRes(data); })
        .catch(function () {});
    } catch (e) {
      sendFireAndForget(type, extra);
    }
  }

  window.addEventListener('scroll', function () { scrolled = true; }, { passive: true, once: true });
  ['touchstart', 'pointerdown', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function () { interacted = true; }, { passive: true, once: true });
  });

  var cachedState = { stamps: [], telAt: 0, tier: 0 };
  var cachedDb = null;

  loadDeviceAndState(function (id, localSt, db) {
    cachedState = localSt;
    cachedDb = db;
    if (!isPaid) return;

    // Preload ALL managed Google Ads AW containers immediately on ad landing so cross-account events never drop!
    preloadAllAwScripts();

    var isReloadOfSameClick = false;
    try {
      var prevSig = sessionStorage.getItem(LAST_GCLID_KEY);
      var curSig = gclid || (window.location.pathname + ':' + window.location.search);
      if (prevSig && prevSig === curSig) {
        isReloadOfSameClick = true;
      } else {
        sessionStorage.setItem(LAST_GCLID_KEY, curSig);
      }
      sessionStorage.setItem(PAID_KEY, '1');
      saveAttribution();
    } catch (e) {}

    if (isReloadOfSameClick) return;

    var now = Date.now();
    var botFlag = isAutomatedBrowser();
    if (botFlag) {
      ensureGtagAndBroadcast('bot_detected', { path: window.location.pathname });
      broadcastTier(3, 'bot_detected');
    }

    // 90-Day local click memory fallback
    var stamps = (localSt.stamps || []).filter(function (t) { return now - t < WINDOW_MS; });
    stamps.push(now);
    localSt.stamps = stamps;

    var hadTel = Boolean(localSt.telAt && (now - localSt.telAt <= 24 * 60 * 60 * 1000) && stamps.length < 3);
    var postTelAbuse = Boolean(localSt.telAt && ((now - localSt.telAt > 24 * 60 * 60 * 1000) || stamps.length >= 3));

    if (!hadTel) {
      if (stamps.length >= 3 || postTelAbuse || (localSt.tier || 0) >= 2) {
        localSt.tier = 3;
        broadcastTier(3, 'local_90d_3plus');
      } else if (stamps.length === 2) {
        localSt.tier = Math.max(localSt.tier || 0, 2);
        broadcastTier(2, 'local_90d_2nd');
      }
    }
    persistLocalState(localSt, db);

    // Two-way Worker evaluation (catches Fixed Wi-Fi, VPN, Foreign, Multi-IP Flight Mode, Cross-Account Hop!)
    sendTwoWay('visit', { isBot: botFlag }, function (res) {
      if (!res || !res.ok || telClicked) return;
      var serverTier = Number(res.tier || 0);
      var graceMs = Number(res.cgnatGraceMs || 0);
      if (serverTier >= 3) {
        localSt.tier = 3;
        persistLocalState(localSt, db);
        broadcastTier(3, 'worker_tier3');
      } else if (serverTier === 2) {
        if (graceMs > 0) {
          cgnatTimer = setTimeout(function () {
            if (!telClicked) {
              localSt.tier = Math.max(localSt.tier || 0, 2);
              persistLocalState(localSt, db);
              broadcastTier(2, 'worker_tier2_cgnat');
            }
          }, graceMs);
        } else {
          localSt.tier = Math.max(localSt.tier || 0, 2);
          persistLocalState(localSt, db);
          broadcastTier(2, 'worker_tier2');
        }
      }
    });
  });

  // Fast-bounce measurement on leave (NEVER fires if user clicked tel: or WhatsApp/Form!)
  function handleLeave() {
    if (cgnatTimer && !telClicked) {
      clearTimeout(cgnatTimer);
      cgnatTimer = null;
      broadcastTier(2, 'worker_tier2_leave');
    }
    if (leaveSent || telClicked) return;
    var activePaid = isPaid;
    try { activePaid = activePaid || sessionStorage.getItem(PAID_KEY) === '1'; } catch (e) {}
    if (!activePaid) return;
    leaveSent = true;
    var leavePayload = {
      dwellMs: Date.now() - enteredAt,
      scrolled: scrolled,
      interacted: interacted
    };
    try {
      var body = buildBody('leave', leavePayload);
      if (typeof fetch === 'function') {
        fetch(ENDPOINT, {
          method: 'POST',
          mode: 'cors',
          headers: { 'content-type': 'text/plain;charset=UTF-8' },
          body: body,
          keepalive: true
        })
          .then(function (r) { return r.json(); })
          .then(function (res) {
            if (!telClicked && res && Number(res.tier || 0) >= 2) {
              try {
                cachedState.tier = Math.max(cachedState.tier || 0, Number(res.tier));
                persistLocalState(cachedState, cachedDb);
              } catch (e2) {}
              broadcastTier(Number(res.tier), 'worker_leave_tier' + res.tier);
            }
          })
          .catch(function () {});
        return;
      }
    } catch (e) {}
    sendFireAndForget('leave', leavePayload);
  }
  window.addEventListener('pagehide', handleLeave);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') handleLeave();
  });

  // Honeypot trap -> Instant Tier 3 across all accounts!
  function mountHoneypot() {
    try {
      if (!document.body || document.getElementById('gp-guard-verify')) return;
      var a = document.createElement('a');
      a.id = 'gp-guard-verify';
      a.href = '#gp-guard-verify';
      a.setAttribute('aria-hidden', 'true');
      a.setAttribute('tabindex', '-1');
      a.rel = 'nofollow';
      a.textContent = 'verify';
      a.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:auto;';
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        sendFireAndForget('honeypot');
        ensureGtagAndBroadcast('bot_trap_triggered', { path: window.location.pathname });
        broadcastTier(3, 'honeypot');
      });
      document.body.appendChild(a);
    } catch (e) {}
  }
  if (document.body) mountHoneypot();
  else document.addEventListener('DOMContentLoaded', mountHoneypot, { once: true });

  // Strict tel: Call Protection vs Non-Whitelisted WhatsApp/Form Click
  var lastActionAt = 0;
  document.addEventListener('click', function (ev) {
    if (!ev.target || !ev.target.closest) return;

    var telTarget = ev.target.closest('a[href^="tel:"], [data-secondary-tel]');
    var otherContact = !telTarget
      ? ev.target.closest('.btn-send-location, .floating-btn, a[href*="whatsapp.com"], a[href*="wa.me"], form[data-quote-form] button[type="submit"], form.wp-contact-form button[type="submit"]')
      : null;

    if (!telTarget && !otherContact) return;

    interacted = true;
    leaveSent = true; // Prevent app-switch (Phone dialer or WhatsApp) from sending a fake <3s fast-bounce!

    var now = Date.now();
    if (now - lastActionAt < DEBOUNCE_MS) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      return;
    }
    lastActionAt = now;

    // ONLY genuine tel: phone calls grant customer protection (within the 3 Red Lines)!
    if (telTarget) {
      telClicked = true;
      if (cgnatTimer) {
        clearTimeout(cgnatTimer);
        cgnatTimer = null;
      }
      if ((cachedState.tier || 0) < 3 && (cachedState.stamps || []).length < 3) {
        cachedState.telAt = cachedState.telAt || now;
        cachedState.tier = 0;
        persistLocalState(cachedState, cachedDb);
      }
      var activePaid = isPaid;
      try { activePaid = activePaid || sessionStorage.getItem(PAID_KEY) === '1'; } catch (e) {}
      if (activePaid) {
        sendFireAndForget('convert');
      }
    }
  }, true);
})();
`;
}
