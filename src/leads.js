// Lead & Closed-Job Offline Conversion Engine (Gebze Pilot — Site tel: + Direct Ads CALLS)
import { LEAD_RULES } from './config.js';
import {
  hasGoogleAdsCreds,
  ensureOfflineConversionAction,
  uploadOfflineConversion,
  getRecentDirectCalls,
  getBilledGclidsForDates,
  getTurkeyDateString
} from './google-ads.js';

function genLeadId(now = Date.now()) {
  const tsPart = Number(now).toString(36);
  const rnd = Math.random().toString(36).slice(2, 7);
  return `l${tsPart}${rnd}`;
}

export function formatTrTime(ms) {
  const trMs = Number(ms || Date.now()) + (3 * 60 * 60 * 1000);
  return new Date(trMs).toISOString().slice(11, 16);
}

export function prettyPageLabel(pathStr) {
  const clean = String(pathStr || '/').split('?')[0].trim();
  if (!clean || clean === '/' || clean === '/index.html') return 'Ana Sayfa';
  const seg = clean.split('/').filter(Boolean).pop() || clean;
  return seg
    .replace(/\.html?$/i, '')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());
}

export async function loadLeadsState(kv, accountId) {
  const key = `leads:${accountId}`;
  const raw = await kv.get(key, 'json');
  const now = Date.now();
  const state = (raw && typeof raw === 'object')
    ? raw
    : { items: [], callBaselineInitialized: false, callSnapshots: {}, lastWeeklyReportWeek: '' };

  state.items = Array.isArray(state.items)
    ? state.items
      .filter(it => it && it.id && (now - Number(it.ts || 0) <= LEAD_RULES.RETENTION_MS))
      .slice(0, LEAD_RULES.MAX_LEADS)
    : [];

  state.callSnapshots = (state.callSnapshots && typeof state.callSnapshots === 'object')
    ? state.callSnapshots
    : {};

  // Prune snapshot keys older than 5 days
  const cutoffDate = getTurkeyDateString(-5, now);
  for (const k of Object.keys(state.callSnapshots)) {
    const dt = k.split('|')[0] || '';
    if (dt && dt < cutoffDate) delete state.callSnapshots[k];
  }

  state.callBaselineInitialized = Boolean(state.callBaselineInitialized);
  state.lastWeeklyReportWeek = String(state.lastWeeklyReportWeek || '');
  return state;
}

// Field-level merge of two versions of the same lead (cron vs webhook vs /collect may race on KV)
function mergeLead(a, b) {
  if (!a) return b;
  if (!b) return a;
  const newer = Number(b.decidedAt || 0) > Number(a.decidedAt || 0) ? b : a;
  const older = newer === a ? b : a;
  const merged = { ...older, ...newer };
  merged.status = newer.status;
  merged.valueTry = newer.valueTry;
  merged.decidedAt = Math.max(Number(a.decidedAt || 0), Number(b.decidedAt || 0));
  merged.decidedBy = newer.decidedBy;
  merged.adsUploaded = Boolean(a.adsUploaded || b.adsUploaded);
  merged.adsUploadedAt = Math.max(Number(a.adsUploadedAt || 0), Number(b.adsUploadedAt || 0));
  merged.adsUploadPending = merged.adsUploaded ? false : Boolean(newer.adsUploadPending);
  merged.adsNeedsAuth = merged.adsUploaded ? false : Boolean(newer.adsNeedsAuth);
  merged.adsRetryCount = Math.max(Number(a.adsRetryCount || 0), Number(b.adsRetryCount || 0));
  merged.adsUploadError = merged.adsUploaded ? '' : (newer.adsUploadError || older.adsUploadError || '');
  const askNewer = Number(b.telegramAskedAt || 0) > Number(a.telegramAskedAt || 0) ? b : a;
  merged.telegramAskedAt = Math.max(Number(a.telegramAskedAt || 0), Number(b.telegramAskedAt || 0));
  merged.telegramMsgId = askNewer.telegramMsgId || 0;
  merged.keyword = a.keyword || b.keyword || '';
  merged.adGroup = a.adGroup || b.adGroup || '';
  return merged;
}

export async function saveLeadsState(kv, accountId, state) {
  const key = `leads:${accountId}`;
  // Re-read right before writing so concurrent writers never drop each other's leads
  const latest = await kv.get(key, 'json').catch(() => null);
  if (latest && Array.isArray(latest.items)) {
    const byId = new Map(state.items.map(it => [it.id, it]));
    for (const other of latest.items) {
      if (!other || !other.id) continue;
      byId.set(other.id, mergeLead(byId.get(other.id), other));
    }
    state.items = [...byId.values()]
      .sort((x, y) => Number(y.ts || 0) - Number(x.ts || 0))
      .slice(0, LEAD_RULES.MAX_LEADS);
    state.callSnapshots = state.callSnapshots || {};
    for (const [k, v] of Object.entries(latest.callSnapshots || {})) {
      state.callSnapshots[k] = Math.max(Number(state.callSnapshots[k] || 0), Number(v || 0));
    }
    state.callBaselineInitialized = Boolean(state.callBaselineInitialized || latest.callBaselineInitialized);
    if (String(latest.lastWeeklyReportWeek || '') > String(state.lastWeeklyReportWeek || '')) {
      state.lastWeeklyReportWeek = latest.lastWeeklyReportWeek;
    }
  }
  await kv.put(key, JSON.stringify(state));
}

export async function recordSiteTelLead(kv, account, { ip = '', payload = {}, meta = {}, now = Date.now() }) {
  if (!account || !account.leadTrackingEnabled) {
    return { created: false, skipped: true };
  }

  const rawGclid = String(payload.rawGclid || '').trim().slice(0, 128);
  const wbraid = String(payload.wbraid || '').trim().slice(0, 128);
  const gbraid = String(payload.gbraid || '').trim().slice(0, 128);
  // Fallback: if older guard.js sent only payload.gclid, classify safely
  let effGclid = rawGclid;
  if (!effGclid && !wbraid && !gbraid && payload.gclid) {
    effGclid = String(payload.gclid).trim().slice(0, 128);
  }
  const anyClickId = effGclid || wbraid || gbraid;

  const state = await loadLeadsState(kv, account.id);

  // Deduplicate repeated tel: taps within 30 minutes. A click id is the authority; IP is only a
  // fallback when either side has no click id (shared mobile CGNAT IPs must not merge distinct customers).
  const dup = state.items.find((it) => {
    if (it.source !== 'site_tel') return false;
    if (Math.abs(now - Number(it.ts || 0)) > LEAD_RULES.DEDUPE_WINDOW_MS) return false;
    const itClickId = it.gclid || it.wbraid || it.gbraid || '';
    if (anyClickId && itClickId) return itClickId === anyClickId;
    return Boolean(ip && it.ip && it.ip === ip);
  });

  if (dup) {
    return { created: false, lead: dup };
  }

  const landingPath = String(payload.landingPath || payload.path || '/').slice(0, 100);
  const lead = {
    id: genLeadId(now),
    source: 'site_tel',
    ts: now,
    date: getTurkeyDateString(0, now),
    hourLabel: formatTrTime(now),
    ip: String(ip || ''),
    gclid: effGclid,
    wbraid,
    gbraid,
    keyword: String(payload.term || '').trim().slice(0, 100),
    adGroup: '',
    path: landingPath,
    pageLabel: prettyPageLabel(landingPath),
    city: String(meta.city || meta.region || '').slice(0, 60),
    status: 'pending',
    valueTry: 0,
    decidedAt: 0,
    decidedBy: '',
    adsUploaded: false,
    adsUploadPending: false,
    adsUploadedAt: 0,
    adsRetryCount: 0,
    adsUploadError: '',
    telegramAskedAt: 0,
    telegramMsgId: 0
  };

  state.items.unshift(lead);
  state.items = state.items.slice(0, LEAD_RULES.MAX_LEADS);
  await saveLeadsState(kv, account.id, state);
  return { created: true, lead };
}

export async function syncDirectCallsForAccount(env, kv, account, { now = Date.now(), state: passedState = null } = {}) {
  if (!account || !account.leadTrackingEnabled || !hasGoogleAdsCreds(env)) {
    return { skipped: true, newLeads: [] };
  }

  const state = passedState || (await loadLeadsState(kv, account.id));
  const { byKeyword } = await getRecentDirectCalls(env, account.customerId, account.campaignId, now);

  if (!state.callBaselineInitialized) {
    for (const row of byKeyword) {
      state.callSnapshots[row.key] = Math.max(Number(state.callSnapshots[row.key] || 0), row.clicks);
    }
    state.callBaselineInitialized = true;
    await saveLeadsState(kv, account.id, state);
    return { initialized: true, snapshotCount: byKeyword.length, newLeads: [] };
  }

  const newLeads = [];
  let dirty = false;

  for (const row of byKeyword) {
    const prev = Number(state.callSnapshots[row.key] || 0);
    if (row.clicks > prev) {
      const delta = Math.min(10, row.clicks - prev);
      for (let i = 0; i < delta; i++) {
        const lead = {
          id: genLeadId(now + i),
          source: 'ads_call',
          ts: now,
          date: row.date,
          hourLabel: row.hour != null ? `${String(row.hour).padStart(2, '0')}:00 civarı` : formatTrTime(now),
          ip: '',
          gclid: '',
          wbraid: '',
          gbraid: '',
          keyword: row.keyword || '(Bilinmeyen Kelime)',
          adGroup: row.adGroupName || '',
          path: '',
          pageLabel: row.adGroupName || 'Direkt Reklam Araması',
          city: '',
          status: 'pending',
          valueTry: 0,
          decidedAt: 0,
          decidedBy: '',
          adsUploaded: false,
          adsUploadPending: false,
          adsUploadedAt: 0,
          adsRetryCount: 0,
          adsUploadError: '',
          telegramAskedAt: 0,
          telegramMsgId: 0
        };
        state.items.unshift(lead);
        newLeads.push(lead);
      }
      state.callSnapshots[row.key] = row.clicks;
      dirty = true;
    }
  }

  if (dirty) {
    state.items = state.items.slice(0, LEAD_RULES.MAX_LEADS);
    await saveLeadsState(kv, account.id, state);
  }

  return { initialized: false, newLeads };
}

export async function enrichSiteLeadsFromClickView(env, kv, account, state) {
  if (!account?.leadTrackingEnabled || !hasGoogleAdsCreds(env)) return 0;
  const needEnrich = state.items.filter(
    it => it.source === 'site_tel' && it.gclid && !it.keyword &&
      (Date.now() - Number(it.ts || 0) > 2 * 60 * 60 * 1000) &&
      (Date.now() - Number(it.ts || 0) < 3 * 24 * 60 * 60 * 1000)
  );
  if (!needEnrich.length) return 0;

  const dates = [...new Set(needEnrich.map(it => it.date).filter(Boolean))].slice(0, 4);
  if (!dates.length) return 0;

  const { billedMap } = await getBilledGclidsForDates(env, account.customerId, account.campaignId, dates);
  let enriched = 0;
  for (const it of needEnrich) {
    const info = billedMap.get(it.gclid);
    if (info && (info.keyword || info.adGroup)) {
      if (info.keyword) it.keyword = info.keyword;
      if (info.adGroup) it.adGroup = info.adGroup;
      enriched++;
    }
  }
  if (enriched > 0) {
    await saveLeadsState(kv, account.id, state);
  }
  return enriched;
}

export async function markLeadOutcome({ env, kv, account, leadId, status, valueTry, decidedBy = 'panel' }) {
  const state = await loadLeadsState(kv, account.id);
  const lead = state.items.find(it => it.id === leadId);
  if (!lead) return { ok: false, error: 'Arama kaydı bulunamadı.' };

  const cleanStatus = ['won', 'lost', 'skipped', 'fake', 'pending'].includes(status) ? status : 'pending';
  lead.status = cleanStatus;
  lead.decidedAt = Date.now(); // also stamped on reopen so the merge can tell which version is newest
  lead.decidedBy = decidedBy;
  const rawValue = Number(valueTry || lead.valueTry || LEAD_RULES.DEFAULT_JOB_VALUE_TRY);
  lead.valueTry = cleanStatus === 'won'
    ? Math.min(1_000_000, Math.max(0, Number.isFinite(rawValue) ? rawValue : LEAD_RULES.DEFAULT_JOB_VALUE_TRY))
    : 0;

  if (cleanStatus !== 'won') {
    lead.adsUploadPending = false;
  }

  let uploadRes = null;
  let ensuredActionId = account.offlineConversionActionId || '';

  if (cleanStatus === 'won' && !lead.adsUploaded && hasClickId(lead) && hasGoogleAdsCreds(env)) {
    try {
      if (!ensuredActionId) {
        const ensured = await ensureOfflineConversionAction(env, account.customerId);
        ensuredActionId = ensured.id || '';
      }
      if (ensuredActionId) {
        uploadRes = await attemptOfflineUpload(env, account, ensuredActionId, lead, Date.now());
      }
    } catch (e) {
      applyUploadResult(lead, { ok: false, retryable: true, error: String(e.message || e) });
    }
  }

  await saveLeadsState(kv, account.id, state);
  return { ok: true, lead, uploadRes, ensuredActionId };
}

function hasClickId(lead) {
  return Boolean(lead && (lead.gclid || lead.wbraid || lead.gbraid));
}

// One place that turns an upload result into lead state, so every path behaves identically.
function applyUploadResult(lead, res) {
  if (res.ok) {
    lead.adsUploaded = true;
    lead.adsUploadPending = false;
    lead.adsNeedsAuth = false;
    lead.adsUploadedAt = Date.now();
    lead.adsUploadError = '';
    return;
  }
  if (res.needsAuth) {
    // Not a lead problem: Google access is missing. Keep the lead, do not burn retries, flag it for later.
    lead.adsUploadPending = false;
    lead.adsNeedsAuth = true;
    lead.adsUploadError = String(res.error || 'Google Ads yetkisi bekleniyor').slice(0, 200);
    return;
  }
  lead.adsNeedsAuth = false;
  lead.adsRetryCount = Number(lead.adsRetryCount || 0) + 1;
  lead.adsUploadPending = Boolean(res.retryable && lead.adsRetryCount < LEAD_RULES.ADS_UPLOAD_MAX_RETRIES);
  lead.adsUploadError = String(res.error || 'Yükleme hatası').slice(0, 200);
}

async function attemptOfflineUpload(env, account, actionId, lead, nowMs) {
  const convTs = Math.max(Number(nowMs || Date.now()), Number(lead.ts || Date.now()) + 60_000);
  const res = await uploadOfflineConversion(env, account.customerId, actionId, {
    gclid: lead.gclid,
    wbraid: lead.wbraid,
    gbraid: lead.gbraid,
    conversionTs: convTs,
    conversionValue: lead.valueTry || LEAD_RULES.DEFAULT_JOB_VALUE_TRY,
    orderId: `gp_${account.id}_${lead.id}`
  });
  applyUploadResult(lead, res);
  return res;
}

export async function retryPendingOfflineUploads(env, kv, account, state) {
  if (!account?.leadTrackingEnabled || !hasGoogleAdsCreds(env)) return { retried: 0, uploaded: 0, needsAuth: 0, ensuredActionId: '' };

  const clickWindowMs = 85 * 24 * 60 * 60 * 1000; // Google only accepts clicks younger than 90 days
  const queue = state.items.filter(
    it =>
      it.status === 'won' &&
      !it.adsUploaded &&
      hasClickId(it) &&
      (it.adsUploadPending || it.adsNeedsAuth) &&
      Number(it.adsRetryCount || 0) < LEAD_RULES.ADS_UPLOAD_MAX_RETRIES &&
      (Date.now() - Number(it.ts || 0)) < clickWindowMs
  );

  if (!queue.length) return { retried: 0, uploaded: 0, needsAuth: 0, ensuredActionId: account.offlineConversionActionId || '' };

  let actionId = account.offlineConversionActionId || '';
  if (!actionId) {
    const ensured = await ensureOfflineConversionAction(env, account.customerId);
    actionId = ensured.id || '';
  }
  if (!actionId) return { retried: 0, uploaded: 0, needsAuth: 0, ensuredActionId: '' };

  let uploaded = 0;
  let needsAuth = 0;
  let retried = 0;
  for (const lead of queue) {
    retried++;
    try {
      const res = await attemptOfflineUpload(env, account, actionId, lead, Number(lead.decidedAt || Date.now()));
      if (res.ok) uploaded++;
      if (res.needsAuth) {
        // Same account, same missing permission: skip the rest instead of hammering the API
        needsAuth = queue.length - queue.indexOf(lead);
        break;
      }
    } catch (e) {
      applyUploadResult(lead, { ok: false, retryable: true, error: String(e.message || e) });
    }
  }

  await saveLeadsState(kv, account.id, state);
  return { retried, uploaded, needsAuth, ensuredActionId: actionId };
}

export function summarizeLeads(items = [], cost30d = 0, now = Date.now()) {
  const cutoff30 = now - (30 * 24 * 60 * 60 * 1000);
  const cutoff7 = now - (7 * 24 * 60 * 60 * 1000);

  let siteTelCount = 0;
  let adsCallCount = 0;
  let pendingCount = 0;
  let wonCount = 0;
  let lostCount = 0;
  let totalRevenueTry = 0;
  let won30d = 0;
  let revenue30dTry = 0;
  let total7d = 0;
  let won7d = 0;
  let lost7d = 0;
  let revenue7dTry = 0;
  let adsUploadedCount = 0;
  let adsPendingUploadCount = 0;
  let adsNeedsAuthCount = 0;

  const kwMap = new Map();

  for (const it of items) {
    if (!it) continue;
    if (it.source === 'ads_call') adsCallCount++;
    else siteTelCount++;

    const ts = Number(it.ts || 0);
    const in30 = ts >= cutoff30;
    const in7 = ts >= cutoff7;
    if (in7) total7d++;

    if (it.status === 'won') {
      wonCount++;
      const val = Number(it.valueTry || 0);
      totalRevenueTry += val;
      if (in30) { won30d++; revenue30dTry += val; }
      if (in7) { won7d++; revenue7dTry += val; }
      if (it.adsUploaded) adsUploadedCount++;
      else if (it.adsNeedsAuth) adsNeedsAuthCount++;
      else if (it.adsUploadPending) adsPendingUploadCount++;
    } else if (it.status === 'lost' || it.status === 'fake') {
      lostCount++;
      if (in7) lost7d++;
    } else if (it.status === 'pending') {
      pendingCount++;
    }

    const kwKey = (it.keyword || it.pageLabel || 'Genel').trim();
    const cur = kwMap.get(kwKey) || { keyword: kwKey, calls: 0, won: 0, lost: 0, revenueTry: 0 };
    cur.calls++;
    if (it.status === 'won') { cur.won++; cur.revenueTry += Number(it.valueTry || 0); }
    else if (it.status === 'lost') cur.lost++;
    kwMap.set(kwKey, cur);
  }

  const roas30d = cost30d > 0 && revenue30dTry > 0
    ? Math.round((revenue30dTry / cost30d) * 100) / 100
    : 0;

  const keywordStats = [...kwMap.values()]
    .sort((a, b) => b.revenueTry - a.revenueTry || b.won - a.won || b.calls - a.calls)
    .slice(0, 15);

  return {
    totalLeads: items.length,
    siteTelCount,
    adsCallCount,
    pendingCount,
    wonCount,
    lostCount,
    totalRevenueTry,
    won30d,
    revenue30dTry,
    roas30d,
    total7d,
    won7d,
    lost7d,
    revenue7dTry,
    adsUploadedCount,
    adsPendingUploadCount,
    adsNeedsAuthCount,
    keywordStats
  };
}
