// Main Cloudflare Worker Router — Getpin Ads Guard
import { DEFAULT_ACCOUNTS, GOOD_BOT_UA_RE, GOOGLE_CRAWLER_IP_RE, RISK_RULES, LEAD_RULES } from './config.js';
import {
  hashPassword,
  getAdminCredentials,
  createSessionToken,
  verifySessionToken,
  extractBearerToken
} from './auth.js';
import {
  hasGoogleAdsCreds,
  listBlockedIps,
  blockIpsWithFifo,
  unblockIp,
  getGuardAudienceSizes,
  getCampaignStats,
  getBilledGclidsForDates,
  ensureOfflineConversionAction,
  ingestOfflineConversionDataManager,
  getTurkeyDateString,
  normalizeIp,
  toBlockFormatIp,
  getIpPoolPriority
} from './google-ads.js';
import {
  loadAccountState,
  saveAccountState,
  loadGlobalSightings,
  saveGlobalSightings,
  applyEventToState,
  classifyNetwork,
  inferTierFromRecord
} from './risk-engine.js';
import {
  loadLeadsState,
  saveLeadsState,
  recordSiteTelLead,
  syncDirectCallsForAccount,
  enrichSiteLeadsFromClickView,
  markLeadOutcome,
  retryPendingOfflineUploads,
  summarizeLeads
} from './leads.js';
import {
  loadTelegramConfig,
  saveTelegramConfig,
  sendLeadPrompt,
  sendWeeklyShieldReport,
  sendTestTelegramMessage,
  registerTelegramWebhook,
  handleTelegramUpdate
} from './telegram.js';
import { renderGuardScript } from './guard-script.js';
import { renderDashboardHtml } from './dashboard-html.js';

function jsonResp(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'access-control-allow-origin': '*',
      ...extraHeaders
    }
  });
}

function corsPreflight() {
  return new Response(null, {
    status: 204,
    headers: {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
      'access-control-allow-headers': 'content-type, authorization',
      'access-control-max-age': '86400'
    }
  });
}

async function loadAccounts(kv) {
  let accounts = await kv.get('config:accounts', 'json');
  if (!Array.isArray(accounts) || !accounts.length) {
    accounts = [];
    for (const def of DEFAULT_ACCOUNTS) {
      const pwHash = await hashPassword(def.defaultClientPassword || `${def.id}2026`);
      const { defaultClientPassword, ...clean } = def;
      accounts.push({ ...clean, clientPasswordHash: pwHash });
    }
    await kv.put('config:accounts', JSON.stringify(accounts));
    return accounts;
  }

  // Enrich any existing KV account missing awTagId or leadTracking defaults from DEFAULT_ACCOUNTS
  let enriched = false;
  for (const acc of accounts) {
    const def = DEFAULT_ACCOUNTS.find(d => d.id === acc.id || d.customerId === acc.customerId);
    if (!acc.awTagId && def?.awTagId) {
      acc.awTagId = def.awTagId;
      enriched = true;
    }
    if (acc.leadTrackingEnabled === undefined) {
      acc.leadTrackingEnabled = Boolean(def?.leadTrackingEnabled);
      enriched = true;
    }
    if (acc.telegramChatId === undefined) {
      acc.telegramChatId = def?.telegramChatId || '';
      enriched = true;
    }
    if (acc.offlineConversionActionId === undefined) {
      acc.offlineConversionActionId = def?.offlineConversionActionId || '';
      enriched = true;
    }
  }
  if (enriched) {
    await kv.put('config:accounts', JSON.stringify(accounts));
  }
  return accounts;
}

async function saveAccounts(kv, accounts) {
  await kv.put('config:accounts', JSON.stringify(accounts));
}

// ── Global Shared Blacklist (Cross-Account Network Shield) ───────────────────
const GLOBAL_BL_KEY = 'global:blacklist';

async function loadGlobalBlacklist(kv) {
  const raw = await kv.get(GLOBAL_BL_KEY, 'json');
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const normalized = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!v || typeof v !== 'object') continue;
    const norm = toBlockFormatIp(v.ip || k);
    if (!isValidPublicIp(norm) || GOOGLE_CRAWLER_IP_RE.test(norm)) continue;
    const inferredT = inferTierFromRecord({ ...v, ip: norm });
    const cidrFloor = (norm.endsWith('/24') || norm.endsWith('/48')) ? 3 : 1;
    const effTier = Math.max(inferredT || Number(v.tier || 1), cidrFloor);
    const prev = normalized[norm];
    if (!prev) {
      normalized[norm] = { ...v, ip: norm, tier: effTier };
    } else {
      normalized[norm] = {
        ...prev,
        ...v,
        ip: norm,
        tier: Math.max(inferTierFromRecord(prev) || Number(prev.tier || 1), effTier, cidrFloor),
        riskScore: Math.max(Number(prev.riskScore || 70), Number(v.riskScore || 70)),
        bannedAt: Math.min(Number(prev.bannedAt || Date.now()), Number(v.bannedAt || Date.now()))
      };
    }
  }
  return normalized;
}

async function saveGlobalBlacklist(kv, bl) {
  const entries = Object.values(bl).filter(x => x && x.ip);
  // 3-Pool Smart FIFO cap at MAX_IP_BLOCKS (500): keep Pool 3 (Tier 3 / Fixed Wi-Fi / VPN / /24 / /64) first, then newest
  if (entries.length > RISK_RULES.MAX_IP_BLOCKS) {
    entries.sort((a, b) => {
      const pA = getIpPoolPriority(a, a.ip);
      const pB = getIpPoolPriority(b, b.ip);
      if (pA !== pB) return pB - pA;
      return (b.bannedAt || 0) - (a.bannedAt || 0);
    });
    const trimmed = {};
    for (const item of entries.slice(0, RISK_RULES.MAX_IP_BLOCKS)) {
      trimmed[item.ip] = item;
    }
    await kv.put(GLOBAL_BL_KEY, JSON.stringify(trimmed));
    return trimmed;
  }
  await kv.put(GLOBAL_BL_KEY, JSON.stringify(bl));
  return bl;
}

function buildNetworkEntry(ip, sourceAccount, meta = {}) {
  const norm = toBlockFormatIp(ip);
  const now = Date.now();
  return {
    ip: norm,
    tier: Math.max(Number(meta.tier || 0), 1),
    reason: String(meta.reason || 'Ortak Ağ Engeli').trim(),
    sourceAccountId: sourceAccount?.id || meta.sourceAccountId || 'network',
    sourceAccountName: sourceAccount?.name || meta.sourceAccountName || 'Getpin Ağı',
    riskScore: Math.max(Number(meta.riskScore || 70), 65),
    netType: meta.netType || (norm.endsWith('/24') ? 'VPN_DC' : 'OTHER'),
    netLabel: meta.netLabel || (norm.endsWith('/24') ? 'VPN /24 Bloğu' : norm.endsWith('/64') ? 'IPv6 /64 Bloğu' : 'TR Operatör'),
    country: meta.country || 'TR',
    city: meta.city || '',
    bannedAt: Number(meta.bannedAt || now),
    firstClickAt: Number(meta.firstClickAt || 0),
    sourceClicks: Number(meta.sourceClicks || 0),
    deviceHistory: Array.isArray(meta.deviceHistory) ? meta.deviceHistory.slice(0, 8) : []
  };
}

async function applyBlacklistEntriesToAccount(env, kv, targetAccount, entriesMap) {
  const allEntries = Object.values(entriesMap).filter(e => e && isValidPublicIp(e.ip));
  if (!allEntries.length || !hasGoogleAdsCreds(env)) {
    return { added: [], removed: 0, totalActive: 0, skippedConverted: 0 };
  }

  const pState = await loadAccountState(kv, targetAccount.id);
  const allowedEntries = [];
  let skippedConverted = 0;

  for (const entry of allEntries) {
    // Safety guard: NEVER ban an IP that converted as a real customer on this target account
    if (pState.ips[entry.ip]?.converted) {
      skippedConverted++;
      continue;
    }
    allowedEntries.push(entry);
  }

  if (!allowedEntries.length) {
    return { added: [], removed: 0, totalActive: 0, skippedConverted };
  }

  const syncRes = await blockIpsWithFifo(
    env,
    targetAccount.customerId,
    targetAccount.campaignId,
    allowedEntries.map(e => e.ip),
    pState.ips
  );

  const nowTs = Date.now();
  let stateChanged = false;
  for (const entry of allowedEntries) {
    const existing = pState.ips[entry.ip];
    const fromOther = Boolean(
      entry.sourceAccountId &&
      entry.sourceAccountId !== 'network' &&
      entry.sourceAccountId !== targetAccount.id
    );
    const hasNamedSource = fromOther && entry.sourceAccountName && entry.sourceAccountName !== 'Getpin Ağı';
    const cleanBaseReason = String(entry.reason || 'Google Ads Aktif IP Engeli')
      .replace(/^Ortak (?:Koruma )?Ağı?(?:\s*\([^)]+\))?:\s*/i, '');
    const crossReason = hasNamedSource
      ? `Ortak Ağ (${entry.sourceAccountName}): ${cleanBaseReason}`
      : (fromOther || entry.sourceAccountId === 'network'
        ? `Ortak Koruma Ağı: ${cleanBaseReason}`
        : cleanBaseReason);

    if (!existing) {
      pState.ips[entry.ip] = {
        ip: entry.ip,
        clicks: 0,
        tier: Math.max(Number(entry.tier || 1), 1),
        converted: false,
        honeypot: false,
        bot: false,
        fastBounce: false,
        lastDwellMs: 0,
        firstSeen: entry.bannedAt || nowTs,
        lastSeen: entry.bannedAt || nowTs,
        lastVisitAt: 0,
        country: entry.country || 'TR',
        city: entry.city || '',
        region: '',
        asn: 0,
        asOrg: '',
        netType: entry.netType || 'OTHER',
        netLabel: entry.netLabel || 'TR Operatör',
        paths: [],
        pathHits: [],
        gclids: [],
        deviceIds: [],
        riskScore: Math.max(entry.riskScore || 70, 65),
        reasons: [crossReason],
        banned: true,
        bannedAt: entry.bannedAt || nowTs,
        banTarget: entry.ip,
        source: fromOther ? 'cross_account' : 'global_sync'
      };
      stateChanged = true;
    } else {
      const isSyncRec = existing.source === 'cross_account' || existing.source === 'global_sync' || (existing.clicks || 0) === 0;
      const nextTier = entry.ip.endsWith('/64')
        ? Math.max(inferTierFromRecord(existing), inferTierFromRecord(entry), 1)
        : Math.max(inferTierFromRecord(existing), inferTierFromRecord(entry), Number(entry.tier || 1));
      if (!existing.banned || nextTier !== (existing.tier || 0) || isSyncRec) {
        existing.banned = true;
        existing.tier = nextTier;
        existing.banTarget = entry.ip;
        existing.riskScore = Math.max(existing.riskScore || 0, entry.riskScore || 70);
        if (isSyncRec) {
          existing.bannedAt = entry.bannedAt || existing.bannedAt || nowTs;
          existing.lastSeen = entry.bannedAt || existing.lastSeen || nowTs;
          if (entry.netType && entry.netType !== 'OTHER') {
            existing.netType = entry.netType;
            existing.netLabel = entry.netLabel || existing.netLabel;
          }
          existing.reasons = [crossReason];
        } else {
          existing.bannedAt = existing.bannedAt || entry.bannedAt || nowTs;
          const prevReasons = (existing.reasons || []).filter(r => r && r !== 'Normal Ziyaret');
          existing.reasons = [...new Set([...prevReasons, crossReason])];
        }
        stateChanged = true;
      }
    }
  }

  if (stateChanged) {
    await saveAccountState(kv, targetAccount.id, pState);
  }
  return { ...syncRes, skippedConverted };
}

async function propagateBansToNetwork({ env, kv, accounts, sourceAccount, entries }) {
  const bl = await loadGlobalBlacklist(kv);
  const newMap = {};
  for (const raw of entries) {
    const entry = buildNetworkEntry(raw.ip, sourceAccount, raw);
    if (!isValidPublicIp(entry.ip)) continue;
    bl[entry.ip] = entry;
    newMap[entry.ip] = entry;
  }
  await saveGlobalBlacklist(kv, bl);

  const peers = accounts.filter(
    a => a.id !== sourceAccount.id && a.enabled !== false && a.crossAccountBlock !== false
  );
  const peerResults = await Promise.allSettled(
    peers.map(async (peer) => {
      const res = await applyBlacklistEntriesToAccount(env, kv, peer, newMap);
      return { id: peer.id, name: peer.name, added: res.added?.length || 0 };
    })
  );

  return peerResults.map(r => (r.status === 'fulfilled' ? r.value : { error: String(r.reason) }));
}

async function collectNetworkBlacklist(env, kv, accounts) {
  const [bl, sightings] = await Promise.all([
    loadGlobalBlacklist(kv),
    loadGlobalSightings(kv)
  ]);
  const networkAccounts = accounts.filter(a => a.enabled !== false && a.crossAccountBlock !== false);

  if (hasGoogleAdsCreds(env)) {
    await Promise.allSettled(
      networkAccounts.map(async (acc) => {
        const [adsBlocked, accState] = await Promise.all([
          listBlockedIps(env, acc.customerId, acc.campaignId),
          loadAccountState(kv, acc.id)
        ]);
        let stateDirty = false;

        // 0. Normalize & merge any legacy raw /128 IPv6 keys into canonical /64 keys (eliminates duplicate rows in Canlı Trafik)
        for (const k of Object.keys(accState.ips || {})) {
          const rec = accState.ips[k];
          if (!rec) continue;
          const normKey = toBlockFormatIp(rec.ip || k);
          if (normKey && normKey !== k && normKey.endsWith('/64')) {
            const target = accState.ips[normKey];
            if (!target) {
              accState.ips[normKey] = { ...rec, ip: normKey };
            } else {
              target.ip = normKey;
              target.clicks = Math.max(target.clicks || 0, rec.clicks || 0);
              target.lastDwellMs = Math.max(target.lastDwellMs || 0, rec.lastDwellMs || 0);
              target.firstSeen = Math.min(target.firstSeen || rec.firstSeen || Date.now(), rec.firstSeen || target.firstSeen || Date.now());
              target.lastSeen = Math.max(target.lastSeen || 0, rec.lastSeen || 0);
              target.converted = Boolean(target.converted || rec.converted);
              target.honeypot = Boolean(target.honeypot || rec.honeypot);
              target.bot = Boolean(target.bot || rec.bot);
              target.fastBounce = Boolean(target.fastBounce || rec.fastBounce);
              target.banned = Boolean(target.banned || rec.banned);
              target.bannedAt = target.bannedAt || rec.bannedAt || 0;
              target.banTarget = target.banTarget || rec.banTarget || (target.banned ? normKey : '');
              target.paths = [...new Set([...(target.paths || []), ...(rec.paths || [])])].slice(-6);
              target.deviceIds = [...new Set([...(target.deviceIds || []), ...(rec.deviceIds || [])])].slice(-10);
              target.visitStamps = [...new Set([...(target.visitStamps || []), ...(rec.visitStamps || [])])].sort((a, b) => a - b).slice(-10);
              target.reasons = [...new Set([...(target.reasons || []), ...(rec.reasons || [])])];
              if (rec.netType && rec.netType !== 'OTHER' && (!target.netType || target.netType === 'OTHER')) {
                target.netType = rec.netType;
                target.netLabel = rec.netLabel || target.netLabel;
              }
              if (!target.asOrg && rec.asOrg) target.asOrg = rec.asOrg;
              if (!target.city && rec.city) target.city = rec.city;
              if (target.source === 'global_sync' || target.source === 'cross_account') {
                if (rec.source && rec.source !== 'global_sync' && rec.source !== 'cross_account') target.source = rec.source;
                else if (!rec.source) delete target.source;
              }
            }
            delete accState.ips[k];
            stateDirty = true;
          }
        }

        // 1. Full KV Hygiene: purge Google crawlers & test artifacts, fix 0x leave records, normalize reasons/netType/tier, protect customers, sweep unbanned high-risk attackers
        for (const [k, rec] of Object.entries(accState.ips || {})) {
          if (!rec || !isValidPublicIp(rec.ip) || GOOGLE_CRAWLER_IP_RE.test(rec.ip)) {
            delete accState.ips[k];
            stateDirty = true;
            continue;
          }
          const rawReasonList = Array.isArray(rec.reasons) ? rec.reasons : [];
          // Purge pure test-only records ("deneme" with 0 clicks)
          if ((rec.clicks || 0) === 0 && !rec.converted && rawReasonList.length > 0 && rawReasonList.every(r => /^deneme$/i.test(String(r || '').trim()))) {
            delete accState.ips[k];
            stateDirty = true;
            continue;
          }

          // Mark legacy ghost sync records (0 clicks, 0 dwell, 0 paths, not converted) so they never pollute Canlı Trafik
          if ((rec.clicks || 0) === 0 && !rec.converted && (rec.lastDwellMs || 0) === 0 && (rec.paths || []).length === 0) {
            if (rec.source !== 'global_sync' && rec.source !== 'cross_account') {
              rec.source = 'global_sync';
              stateDirty = true;
            }
          }

          // Fix leave-only real visitors that were recorded with 0x clicks despite having dwellMs or page paths
          const isRealLocalVisit = rec.source !== 'cross_account' && rec.source !== 'global_sync' && ((rec.lastDwellMs || 0) > 0 || (rec.paths || []).length > 0);
          if ((rec.clicks || 0) === 0 && isRealLocalVisit) {
            rec.clicks = 1;
            stateDirty = true;
          }

          // Clean & deduplicate reasons (strip "deneme", trailing spaces, stale "Normal Ziyaret*" on banned records)
          const cleanedArr = sanitizeReasonsForRole(rawReasonList, 'admin', Boolean(rec.converted));
          const hasBanReason = cleanedArr.some(r => !/^Normal Ziyaret/i.test(r) && r !== 'Google Ads Aktif IP Engeli');
          const finalRecReasons = hasBanReason
            ? cleanedArr.filter(r => !/^Normal Ziyaret/i.test(r))
            : cleanedArr;
          if (finalRecReasons.length && finalRecReasons.join('|') !== rawReasonList.join('|')) {
            rec.reasons = finalRecReasons;
            stateDirty = true;
          }

          // Re-classify network (also detect Sabit Hat / Wi-Fi / ADSL from existing reasons)
          const net = classifyNetwork({
            asn: rec.asn,
            asOrg: rec.asOrg || rec.netLabel,
            country: rec.country
          });
          const reasonHintsWifi = (rec.reasons || []).some(r => /sabit hat|wi-fi|adsl|superonline|turknet|ttnet/i.test(r));
          if ((net.type === 'FIXED_WIFI' || reasonHintsWifi) && rec.netType !== 'FIXED_WIFI') {
            rec.netType = 'FIXED_WIFI';
            rec.netLabel = 'Sabit Hat (WiFi)';
            stateDirty = true;
          }

          // Customer protection check: if genuinely converted, NEVER sweep or mix ban reasons
          if (rec.converted) {
            if (rec.tier !== 0) { rec.tier = 0; stateDirty = true; }
            if (rec.riskScore !== 0) { rec.riskScore = 0; stateDirty = true; }
            if ((rec.reasons || []).join('|') !== 'Güvenli Müşteri (Telefon Araması)') {
              rec.reasons = ['Güvenli Müşteri (Telefon Araması)'];
              stateDirty = true;
            }
            continue;
          }

          // Recompute true tier from flags + reasons
          const trueTier = inferTierFromRecord(rec);
          if (trueTier !== (rec.tier || 0)) {
            rec.tier = trueTier;
            stateDirty = true;
          }

          // Sweep FIXED_WIFI & unbanned genuine high-risk attackers (e.g. Uçak Modu, <3s Fast Bounce, Bot)
          const normRecIp = toBlockFormatIp(rec.banTarget || rec.ip);
          const isDirectLocalRec = (rec.clicks || 0) > 0 && rec.source !== 'cross_account' && rec.source !== 'global_sync';
          if (net.type === 'FIXED_WIFI') {
            const ispClean = (rec.asOrg || rec.netLabel || 'ADSL/Fiber').slice(0, 36).trim();
            const wifiReason = `Sabit Hat / Wi-Fi Engeli (${ispClean})`;
            rec.riskScore = Math.max(rec.riskScore || 0, 75);
            const prevReasons = (rec.reasons || []).filter(r => r && !/^Normal Ziyaret/i.test(r));
            if (!prevReasons.some(r => /wi-fi|sabit hat/i.test(r))) {
              rec.reasons = [...new Set([...prevReasons, wifiReason])];
              stateDirty = true;
            }
            rec.tier = Math.max(inferTierFromRecord(rec), 2);
          }

          const manuallyUnbanned = Boolean(rec.manualUnbannedAt && (!rec.lastVisitAt || rec.lastVisitAt <= rec.manualUnbannedAt));
          const shouldSweepToBl = isDirectLocalRec && !manuallyUnbanned && (
            rec.netType === 'FIXED_WIFI' ||
            rec.riskScore >= RISK_RULES.BAN_THRESHOLD_NORMAL ||
            rec.fastBounce ||
            rec.bot ||
            rec.honeypot ||
            trueTier >= 1
          );
          if (shouldSweepToBl && isValidPublicIp(normRecIp) && !GOOGLE_CRAWLER_IP_RE.test(normRecIp)) {
            const primaryReason = pickPrimaryReason(rec.reasons, 'admin', false) || 'Yüksek Riskli IP';
            const entryTier = Math.max(inferTierFromRecord(rec), (normRecIp.endsWith('/24') || normRecIp.endsWith('/48')) ? 3 : 1);
            const prevBl = bl[normRecIp];
            const devTimeline = buildDeviceTimeline(normRecIp, rec, accState, sightings, prevBl);
            const firstClickAt = extractFirstClickAt(rec, prevBl);
            bl[normRecIp] = buildNetworkEntry(normRecIp, acc, {
              tier: normRecIp.endsWith('/64') ? entryTier : Math.max(entryTier, Number(prevBl?.tier || 0)),
              reason: primaryReason || prevBl?.reason || 'Yüksek Riskli IP',
              riskScore: Math.max(rec.riskScore || 70, Number(prevBl?.riskScore || 0)),
              netType: rec.netType || prevBl?.netType,
              netLabel: rec.netLabel || prevBl?.netLabel,
              country: rec.country || prevBl?.country,
              city: rec.city || rec.region || prevBl?.city,
              bannedAt: rec.bannedAt || rec.lastSeen || prevBl?.bannedAt || Date.now(),
              firstClickAt,
              sourceClicks: Math.max(rec.clicks || 0, Number(prevBl?.sourceClicks || 0)),
              deviceHistory: devTimeline
            });
          }
        }
        if (stateDirty) {
          await saveAccountState(kv, acc.id, accState);
        }

        // 2. Merge currently active Google Ads IP blocks (deduplicated via toBlockFormatIp, preferring authoritative local source)
        const allStateRecs = Object.values(accState.ips || {});
        for (const b of adsBlocked) {
          const norm = toBlockFormatIp(b.ip);
          if (!isValidPublicIp(norm) || GOOGLE_CRAWLER_IP_RE.test(norm)) continue;
          const rec = accState.ips[norm]
            || accState.ips[b.ip]
            || (norm.endsWith('/64') ? allStateRecs.find(r => r && toBlockFormatIp(r.ip) === norm) : null);
          if (rec?.converted) continue;
          const hasLocalClicks = Boolean(rec && (rec.clicks || 0) > 0 && rec.source !== 'cross_account' && rec.source !== 'global_sync');
          const disp = resolveDisplayRisk(rec, true, accState);
          const primaryReason = pickPrimaryReason(disp.reasons, 'admin', false) || 'Google Ads Aktif IP Engeli';
          const computedTier = (norm.endsWith('/24') || norm.endsWith('/48')) ? 3 : Math.max(inferTierFromRecord(rec), 1);
          const devTimeline = buildDeviceTimeline(norm, rec, accState, sightings, bl[norm]);
          const firstClickAt = extractFirstClickAt(rec, bl[norm]);

          if (!bl[norm]) {
            bl[norm] = buildNetworkEntry(norm, hasLocalClicks ? acc : { id: 'network', name: '' }, {
              tier: computedTier,
              reason: primaryReason,
              riskScore: disp.riskScore || 70,
              netType: rec?.netType,
              netLabel: rec?.netLabel,
              country: rec?.country,
              city: rec?.city || rec?.region,
              bannedAt: rec?.bannedAt || rec?.lastSeen || Date.now(),
              firstClickAt,
              sourceClicks: rec?.clicks || 0,
              deviceHistory: devTimeline
            });
          } else {
            bl[norm].tier = norm.endsWith('/64')
              ? (hasLocalClicks ? computedTier : Math.max(computedTier, inferTierFromRecord(bl[norm])))
              : Math.max(Number(bl[norm].tier || 1), computedTier, inferTierFromRecord(bl[norm]));
            if (devTimeline.length > (bl[norm].deviceHistory || []).length) {
              bl[norm].deviceHistory = devTimeline;
            }
            if (firstClickAt && (!bl[norm].firstClickAt || firstClickAt < bl[norm].firstClickAt)) {
              bl[norm].firstClickAt = firstClickAt;
            }
            if (hasLocalClicks) {
              bl[norm].sourceAccountId = acc.id;
              bl[norm].sourceAccountName = acc.name;
              bl[norm].sourceClicks = Math.max(Number(bl[norm].sourceClicks || 0), rec?.clicks || 0);
              if (primaryReason && primaryReason !== 'Google Ads Aktif IP Engeli') bl[norm].reason = primaryReason;
              if (rec?.netType && rec.netType !== 'OTHER') {
                bl[norm].netType = rec.netType;
                bl[norm].netLabel = rec.netLabel || bl[norm].netLabel;
              }
              bl[norm].riskScore = Math.max(Number(bl[norm].riskScore || 0), disp.riskScore || 70);
              if (rec?.bannedAt || rec?.lastSeen) {
                bl[norm].bannedAt = rec.bannedAt || rec.lastSeen;
              }
            } else if (primaryReason && primaryReason !== 'Google Ads Aktif IP Engeli' && (!bl[norm].reason || bl[norm].reason.includes('Google Ads Aktif IP Engeli') || /deneme/i.test(bl[norm].reason))) {
              bl[norm].reason = primaryReason;
            }
          }
        }
      })
    );
  }

  return await saveGlobalBlacklist(kv, bl);
}

async function unbanAcrossNetwork({ env, kv, accounts, targetIp, reason = 'Ajans Tarafından Engel Kaldırıldı' }) {
  const rawNorm = normalizeIp(targetIp);
  const norm = toBlockFormatIp(targetIp) || rawNorm;
  const bl = await loadGlobalBlacklist(kv);
  let blChanged = false;
  if (bl[norm]) { delete bl[norm]; blChanged = true; }
  if (rawNorm && bl[rawNorm]) { delete bl[rawNorm]; blChanged = true; }
  if (blChanged) await saveGlobalBlacklist(kv, bl);

  const sightings = await loadGlobalSightings(kv);
  let sightChanged = false;
  if (sightings.ips?.[norm]) { delete sightings.ips[norm]; sightChanged = true; }
  if (rawNorm && sightings.ips?.[rawNorm]) { delete sightings.ips[rawNorm]; sightChanged = true; }
  if (sightChanged) await saveGlobalSightings(kv, sightings);

  const nowTs = Date.now();
  const activeAccounts = accounts.filter(a => a.enabled !== false);
  const results = await Promise.allSettled(
    activeAccounts.map(async (acc) => {
      let res = { removed: 0 };
      if (hasGoogleAdsCreds(env)) {
        res = await unblockIp(env, acc.customerId, acc.campaignId, norm);
        if (!res.removed && rawNorm && rawNorm !== norm) {
          res = await unblockIp(env, acc.customerId, acc.campaignId, rawNorm);
        }
      }
      const st = await loadAccountState(kv, acc.id);
      let stDirty = false;
      for (const k of Object.keys(st.ips || {})) {
        if (k === norm || k === rawNorm || toBlockFormatIp(k) === norm) {
          st.ips[k].banned = false;
          st.ips[k].tier = 0;
          st.ips[k].prevTier = 0;
          st.ips[k].riskScore = 0;
          st.ips[k].fastBounce = false;
          st.ips[k].bot = false;
          st.ips[k].honeypot = false;
          st.ips[k].banTarget = '';
          st.ips[k].manualUnbannedAt = nowTs;
          st.ips[k].reasons = [reason];
          stDirty = true;
        }
      }
      if (stDirty) await saveAccountState(kv, acc.id, st);
      return { id: acc.id, removed: res.removed || 0 };
    })
  );
  return results.map(r => (r.status === 'fulfilled' ? r.value : { error: String(r.reason) }));
}

function sanitizeAccountForRole(acc, role) {
  const base = {
    id: acc.id,
    name: acc.name,
    domain: acc.domain,
    customerId: acc.customerId,
    campaignId: acc.campaignId,
    awTagId: acc.awTagId || '',
    enabled: acc.enabled !== false,
    leadTrackingEnabled: Boolean(acc.leadTrackingEnabled),
    safeRegions: acc.safeRegions || []
  };
  if (role === 'admin') {
    base.clientUsername = acc.clientUsername;
    base.crossAccountBlock = acc.crossAccountBlock !== false;
    base.legacyFraudLogUrl = acc.legacyFraudLogUrl || '';
    base.telegramChatId = acc.telegramChatId || '';
    base.offlineConversionActionId = acc.offlineConversionActionId || '';
  }
  return base;
}

function extractClientMeta(req) {
  const cf = req.cf || {};
  const ip =
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-nf-client-connection-ip') ||
    (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
    'unknown';

  return {
    ip: normalizeIp(ip),
    ua: req.headers.get('user-agent') || '',
    country: (cf.country || req.headers.get('cf-ipcountry') || '').toUpperCase(),
    city: cf.city || '',
    region: cf.region || '',
    asn: Number(cf.asn || 0),
    asOrg: cf.asOrganization || ''
  };
}

function isValidPublicIp(ip) {
  if (!ip || ip === 'unknown' || ip === '127.0.0.1' || ip === '::1') return false;
  return /^[0-9a-fA-F:./]+$/.test(ip);
}

async function importLegacyFraudLog(kv, account, state) {
  if (!account.legacyFraudLogUrl) return 0;
  try {
    const resp = await fetch(account.legacyFraudLogUrl, {
      headers: { 'user-agent': 'GetpinAdsGuard/2.0' }
    });
    if (!resp.ok) return 0;
    const data = await resp.json();
    const records = [...(data.flagged || []), ...(data.recent || [])];
    let imported = 0;

    for (const r of records) {
      const ip = normalizeIp(r.ip);
      if (!ip) continue;
      const existing = state.ips[ip];
      if (!existing) {
        const reasons = [];
        let score = 0;
        if (r.honeypot) { score += 100; reasons.push('Honeypot Bot Tuzağı'); }
        if (r.bot) { score += 100; reasons.push('Headless / Otomasyon Botu'); }
        if (r.country && r.country !== 'TR' && !r.converted) { score += 80; reasons.push(`Yurt Dışı IP (${r.country})`); }
        if ((r.paths || []).length >= 2 && !r.converted) { score += 75; reasons.push('Farklı Kelime / Sayfa Gezintisi'); }
        if ((r.clicks || 0) >= 2 && !r.converted) { score += 65; reasons.push(`Mükerrer Tıklama (${r.clicks}x, 0 arama)`); }
        if (r.converted) { score = 0; reasons.length = 0; reasons.push('Güvenli Müşteri (Dönüşüm)'); }

        state.ips[ip] = {
          ip,
          clicks: Number(r.clicks || 1),
          converted: Boolean(r.converted),
          honeypot: Boolean(r.honeypot),
          bot: Boolean(r.bot),
          fastBounce: false,
          lastDwellMs: 0,
          firstSeen: Number(r.firstSeen || r.lastSeen || Date.now()),
          lastSeen: Number(r.lastSeen || Date.now()),
          lastVisitAt: Number(r.lastVisitAt || r.lastSeen || 0),
          country: r.country || 'TR',
          city: '',
          region: '',
          asn: 0,
          asOrg: '',
          netType: 'OTHER',
          netLabel: r.country && r.country !== 'TR' ? `Yurt Dışı (${r.country})` : 'TR Operatör',
          paths: Array.isArray(r.paths) ? r.paths : [],
          pathHits: [],
          gclids: [],
          deviceIds: [],
          riskScore: Math.min(100, score),
          reasons: reasons.length ? reasons : ['Normal Ziyaret'],
          banned: false,
          bannedAt: 0,
          banTarget: '',
          source: 'legacy_fraud_log'
        };
        imported++;
      } else {
        existing.clicks = Math.max(existing.clicks || 0, Number(r.clicks || 0));
        if (r.converted) existing.converted = true;
        if (r.honeypot) existing.honeypot = true;
        if (r.bot) existing.bot = true;
        if (r.lastSeen > (existing.lastSeen || 0)) existing.lastSeen = r.lastSeen;
        if (Array.isArray(r.paths)) {
          for (const p of r.paths) {
            if (!existing.paths.includes(p)) existing.paths.push(p);
          }
        }
      }
    }
    if (imported > 0) await saveAccountState(kv, account.id, state);
    return imported;
  } catch {
    return 0;
  }
}

function cleanReasonText(str, role) {
  let s = String(str || '').trim();
  // Strip redundant tier & cross-account prefixes
  s = s.replace(/^Katman\s+[123]:\s*/i, '');
  s = s.replace(/^Ortak (?:Koruma )?Ağı?(?:\s*\([^)]+\))?:\s*/i, '');
  s = s.replace(/^Katman\s+[123]:\s*/i, '');
  // Clean trailing spaces before ')' and fix truncated ISP suffixes
  s = s.replace(/\s+\)/g, ')').replace(/Hizmetl\)/gi, 'Hizmetleri)').replace(/\s{2,}/g, ' ').trim();
  // Drop leftover test strings
  if (/^deneme$/i.test(s)) return '';
  if (role !== 'admin') {
    // NEVER leak another client's brand/site name in client view
    s = s.replace(/Çoklu Hesap Gezintisi\s*\([^)]+\)/gi, 'Çoklu Hesap Gezintisi');
  }
  return s.trim();
}

function sanitizeReasonsForRole(reasons, role, isConverted = false) {
  const arr = Array.isArray(reasons) ? reasons : (reasons ? [reasons] : []);
  // Split pre-joined ' · ' strings so every sub-reason is individually cleaned and deduplicated!
  const parts = [];
  for (const raw of arr) {
    const chunks = String(raw || '').split(/\s*·\s*/);
    for (const c of chunks) {
      const clean = cleanReasonText(c, role);
      if (!clean) continue;
      if (!isConverted && /^Güvenli Müşteri/i.test(clean)) continue;
      parts.push(clean);
    }
  }
  const deduped = [];
  let sawFastBounce = false;
  for (const p of parts) {
    if (/^Hızlı Kaçış/i.test(p)) {
      if (sawFastBounce) continue;
      sawFastBounce = true;
    }
    if (!deduped.includes(p)) deduped.push(p);
  }
  return deduped;
}

function pickPrimaryReason(reasons, role, isConverted = false) {
  if (isConverted) return 'Güvenli Müşteri (Telefon Araması)';
  const list = sanitizeReasonsForRole(reasons, role, false);
  const realList = list.filter(r => !/^Normal Ziyaret/i.test(r) && r !== 'Google Ads Aktif IP Engeli');
  const pool = realList.length ? realList : list;
  if (!pool.length) return '';

  const priority = [
    /manuel ajans engeli/i,
    /honeypot/i,
    /headless|otomasyon botu/i,
    /arama butonu suistimal|arama sonrası/i,
    /uçak modu|sabıkalı cihaz/i,
    /aynı cihaz 2\. ip/i,
    /çoklu hesap gezintisi/i,
    /\bvpn\b|veri merkezi|\/24 vpn/i,
    /yurt dışı ip/i,
    /sabit wi-fi 2|sabit hat|wi-fi/i,
    /90 günde [3-9]\d*x|mükerrer tıklama \([3-9]\d*x|30g kilitliyken/i,
    /90 günde 2\.|mükerrer tıklama/i,
    /farklı kelime|sayfa gezintisi/i,
    /hızlı kaçış/i,
    /uzak şehir|uzak bölge/i
  ];
  for (const re of priority) {
    const match = pool.find(r => re.test(r));
    if (match) return match;
  }
  return pool[0];
}

function extractFirstClickAt(rec, blEntry) {
  const candidates = [];
  if (Array.isArray(rec?.visitStamps)) {
    for (const ts of rec.visitStamps) if (Number(ts) > 0) candidates.push(Number(ts));
  }
  if (Array.isArray(rec?.gclids)) {
    for (const g of rec.gclids) if (Number(g?.ts) > 0) candidates.push(Number(g.ts));
  }
  if (Array.isArray(rec?.pathHits)) {
    for (const h of rec.pathHits) if (Number(h?.ts) > 0) candidates.push(Number(h.ts));
  }
  if (Number(rec?.firstSeen) > 0) candidates.push(Number(rec.firstSeen));
  if (Number(blEntry?.firstClickAt) > 0) candidates.push(Number(blEntry.firstClickAt));
  return candidates.length ? Math.min(...candidates) : 0;
}

function buildDeviceTimeline(ip, rec, state, sightings, blEntry) {
  const map = new Map();
  const addEntry = (targetIp, ts) => {
    const norm = toBlockFormatIp(targetIp);
    if (!isValidPublicIp(norm)) return;
    const numTs = Number(ts || 0);
    const prev = map.get(norm);
    if (!prev || (numTs > 0 && (!prev.ts || numTs < prev.ts))) {
      map.set(norm, { ip: norm, ts: numTs });
    }
  };

  if (Array.isArray(blEntry?.deviceHistory)) {
    for (const h of blEntry.deviceHistory) {
      if (h && h.ip) addEntry(h.ip, h.ts);
    }
  }

  const devIds = Array.isArray(rec?.deviceIds) ? rec.deviceIds : [];
  for (const did of devIds) {
    const dLocal = state?.devices?.[did];
    const dGlobal = sightings?.devs?.[did];
    for (const dObj of [dLocal, dGlobal]) {
      if (!dObj) continue;
      if (Array.isArray(dObj.ipHistory)) {
        for (const h of dObj.ipHistory) {
          if (h && h.ip) addEntry(h.ip, h.ts);
        }
      }
      if (Array.isArray(dObj.ips)) {
        for (const dip of dObj.ips) {
          const peerRec = state?.ips?.[dip] || state?.ips?.[toBlockFormatIp(dip)];
          const ts = extractFirstClickAt(peerRec, null) || Number(peerRec?.lastSeen || 0) || (dip === dObj.ips[0] ? Number(dObj.firstSeen || 0) : 0);
          addEntry(dip, ts);
        }
      }
    }
  }

  // Also check reverse: any device in state.devices containing this IP
  const normSelf = toBlockFormatIp(ip);
  if (map.size < 2 && state?.devices) {
    for (const dLocal of Object.values(state.devices)) {
      if (!dLocal || !Array.isArray(dLocal.ips) || dLocal.ips.length < 2) continue;
      if (dLocal.ips.some(x => toBlockFormatIp(x) === normSelf)) {
        if (Array.isArray(dLocal.ipHistory)) {
          for (const h of dLocal.ipHistory) if (h && h.ip) addEntry(h.ip, h.ts);
        }
        for (const dip of dLocal.ips) {
          const peerRec = state?.ips?.[dip] || state?.ips?.[toBlockFormatIp(dip)];
          const ts = extractFirstClickAt(peerRec, null) || Number(peerRec?.lastSeen || 0);
          addEntry(dip, ts);
        }
      }
    }
  }

  if (map.size < 2) return [];
  return [...map.values()].sort((a, b) => {
    if (a.ts && b.ts) return a.ts - b.ts;
    if (a.ts) return -1;
    if (b.ts) return 1;
    return 0;
  }).slice(0, 8);
}

function resolveDisplayRisk(rec, inAds, state) {
  let score = rec?.riskScore || 0;
  let reasons = Array.isArray(rec?.reasons) ? rec.reasons.filter(Boolean) : [];
  const onlyNormal = !reasons.length || reasons.every(r => /^Normal Ziyaret/i.test(String(r || '').trim()));

  if (inAds && !rec?.converted && (score < RISK_RULES.BAN_THRESHOLD_NORMAL || onlyNormal)) {
    const sharedMultiIpDev = (rec?.deviceIds || []).some(id => (state.devices?.[id]?.ips || []).length >= 2);
    score = Math.max(score, 70);
    reasons = [
      sharedMultiIpDev
        ? 'Aynı Cihaz 2. IP ile Engellendi'
        : 'Google Ads Aktif IP Engeli'
    ];
  }

  return {
    riskScore: score,
    reasons: reasons.length ? reasons : ['Normal Ziyaret']
  };
}

async function buildDashboardPayload(env, account, session) {
  const kv = env.GUARD_KV;
  const [state, globalBl, sightings] = await Promise.all([
    loadAccountState(kv, account.id),
    loadGlobalBlacklist(kv),
    loadGlobalSightings(kv)
  ]);

  // One-time / periodic import of legacy Netlify fraud-log if present
  const lastImportKey = `meta:legacy_import:${account.id}`;
  const lastImport = Number((await kv.get(lastImportKey)) || 0);
  if (account.legacyFraudLogUrl && Date.now() - lastImport > 10 * 60 * 1000) {
    await importLegacyFraudLog(kv, account, state);
    await kv.put(lastImportKey, String(Date.now()));
  }

  let adsBlocked = [];
  let adsStats30 = null;
  let adsStats7 = null;
  let adsAudiences = {
    tier2: { id: '', name: 'Katman 2 (30g)', size: 0, displaySize: 0, target: 100, remaining: 100, active: false },
    tier3: { id: '', name: 'Katman 3 (540g)', size: 0, displaySize: 0, target: 100, remaining: 100, active: false }
  };
  let adsError = '';

  if (hasGoogleAdsCreds(env)) {
    try {
      const [blocked, stats30, stats7, auds] = await Promise.all([
        listBlockedIps(env, account.customerId, account.campaignId),
        getCampaignStats(env, account.customerId, account.campaignId, 'LAST_30_DAYS'),
        getCampaignStats(env, account.customerId, account.campaignId, 'LAST_7_DAYS'),
        getGuardAudienceSizes(env, account.customerId).catch(() => adsAudiences)
      ]);
      adsBlocked = blocked;
      adsStats30 = stats30;
      adsStats7 = stats7;
      if (auds) adsAudiences = auds;
    } catch (e) {
      adsError = e.message || String(e);
    }
  } else {
    adsError = 'Google Ads API kimlik bilgileri henüz tanımlanmamış.';
  }

  const adsBlockedMap = new Map(adsBlocked.map(b => [b.ip, b]));
  const allStateIps = Object.values(state.ips || {});

  // Enrich Google Ads active blocked list with canonical KV + Global Blacklist metadata (100% consistent across all 3 accounts!)
  const blockedIps = adsBlocked.map((b) => {
    const rec = state.ips[b.ip]
      || (b.ip.endsWith('/64') ? allStateIps.find(r => r && toBlockFormatIp(r.ip) === b.ip) : null);
    const blEntry = globalBl[b.ip] || null;
    const isDirectLocal = Boolean(rec && (rec.clicks || 0) > 0 && rec.source !== 'cross_account' && rec.source !== 'global_sync');
    const disp = resolveDisplayRisk(rec, true, state);
    const isCidrBlock = b.ip.endsWith('/24') || b.ip.endsWith('/48');

    // Canonical Tier: ALWAYS synchronized across all accounts via max(local, globalBl, CIDR)
    const tier = isCidrBlock
      ? 3
      : Math.max(inferTierFromRecord(rec), inferTierFromRecord(blEntry), 1);

    // Canonical Network Type & Label: prefer authoritative source
    const rawNetType = (isDirectLocal && rec?.netType && rec.netType !== 'OTHER')
      ? rec.netType
      : (blEntry?.netType && blEntry.netType !== 'OTHER' ? blEntry.netType : (rec?.netType || (b.ip.endsWith('/24') ? 'VPN_DC' : 'OTHER')));
    const rawNetLabel = rawNetType === 'FIXED_WIFI'
      ? 'Sabit Hat (WiFi)'
      : ((isDirectLocal && rec?.netLabel) || blEntry?.netLabel || rec?.netLabel || (b.ip.endsWith('/24') ? 'VPN /24 Bloğu' : b.ip.endsWith('/64') ? 'IPv6 /64 Bloğu' : 'TR Operatör'));

    const pool = getIpPoolPriority({ ...(rec || {}), netType: rawNetType, tier }, b.ip);

    // Canonical Real Single Primary Reason: concise, clear, no stacked noise!
    const localPrimary = pickPrimaryReason(disp.reasons, session.role, false);
    const blPrimary = blEntry?.reason ? pickPrimaryReason(blEntry.reason, session.role, false) : '';
    const primaryReason = isDirectLocal
      ? ((localPrimary && localPrimary !== 'Google Ads Aktif IP Engeli' && !/^Normal Ziyaret/i.test(localPrimary)) ? localPrimary : (blPrimary || localPrimary || 'Google Ads Aktif IP Engeli'))
      : ((blPrimary && blPrimary !== 'Google Ads Aktif IP Engeli' && !/^Normal Ziyaret/i.test(blPrimary)) ? blPrimary : (localPrimary || 'Google Ads Aktif IP Engeli'));

    const isLocal = Boolean(isDirectLocal || blEntry?.sourceAccountId === account.id);

    // Determine exact Source Account (exposed ONLY to admin; client only sees isLocal boolean!)
    let sourceAccountName = '';
    if (session.role === 'admin') {
      if (isDirectLocal) {
        sourceAccountName = account.name;
      } else if (blEntry?.sourceAccountName && blEntry.sourceAccountName !== 'Getpin Ağı') {
        sourceAccountName = blEntry.sourceAccountName;
      } else {
        const rawRecReason = Array.isArray(rec?.reasons) ? rec.reasons.join(' ') : '';
        const m = rawRecReason.match(/Ortak Ağ \(([^)]+)\):/i);
        sourceAccountName = (m && m[1]) ? m[1] : 'Google Ads (Önceden)';
      }
    }

    const canonicalTs = isDirectLocal
      ? (rec?.lastSeen || rec?.bannedAt || blEntry?.bannedAt || 0)
      : (blEntry?.bannedAt || rec?.bannedAt || rec?.lastSeen || 0);
    const effectiveClicks = Math.max(rec?.clicks || 0, Number(blEntry?.sourceClicks || 0));
    const firstClickAt = extractFirstClickAt(rec, blEntry);
    const deviceHistory = buildDeviceTimeline(b.ip, rec, state, sightings, blEntry);

    return {
      ip: b.ip,
      rawIp: b.rawIp,
      criterionId: b.criterionId,
      tier,
      pool,
      isLocal,
      sourceAccountName,
      clicks: effectiveClicks,
      firstClickAt,
      deviceHistory,
      country: rec?.country || blEntry?.country || 'TR',
      city: rec?.city || rec?.region || blEntry?.city || '',
      netType: rawNetType,
      netLabel: rawNetLabel,
      riskScore: Math.max(disp.riskScore || 0, blEntry?.riskScore || 0),
      reasons: [primaryReason || 'Google Ads Aktif IP Engeli'],
      paths: rec?.paths || [],
      lastSeen: canonicalTs,
      bannedAt: canonicalTs
    };
  });

  // Build tracked traffic list (ONLY actual website visitors on THIS account; exclude 0x network-sync rows, Google crawlers & test artifacts!)
  const allRealTracked = Object.values(state.ips)
    .filter((rec) => {
      if (!rec || !isValidPublicIp(rec.ip) || GOOGLE_CRAWLER_IP_RE.test(rec.ip)) return false;
      const isSyncOnly = (rec.clicks || 0) === 0 && !rec.converted && (rec.paths || []).length === 0 && (rec.lastDwellMs || 0) === 0;
      if (isSyncOnly) return false;
      const isTestOnly = (rec.clicks || 0) === 0 && !rec.converted && Array.isArray(rec.reasons) && rec.reasons.length > 0 && rec.reasons.every(r => /^deneme$/i.test(String(r || '').trim()));
      if (isTestOnly) return false;
      return true;
    })
    .map((rec) => {
      const blockKey = toBlockFormatIp(rec.ip);
      const targetKey = rec.banTarget ? toBlockFormatIp(rec.banTarget) : '';
      const matchedAdsIp = adsBlockedMap.has(rec.ip)
        ? rec.ip
        : (adsBlockedMap.has(blockKey) ? blockKey : (targetKey && adsBlockedMap.has(targetKey) ? targetKey : ''));
      const inAds = !rec.converted && Boolean(matchedAdsIp);
      const disp = resolveDisplayRisk(rec, inAds, state);
      const isCidrBlock = Boolean(matchedAdsIp && (matchedAdsIp.endsWith('/24') || matchedAdsIp.endsWith('/48')));
      const blEntry = globalBl[matchedAdsIp || blockKey] || null;
      const tier = rec.converted
        ? 0
        : (inAds ? (isCidrBlock ? 3 : Math.max(inferTierFromRecord(rec), inferTierFromRecord(blEntry), 1)) : 0);
      const primaryReason = rec.converted
        ? 'Güvenli Müşteri (Telefon Araması)'
        : (pickPrimaryReason(disp.reasons, session.role, false) || 'Normal Ziyaret');
      const effectiveNetType = (rec.netType && rec.netType !== 'OTHER')
        ? rec.netType
        : ((rec.reasons || []).some(r => /sabit hat|wi-fi|adsl/i.test(r)) ? 'FIXED_WIFI' : 'OTHER');
      const effectiveNetLabel = effectiveNetType === 'FIXED_WIFI'
        ? 'Sabit Hat (WiFi)'
        : (rec.netLabel || 'TR Operatör');
      const effectiveClicks = (rec.clicks || 0) > 0 ? rec.clicks : ((rec.lastDwellMs > 0 || (rec.paths || []).length > 0) ? 1 : 0);
      const firstClickAt = extractFirstClickAt(rec, blEntry);
      const deviceHistory = buildDeviceTimeline(rec.ip, rec, state, sightings, blEntry);
      return {
        ip: rec.ip,
        banActionIp: inAds ? matchedAdsIp : rec.ip,
        tier,
        clicks: effectiveClicks,
        firstClickAt,
        deviceHistory,
        converted: Boolean(rec.converted),
        country: rec.country || 'TR',
        city: rec.city || rec.region || '',
        netType: effectiveNetType,
        netLabel: effectiveNetLabel,
        asOrg: rec.asOrg || '',
        dwellMs: rec.lastDwellMs || 0,
        riskScore: rec.converted ? 0 : disp.riskScore,
        reasons: [primaryReason],
        paths: rec.paths || [],
        deviceCount: (rec.deviceIds || []).length,
        gclidCount: (rec.gclids || []).length,
        lastSeen: rec.lastSeen || 0,
        bannedInAds: inAds
      };
    })
    .sort((a, b) => b.lastSeen - a.lastSeen);

  const trackedIps = allRealTracked.slice(0, 300);

  const localBlockedList = blockedIps.filter(x => x.isLocal);
  const localBlockedIps = localBlockedList.length;
  const networkBlockedIps = blockedIps.length - localBlockedIps;

  const tier1Count = blockedIps.filter(x => x.tier === 1).length;
  const tier2Count = blockedIps.filter(x => x.tier === 2).length;
  const tier3Count = blockedIps.filter(x => x.tier >= 3).length;
  const permanentPoolCount = blockedIps.filter(x => x.pool === 3).length;

  const localTier1Count = localBlockedList.filter(x => x.tier === 1).length;
  const localTier2Count = localBlockedList.filter(x => x.tier === 2).length;
  const localTier3Count = localBlockedList.filter(x => x.tier >= 3).length;
  const localPermanentPoolCount = localBlockedList.filter(x => x.pool === 3).length;

  const now = Date.now();
  const attackModeActive = now < (state.attackModeUntil || 0);
  const avgCpc = adsStats30?.avgCpc || adsStats7?.avgCpc || 65;
  const googleSavedTry = adsStats30?.googleSavedTry || 0;
  // Conservative & honest estimate: ONLY attackers actually caught on THIS account (prevents cross-account inflation!)
  const getpinSavedTry = Math.round(localBlockedIps * 2 * avgCpc);
  const estimatedSavedTry = googleSavedTry + getpinSavedTry;

  let leads = [];
  let leadSummary = null;
  if (account.leadTrackingEnabled) {
    const leadsState = await loadLeadsState(kv, account.id);
    leads = leadsState.items.slice(0, 150).map((it) => {
      const hasClickId = Boolean(it.gclid || it.wbraid || it.gbraid);
      if (session.role === 'admin') return { ...it, hasClickId };
      // Client view: never expose visitor IPs or Google click ids
      const { ip, gclid, wbraid, gbraid, ...safe } = it;
      return { ...safe, hasClickId };
    });
    leadSummary = summarizeLeads(leadsState.items, adsStats30?.cost || 0, now);
  }

  return {
    account: sanitizeAccountForRole(account, session.role),
    role: session.role,
    adsConnected: !adsError,
    adsError,
    attackModeActive,
    attackModeUntil: state.attackModeUntil || 0,
    audiences: adsAudiences,
    leadSummary,
    leads,
    summary: {
      activeBlockedIps: adsBlocked.length,
      localBlockedIps,
      networkBlockedIps,
      maxIpBlocks: RISK_RULES.MAX_IP_BLOCKS,
      tier1Count,
      tier2Count,
      tier3Count,
      permanentPoolCount,
      localTier1Count,
      localTier2Count,
      localTier3Count,
      localPermanentPoolCount,
      retentionDays: 90,
      googleInvalidClicks30d: adsStats30?.invalidClicks || 0,
      googleInvalidRate30d: adsStats30?.invalidClickRate || 0,
      googleValidClicks30d: adsStats30?.clicks || 0,
      googleInvalidClicks7d: adsStats7?.invalidClicks || 0,
      avgCpc,
      cost30d: adsStats30?.cost || 0,
      conversions30d: adsStats30?.conversions || 0,
      totalTrackedIps: allRealTracked.length,
      safeCustomers: allRealTracked.filter(x => x.converted).length,
      googleSavedTry,
      getpinSavedTry,
      estimatedSavedTry
    },
    blockedIps,
    trackedIps,
    recentEvents: (state.events || []).slice(0, 40)
  };
}

async function routeRequest(req, env) {
    if (req.method === 'OPTIONS') return corsPreflight();

    const url = new URL(req.url);
    const path = url.pathname;
    const kv = env.GUARD_KV;

    // 1. Serve Dashboard UI & Favicon
    if (req.method === 'GET' && path === '/favicon.ico') {
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#111827"/><path d="M16 6l8 3v6c0 5.2-3.4 9.2-8 11-4.6-1.8-8-5.8-8-11V9l8-3z" fill="none" stroke="#fff" stroke-width="2.2"/><path d="M12.5 16l2.4 2.4L19.8 13.5" fill="none" stroke="#10b981" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      return new Response(svg, {
        status: 200,
        headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=86400' }
      });
    }

    if (req.method === 'GET' && (path === '/' || path === '/index.html')) {
      return new Response(renderDashboardHtml({
        brand: env.APP_BRAND || 'Getpin Ads Guard',
        agency: env.AGENCY_NAME || 'Getpin Dijital'
      }), {
        status: 200,
        headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }
      });
    }

    // 2. Serve 1-line client protection script: /guard.js?site=gebze (with dynamic Multi-Tag Broadcast list!)
    if (req.method === 'GET' && path === '/guard.js') {
      const siteId = url.searchParams.get('site') || 'gebze';
      const accounts = await loadAccounts(kv);
      const allAwTags = [...new Set(
        accounts
          .filter(a => a.enabled !== false && a.awTagId)
          .map(a => String(a.awTagId).trim())
          .filter(Boolean)
      )];
      const curAcc = accounts.find(a => a.id === siteId);
      const primaryAwTag = curAcc?.awTagId || allAwTags[0] || '';
      return new Response(renderGuardScript(url.origin, siteId, primaryAwTag, allAwTags), {
        status: 200,
        headers: {
          'content-type': 'application/javascript; charset=utf-8',
          'cache-control': 'public, max-age=180',
          'access-control-allow-origin': '*'
        }
      });
    }

    // 3. Real-Time Click Collection & Instant Google Ads IP Blocking
    if (req.method === 'POST' && path === '/collect') {
      const meta = extractClientMeta(req);
      if (GOOD_BOT_UA_RE.test(meta.ua) || GOOGLE_CRAWLER_IP_RE.test(meta.ip) || !isValidPublicIp(meta.ip)) {
        return jsonResp({ ok: true, skipped: true });
      }

      let payload = {};
      try {
        const rawText = await req.text();
        if (rawText) payload = JSON.parse(rawText);
      } catch {
        payload = {};
      }

      const accounts = await loadAccounts(kv);
      const siteId = String(payload.site || url.searchParams.get('site') || '').trim().toLowerCase();
      const account = accounts.find(a => a.id === siteId && a.enabled !== false);
      if (!account) {
        return jsonResp({ ok: false, error: 'Unknown site' }, 404);
      }

      // Origin / Referer anti-spoofing check
      const reqOrigin = (req.headers.get('origin') || req.headers.get('referer') || '').toLowerCase();
      if (reqOrigin && account.domain) {
        const dom = account.domain.toLowerCase();
        const allowed =
          reqOrigin.includes(dom) ||
          reqOrigin.includes('localhost') ||
          reqOrigin.includes('127.0.0.1') ||
          reqOrigin.includes('.netlify.app') ||
          reqOrigin.includes('.workers.dev');
        if (!allowed) {
          return jsonResp({ ok: false, error: 'Origin mismatch' }, 403);
        }
      }

      const eventType = String(payload.type || 'visit');
      const [state, sightings] = await Promise.all([
        loadAccountState(kv, account.id),
        loadGlobalSightings(kv)
      ]);
      const { ipRec, devRec, evalRes } = applyEventToState({
        account,
        state,
        sightings,
        ip: meta.ip,
        meta,
        eventType,
        payload
      });

      // Record site tel: call lead (Gebze only). Skip Tier 3 attackers/bots so they never trigger Telegram prompts.
      if (eventType === 'convert' && account.leadTrackingEnabled && (evalRes.tier || 0) < 3) {
        try {
          await recordSiteTelLead(kv, account, { ip: ipRec.ip, payload, meta });
        } catch {}
      }

      // Auto-unban safety net: ONLY on genuine `tel:` call (evalRes.tier === 0) and NEVER for Tier 3!
      if (eventType === 'convert' && evalRes.tier === 0 && (ipRec.prevTier || 0) < 3 && hasGoogleAdsCreds(env)) {
        const ipsToRescue = [ipRec.ip, ...(devRec?.ips || [])].filter(
          ip => state.ips[ip]?.banned && (state.ips[ip]?.tier || 0) < 3
        );
        if (ipsToRescue.length) {
          const bl = await loadGlobalBlacklist(kv);
          await Promise.allSettled(
            ipsToRescue.map(async (rescueIp) => {
              if (bl[rescueIp]?.sourceAccountId === account.id && (bl[rescueIp]?.tier || 0) < 3) {
                await unbanAcrossNetwork({ env, kv, accounts, targetIp: rescueIp, reason: 'Güvenli Müşteri (Telefon Araması)' });
              } else {
                await unblockIp(env, account.customerId, account.campaignId, rescueIp);
              }
              if (state.ips[rescueIp]) {
                state.ips[rescueIp].banned = false;
                state.ips[rescueIp].tier = 0;
                state.ips[rescueIp].banTarget = '';
              }
              if (sightings.ips?.[rescueIp]) {
                sightings.ips[rescueIp].tier = 0;
                sightings.ips[rescueIp].converted = true;
              }
            })
          );
        }
      }

      let instantBanResult = null;
      const tierEscalated = (evalRes.tier || 0) > (ipRec.prevTier || 0);
      if (evalRes.shouldBan && (!ipRec.banned || tierEscalated) && hasGoogleAdsCreds(env)) {
        try {
          const extraDevIps = (devRec && !devRec.converted && Array.isArray(devRec.ips))
            ? devRec.ips.filter(x => state.ips[x] && !state.ips[x].converted && (!state.ips[x].banned || tierEscalated))
            : [];
          const targetsToBan = [...new Set([evalRes.banTarget, ...extraDevIps])];

          instantBanResult = await blockIpsWithFifo(env, account.customerId, account.campaignId, targetsToBan, state.ips);
          const nowTs = Date.now();
          const networkEntries = [];
          for (const t of targetsToBan) {
            if (state.ips[t]) {
              state.ips[t].banned = true;
              state.ips[t].tier = Math.max(state.ips[t].tier || 0, evalRes.tier || 1);
              state.ips[t].bannedAt = state.ips[t].bannedAt || nowTs;
              state.ips[t].banTarget = t;
              if (t !== ipRec.ip) {
                state.ips[t].riskScore = Math.max(state.ips[t].riskScore || 0, evalRes.score);
                const prevReasons = (state.ips[t].reasons || []).filter(r => r && !/^Normal Ziyaret/i.test(String(r).trim()));
                const tag = (devRec && devRec.ips && devRec.ips.length >= 2)
                  ? 'Aynı Cihaz 2. IP ile Engellendi'
                  : null;
                state.ips[t].reasons = [...new Set([...prevReasons, ...(tag ? [tag] : evalRes.reasons || [])])];
              }
            }
            const rec = state.ips[t] || ipRec;
            const devTimeline = buildDeviceTimeline(t, rec, state, sightings, null);
            networkEntries.push({
              ip: t,
              tier: Math.max(rec?.tier || 0, evalRes.tier || 1),
              reason: pickPrimaryReason(rec?.reasons || evalRes.reasons || [], 'admin', false) || 'Yüksek Riskli IP',
              riskScore: Math.max(rec?.riskScore || 0, evalRes.score),
              netType: rec?.netType,
              netLabel: rec?.netLabel,
              country: rec?.country,
              city: rec?.city || rec?.region,
              bannedAt: nowTs,
              firstClickAt: extractFirstClickAt(rec, null),
              sourceClicks: rec?.clicks || 1,
              deviceHistory: devTimeline
            });
          }
          ipRec.banned = true;
          ipRec.bannedAt = ipRec.bannedAt || nowTs;
          ipRec.banTarget = evalRes.banTarget;
          if (instantBanResult?.added?.length) {
            state.totalBlockedCount = (state.totalBlockedCount || 0) + instantBanResult.added.length;
          }

          // Propagate across ALL enabled accounts + global blacklist!
          if (account.crossAccountBlock !== false && networkEntries.length) {
            await propagateBansToNetwork({
              env,
              kv,
              accounts,
              sourceAccount: account,
              entries: networkEntries
            });
          }
        } catch (err) {
          ipRec.lastBanError = err.message || String(err);
        }
      }

      await Promise.all([
        saveAccountState(kv, account.id, state),
        saveGlobalSightings(kv, sightings)
      ]);
      return jsonResp({
        ok: true,
        tier: ipRec.tier || 0,
        cgnatGraceMs: evalRes.cgnatGraceMs || 0,
        riskScore: evalRes.score,
        banned: Boolean(ipRec.banned),
        banTarget: ipRec.banTarget || '',
        instantBan: Boolean(instantBanResult)
      });
    }

    // 4. Auth: Login (Admin OR Client Portal) with brute-force protection
    if (req.method === 'POST' && path === '/api/login') {
      const clientIp = extractClientMeta(req).ip || 'local';
      const rlKey = `rl:login:${clientIp}`;
      const rl = (await kv.get(rlKey, 'json')) || { fails: 0, resetAt: 0 };
      if (rl.fails >= 8 && Date.now() < rl.resetAt) {
        return jsonResp({ ok: false, error: 'Çok fazla hatalı giriş denemesi. 10 dakika sonra tekrar deneyin.' }, 429);
      }

      let body = {};
      try { body = await req.json(); } catch {}
      const username = String(body.username || '').trim().toLowerCase();
      const password = String(body.password || '');
      const secureCookie = url.protocol === 'https:' ? '; Secure' : '';

      const admin = getAdminCredentials(env);
      if (username === admin.username && password === admin.password) {
        if (rl.fails > 0) await kv.delete(rlKey);
        const token = await createSessionToken({ role: 'admin', username: admin.username }, env);
        return jsonResp(
          { ok: true, role: 'admin', username: admin.username, token },
          200,
          { 'set-cookie': `gp_guard_token=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${secureCookie}` }
        );
      }

      const accounts = await loadAccounts(kv);
      const pwHash = await hashPassword(password);
      const clientAcc = accounts.find(
        a => (a.clientUsername || '').toLowerCase() === username && a.clientPasswordHash === pwHash
      );

      if (clientAcc) {
        if (rl.fails > 0) await kv.delete(rlKey);
        const token = await createSessionToken({
          role: 'client',
          username: clientAcc.clientUsername,
          accountId: clientAcc.id
        }, env);
        return jsonResp(
          { ok: true, role: 'client', username: clientAcc.clientUsername, accountId: clientAcc.id, token },
          200,
          { 'set-cookie': `gp_guard_token=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${secureCookie}` }
        );
      }

      const nextFails = (Date.now() > rl.resetAt ? 0 : rl.fails) + 1;
      await kv.put(rlKey, JSON.stringify({ fails: nextFails, resetAt: Date.now() + 10 * 60 * 1000 }));
      return jsonResp({ ok: false, error: 'Kullanıcı adı veya şifre hatalı.' }, 401);
    }

    if (req.method === 'POST' && path === '/api/logout') {
      return jsonResp(
        { ok: true },
        200,
        { 'set-cookie': 'gp_guard_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' }
      );
    }

    // Telegram Bot Webhook (verified via X-Telegram-Bot-Api-Secret-Token)
    if (req.method === 'POST' && path === '/api/telegram/webhook') {
      const tgCfg = await loadTelegramConfig(env, kv);
      const headerSecret = req.headers.get('x-telegram-bot-api-secret-token') || '';
      if (!tgCfg.webhookSecret || headerSecret !== tgCfg.webhookSecret) {
        return jsonResp({ ok: false, error: 'Unauthorized webhook' }, 401);
      }
      let update = {};
      try { update = await req.json(); } catch {}
      const accountsForTg = await loadAccounts(kv);
      try {
        const result = await handleTelegramUpdate({
          env,
          kv,
          accounts: accountsForTg,
          update,
          saveAccountsFn: saveAccounts,
          banFakeLeadIpFn: banFakeCallLeadIp
        });
        return jsonResp(result);
      } catch (err) {
        // Always 200 so Telegram does not hammer the webhook with retries of a poisoned update
        return jsonResp({ ok: false, error: String(err?.message || err) });
      }
    }

    // Protected API Routes
    const token = extractBearerToken(req);
    const session = await verifySessionToken(token, env);
    if (!session) {
      return jsonResp({ ok: false, error: 'Oturum gerekli.' }, 401);
    }

    const accounts = await loadAccounts(kv);

    if (req.method === 'GET' && path === '/api/me') {
      const visibleAccounts = session.role === 'admin'
        ? accounts.map(a => sanitizeAccountForRole(a, 'admin'))
        : accounts.filter(a => a.id === session.accountId).map(a => sanitizeAccountForRole(a, 'client'));
      return jsonResp({
        ok: true,
        role: session.role,
        username: session.username,
        accountId: session.accountId || null,
        accounts: visibleAccounts
      });
    }

    // Dashboard data for specific account
    const dashMatch = path.match(/^\/api\/dashboard\/([a-zA-Z0-9_-]+)$/);
    if (req.method === 'GET' && dashMatch) {
      const accId = dashMatch[1];
      if (session.role === 'client' && session.accountId !== accId) {
        return jsonResp({ ok: false, error: 'Bu hesaba erişim yetkiniz yok.' }, 403);
      }
      const account = accounts.find(a => a.id === accId);
      if (!account) return jsonResp({ ok: false, error: 'Hesap bulunamadı.' }, 404);
      const data = await buildDashboardPayload(env, account, session);
      return jsonResp({ ok: true, ...data });
    }

    // Mark Lead Outcome (Won / Lost / Pending) — allowed for Admin AND owning Client on leadTrackingEnabled accounts
    const leadOutcomeMatch = path.match(/^\/api\/leads\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_-]+)$/);
    if (req.method === 'POST' && leadOutcomeMatch && leadOutcomeMatch[2] !== 'sync-calls') {
      const [, accId, leadId] = leadOutcomeMatch;
      if (session.role === 'client' && session.accountId !== accId) {
        return jsonResp({ ok: false, error: 'Bu hesaba erişim yetkiniz yok.' }, 403);
      }
      const account = accounts.find(a => a.id === accId);
      if (!account) return jsonResp({ ok: false, error: 'Hesap bulunamadı.' }, 404);
      if (!account.leadTrackingEnabled) {
        return jsonResp({ ok: false, error: 'Bu hesapta arama & ciro takibi aktif değil.' }, 400);
      }
      let body = {};
      try { body = await req.json(); } catch {}
      const res = await markLeadOutcome({
        env,
        kv,
        account,
        leadId,
        status: String(body.status || 'won'),
        valueTry: Number(body.valueTry || 0),
        decidedBy: 'panel'
      });
      if (res.ensuredActionId && !account.offlineConversionActionId) {
        account.offlineConversionActionId = res.ensuredActionId;
        await saveAccounts(kv, accounts);
      }
      if (res.ok && String(body.status) === 'fake' && res.lead?.ip) {
        try {
          await banFakeCallLeadIp({ env, kv, accounts, account, ip: res.lead.ip });
        } catch {}
      }
      return jsonResp(res, res.ok ? 200 : 404);
    }

    // Admin-only routes below
    if (session.role !== 'admin') {
      return jsonResp({ ok: false, error: 'Bu işlem yalnızca ajans yöneticisine açıktır.' }, 403);
    }

    // Create / Update Client Account (including password reset)
    if (req.method === 'POST' && path === '/api/accounts') {
      let body = {};
      try { body = await req.json(); } catch {}
      const id = String(body.id || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
      const name = String(body.name || '').trim();
      const customerId = String(body.customerId || '').replace(/-/g, '').trim();
      const campaignId = String(body.campaignId || '').trim();
      const domain = String(body.domain || '').trim();
      const awTagId = String(body.awTagId || '').trim().toUpperCase();
      const clientUsername = String(body.clientUsername || id).trim().toLowerCase();
      const clientPassword = String(body.clientPassword || '').trim();
      const safeRegions = Array.isArray(body.safeRegions)
        ? body.safeRegions
        : String(body.safeRegions || 'İstanbul, Kocaeli').split(',').map(s => s.trim()).filter(Boolean);

      if (!id || !name || !customerId || !campaignId) {
        return jsonResp({ ok: false, error: 'ID, Müşteri Adı, Customer ID ve Campaign ID zorunludur.' }, 400);
      }

      const idx = accounts.findIndex(a => a.id === id);
      const isNew = idx < 0;
      let targetAcc;
      if (idx >= 0) {
        accounts[idx].name = name;
        accounts[idx].domain = domain;
        accounts[idx].customerId = customerId;
        accounts[idx].campaignId = campaignId;
        if (awTagId) accounts[idx].awTagId = awTagId;
        accounts[idx].clientUsername = clientUsername;
        accounts[idx].safeRegions = safeRegions;
        if (body.telegramChatId !== undefined) {
          accounts[idx].telegramChatId = String(body.telegramChatId || '').trim();
        }
        if (body.leadTrackingEnabled !== undefined) {
          accounts[idx].leadTrackingEnabled = Boolean(body.leadTrackingEnabled);
        }
        if (clientPassword) {
          accounts[idx].clientPasswordHash = await hashPassword(clientPassword);
        }
        targetAcc = accounts[idx];
      } else {
        if (!clientPassword) {
          return jsonResp({ ok: false, error: 'Yeni müşteri için giriş şifresi belirleyin.' }, 400);
        }
        targetAcc = {
          id,
          name,
          domain,
          customerId,
          campaignId,
          awTagId,
          safeRegions,
          legacyFraudLogUrl: '',
          clientUsername,
          clientPasswordHash: await hashPassword(clientPassword),
          enabled: true,
          crossAccountBlock: true,
          leadTrackingEnabled: body.leadTrackingEnabled !== undefined ? Boolean(body.leadTrackingEnabled) : true,
          telegramChatId: String(body.telegramChatId || '').trim(),
          offlineConversionActionId: ''
        };
        accounts.push(targetAcc);
      }

      await saveAccounts(kv, accounts);

      // Immediately push ALL existing network banned IPs to newly added (or campaign-updated) client!
      let initialSync = null;
      if ((isNew || body.syncGlobalNow) && hasGoogleAdsCreds(env) && targetAcc.enabled !== false && targetAcc.crossAccountBlock !== false) {
        try {
          const bl = await collectNetworkBlacklist(env, kv, accounts.filter(a => a.id !== targetAcc.id));
          const syncRes = await applyBlacklistEntriesToAccount(env, kv, targetAcc, bl);
          initialSync = {
            totalNetworkIps: Object.keys(bl).length,
            addedCount: syncRes.added?.length || 0,
            totalActive: syncRes.totalActive || 0
          };
        } catch (e) {
          initialSync = { error: e.message || String(e), addedCount: 0 };
        }
      }

      return jsonResp({
        ok: true,
        isNew,
        initialSync,
        accounts: accounts.map(a => sanitizeAccountForRole(a, 'admin'))
      });
    }

    // Network-Wide Full Sync across ALL enabled accounts
    if (req.method === 'POST' && path === '/api/sync-all') {
      const bl = await collectNetworkBlacklist(env, kv, accounts);
      const activeAccounts = accounts.filter(a => a.enabled !== false && a.crossAccountBlock !== false);
      const results = await Promise.allSettled(
        activeAccounts.map(async (acc) => {
          const res = await applyBlacklistEntriesToAccount(env, kv, acc, bl);
          return {
            id: acc.id,
            name: acc.name,
            added: res.added?.length || 0,
            totalActive: res.totalActive || 0,
            skippedConverted: res.skippedConverted || 0
          };
        })
      );
      return jsonResp({
        ok: true,
        totalNetworkIps: Object.keys(bl).length,
        accounts: results.map(r => (r.status === 'fulfilled' ? r.value : { error: String(r.reason) }))
      });
    }

    // Manual Sync (import legacy + merge global blacklist + sync across network)
    const syncMatch = path.match(/^\/api\/sync\/([a-zA-Z0-9_-]+)$/);
    if (req.method === 'POST' && syncMatch) {
      const account = accounts.find(a => a.id === syncMatch[1]);
      if (!account) return jsonResp({ ok: false, error: 'Hesap bulunamadı.' }, 404);
      const [state, sightings] = await Promise.all([
        loadAccountState(kv, account.id),
        loadGlobalSightings(kv)
      ]);
      const imported = await importLegacyFraudLog(kv, account, state);

      const localHighRisk = Object.values(state.ips)
        .filter(r => !r.converted && !(r.manualUnbannedAt && (!r.lastVisitAt || r.lastVisitAt <= r.manualUnbannedAt)) && (r.clicks || 0) > 0 && r.source !== 'cross_account' && r.source !== 'global_sync' && r.riskScore >= RISK_RULES.BAN_THRESHOLD_NORMAL)
        .map(r => {
          const normTarget = toBlockFormatIp(r.banTarget || r.ip);
          return {
            ip: normTarget,
            tier: Math.max(inferTierFromRecord(r), (normTarget.endsWith('/24') || normTarget.endsWith('/48')) ? 3 : 1),
            reason: pickPrimaryReason(r.reasons, 'admin', false) || 'Yüksek Riskli IP',
            riskScore: r.riskScore,
            netType: r.netType,
            netLabel: r.netLabel,
            country: r.country,
            city: r.city || r.region,
            bannedAt: r.bannedAt || r.lastSeen || Date.now(),
            firstClickAt: extractFirstClickAt(r, null),
            sourceClicks: r.clicks || 1,
            deviceHistory: buildDeviceTimeline(normTarget, r, state, sightings, null)
          };
        });

      if (localHighRisk.length && account.crossAccountBlock !== false) {
        await propagateBansToNetwork({ env, kv, accounts, sourceAccount: account, entries: localHighRisk });
      }

      const bl = await collectNetworkBlacklist(env, kv, accounts);
      const syncRes = await applyBlacklistEntriesToAccount(env, kv, account, bl);

      return jsonResp({
        ok: true,
        imported,
        totalNetworkIps: Object.keys(bl).length,
        ...syncRes
      });
    }

    // Manual Ban IP (propagates to ALL enabled accounts + global blacklist!)
    const banMatch = path.match(/^\/api\/ban\/([a-zA-Z0-9_-]+)$/);
    if (req.method === 'POST' && banMatch) {
      const account = accounts.find(a => a.id === banMatch[1]);
      if (!account) return jsonResp({ ok: false, error: 'Hesap bulunamadı.' }, 404);
      let body = {};
      try { body = await req.json(); } catch {}
      const targetIp = toBlockFormatIp(body.ip);
      const reason = cleanReasonText(body.reason || 'Manuel Ajans Engeli', 'admin') || 'Manuel Ajans Engeli';
      if (!isValidPublicIp(targetIp)) {
        return jsonResp({ ok: false, error: 'Geçerli bir IP veya CIDR girin.' }, 400);
      }

      const [state, sightings] = await Promise.all([
        loadAccountState(kv, account.id),
        loadGlobalSightings(kv)
      ]);
      const res = await blockIpsWithFifo(env, account.customerId, account.campaignId, [targetIp], state.ips);
      const now = Date.now();
      const rawKey = normalizeIp(body.ip);
      const existingRec = state.ips[targetIp] || (rawKey && rawKey !== targetIp ? state.ips[rawKey] : null);
      if (rawKey && rawKey !== targetIp && state.ips[rawKey]) delete state.ips[rawKey];
      state.ips[targetIp] = {
        ...(existingRec || {
          ip: targetIp, clicks: 0, converted: false, firstSeen: now, paths: [], gclids: [], deviceIds: []
        }),
        ip: targetIp,
        tier: 3,
        lastSeen: now,
        riskScore: 100,
        reasons: [reason],
        banned: true,
        bannedAt: now,
        banTarget: targetIp,
        manualUnbannedAt: 0
      };
      await saveAccountState(kv, account.id, state);

      let peers = [];
      if (account.crossAccountBlock !== false) {
        const rec = state.ips[targetIp];
        peers = await propagateBansToNetwork({
          env,
          kv,
          accounts,
          sourceAccount: account,
          entries: [{
            ip: targetIp,
            tier: 3,
            reason,
            riskScore: 100,
            netType: rec.netType,
            netLabel: rec.netLabel,
            country: rec.country,
            city: rec.city,
            bannedAt: now,
            firstClickAt: extractFirstClickAt(rec, null),
            sourceClicks: rec.clicks || 0,
            deviceHistory: buildDeviceTimeline(targetIp, rec, state, sightings, null)
          }]
        });
      }
      return jsonResp({ ok: true, ...res, crossAccountPeers: peers });
    }

    // Manual Unban IP (removes from global blacklist + ALL enabled accounts!)
    const unbanMatch = path.match(/^\/api\/unban\/([a-zA-Z0-9_-]+)$/);
    if (req.method === 'POST' && unbanMatch) {
      const account = accounts.find(a => a.id === unbanMatch[1]);
      if (!account) return jsonResp({ ok: false, error: 'Hesap bulunamadı.' }, 404);
      let body = {};
      try { body = await req.json(); } catch {}
      const targetIp = normalizeIp(body.ip);
      const peers = await unbanAcrossNetwork({ env, kv, accounts, targetIp });
      return jsonResp({ ok: true, ip: targetIp, crossAccountPeers: peers });
    }

    // Manual Direct CALLS + Pending Offline Upload Sync for an enabled account (Admin only)
    const leadSyncMatch = path.match(/^\/api\/leads\/([a-zA-Z0-9_-]+)\/sync-calls$/);
    if (req.method === 'POST' && leadSyncMatch) {
      const account = accounts.find(a => a.id === leadSyncMatch[1]);
      if (!account) return jsonResp({ ok: false, error: 'Hesap bulunamadı.' }, 404);
      if (!account.leadTrackingEnabled) {
        return jsonResp({ ok: false, error: 'Bu hesapta arama & ciro takibi aktif değil.' }, 400);
      }
      const res = await runLeadCycleForAccount(env, kv, accounts, account, { sendDueTelegram: true });
      return jsonResp({ ok: true, ...res });
    }

    // Telegram Bot Config & Actions (Admin only)
    if (req.method === 'GET' && path === '/api/telegram/config') {
      const tgCfg = await loadTelegramConfig(env, kv);
      const masked = tgCfg.botToken
        ? `${tgCfg.botToken.slice(0, 8)}...${tgCfg.botToken.slice(-4)}`
        : '';
      return jsonResp({
        ok: true,
        hasToken: Boolean(tgCfg.botToken),
        tokenMasked: masked,
        configuredFromEnv: tgCfg.configuredFromEnv,
        webhookUrl: tgCfg.webhookUrl || ''
      });
    }

    if (req.method === 'POST' && path === '/api/telegram/config') {
      let body = {};
      try { body = await req.json(); } catch {}
      const action = String(body.action || 'save').trim();
      const accId = String(body.accountId || 'gebze').trim();
      const account = accounts.find(a => a.id === accId);

      let tgCfg = await loadTelegramConfig(env, kv);
      const tokenInput = String(body.botToken || '').trim();
      if (tokenInput) {
        await saveTelegramConfig(kv, { botToken: tokenInput });
        tgCfg = await loadTelegramConfig(env, kv);
      }

      if (account && body.telegramChatId !== undefined && action !== 'test') {
        account.telegramChatId = String(body.telegramChatId || '').trim();
        await saveAccounts(kv, accounts);
      }

      if (action === 'check_upload_auth') {
        if (!account) return jsonResp({ ok: false, error: 'Hesap bulunamadı.' }, 404);
        if (!hasGoogleAdsCreds(env)) return jsonResp({ ok: false, error: 'Google Ads API bağlı değil.' }, 400);
        let actionId = account.offlineConversionActionId;
        if (!actionId) {
          const ensured = await ensureOfflineConversionAction(env, account.customerId);
          actionId = ensured.id;
          account.offlineConversionActionId = actionId;
          await saveAccounts(kv, accounts);
        }
        // validateOnly + fake click id: nothing is recorded, we only learn whether Google lets us in
        const probe = await ingestOfflineConversionDataManager(env, account.customerId, actionId, {
          gclid: 'GETPIN_AUTH_PROBE_NOT_A_REAL_CLICK',
          conversionTs: Date.now() - 3600_000,
          orderId: `gp_probe_${Date.now()}`,
          validateOnly: true
        });
        return jsonResp({ ok: true, authorized: !probe.needsAuth, detail: probe.needsAuth ? probe.error : (probe.ok ? 'Yetki doğrulandı.' : `Yetki var (örnek istek başka bir nedenle reddedildi: ${probe.error})`) });
      }

      if (action === 'ensure_offline_action') {
        if (!account) return jsonResp({ ok: false, error: 'Hesap bulunamadı.' }, 404);
        if (!hasGoogleAdsCreds(env)) return jsonResp({ ok: false, error: 'Google Ads API bağlı değil.' }, 400);
        const ensured = await ensureOfflineConversionAction(env, account.customerId);
        account.offlineConversionActionId = ensured.id;
        await saveAccounts(kv, accounts);
        return jsonResp({ ok: true, offlineAction: ensured });
      }

      if (action === 'register_webhook' || action === 'save') {
        let webhookRes = null;
        if (tgCfg.botToken) {
          const savedCfg = await saveTelegramConfig(kv, {});
          webhookRes = await registerTelegramWebhook(tgCfg.botToken, url.origin, savedCfg.webhookSecret);
          await saveTelegramConfig(kv, { webhookUrl: webhookRes.url });
        }
        return jsonResp({
          ok: true,
          hasToken: Boolean(tgCfg.botToken),
          webhookUrl: webhookRes?.url || tgCfg.webhookUrl || '',
          telegramChatId: account?.telegramChatId || ''
        });
      }

      if (action === 'test') {
        if (!tgCfg.botToken) return jsonResp({ ok: false, error: 'Önce Telegram Bot Token girin.' }, 400);
        const chatId = String(body.telegramChatId || account?.telegramChatId || '').trim();
        if (!chatId) return jsonResp({ ok: false, error: 'Önce Telegram Chat ID girin.' }, 400);
        await sendTestTelegramMessage(tgCfg.botToken, chatId, account?.name || 'Gebze Çekici');
        // Persist the chat id only after Telegram confirmed it can actually deliver there
        if (account && body.telegramChatId !== undefined) {
          account.telegramChatId = chatId;
          await saveAccounts(kv, accounts);
        }
        return jsonResp({ ok: true, message: 'Test mesajı Telegram sohbetine gönderildi.' });
      }

      if (action === 'send_weekly') {
        if (!account || !account.leadTrackingEnabled) return jsonResp({ ok: false, error: 'Geçersiz hesap.' }, 400);
        if (!tgCfg.botToken || !account.telegramChatId) {
          return jsonResp({ ok: false, error: 'Bot Token ve Chat ID tanımlı olmalıdır.' }, 400);
        }
        const sent = await sendAccountWeeklyReport(env, kv, tgCfg.botToken, account);
        return jsonResp({ ok: true, report: sent });
      }

      return jsonResp({ ok: false, error: 'Bilinmeyen işlem.' }, 400);
    }

    // Google Ads Refund Evidence CSV (Cross-checked against click_view -> ONLY billed clicks!)
    const csvMatch = path.match(/^\/api\/refund-csv\/([a-zA-Z0-9_-]+)$/);
    if (req.method === 'GET' && csvMatch) {
      const account = accounts.find(a => a.id === csvMatch[1]);
      if (!account) return jsonResp({ ok: false, error: 'Hesap bulunamadı.' }, 404);
      const state = await loadAccountState(kv, account.id);

      const suspiciousWithGclid = [];
      const dates = [];
      for (const rec of Object.values(state.ips)) {
        if (rec.converted || (!rec.banned && rec.riskScore < RISK_RULES.BAN_THRESHOLD_NORMAL)) continue;
        for (const g of (rec.gclids || [])) {
          if (g.gclid) {
            suspiciousWithGclid.push({ rec, g });
            if (g.date) dates.push(g.date);
          }
        }
      }

      const { billedMap, verifiedWithAds } = hasGoogleAdsCreds(env) && dates.length
        ? await getBilledGclidsForDates(env, account.customerId, account.campaignId, dates)
        : { billedMap: new Map(), verifiedWithAds: false };

      const lines = [
        'Tarih_TR,Saat_TR_UTC3,IP_Adresi,ASN_ISP,GCLID,Faturalandi_Mi,Kelime,Sayfa,Tik_Sayisi,Sure_ms,Risk_Puani,Sebep'
      ];

      for (const { rec, g } of suspiciousWithGclid) {
        const billed = billedMap.get(g.gclid);
        // Strictly export ONLY billed (non-refunded) clicks when Google Ads click_view check succeeded!
        if (verifiedWithAds && !billed) continue;
        const disp = resolveDisplayRisk(rec, Boolean(rec.banned), state);
        const trMs = Number(g.ts || rec.lastSeen || Date.now()) + (3 * 60 * 60 * 1000);
        const trIso = new Date(trMs).toISOString();
        const ispStr = rec.asOrg || rec.netLabel || 'TR Operatör';
        const primaryReason = pickPrimaryReason(disp.reasons, 'admin', false) || 'Şüpheli Tıklama';
        const row = [
          trIso.slice(0, 10),
          trIso.slice(11, 19) + ' +03:00',
          rec.ip,
          ispStr.replace(/,/g, ' '),
          g.gclid,
          billed ? 'EVET_FATURALANDI' : 'DOGRULANMADI',
          (billed?.keyword || g.term || '').replace(/,/g, ' '),
          (g.path || '').replace(/,/g, ' '),
          rec.clicks || 1,
          rec.lastDwellMs || 0,
          disp.riskScore,
          primaryReason.replace(/,/g, ';')
        ];
        lines.push(row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));
      }

      return new Response('\uFEFF' + lines.join('\r\n'), {
        status: 200,
        headers: {
          'content-type': 'text/csv; charset=utf-8',
          'content-disposition': `attachment; filename="getpin-iade-raporu-${account.id}-${new Date().toISOString().slice(0, 10)}.csv"`
        }
      });
    }

    return jsonResp({ ok: false, error: 'Not Found' }, 404);
}

export default {
  async fetch(req, env, ctx) {
    try {
      return await routeRequest(req, env, ctx);
    } catch (err) {
      return jsonResp({ ok: false, error: String(err?.message || err) }, 500);
    }
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(runScheduledLeadJobs(env));
  }
};

async function sendAccountWeeklyReport(env, kv, botToken, account) {
  const now = Date.now();
  const [leadsState, adsBlocked, stats30, globalBl] = await Promise.all([
    loadLeadsState(kv, account.id),
    hasGoogleAdsCreds(env) ? listBlockedIps(env, account.customerId, account.campaignId).catch(() => []) : [],
    hasGoogleAdsCreds(env) ? getCampaignStats(env, account.customerId, account.campaignId, 'LAST_30_DAYS').catch(() => null) : null,
    loadGlobalBlacklist(kv)
  ]);

  const accState = await loadAccountState(kv, account.id);
  let localBlockedIps = 0;
  for (const b of adsBlocked) {
    const rec = accState.ips?.[b.ip];
    const blEntry = globalBl[b.ip];
    const isDirectLocal = Boolean(rec && (rec.clicks || 0) > 0 && rec.source !== 'cross_account' && rec.source !== 'global_sync');
    if (isDirectLocal || blEntry?.sourceAccountId === account.id) localBlockedIps++;
  }
  const networkBlockedIps = Math.max(0, adsBlocked.length - localBlockedIps);
  const avgCpc = stats30?.avgCpc || 65;
  const estimatedSavedTry = (stats30?.googleSavedTry || 0) + Math.round(localBlockedIps * 2 * avgCpc);
  const leadSum = summarizeLeads(leadsState.items, stats30?.cost || 0, now);

  const payload = {
    localBlockedIps,
    networkBlockedIps,
    estimatedSavedTry,
    total7d: leadSum.total7d,
    won7d: leadSum.won7d,
    lost7d: leadSum.lost7d,
    revenue7dTry: leadSum.revenue7dTry,
    revenue30dTry: leadSum.revenue30dTry,
    cost30d: stats30?.cost || 0,
    roas30d: leadSum.roas30d
  };

  await sendWeeklyShieldReport(botToken, account.telegramChatId, account, payload);
  return payload;
}

export async function runLeadCycleForAccount(env, kv, accounts, account, { sendDueTelegram = true, now = Date.now() } = {}) {
  const leadsState = await loadLeadsState(kv, account.id);
  const callSync = await syncDirectCallsForAccount(env, kv, account, { now, state: leadsState }).catch(e => ({ error: e.message, newLeads: [] }));
  const enriched = await enrichSiteLeadsFromClickView(env, kv, account, leadsState).catch(() => 0);
  const uploadRetry = await retryPendingOfflineUploads(env, kv, account, leadsState).catch(e => ({ retried: 0, uploaded: 0, error: e.message }));

  if (uploadRetry.ensuredActionId && !account.offlineConversionActionId) {
    account.offlineConversionActionId = uploadRetry.ensuredActionId;
    await saveAccounts(kv, accounts);
  }

  let telegramSent = 0;
  let weeklySent = false;
  if (sendDueTelegram && account.telegramChatId) {
    const tgCfg = await loadTelegramConfig(env, kv);
    if (tgCfg.botToken) {
      let dirty = false;
      const trDate = new Date(now + (3 * 60 * 60 * 1000));
      const trDayOfWeek = trDate.getUTCDay(); // 1 = Monday
      const trHour = trDate.getUTCHours();
      const todayTr = getTurkeyDateString(0, now);
      const dueLeads = leadsState.items.filter(it =>
        it &&
        it.status === 'pending' &&
        !it.telegramAskedAt &&
        it.source === 'site_tel' &&
        (now - Number(it.ts || 0) >= LEAD_RULES.ASK_DELAY_MS)
      ).slice(0, 5);

      for (const lead of dueLeads) {
        try {
          const msgId = await sendLeadPrompt(tgCfg.botToken, account.telegramChatId, account, lead);
          lead.telegramAskedAt = now;
          lead.telegramMsgId = msgId;
          telegramSent++;
          dirty = true;
        } catch {}
      }

      // Weekly Monday 09:00–09:59 TR (UTC+3) shield & revenue report
      if (trDayOfWeek === 1 && trHour === 9 && leadsState.lastWeeklyReportWeek !== todayTr) {
        try {
          await sendAccountWeeklyReport(env, kv, tgCfg.botToken, account);
          leadsState.lastWeeklyReportWeek = todayTr;
          weeklySent = true;
          dirty = true;
        } catch {}
      }

      if (dirty) {
        await saveLeadsState(kv, account.id, leadsState);
      }
    }
  }

  return {
    accountId: account.id,
    callBaselineInitialized: Boolean(callSync.initialized),
    snapshotCount: callSync.snapshotCount || 0,
    callSyncError: callSync.error || '',
    newDirectCalls: (callSync.newLeads || []).length,
    enrichedKeywords: enriched,
    offlineUploadsRetried: uploadRetry.retried || 0,
    offlineUploadsSucceeded: uploadRetry.uploaded || 0,
    offlineUploadsNeedAuth: uploadRetry.needsAuth || 0,
    telegramSent,
    weeklySent
  };
}

async function banFakeCallLeadIp({ env, kv, accounts, account, ip }) {
  const targetIp = toBlockFormatIp(ip);
  if (!isValidPublicIp(targetIp) || !hasGoogleAdsCreds(env)) return { banned: false };

  const [state, sightings] = await Promise.all([
    loadAccountState(kv, account.id),
    loadGlobalSightings(kv)
  ]);

  const reason = 'Sahte Arama Tıklaması (Hiç Aramadı — Müşteri Bildirimi)';
  const now = Date.now();
  const existingRec = state.ips[targetIp] || state.ips[ip] || null;

  // Revoke customer immunity on IP + associated devices across local state & global sightings (Tier 2 — 30d)
  state.ips[targetIp] = {
    ...(existingRec || { ip: targetIp, clicks: 1, firstSeen: now, paths: [], gclids: [], deviceIds: [] }),
    ip: targetIp,
    converted: false,
    tier: 2,
    riskScore: 85,
    reasons: [reason],
    banned: true,
    bannedAt: now,
    banTarget: targetIp,
    manualUnbannedAt: 0,
    lastSeen: now
  };
  for (const devId of (state.ips[targetIp].deviceIds || [])) {
    if (state.devices?.[devId]) {
      state.devices[devId].converted = false;
      state.devices[devId].tier = Math.max(state.devices[devId].tier || 0, 2);
    }
    if (sightings.devs?.[devId]) {
      sightings.devs[devId].converted = false;
      sightings.devs[devId].tier = Math.max(sightings.devs[devId].tier || 0, 2);
    }
  }
  if (sightings.ips?.[targetIp]) {
    sightings.ips[targetIp].converted = false;
    sightings.ips[targetIp].tier = Math.max(sightings.ips[targetIp].tier || 0, 2);
  }

  await blockIpsWithFifo(env, account.customerId, account.campaignId, [targetIp], state.ips);
  await Promise.all([
    saveAccountState(kv, account.id, state),
    saveGlobalSightings(kv, sightings)
  ]);

  if (account.crossAccountBlock !== false) {
    const rec = state.ips[targetIp];
    await propagateBansToNetwork({
      env,
      kv,
      accounts,
      sourceAccount: account,
      entries: [{
        ip: targetIp,
        tier: 2,
        reason,
        riskScore: 85,
        netType: rec.netType,
        netLabel: rec.netLabel,
        country: rec.country,
        city: rec.city,
        bannedAt: now,
        firstClickAt: extractFirstClickAt(rec, null),
        sourceClicks: rec.clicks || 1,
        deviceHistory: buildDeviceTimeline(targetIp, rec, state, sightings, null)
      }]
    });
  }
  return { banned: true, ip: targetIp };
}

async function runScheduledLeadJobs(env) {
  const kv = env.GUARD_KV;
  if (!kv) return;
  const accounts = await loadAccounts(kv);
  const leadAccounts = accounts.filter(a => a.enabled !== false && a.leadTrackingEnabled === true);
  for (const acc of leadAccounts) {
    try {
      await runLeadCycleForAccount(env, kv, accounts, acc, { sendDueTelegram: true });
    } catch {}
  }
}
