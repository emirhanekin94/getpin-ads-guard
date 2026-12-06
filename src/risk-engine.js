// 3-Tier Concentric Defense & 0-100 Risk Scoring Engine (Cloudflare KV — 90-Day Memory)
import {
  RISK_RULES,
  VPN_DC_ASN_SET,
  VPN_DC_ORG_RE,
  TR_MOBILE_ORG_RE,
  TR_FIXED_WIFI_ORG_RE,
  BAD_BOT_UA_RE
} from './config.js';
import { toBlockFormatIp, ipv4To24 } from './google-ads.js';

export function classifyNetwork({ asn, asOrg, country }) {
  const org = String(asOrg || '').trim();
  const numAsn = Number(asn || 0);
  const ctry = String(country || '').trim().toUpperCase();

  if (VPN_DC_ASN_SET.has(numAsn) || VPN_DC_ORG_RE.test(org)) {
    return { type: 'VPN_DC', label: 'VPN / Sunucu', isVpnDc: true };
  }
  if (ctry && ctry !== 'TR') {
    return { type: 'FOREIGN', label: `Yurt Dışı (${ctry})`, isVpnDc: false };
  }
  if (TR_MOBILE_ORG_RE.test(org)) {
    return { type: 'MOBILE', label: 'Mobil Veri', isVpnDc: false };
  }
  if (TR_FIXED_WIFI_ORG_RE.test(org)) {
    return { type: 'FIXED_WIFI', label: 'Sabit Hat (WiFi)', isVpnDc: false };
  }
  return { type: 'OTHER', label: org ? org.slice(0, 26) : 'Bilinmiyor', isVpnDc: false };
}

export function isSafeRegion(account, region, city) {
  const safe = (account.safeRegions || []).map(x => x.toLowerCase());
  if (!safe.length) return true;
  const r = String(region || '').toLowerCase();
  const c = String(city || '').toLowerCase();
  if (!r && !c) return true;
  return safe.some(s => r.includes(s) || c.includes(s));
}

export async function loadAccountState(kv, accountId) {
  const key = `state:${accountId}`;
  const raw = await kv.get(key, 'json');
  const now = Date.now();
  const state = raw || {
    ips: {},
    devices: {},
    events: [],
    velocityStamps: [],
    attackModeUntil: 0,
    totalBlockedCount: 0
  };

  for (const ip of Object.keys(state.ips)) {
    if (!state.ips[ip] || now - state.ips[ip].lastSeen > RISK_RULES.RETENTION_MS) {
      delete state.ips[ip];
    }
  }
  for (const dev of Object.keys(state.devices)) {
    if (!state.devices[dev] || now - state.devices[dev].lastSeen > RISK_RULES.RETENTION_MS) {
      delete state.devices[dev];
    }
  }
  state.velocityStamps = (state.velocityStamps || []).filter(t => now - t < RISK_RULES.VELOCITY_WINDOW_MS);
  state.events = (state.events || []).slice(0, 250);
  return state;
}

export async function saveAccountState(kv, accountId, state) {
  await kv.put(`state:${accountId}`, JSON.stringify(state));
}

// Shared 90-Day Cross-Account Sightings (tracks cross-account hops & 90d device/IP history; Attack Mode remains per-account!)
const GLOBAL_SIGHTINGS_KEY = 'global:sightings_90d';

export async function loadGlobalSightings(kv) {
  const raw = await kv.get(GLOBAL_SIGHTINGS_KEY, 'json');
  const now = Date.now();
  const s = (raw && typeof raw === 'object') ? raw : { ips: {}, devs: {} };
  s.ips = s.ips || {};
  s.devs = s.devs || {};

  const ipKeys = Object.keys(s.ips);
  if (ipKeys.length > 2500) {
    ipKeys
      .sort((a, b) => (s.ips[a]?.lastSeen || 0) - (s.ips[b]?.lastSeen || 0))
      .slice(0, ipKeys.length - 2000)
      .forEach(k => delete s.ips[k]);
  }
  for (const k of Object.keys(s.ips)) {
    if (!s.ips[k] || now - (s.ips[k].lastSeen || 0) > RISK_RULES.RETENTION_MS) delete s.ips[k];
  }

  const devKeys = Object.keys(s.devs);
  if (devKeys.length > 2500) {
    devKeys
      .sort((a, b) => (s.devs[a]?.lastSeen || 0) - (s.devs[b]?.lastSeen || 0))
      .slice(0, devKeys.length - 2000)
      .forEach(k => delete s.devs[k]);
  }
  for (const k of Object.keys(s.devs)) {
    if (!s.devs[k] || now - (s.devs[k].lastSeen || 0) > RISK_RULES.RETENTION_MS) delete s.devs[k];
  }

  return s;
}

export async function saveGlobalSightings(kv, sightings) {
  await kv.put(GLOBAL_SIGHTINGS_KEY, JSON.stringify(sightings));
}

export function inferTierFromRecord(rec) {
  if (!rec || rec.converted) return 0;
  const ipStr = String(rec.ip || rec.banTarget || '');
  // Only /24 and /48 datacenter/VPN blocks force Tier 3; IPv6 /64 is a normal subscriber/mobile prefix and must use its true behavioral tier!
  const isCidrBlock = ipStr.endsWith('/24') || ipStr.endsWith('/48');
  const reasonText = Array.isArray(rec.reasons)
    ? rec.reasons.join(' · ')
    : String(rec.reason || '');

  let computed = 0;
  if (
    isCidrBlock ||
    rec.honeypot ||
    rec.bot ||
    rec.netType === 'VPN_DC' ||
    rec.netType === 'FOREIGN' ||
    (rec.clicks || 0) >= 3 ||
    (rec.netType === 'FIXED_WIFI' && (rec.clicks || 0) >= 2) ||
    /honeypot|headless|otomasyon botu|\bvpn\b|veri merkezi|yurt dışı|uçak modu|aynı cihaz|sabıkalı cihaz|çoklu hesap|suistimal|sabit wi-fi 2|90 günde [3-9]\d*x|mükerrer tıklama \([3-9]\d*x|30g kilitliyken|manuel ajans engeli/i.test(reasonText)
  ) {
    computed = 3;
  } else if (
    rec.netType === 'FIXED_WIFI' ||
    (rec.clicks || 0) >= 2 ||
    /sabit hat|wi-fi|farklı kelime|sayfa gezintisi|mükerrer tıklama|2\. aramasız/i.test(reasonText)
  ) {
    computed = 2;
  } else if (
    rec.banned ||
    rec.fastBounce ||
    /hızlı kaçış|saldırı modu|uzak bölge/i.test(reasonText)
  ) {
    computed = 1;
  }

  // Self-heal previously inflated /64 records (e.g. mobile IPv6 /64 fast-bounce wrongly marked Tier 3)
  if (ipStr.endsWith('/64') && computed > 0) {
    return computed;
  }
  return Math.max(Number(rec.tier || 0), computed);
}

export function evaluateRisk({ account, state, sightings, ipRec, devRec, meta, eventType, payload }) {
  const now = Date.now();
  // IMPORTANT: Attack Mode is strictly isolated per account!
  const attackModeActive = now < (state.attackModeUntil || 0);
  const threshold = attackModeActive
    ? RISK_RULES.BAN_THRESHOLD_ATTACK_MODE
    : RISK_RULES.BAN_THRESHOLD_NORMAL;

  const net = classifyNetwork({ asn: meta.asn, asOrg: meta.asOrg, country: meta.country });
  const gIp = sightings?.ips?.[ipRec.ip] || null;
  const gDev = (devRec && sightings?.devs?.[devRec.id]) || null;

  const ipClicks90d = Math.max(ipRec.clicks || 0, gIp?.clicks || 0);
  const devClicks90d = Math.max(devRec?.clicks || 0, gDev?.clicks || 0);
  const allDevIps = [...new Set([...(devRec?.ips || []), ...(gDev?.ips || [])])];
  const prevMaxTier = Math.max(
    ipRec.prevTier || 0,
    devRec?.tier || 0,
    gIp?.tier || 0,
    gDev?.tier || 0
  );

  // Check `tel:` 3 Red Lines (revokes customer immunity -> Direct Tier 3!)
  const hadTelCall = Boolean(ipRec.converted || devRec?.converted || gDev?.converted);
  const firstTelAt = ipRec.firstConvertedAt || devRec?.firstConvertedAt || gDev?.firstConvertedAt || 0;
  let telAbuseReason = '';

  if (hadTelCall) {
    if (devClicks90d >= RISK_RULES.TEL_MAX_CLICKS_90D || (net.type === 'FIXED_WIFI' && ipClicks90d >= RISK_RULES.TEL_MAX_CLICKS_90D)) {
      telAbuseReason = `Arama Butonu Suistimali (${Math.max(devClicks90d, ipClicks90d)}x reklam tıklaması)`;
    } else if (allDevIps.length >= 2 && firstTelAt && (now - firstTelAt > RISK_RULES.TEL_RETRY_GRACE_MS)) {
      telAbuseReason = `Arama Sonrası IP Değişimi (${allDevIps.length} farklı IP)`;
    } else if (eventType === 'leave' && firstTelAt && (now - firstTelAt > RISK_RULES.TEL_POST_CALL_WINDOW_MS) && (now - (ipRec.lastConvertedAt || firstTelAt) > RISK_RULES.TEL_RETRY_GRACE_MS)) {
      telAbuseReason = 'Arama Sonrası >24 Saat Aramasız Kaçış';
    }
  }

  // Genuine customer protection (Tier 0) if `tel:` was clicked and NO red line was crossed
  if (hadTelCall && !telAbuseReason && prevMaxTier < 3) {
    return {
      score: 0,
      tier: 0,
      reasons: ['Güvenli Müşteri (Telefon Araması)'],
      shouldBan: false,
      banTarget: ipRec.ip,
      crossAccount: false,
      cgnatGraceMs: 0,
      threshold,
      attackModeActive
    };
  }

  let score = 0;
  let tier = 0;
  const reasons = [];
  let crossAccount = true; // All tiers share IP protection across managed accounts
  let cgnatGraceMs = 0;

  // ── TIER 3 TRIGGERS (540-Day Steel Vault — NO ESCAPE) ─────────────────────────
  if (ipRec.honeypot || eventType === 'honeypot') {
    score += 100;
    tier = Math.max(tier, 3);
    reasons.push('Honeypot Bot Tuzağı');
  }
  if (ipRec.bot || eventType === 'bot' || BAD_BOT_UA_RE.test(meta.ua || '')) {
    score += 100;
    tier = Math.max(tier, 3);
    reasons.push('Headless / Otomasyon Botu');
  }
  if (meta.country && meta.country !== 'TR') {
    score += 85;
    tier = Math.max(tier, 3);
    reasons.push(`Yurt Dışı IP (${meta.country})`);
  }
  if (net.isVpnDc) {
    score += 85;
    tier = Math.max(tier, 3);
    reasons.push(`VPN / Veri Merkezi (${meta.asOrg || 'ASN ' + meta.asn})`);
  }
  if (telAbuseReason) {
    score += 95;
    tier = Math.max(tier, 3);
    reasons.push(telAbuseReason);
  }
  if (allDevIps.length >= 2) {
    score += 85;
    tier = Math.max(tier, 3);
    reasons.push(`Uçak Modu / Aynı Cihaz (${allDevIps.length} farklı IP)`);
  }

  // Cross-account hop within 1 hour (e.g. Gebze -> Marmara -> Tuzla without calling)
  const recentAccIps = gIp?.accountHits
    ? Object.entries(gIp.accountHits).filter(([, ts]) => now - ts < RISK_RULES.CROSS_ACCOUNT_HOP_WINDOW_MS).map(([a]) => a)
    : [];
  const recentAccDevs = gDev?.accountHits
    ? Object.entries(gDev.accountHits).filter(([, ts]) => now - ts < RISK_RULES.CROSS_ACCOUNT_HOP_WINDOW_MS).map(([a]) => a)
    : [];
  const distinctRecentAccounts = new Set([...recentAccIps, ...recentAccDevs]);
  if (distinctRecentAccounts.size >= 2) {
    score += 95;
    tier = Math.max(tier, 3);
    reasons.push(`Çoklu Hesap Gezintisi (${[...distinctRecentAccounts].join(' + ')})`);
  }

  // Fixed Wi-Fi: 1st click = Tier 2 (30d), 2nd click within 90d (same OR different device!) = Tier 3 (540d)!
  if (net.type === 'FIXED_WIFI') {
    const wifiHits = Math.max(ipClicks90d, gIp?.fixedWifiClicks || 0);
    if (wifiHits >= 2) {
      score += 95;
      tier = Math.max(tier, 3);
      reasons.push(`Sabit Wi-Fi 2. Tıklama (${wifiHits}x)`);
    } else {
      score += 75;
      tier = Math.max(tier, 2);
      reasons.push(`Sabit Hat / Wi-Fi (${meta.asOrg ? meta.asOrg.slice(0, 24).trim() : 'ADSL/Fiber'})`);
      // Give genuine home/office Wi-Fi callers 15s before firing irreversible 30d gtag exclusion (leave still fires immediately)
      if (tier === 2) {
        cgnatGraceMs = Math.max(cgnatGraceMs, 15000);
      }
    }
  }

  // 3+ no-call clicks in 90 days -> Tier 3 (540d)
  if (devClicks90d >= 3 || ipClicks90d >= 3) {
    score += 90;
    tier = Math.max(tier, 3);
    reasons.push(`90 Günde ${Math.max(devClicks90d, ipClicks90d)}x Aramasız Tıklama`);
  }

  // Repeat attack while already in Tier 2 (or Tier 3) -> Tier 3 (540d)
  if (eventType === 'visit' && prevMaxTier >= 2 && (devClicks90d >= 2 || ipClicks90d >= 2)) {
    score += 90;
    tier = Math.max(tier, 3);
    if (!reasons.length) {
      reasons.push('30g Kilitliyken Tekrar Saldırı');
    }
  }

  // ── TIER 2 TRIGGERS (30-Day Browser Lock + Cross-Account IP Ban) ──────────────
  const recentPaths = (ipRec.pathHits || []).filter(h => now - h.ts < RISK_RULES.CROSS_HOP_WINDOW_MS);
  const distinctPages = new Set(recentPaths.map(h => h.path));
  const distinctTerms = new Set(recentPaths.map(h => h.term).filter(Boolean));
  const devRecentPaths = (devRec?.pathHits || []).filter(h => now - h.ts < RISK_RULES.CROSS_HOP_WINDOW_MS);
  const devDistinctPages = new Set(devRecentPaths.map(h => h.path));
  if (distinctPages.size >= 2 || distinctTerms.size >= 2 || devDistinctPages.size >= 2) {
    score += 75;
    tier = Math.max(tier, 2);
    reasons.push('Farklı Kelime / Sayfa Gezintisi');
  }

  if (devClicks90d === 2 || ipClicks90d === 2) {
    score += 70;
    tier = Math.max(tier, 2);
    reasons.push('90 Günde 2. Aramasız Tıklama');
    // CGNAT 5s protection ONLY when a brand-new mobile device (devClicks90d <= 1) lands on an older mobile IP (>30m gap)
    if (
      tier === 2 &&
      net.type === 'MOBILE' &&
      devClicks90d <= 1 &&
      ipClicks90d === 2 &&
      (ipRec.prevVisitGapMs || 0) > 30 * 60 * 1000
    ) {
      cgnatGraceMs = RISK_RULES.CGNAT_GRACE_MS;
    }
  }

  if (eventType === 'visit' && prevMaxTier === 1 && ipClicks90d >= 2) {
    score += 70;
    tier = Math.max(tier, 2);
  }

  // ── TIER 1 TRIGGERS (Instant Shared IP Ban — NO 30d/540d Browser Lock) ────────
  // Fast Bounce (<3s, 0 scroll, 0 interaction — BOTH inside and outside safe region -> instant Tier 1 IP ban!)
  const isFastBounceNow =
    ipRec.fastBounce ||
    (eventType === 'leave' &&
      Number(payload?.dwellMs || 0) > 0 &&
      Number(payload.dwellMs) < RISK_RULES.FAST_BOUNCE_MS &&
      !payload.scrolled &&
      !payload.interacted);

  if (isFastBounceNow) {
    score += 65; // >= 60 threshold so even inside safe region it immediately triggers Tier 1 IP ban!
    tier = Math.max(tier, 1);
    const sec = ((Number(payload?.dwellMs || ipRec.lastDwellMs || 1500)) / 1000).toFixed(1);
    reasons.push(`Hızlı Kaçış (${sec} sn, 0 etkileşim)`);
  }

  // Far region outside safe Turkish cities (+45 -> triggers Tier 1 IP ban during Attack Mode when threshold=45)
  if (meta.country === 'TR' && !isSafeRegion(account, meta.region, meta.city)) {
    score += 45;
    const cityStr = meta.city || meta.region;
    if (attackModeActive || score >= threshold) {
      tier = Math.max(tier, 1);
      reasons.push(`Uzak Şehir (${cityStr})`);
    } else {
      reasons.push(`Uzak Şehir İzleme (${cityStr})`);
    }
  }

  score = Math.min(100, score);
  const shouldBan = tier >= 1 && score >= threshold;
  if (!shouldBan && tier === 1) {
    tier = 0;
  }

  // /24 Subnet escalation ONLY for VPN / Datacenter IPv4 ASNs
  let banTarget = ipRec.ip;
  if (shouldBan && net.isVpnDc && !ipRec.ip.includes(':')) {
    const sub24 = ipv4To24(ipRec.ip);
    if (sub24) {
      const members = Object.values(state.ips).filter(
        r => r.netType === 'VPN_DC' && !r.converted && ipv4To24(r.ip) === sub24
      );
      if (members.length >= RISK_RULES.VPN_SUBNET_24_THRESHOLD) {
        banTarget = sub24;
        reasons.push(`/24 VPN Bloğu (${members.length} IP)`);
      }
    }
  }

  return {
    score,
    tier,
    reasons: reasons.length ? reasons : ['Normal Ziyaret (90g İzleme)'],
    shouldBan,
    banTarget,
    crossAccount,
    cgnatGraceMs,
    threshold,
    attackModeActive
  };
}

export function applyEventToState({ account, state, sightings, ip, meta, eventType, payload }) {
  const now = Date.now();
  // Normalize IPv6 directly to /64 block so lower-64-bit rotation cannot evade tracking or waste 500 slots!
  const normIp = toBlockFormatIp(ip);
  const net = classifyNetwork({ asn: meta.asn, asOrg: meta.asOrg, country: meta.country });

  const ipRec = state.ips[normIp] || {
    ip: normIp,
    clicks: 0,
    tier: 0,
    prevTier: 0,
    converted: false,
    firstConvertedAt: 0,
    lastConvertedAt: 0,
    honeypot: false,
    bot: false,
    fastBounce: false,
    lastDwellMs: 0,
    firstSeen: now,
    lastSeen: now,
    lastVisitAt: 0,
    prevVisitGapMs: 0,
    country: meta.country || 'TR',
    city: meta.city || '',
    region: meta.region || '',
    asn: meta.asn || 0,
    asOrg: meta.asOrg || '',
    netType: net.type,
    netLabel: net.label,
    paths: [],
    pathHits: [],
    visitStamps: [],
    gclids: [],
    deviceIds: [],
    riskScore: 0,
    reasons: [],
    banned: false,
    bannedAt: 0,
    banTarget: ''
  };

  ipRec.prevTier = ipRec.tier || 0;
  ipRec.lastSeen = now;
  if (meta.country) ipRec.country = meta.country;
  if (meta.city) ipRec.city = meta.city;
  if (meta.region) ipRec.region = meta.region;
  if (meta.asn) ipRec.asn = meta.asn;
  if (meta.asOrg) {
    ipRec.asOrg = meta.asOrg;
    ipRec.netType = net.type;
    ipRec.netLabel = net.label;
  }

  const devId = String(payload?.deviceId || '').trim().slice(0, 64);
  let devRec = null;
  if (devId) {
    devRec = state.devices[devId] || {
      id: devId,
      ips: [],
      ipHistory: [],
      clicks: 0,
      tier: 0,
      converted: false,
      firstConvertedAt: 0,
      pathHits: [],
      firstSeen: now,
      lastSeen: now
    };
    devRec.lastSeen = now;
    devRec.ipHistory = Array.isArray(devRec.ipHistory) ? devRec.ipHistory : [];
    if (!devRec.ips.includes(normIp)) {
      devRec.ips = devRec.ips.slice(-14).concat(normIp);
    }
    if (!devRec.ipHistory.some(h => h && h.ip === normIp)) {
      devRec.ipHistory = devRec.ipHistory.slice(-14).concat({ ip: normIp, ts: now, site: account.id });
    }
    if (!ipRec.deviceIds.includes(devId)) ipRec.deviceIds = ipRec.deviceIds.slice(-9).concat(devId);
  }

  // Update shared 90d cross-account sightings
  const gIp = sightings.ips[normIp] || {
    clicks: 0,
    fixedWifiClicks: 0,
    tier: 0,
    converted: false,
    firstConvertedAt: 0,
    accountHits: {},
    lastSeen: now
  };
  gIp.lastSeen = now;

  let gDev = null;
  if (devId) {
    gDev = sightings.devs[devId] || {
      clicks: 0,
      tier: 0,
      converted: false,
      firstConvertedAt: 0,
      ips: [],
      ipHistory: [],
      accountHits: {},
      lastSeen: now
    };
    gDev.lastSeen = now;
    gDev.ipHistory = Array.isArray(gDev.ipHistory) ? gDev.ipHistory : [];
    if (!gDev.ips.includes(normIp)) gDev.ips = gDev.ips.slice(-14).concat(normIp);
    if (!gDev.ipHistory.some(h => h && h.ip === normIp)) {
      gDev.ipHistory = gDev.ipHistory.slice(-14).concat({ ip: normIp, ts: now, site: account.id });
    }
  }

  const pathStr = String(payload?.path || '/').slice(0, 100);
  const utmTerm = String(payload?.term || '').slice(0, 80);
  const gclid = String(payload?.gclid || '').trim().slice(0, 128);
  const isDuplicateGclid = Boolean(gclid && ipRec.gclids.some(g => g.gclid === gclid));

  if (pathStr && !ipRec.paths.includes(pathStr)) {
    ipRec.paths = ipRec.paths.slice(-5).concat(pathStr);
  }
  if (gclid && !isDuplicateGclid) {
    ipRec.gclids = ipRec.gclids.slice(-9).concat({
      gclid,
      ts: now,
      date: new Date(now).toISOString().slice(0, 10),
      path: pathStr,
      term: utmTerm
    });
  }

  if (payload?.isBot) {
    ipRec.bot = true;
  }

  if (eventType === 'visit') {
    const isDistinctNewGclid = Boolean(gclid && !isDuplicateGclid);
    const isDifferentDevice = Boolean(devId && ipRec.lastVisitDevId && ipRec.lastVisitDevId !== devId);
    if (!isDuplicateGclid && (isDistinctNewGclid || isDifferentDevice || ipRec.clicks === 0 || now - (ipRec.lastVisitAt || 0) > 10_000)) {
      ipRec.prevVisitGapMs = ipRec.lastVisitAt ? (now - ipRec.lastVisitAt) : 0;
      ipRec.clicks += 1;
      ipRec.lastVisitAt = now;
      ipRec.lastVisitDevId = devId || ipRec.lastVisitDevId || '';
      ipRec.visitStamps = (Array.isArray(ipRec.visitStamps) ? ipRec.visitStamps : (ipRec.firstSeen && ipRec.firstSeen !== now ? [ipRec.firstSeen] : []))
        .slice(-9)
        .concat(now);
      ipRec.pathHits = (ipRec.pathHits || []).slice(-9).concat({ path: pathStr, term: utmTerm, ts: now });

      gIp.clicks = (gIp.clicks || 0) + 1;
      if (net.type === 'FIXED_WIFI') {
        gIp.fixedWifiClicks = (gIp.fixedWifiClicks || 0) + 1;
      }
      if (!ipRec.converted) {
        gIp.accountHits[account.id] = now;
      }

      if (devRec) {
        devRec.clicks += 1;
        devRec.pathHits = (devRec.pathHits || []).slice(-9).concat({ path: pathStr, term: utmTerm, ts: now });
      }
      if (gDev) {
        gDev.clicks = (gDev.clicks || 0) + 1;
        if (!devRec?.converted) {
          gDev.accountHits[account.id] = now;
        }
      }
    }
  } else if (eventType === 'convert') {
    // ONLY fired by `tel:` phone calls (WhatsApp/Form no longer send 'convert')
    // Do NOT grant immunity if already locked in Tier 3!
    if ((ipRec.tier || 0) < 3 && (devRec?.tier || 0) < 3 && (gDev?.tier || 0) < 3) {
      ipRec.converted = true;
      ipRec.firstConvertedAt = ipRec.firstConvertedAt || now;
      ipRec.lastConvertedAt = now;
      ipRec.fastBounce = false;
      gIp.converted = true;
      gIp.firstConvertedAt = gIp.firstConvertedAt || now;
      delete gIp.accountHits[account.id];
      if (devRec) {
        devRec.converted = true;
        devRec.firstConvertedAt = devRec.firstConvertedAt || now;
      }
      if (gDev) {
        gDev.converted = true;
        gDev.firstConvertedAt = gDev.firstConvertedAt || now;
        delete gDev.accountHits[account.id];
      }
    }
  } else if (eventType === 'honeypot') {
    ipRec.honeypot = true;
  } else if (eventType === 'bot') {
    ipRec.bot = true;
  } else if (eventType === 'leave') {
    if ((ipRec.clicks || 0) === 0) {
      ipRec.clicks = 1;
      ipRec.visitStamps = Array.isArray(ipRec.visitStamps) && ipRec.visitStamps.length ? ipRec.visitStamps : [ipRec.firstSeen || now];
    }
    if (!ipRec.converted && !(devRec && devRec.converted)) {
      const dwellMs = Number(payload?.dwellMs || 0);
      if (dwellMs > 0) ipRec.lastDwellMs = dwellMs;
      if (dwellMs > 0 && dwellMs < RISK_RULES.FAST_BOUNCE_MS && !payload?.scrolled && !payload?.interacted) {
        ipRec.fastBounce = true;
      }
    }
  }

  sightings.ips[normIp] = gIp;
  if (devId && gDev) sightings.devs[devId] = gDev;

  const evalRes = evaluateRisk({ account, state, sightings, ipRec, devRec, meta, eventType, payload });

  // Revoke `converted` flag if a `tel:` Red Line escalated user to Tier 3!
  if (evalRes.tier >= 3) {
    ipRec.converted = false;
    gIp.converted = false;
    if (devRec) devRec.converted = false;
    if (gDev) gDev.converted = false;
  }

  if (eventType === 'convert' && evalRes.tier === 0) {
    // Genuine tel: rescue: clear any pre-call Tier 1/2 mark across local & global sightings
    ipRec.tier = 0;
    gIp.tier = 0;
    if (devRec) devRec.tier = 0;
    if (gDev) gDev.tier = 0;
  } else {
    ipRec.tier = Math.max(ipRec.tier || 0, evalRes.tier || 0);
    gIp.tier = Math.max(gIp.tier || 0, ipRec.tier);
    if (devRec) devRec.tier = Math.max(devRec.tier || 0, evalRes.tier || 0);
    if (gDev) gDev.tier = Math.max(gDev.tier || 0, evalRes.tier || 0);
  }

  ipRec.riskScore = evalRes.score;
  ipRec.reasons = evalRes.reasons;

  // Per-account isolated Attack Mode trigger (15 min velocity -> 1h Attack Mode for THIS account only)
  if (evalRes.shouldBan && eventType !== 'convert') {
    state.velocityStamps = (state.velocityStamps || []).filter(t => now - t < RISK_RULES.VELOCITY_WINDOW_MS);
    state.velocityStamps.push(now);
    if (state.velocityStamps.length >= RISK_RULES.VELOCITY_TRIGGER_COUNT) {
      state.attackModeUntil = now + RISK_RULES.ATTACK_MODE_DURATION_MS;
    }
  }

  if (eventType === 'visit' || eventType === 'convert' || eventType === 'bot' || eventType === 'honeypot' || (eventType === 'leave' && ipRec.fastBounce)) {
    state.events = [
      {
        ts: now,
        ip: normIp,
        type: eventType,
        path: pathStr,
        term: utmTerm,
        gclid,
        deviceId: devId,
        country: ipRec.country,
        city: ipRec.city || ipRec.region || '',
        netType: ipRec.netType,
        netLabel: ipRec.netLabel,
        dwellMs: ipRec.lastDwellMs,
        tier: ipRec.tier,
        riskScore: evalRes.score,
        reasons: evalRes.reasons,
        shouldBan: evalRes.shouldBan
      },
      ...(state.events || [])
    ].slice(0, 250);
  }

  state.ips[normIp] = ipRec;
  if (devRec) state.devices[devId] = devRec;

  return { ipRec, devRec, evalRes };
}
