// Pure Fetch Google Ads REST API v26 Client (Cloudflare Workers + Node 22 compatible)
import { RISK_RULES, LEAD_RULES } from './config.js';

const API_VERSION = 'v26';
let memToken = { value: '', expiresAt: 0 };

export function normalizeIp(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return '';
  if (s.endsWith('/32')) return s.slice(0, -3);
  if (s.endsWith('/128')) return s.slice(0, -4);
  if (s.includes(':') && s.endsWith('/64')) return ipv6To64(s) || s;
  return s;
}

export function ipv6To64(raw) {
  const clean = String(raw || '').trim().toLowerCase().split('/')[0];
  if (!clean.includes(':')) return null;
  const parts = clean.split('::');
  if (parts.length > 2) return null;
  const left = parts[0] ? parts[0].split(':') : [];
  const right = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
  if (parts.length === 1 && left.length !== 8) return null;
  const missing = 8 - (left.length + right.length);
  if (missing < 0) return null;
  const full = [...left, ...Array(parts.length === 2 ? missing : 0).fill('0'), ...right];
  if (full.length !== 8) return null;
  const normGroups = [];
  for (let i = 0; i < 4; i++) {
    const g = full[i];
    if (!/^[0-9a-f]{1,4}$/i.test(g)) return null;
    normGroups.push(g.replace(/^0+/, '') || '0');
  }
  return `${normGroups.join(':')}::/64`;
}

export function isIpIn64(ip, cidr64) {
  const sub = ipv6To64(ip);
  const target = ipv6To64(cidr64);
  return Boolean(sub && target && sub === target);
}

export function toBlockFormatIp(raw) {
  const norm = normalizeIp(raw);
  if (!norm) return '';
  if (norm.includes(':')) {
    if (norm.endsWith('/64') || norm.endsWith('/48')) {
      return norm.endsWith('/64') ? (ipv6To64(norm) || norm) : norm;
    }
    return ipv6To64(norm) || norm;
  }
  return norm;
}

export function ipv4To24(ip) {
  const norm = normalizeIp(ip);
  if (norm.includes('/') || norm.includes(':')) return null;
  const parts = norm.split('.');
  if (parts.length !== 4 || parts.some(p => !/^\d+$/.test(p) || Number(p) > 255)) return null;
  return `${parts[0]}.${parts[1]}.${parts[2]}.0/24`;
}

export function isIpIn24(ip, cidr24) {
  const sub = ipv4To24(ip);
  return Boolean(sub && sub === cidr24);
}

export function getIpPoolPriority(rec, ipStr) {
  const ip = String(ipStr || '');
  // Pool 3 (Protected Vault - evict LAST): Tier 3, Fixed Wi-Fi, VPN/DC, Foreign, /24 or /48 blocks (or unknown /64 with no mobile record)
  if (
    (rec && Number(rec.tier || 0) >= 3) ||
    (rec && (rec.netType === 'FIXED_WIFI' || rec.netType === 'VPN_DC' || rec.netType === 'FOREIGN')) ||
    ip.endsWith('/24') ||
    ip.endsWith('/48') ||
    (ip.endsWith('/64') && (!rec || rec.netType !== 'MOBILE'))
  ) {
    return 3;
  }
  // Pool 1 (Evict FIRST): Tier 1 temporary mobile IP blocks (IPv4 or IPv6 /64 mobile)
  if (rec && Number(rec.tier || 0) === 1) {
    return 1;
  }
  // Pool 2 (Evict SECOND): Tier 2 mobile IPs & general mobile entries
  return 2;
}

export function hasGoogleAdsCreds(env) {
  return Boolean(
    env.GOOGLE_ADS_CLIENT_ID &&
    env.GOOGLE_ADS_CLIENT_SECRET &&
    env.GOOGLE_ADS_REFRESH_TOKEN &&
    env.GOOGLE_ADS_DEVELOPER_TOKEN
  );
}

export async function getAccessToken(env) {
  const now = Date.now();
  if (memToken.value && now < memToken.expiresAt - 60_000) {
    return memToken.value;
  }

  if (env.GUARD_KV) {
    try {
      const cached = await env.GUARD_KV.get('oauth:access_token', 'json');
      if (cached && cached.value && now < cached.expiresAt - 60_000) {
        memToken = cached;
        return cached.value;
      }
    } catch { }
  }

  const body = new URLSearchParams({
    client_id: env.GOOGLE_ADS_CLIENT_ID,
    client_secret: env.GOOGLE_ADS_CLIENT_SECRET,
    refresh_token: env.GOOGLE_ADS_REFRESH_TOKEN,
    grant_type: 'refresh_token'
  });

  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  });

  const json = await resp.json();
  if (!resp.ok || !json.access_token) {
    throw new Error(`OAuth token error: ${json.error_description || json.error || resp.status}`);
  }

  memToken = {
    value: json.access_token,
    expiresAt: now + (Number(json.expires_in || 3600) * 1000)
  };

  if (env.GUARD_KV) {
    try {
      await env.GUARD_KV.put('oauth:access_token', JSON.stringify(memToken), {
        expirationTtl: Math.max(300, Number(json.expires_in || 3600) - 120)
      });
    } catch { }
  }

  return memToken.value;
}

function adsHeaders(env, accessToken) {
  const headers = {
    'authorization': `Bearer ${accessToken}`,
    'developer-token': String(env.GOOGLE_ADS_DEVELOPER_TOKEN).trim(),
    'content-type': 'application/json'
  };
  const loginId = String(env.GOOGLE_ADS_LOGIN_CUSTOMER_ID || '').replace(/-/g, '').trim();
  if (loginId) headers['login-customer-id'] = loginId;
  return headers;
}

export async function gaqlSearch(env, customerId, query) {
  const cid = String(customerId).replace(/-/g, '').trim();
  const token = await getAccessToken(env);
  const url = `https://googleads.googleapis.com/${API_VERSION}/customers/${cid}/googleAds:search`;

  const results = [];
  let pageToken = '';
  for (let page = 0; page < 10; page++) {
    const payload = pageToken ? { query, pageToken } : { query };
    const resp = await fetch(url, {
      method: 'POST',
      headers: adsHeaders(env, token),
      body: JSON.stringify(payload)
    });
    const data = await resp.json();
    if (!resp.ok) {
      const msg = data?.error?.message || JSON.stringify(data).slice(0, 300);
      throw new Error(`Google Ads GAQL error (${resp.status}): ${msg}`);
    }
    if (Array.isArray(data.results)) results.push(...data.results);
    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }
  return results;
}

export async function mutateCampaignCriteria(env, customerId, operations) {
  if (!operations.length) return { results: [] };
  const cid = String(customerId).replace(/-/g, '').trim();
  const token = await getAccessToken(env);
  const url = `https://googleads.googleapis.com/${API_VERSION}/customers/${cid}/campaignCriteria:mutate`;

  const resp = await fetch(url, {
    method: 'POST',
    headers: adsHeaders(env, token),
    body: JSON.stringify({ operations })
  });
  const data = await resp.json();
  if (!resp.ok) {
    const msg = data?.error?.message || JSON.stringify(data).slice(0, 300);
    throw new Error(`Google Ads Mutate error (${resp.status}): ${msg}`);
  }
  return data;
}

export async function listBlockedIps(env, customerId, campaignId) {
  const rows = await gaqlSearch(env, customerId, `
    SELECT
      campaign_criterion.resource_name,
      campaign_criterion.criterion_id,
      campaign_criterion.ip_block.ip_address
    FROM campaign_criterion
    WHERE campaign.id = ${String(campaignId).trim()}
      AND campaign_criterion.type = 'IP_BLOCK'
      AND campaign_criterion.status != 'REMOVED'
  `);

  return rows.map((r) => {
    const cc = r.campaignCriterion || {};
    const rawIp = cc.ipBlock?.ipAddress || '';
    return {
      resourceName: cc.resourceName || '',
      criterionId: Number(cc.criterionId || 0),
      rawIp,
      ip: normalizeIp(rawIp)
    };
  }).sort((a, b) => b.criterionId - a.criterionId);
}

export async function blockIpsWithFifo(env, customerId, campaignId, entriesToBlock, ipStateMap = {}) {
  const cid = String(customerId).replace(/-/g, '').trim();
  const campId = String(campaignId).trim();
  const campRes = `customers/${cid}/campaigns/${campId}`;

  const existing = await listBlockedIps(env, cid, campId);
  const existingSet = new Set(existing.map(x => x.ip));
  const existing24s = existing.filter(x => x.ip.endsWith('/24')).map(x => x.ip);
  const existing64s = existing.filter(x => x.ip.endsWith('/64')).map(x => x.ip);

  const uniqueNew = [];
  const seen = new Set();
  for (const raw of entriesToBlock) {
    const norm = toBlockFormatIp(raw);
    if (!norm || seen.has(norm) || existingSet.has(norm)) continue;
    if (!norm.includes('/') && !norm.includes(':') && existing24s.some(sub => isIpIn24(norm, sub))) continue;
    if (norm.includes(':') && existing64s.some(sub => isIpIn64(norm, sub))) continue;
    seen.add(norm);
    uniqueNew.push(norm);
  }

  if (!uniqueNew.length) {
    return { added: [], removed: 0, totalActive: existing.length };
  }

  const capped = uniqueNew.slice(0, RISK_RULES.MAX_IP_BLOCKS);
  const new24s = capped.filter(x => x.endsWith('/24'));
  const new64s = capped.filter(x => x.endsWith('/64'));

  // Remove redundant /32 entries covered by any newly added /24 and redundant /128 entries covered by /64
  const redundant = existing.filter((rec) => {
    if (!rec.ip.includes('/') && !rec.ip.includes(':') && new24s.some(sub => isIpIn24(rec.ip, sub))) return true;
    if (rec.ip.includes(':') && !rec.ip.endsWith('/64') && new64s.some(sub => isIpIn64(rec.ip, sub))) return true;
    return false;
  });
  const redundantRes = new Set(redundant.map(r => r.resourceName));

  // 3-Pool Smart FIFO rotation if exceeding 500:
  // Pool 1 (Tier 1 Mobile) evicted first -> Pool 2 (Tier 2 Mobile) second -> Pool 3 (Tier 3 / Fixed Wi-Fi / VPN / /24 / /64) protected!
  const remaining = existing.filter(rec => !redundantRes.has(rec.resourceName));
  const overflow = (remaining.length + capped.length) - RISK_RULES.MAX_IP_BLOCKS;
  const fifoRemove = overflow > 0
    ? [...remaining]
      .sort((a, b) => {
        const pA = getIpPoolPriority(ipStateMap[a.ip], a.ip);
        const pB = getIpPoolPriority(ipStateMap[b.ip], b.ip);
        if (pA !== pB) return pA - pB;
        return a.criterionId - b.criterionId;
      })
      .slice(0, overflow)
    : [];

  const toRemove = [...redundant, ...fifoRemove];
  if (toRemove.length) {
    await mutateCampaignCriteria(
      env,
      cid,
      toRemove.map(rec => ({ remove: rec.resourceName }))
    );
  }

  await mutateCampaignCriteria(
    env,
    cid,
    capped.map(ip => ({
      create: {
        campaign: campRes,
        negative: true,
        ipBlock: { ipAddress: ip }
      }
    }))
  );

  return {
    added: capped,
    removed: toRemove.length,
    totalActive: remaining.length - fifoRemove.length + capped.length
  };
}

export async function unblockIp(env, customerId, campaignId, targetIp) {
  const norm = normalizeIp(targetIp);
  const existing = await listBlockedIps(env, customerId, campaignId);
  const match = existing.find(x => x.ip === norm || x.rawIp === targetIp || x.resourceName === targetIp);
  if (!match) return { removed: false, message: 'IP engelli listede bulunamadi.' };

  await mutateCampaignCriteria(env, customerId, [{ remove: match.resourceName }]);
  return { removed: true, ip: match.ip, resourceName: match.resourceName };
}

export async function getGuardAudienceSizes(env, customerId) {
  const rows = await gaqlSearch(env, customerId, `
    SELECT
      user_list.id,
      user_list.name,
      user_list.membership_life_span,
      user_list.size_for_search,
      user_list.size_for_display
    FROM user_list
    WHERE user_list.name LIKE 'Ads Guard%'
      AND user_list.membership_status = 'OPEN'
  `);

  const target = 100;
  let tier2 = { id: '', name: 'Katman 2 (30g)', size: 0, displaySize: 0, target, remaining: target, active: false };
  let tier3 = { id: '', name: 'Katman 3 (540g)', size: 0, displaySize: 0, target, remaining: target, active: false };

  for (const r of rows) {
    const ul = r.userList || {};
    const days = Number(ul.membershipLifeSpan || 0);
    const size = Number(ul.sizeForSearch || 0);
    const displaySize = Number(ul.sizeForDisplay || 0);
    const name = String(ul.name || '');
    const obj = {
      id: String(ul.id || ''),
      name,
      size,
      displaySize,
      target,
      remaining: Math.max(0, target - size),
      active: size >= target
    };
    if (days >= 180 || name.includes('Katman 3') || name.includes('540')) {
      tier3 = obj;
    } else if (days > 0 || name.includes('Katman 2') || name.includes('30')) {
      tier2 = obj;
    }
  }
  return { tier2, tier3 };
}

export async function getCampaignStats(env, customerId, campaignId, during = 'LAST_30_DAYS') {
  const campId = String(campaignId).trim();
  const rows = await gaqlSearch(env, customerId, `
    SELECT
      campaign.id,
      campaign.name,
      campaign.status,
      metrics.impressions,
      metrics.clicks,
      metrics.invalid_clicks,
      metrics.invalid_click_rate,
      metrics.average_cpc,
      metrics.cost_micros,
      metrics.conversions
    FROM campaign
    WHERE campaign.id = ${campId}
      AND segments.date DURING ${during}
  `);

  if (!rows.length) {
    return {
      campaignName: '',
      impressions: 0,
      clicks: 0,
      invalidClicks: 0,
      invalidClickRate: 0,
      avgCpc: 0,
      cost: 0,
      conversions: 0,
      googleSavedTry: 0
    };
  }

  const r = rows[0];
  const m = r.metrics || {};
  const avgCpc = Number(m.averageCpc || 0) / 1e6;
  const invalidClicks = Number(m.invalidClicks || 0);
  const cost = Number(m.costMicros || 0) / 1e6;

  return {
    campaignName: r.campaign?.name || '',
    impressions: Number(m.impressions || 0),
    clicks: Number(m.clicks || 0),
    invalidClicks,
    invalidClickRate: Number(m.invalidClickRate || 0),
    avgCpc: Math.round(avgCpc * 100) / 100,
    cost: Math.round(cost * 100) / 100,
    conversions: Number(m.conversions || 0),
    googleSavedTry: Math.round(invalidClicks * (avgCpc || 65))
  };
}

export async function getBilledGclidsForDates(env, customerId, campaignId, dateStrings) {
  const billedMap = new Map(); // gclid -> { date, keyword, matchType, adGroup }
  const uniqueDates = [...new Set(dateStrings)].slice(0, 14);
  const campFilter = campaignId ? `AND campaign.id = ${String(campaignId).trim()}` : '';
  let checkedCount = 0;

  for (const dt of uniqueDates) {
    try {
      const rows = await gaqlSearch(env, customerId, `
        SELECT
          campaign.id,
          click_view.gclid,
          click_view.keyword_info.text,
          click_view.keyword_info.match_type,
          ad_group.name
        FROM click_view
        WHERE segments.date = '${dt}'
          ${campFilter}
      `);
      checkedCount++;
      for (const r of rows) {
        const gclid = r.clickView?.gclid;
        if (gclid) {
          billedMap.set(gclid, {
            date: dt,
            keyword: r.clickView?.keywordInfo?.text || '',
            matchType: r.clickView?.keywordInfo?.matchType || '',
            adGroup: r.adGroup?.name || ''
          });
        }
      }
    } catch {
      // Ignore single-day click_view lookup errors (e.g. >90 days old)
    }
  }
  return { billedMap, verifiedWithAds: checkedCount > 0 };
}

export function formatGoogleAdsDateTimeTR(ms) {
  const trMs = Number(ms || Date.now()) + (3 * 60 * 60 * 1000);
  const iso = new Date(trMs).toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 19)}+03:00`;
}

export function getTurkeyDateString(offsetDays = 0, nowMs = Date.now()) {
  const trMs = Number(nowMs) + (3 * 60 * 60 * 1000) + (offsetDays * 24 * 60 * 60 * 1000);
  return new Date(trMs).toISOString().slice(0, 10);
}

export async function ensureOfflineConversionAction(env, customerId, actionName = LEAD_RULES.OFFLINE_CONV_NAME) {
  const cid = String(customerId).replace(/-/g, '').trim();
  const safeName = String(actionName || LEAD_RULES.OFFLINE_CONV_NAME).replace(/'/g, "\\'");
  const existing = await gaqlSearch(env, cid, `
    SELECT
      conversion_action.id,
      conversion_action.resource_name,
      conversion_action.name,
      conversion_action.primary_for_goal,
      conversion_action.status
    FROM conversion_action
    WHERE conversion_action.name = '${safeName}'
      AND conversion_action.status != 'REMOVED'
  `);

  if (existing.length) {
    const ca = existing[0].conversionAction || {};
    return {
      id: String(ca.id || ''),
      resourceName: ca.resourceName || `customers/${cid}/conversionActions/${ca.id}`,
      name: ca.name || actionName,
      primaryForGoal: Boolean(ca.primaryForGoal),
      created: false
    };
  }

  const token = await getAccessToken(env);
  const url = `https://googleads.googleapis.com/${API_VERSION}/customers/${cid}/conversionActions:mutate`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: adsHeaders(env, token),
    body: JSON.stringify({
      operations: [{
        create: {
          name: actionName,
          type: 'UPLOAD_CLICKS',
          category: 'CONVERTED_LEAD',
          status: 'ENABLED',
          primaryForGoal: false,
          countingType: 'ONE_PER_CLICK',
          clickThroughLookbackWindowDays: 90,
          valueSettings: {
            defaultValue: LEAD_RULES.DEFAULT_JOB_VALUE_TRY,
            defaultCurrencyCode: 'TRY',
            alwaysUseDefaultValue: false
          }
        }
      }]
    })
  });
  const data = await resp.json();
  if (!resp.ok) {
    const msg = data?.error?.message || JSON.stringify(data).slice(0, 300);
    throw new Error(`ConversionAction create error (${resp.status}): ${msg}`);
  }
  const resName = data?.results?.[0]?.resourceName || '';
  const id = resName.split('/').pop() || '';
  return {
    id,
    resourceName: resName,
    name: actionName,
    primaryForGoal: false,
    created: true
  };
}

export async function uploadClickConversion(
  env,
  customerId,
  conversionActionId,
  { gclid = '', wbraid = '', gbraid = '', conversionTs = Date.now(), conversionValue = LEAD_RULES.DEFAULT_JOB_VALUE_TRY, orderId = '' }
) {
  const cid = String(customerId).replace(/-/g, '').trim();
  const actId = String(conversionActionId || '').trim();
  if (!actId) return { ok: false, retryable: false, error: 'Offline dönüşüm aksiyonu tanımlı değil.' };
  if (!gclid && !wbraid && !gbraid) return { ok: false, retryable: false, error: 'GCLID/WBRAID/GBRAID bulunamadı.' };

  const conv = {
    conversionAction: `customers/${cid}/conversionActions/${actId}`,
    conversionDateTime: formatGoogleAdsDateTimeTR(conversionTs),
    conversionValue: Number(conversionValue || LEAD_RULES.DEFAULT_JOB_VALUE_TRY),
    currencyCode: 'TRY',
    consent: {
      adUserData: 'GRANTED',
      adPersonalization: 'GRANTED'
    }
  };
  if (gclid) conv.gclid = String(gclid).trim();
  else if (wbraid) conv.wbraid = String(wbraid).trim();
  else if (gbraid) conv.gbraid = String(gbraid).trim();
  if (orderId) conv.orderId = String(orderId).slice(0, 64);

  const token = await getAccessToken(env);
  const url = `https://googleads.googleapis.com/${API_VERSION}/customers/${cid}:uploadClickConversions`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: adsHeaders(env, token),
    body: JSON.stringify({
      conversions: [conv],
      partialFailure: true
    })
  });
  const data = await resp.json();
  if (!resp.ok) {
    const msg = data?.error?.message || JSON.stringify(data).slice(0, 300);
    const retryable = resp.status >= 500 || resp.status === 429 || /TOO_RECENT|INTERNAL|CONCURRENT|UNAVAILABLE/i.test(msg);
    return { ok: false, retryable, error: `HTTP ${resp.status}: ${msg}` };
  }
  if (data.partialFailureError) {
    const detail = JSON.stringify(data.partialFailureError);
    const msg = data.partialFailureError.message || detail.slice(0, 300);
    // Same order id uploaded twice -> already in Google Ads, treat as success
    if (/DUPLICATE_ORDER_ID|ALREADY_EXISTS/i.test(detail)) {
      return { ok: true, retryable: false, duplicate: true, result: {} };
    }
    // Google exposes the machine-readable enum only inside details, the message is prose
    const retryable = /TOO_RECENT_CLICK|CLICK_NOT_FOUND|TOO_RECENT_CONVERSION_ACTION|CONCURRENT|INTERNAL_ERROR|UNAVAILABLE|TRANSIENT/i.test(detail + ' ' + msg);
    const code = (detail.match(/"(?:conversionUploadError|[a-zA-Z]+Error)":\s*"([A-Z_]+)"/) || [])[1] || '';
    return { ok: false, retryable, error: (code ? `${code}: ` : '') + msg };
  }
  return { ok: true, retryable: false, result: data?.results?.[0] || {} };
}

// Google closed UploadClickConversions to new integrations; the Data Manager API is the supported path.
// It needs the extra OAuth scope https://www.googleapis.com/auth/datamanager on the refresh token.
export async function ingestOfflineConversionDataManager(
  env,
  customerId,
  conversionActionId,
  { gclid = '', wbraid = '', gbraid = '', conversionTs = Date.now(), conversionValue = LEAD_RULES.DEFAULT_JOB_VALUE_TRY, orderId = '', validateOnly = false }
) {
  const cid = String(customerId).replace(/-/g, '').trim();
  const actId = String(conversionActionId || '').trim();
  if (!actId) return { ok: false, retryable: false, error: 'Offline dönüşüm aksiyonu tanımlı değil.' };
  if (!gclid && !wbraid && !gbraid) return { ok: false, retryable: false, error: 'GCLID/WBRAID/GBRAID bulunamadı.' };

  const adIdentifiers = {};
  if (gclid) adIdentifiers.gclid = String(gclid).trim();
  else if (wbraid) adIdentifiers.wbraid = String(wbraid).trim();
  else adIdentifiers.gbraid = String(gbraid).trim();

  const destination = {
    operatingAccount: { accountType: 'GOOGLE_ADS', accountId: cid },
    productDestinationId: actId
  };
  const loginId = String(env.GOOGLE_ADS_LOGIN_CUSTOMER_ID || '').replace(/-/g, '').trim();
  if (loginId) destination.loginAccount = { accountType: 'GOOGLE_ADS', accountId: loginId };

  const event = {
    eventTimestamp: new Date(Number(conversionTs) || Date.now()).toISOString().replace(/\.\d+Z$/, 'Z'),
    eventSource: 'WEB',
    conversionValue: Number(conversionValue || LEAD_RULES.DEFAULT_JOB_VALUE_TRY),
    currency: 'TRY',
    adIdentifiers
  };
  if (orderId) event.transactionId = String(orderId).slice(0, 128);

  const token = await getAccessToken(env);
  const resp = await fetch('https://datamanager.googleapis.com/v1/events:ingest', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ destinations: [destination], events: [event], validateOnly: Boolean(validateOnly) })
  });
  const data = await resp.json().catch(() => ({}));
  if (resp.ok) return { ok: true, retryable: false, via: 'data_manager', requestId: data.requestId || '' };

  const detail = JSON.stringify(data);
  const msg = data?.error?.message || detail.slice(0, 300);
  const needsAuth = resp.status === 403 || resp.status === 401 ||
    /ACCESS_TOKEN_SCOPE_INSUFFICIENT|SERVICE_DISABLED|PERMISSION_DENIED|API_KEY_SERVICE_BLOCKED/i.test(detail);
  if (needsAuth) {
    return { ok: false, retryable: false, needsAuth: true, error: `Data Manager yetkisi yok: ${msg}`.slice(0, 220) };
  }
  const retryable = resp.status >= 500 || resp.status === 429 || /TOO_RECENT|UNAVAILABLE|INTERNAL|DEADLINE/i.test(detail);
  return { ok: false, retryable, error: `HTTP ${resp.status}: ${msg}`.slice(0, 220) };
}

// Single entry point used by the lead engine: Data Manager first, legacy path only if the account still allows it.
export async function uploadOfflineConversion(env, customerId, conversionActionId, params) {
  const dm = await ingestOfflineConversionDataManager(env, customerId, conversionActionId, params);
  if (dm.ok || !dm.needsAuth) return dm;

  const legacy = await uploadClickConversion(env, customerId, conversionActionId, params);
  if (legacy.ok) return legacy;
  if (/NOT_ALLOWLISTED|Data Manager API/i.test(legacy.error || '')) {
    return {
      ok: false,
      retryable: false,
      needsAuth: true,
      error: 'Google bu hesapta eski yükleme yolunu kapatmış; Data Manager yetkisi (datamanager scope) gerekli.'
    };
  }
  return legacy;
}

export async function getRecentDirectCalls(env, customerId, campaignId, nowMs = Date.now()) {
  const cid = String(customerId).replace(/-/g, '').trim();
  const campId = String(campaignId).trim();
  const today = getTurkeyDateString(0, nowMs);
  const yesterday = getTurkeyDateString(-1, nowMs);

  const [kwRows, hrRows] = await Promise.all([
    gaqlSearch(env, cid, `
      SELECT
        segments.date,
        ad_group.id,
        ad_group.name,
        ad_group_criterion.criterion_id,
        ad_group_criterion.keyword.text,
        segments.click_type,
        metrics.clicks
      FROM keyword_view
      WHERE campaign.id = ${campId}
        AND segments.date BETWEEN '${yesterday}' AND '${today}'
        AND segments.click_type = 'CALLS'
        AND metrics.clicks > 0
    `),
    gaqlSearch(env, cid, `
      SELECT
        segments.date,
        segments.hour,
        ad_group.id,
        ad_group.name,
        segments.click_type,
        metrics.clicks
      FROM ad_group
      WHERE campaign.id = ${campId}
        AND segments.date BETWEEN '${yesterday}' AND '${today}'
        AND segments.click_type = 'CALLS'
        AND metrics.clicks > 0
    `)
  ]);

  const latestHourByAgDate = new Map();
  const byHour = [];
  for (const r of hrRows) {
    const date = r.segments?.date || today;
    const hour = Number(r.segments?.hour ?? 0);
    const agId = String(r.adGroup?.id || '');
    const agName = r.adGroup?.name || '';
    const clicks = Number(r.metrics?.clicks || 0);
    byHour.push({ date, hour, adGroupId: agId, adGroupName: agName, clicks });
    const k = `${date}|${agId}`;
    const prev = latestHourByAgDate.get(k);
    if (prev == null || hour > prev) latestHourByAgDate.set(k, hour);
  }

  const byKeyword = kwRows.map((r) => {
    const date = r.segments?.date || today;
    const agId = String(r.adGroup?.id || '');
    const agName = r.adGroup?.name || '';
    const keyword = r.adGroupCriterion?.keyword?.text || '';
    const critId = String(r.adGroupCriterion?.criterionId || '');
    const clicks = Number(r.metrics?.clicks || 0);
    const hour = latestHourByAgDate.get(`${date}|${agId}`);
    return {
      // criterion id keeps broad/phrase/exact variants of the same keyword text apart
      key: `${date}|${agId}|${critId || keyword.toLowerCase()}`,
      date,
      hour: hour != null ? hour : null,
      adGroupId: agId,
      adGroupName: agName,
      keyword,
      clicks
    };
  });

  return { today, yesterday, byKeyword, byHour };
}
