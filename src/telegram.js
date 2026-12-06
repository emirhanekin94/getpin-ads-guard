// Telegram Bot Integration — Lead Outcome Prompts ("İş Aldım / Boş Arama") + Weekly Shield Report
import { markLeadOutcome } from './leads.js';

const TG_CONFIG_KEY = 'config:telegram';

function escHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function fmtTrDateLabel(dateStr) {
  const m = String(dateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : String(dateStr || '');
}

function genWebhookSecret() {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

export async function loadTelegramConfig(env, kv) {
  const saved = (await kv.get(TG_CONFIG_KEY, 'json')) || {};
  const botToken = String(env.TELEGRAM_BOT_TOKEN || saved.botToken || '').trim();
  const webhookSecret = String(env.TELEGRAM_WEBHOOK_SECRET || saved.webhookSecret || '').trim();
  return {
    botToken,
    webhookSecret,
    webhookUrl: String(saved.webhookUrl || ''),
    configuredFromEnv: Boolean(env.TELEGRAM_BOT_TOKEN)
  };
}

export async function saveTelegramConfig(kv, patch = {}) {
  const prev = (await kv.get(TG_CONFIG_KEY, 'json')) || {};
  const next = {
    botToken: patch.botToken !== undefined ? String(patch.botToken || '').trim() : String(prev.botToken || ''),
    webhookSecret: String(patch.webhookSecret || prev.webhookSecret || genWebhookSecret()).trim(),
    webhookUrl: patch.webhookUrl !== undefined ? String(patch.webhookUrl || '').trim() : String(prev.webhookUrl || '')
  };
  await kv.put(TG_CONFIG_KEY, JSON.stringify(next));
  return next;
}

export async function tgApi(botToken, method, payload = {}) {
  if (!botToken) throw new Error('Telegram Bot Token tanımlı değil.');
  const resp = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || data.ok === false) {
    throw new Error(`Telegram API (${method}): ${data.description || resp.status}`);
  }
  return data.result;
}

export function buildLeadPromptPayload(account, lead) {
  const srcLabel = lead.source === 'ads_call' ? '📞 Direkt Reklam Araması' : '🌐 Site Üzerinden Arama';
  const dtLabel = [fmtTrDateLabel(lead.date), lead.hourLabel].filter(Boolean).join(' • ');
  const lines = [
    `<b>${escHtml(account.name)} — Yeni Arama</b>`,
    `${srcLabel}`,
    `🗓️ <b>${escHtml(dtLabel)}</b>`
  ];
  if (lead.keyword) {
    lines.push(`🔎 Kelime: <code>${escHtml(lead.keyword)}</code>`);
  }
  if (lead.adGroup) {
    lines.push(`📂 Grup: ${escHtml(lead.adGroup)}`);
  } else if (lead.pageLabel) {
    lines.push(`📄 Sayfa: ${escHtml(lead.pageLabel)}`);
  }
  lines.push('', '<b>Bu aramadan iş bağlandı mı?</b>');

  const prefix = `ld|${account.id}|${lead.id}`;
  const rows = [
    [
      { text: '✅ İş · ₺1.500', callback_data: `${prefix}|won|1500` },
      { text: '✅ İş · ₺2.500', callback_data: `${prefix}|won|2500` }
    ],
    [
      { text: '✅ İş · ₺4.000', callback_data: `${prefix}|won|4000` },
      { text: '✅ İş · ₺6.000+', callback_data: `${prefix}|won|6000` }
    ],
    [
      { text: '❌ Boş / Fiyat Sordu', callback_data: `${prefix}|lost|0` },
      { text: '🤷 Emin Değilim / Atla', callback_data: `${prefix}|skip|0` }
    ]
  ];
  if (lead.source === 'site_tel' && lead.ip) {
    rows.push([{ text: '🚫 Hiç Aramadı (IP Banla)', callback_data: `${prefix}|fake|0` }]);
  }
  const reply_markup = { inline_keyboard: rows };

  return { text: lines.join('\n'), parse_mode: 'HTML', reply_markup };
}

export function buildLeadDecidedPayload(account, lead) {
  const srcLabel = lead.source === 'ads_call' ? '📞 Direkt Reklam Araması' : '🌐 Site Üzerinden Arama';
  const statusLine = lead.status === 'won'
    ? `✅ <b>İŞ ALINDI • ₺${Number(lead.valueTry || 0).toLocaleString('tr-TR')}</b>`
    : (lead.status === 'fake'
      ? '🚫 <b>HİÇ ARAMADI — SAHTE TIK (IP GOOGLE ADS\'TEN ENGELLENDİ)</b>'
      : (lead.status === 'skipped'
        ? '🤷 <b>ATLANDI (Google Ads\'e gönderilmedi)</b>'
        : '❌ <b>BOŞ ARAMA / FİYAT SORDU</b>'));

  let adsLine = '';
  if (lead.status === 'won') {
    if (lead.adsUploaded) {
      adsLine = '🚀 Google Ads Offline Conversion aktarıldı.';
    } else if (lead.adsNeedsAuth) {
      adsLine = '🔐 Ciro kaydedildi. Google Ads aktarımı yetki verilince otomatik yapılacak.';
    } else if (lead.adsUploadPending) {
      adsLine = '⏳ Google Ads aktarımı sıraya alındı (otomatik yüklenecek).';
    } else if (lead.source === 'ads_call') {
      adsLine = '📊 Kelime & ciro raporuna işlendi.';
    } else {
      adsLine = '📊 Ciro & ROAS raporuna işlendi.';
    }
  }

  const dtLabel = [fmtTrDateLabel(lead.date), lead.hourLabel].filter(Boolean).join(' • ');
  const lines = [
    `<b>${escHtml(account.name)}</b> — ${srcLabel}`,
    dtLabel ? `🗓️ ${escHtml(dtLabel)}` : '',
    lead.keyword ? `🔎 Kelime: <code>${escHtml(lead.keyword)}</code>` : (lead.pageLabel ? `📄 Sayfa: ${escHtml(lead.pageLabel)}` : ''),
    '',
    statusLine,
    adsLine
  ].filter(Boolean);

  const prefix = `ld|${account.id}|${lead.id}`;
  return {
    text: lines.join('\n'),
    parse_mode: 'HTML',
    reply_markup: {
      inline_keyboard: [
        [{ text: '↩️ Durumu Değiştir', callback_data: `${prefix}|reopen|0` }]
      ]
    }
  };
}

export async function sendLeadPrompt(botToken, chatId, account, lead) {
  const payload = buildLeadPromptPayload(account, lead);
  const res = await tgApi(botToken, 'sendMessage', {
    chat_id: chatId,
    ...payload
  });
  return res?.message_id || 0;
}

export async function sendWeeklyShieldReport(botToken, chatId, account, report) {
  const lines = [
    `🛡️ <b>${escHtml(account.name)} — Haftalık Getpin Kalkan & Ciro Karnesi</b>`,
    '',
    `🚫 <b>Aktif Engelli Saldırgan:</b> ${Number(report.localBlockedIps || 0)} yerel (+${Number(report.networkBlockedIps || 0)} ortak ağ)`,
    `💸 <b>Tahmini Kurtarılan Bütçe (30g):</b> ₺${Number(report.estimatedSavedTry || 0).toLocaleString('tr-TR')}`,
    `📞 <b>Son 7 Gün Takip Edilen Arama:</b> ${Number(report.total7d || 0)}`,
    `✅ <b>Kapanan İş (7g):</b> ${Number(report.won7d || 0)} | ❌ Boş: ${Number(report.lost7d || 0)}`,
    `💰 <b>Haftalık Onaylı Ciro:</b> ₺${Number(report.revenue7dTry || 0).toLocaleString('tr-TR')}`,
    `📈 <b>30 Günlük Ciro / Harcama:</b> ₺${Number(report.revenue30dTry || 0).toLocaleString('tr-TR')} / ₺${Number(report.cost30d || 0).toLocaleString('tr-TR')}` + (report.roas30d > 0 ? ` (<b>${report.roas30d}x ROAS</b>)` : ''),
    '',
    '<i>Getpin Dijital — 7/24 Otomatik Reklam Koruma</i>'
  ];

  return await tgApi(botToken, 'sendMessage', {
    chat_id: chatId,
    text: lines.join('\n'),
    parse_mode: 'HTML'
  });
}

export async function sendTestTelegramMessage(botToken, chatId, accountName = 'Gebze Çekici') {
  return await tgApi(botToken, 'sendMessage', {
    chat_id: chatId,
    text: `✅ <b>Getpin Ads Guard Bağlantısı Hazır!</b>\n\n<b>${escHtml(accountName)}</b> için arama bildirimleri ("İş Aldım / Boş Arama") ve haftalık kalkan karnesi bu sohbete gönderilecek.`,
    parse_mode: 'HTML'
  });
}

export async function registerTelegramWebhook(botToken, workerOrigin, webhookSecret) {
  const url = `${String(workerOrigin).replace(/\/+$/, '')}/api/telegram/webhook`;
  await tgApi(botToken, 'setWebhook', {
    url,
    secret_token: webhookSecret,
    allowed_updates: ['message', 'callback_query']
  });
  return { url };
}

export async function handleTelegramUpdate({ env, kv, accounts, update, saveAccountsFn, banFakeLeadIpFn }) {
  const tgCfg = await loadTelegramConfig(env, kv);
  if (!tgCfg.botToken) return { ok: false, error: 'Bot token missing' };

  // 1) /start command -> immediately reply with Chat ID so setup takes 5 seconds!
  if (update?.message?.text) {
    const txt = String(update.message.text).trim();
    const chatId = update.message.chat?.id;
    if (chatId && /^\/(start|id)/i.test(txt)) {
      await tgApi(tgCfg.botToken, 'sendMessage', {
        chat_id: chatId,
        text: `👋 <b>Getpin Ads Guard Botu Aktif!</b>\n\nSohbet kimliğiniz (Chat ID):\n<code>${escHtml(String(chatId))}</code>\n\nBu numarayı Getpin Ads Guard panelindeki <b>Telegram Chat ID</b> alanına yapıştırıp kaydedin.`,
        parse_mode: 'HTML'
      });
      return { ok: true, handled: 'start_cmd', chatId };
    }
    return { ok: true, handled: 'ignored_message' };
  }

  // 2) Inline button callback: ld|<accountId>|<leadId>|<action>|<val>
  const cb = update?.callback_query;
  if (!cb || !cb.data) return { ok: true, handled: 'noop' };

  const parts = String(cb.data).split('|');
  if (parts[0] !== 'ld' || parts.length < 4) {
    await tgApi(tgCfg.botToken, 'answerCallbackQuery', { callback_query_id: cb.id, text: 'Geçersiz işlem.' }).catch(() => {});
    return { ok: true, handled: 'invalid_cb' };
  }

  const [, accId, leadId, action, rawVal] = parts;
  const account = accounts.find(a => a.id === accId);
  if (!account || !account.leadTrackingEnabled) {
    await tgApi(tgCfg.botToken, 'answerCallbackQuery', { callback_query_id: cb.id, text: 'Bu hesapta arama takibi kapalı.' }).catch(() => {});
    return { ok: true, handled: 'disabled_acc' };
  }

  // Security: if account has a configured telegramChatId, only accept callbacks from that chat
  const cbChatId = String(cb.message?.chat?.id || '');
  if (account.telegramChatId && cbChatId && String(account.telegramChatId).trim() !== cbChatId) {
    await tgApi(tgCfg.botToken, 'answerCallbackQuery', { callback_query_id: cb.id, text: 'Yetkisiz sohbet.' }).catch(() => {});
    return { ok: false, error: 'Chat mismatch' };
  }

  const msgId = cb.message?.message_id;

  if (action === 'reopen') {
    const res = await markLeadOutcome({ env, kv, account, leadId, status: 'pending', valueTry: 0, decidedBy: 'telegram' });
    if (res.ok && cbChatId && msgId) {
      const promptPayload = buildLeadPromptPayload(account, res.lead);
      await tgApi(tgCfg.botToken, 'editMessageText', {
        chat_id: cbChatId,
        message_id: msgId,
        ...promptPayload
      }).catch(() => {});
    }
    await tgApi(tgCfg.botToken, 'answerCallbackQuery', { callback_query_id: cb.id, text: 'Seçenekler geri açıldı.' }).catch(() => {});
    return { ok: true, handled: 'reopen' };
  }

  const valueTry = Number(rawVal || 0);
  const nextStatus = action === 'won'
    ? 'won'
    : (action === 'fake' ? 'fake' : (action === 'skip' ? 'skipped' : 'lost'));
  const res = await markLeadOutcome({
    env,
    kv,
    account,
    leadId,
    status: nextStatus,
    valueTry,
    decidedBy: 'telegram'
  });

  if (res.ok && nextStatus === 'fake' && res.lead?.ip && typeof banFakeLeadIpFn === 'function') {
    try {
      await banFakeLeadIpFn({ env, kv, accounts, account, ip: res.lead.ip });
    } catch {}
  }

  if (res.ensuredActionId && !account.offlineConversionActionId && typeof saveAccountsFn === 'function') {
    account.offlineConversionActionId = res.ensuredActionId;
    await saveAccountsFn(kv, accounts);
  }

  if (res.ok && cbChatId && msgId) {
    const decidedPayload = buildLeadDecidedPayload(account, res.lead);
    await tgApi(tgCfg.botToken, 'editMessageText', {
      chat_id: cbChatId,
      message_id: msgId,
      ...decidedPayload
    }).catch(() => {});
  }

  const toast = !res.ok
    ? 'Kayıt bulunamadı.'
    : (action === 'won'
      ? `✅ ₺${valueTry.toLocaleString('tr-TR')} iş olarak kaydedildi!`
      : (action === 'fake'
        ? '🚫 Sahte tık! IP tüm Google Ads hesaplarından engellendi.'
        : (action === 'skip' ? '🤷 Atlandı, Google Ads\'e gönderilmedi.' : '❌ Boş arama olarak işaretlendi.')));
  await tgApi(tgCfg.botToken, 'answerCallbackQuery', { callback_query_id: cb.id, text: toast }).catch(() => {});
  return { ok: true, handled: action, lead: res.lead };
}
