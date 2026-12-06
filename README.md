# Getpin Ads Guard — Gerçek Zamanlı Google Ads Tıklama Koruma & Ajans Paneli

## 1) Lokalde Çalıştırma (Anında Canlı Google Ads Verileriyle)
```bash
node local-server.mjs
```
Aç: `http://127.0.0.1:8787`
- **Ajans Admin Girişi:** `admin` / `Getpin2026!`
- **Müşteri Girişleri (Salt-Okunur):** `gebze` / `gebze2026`, `tuzla` / `tuzla2026`, `marmara` / `marmara2026` *(Panelden değiştirilebilir)*

## 2) Cloudflare Workers'a Tek Seferde Yayınlama (0 TL/ay, Günde 100.000 İstek)
```bash
npm install
npx wrangler login
npx wrangler kv namespace create GUARD_KV
```
Çıkan `id` değerini `wrangler.toml` içindeki `REPLACE_WITH_KV_NAMESPACE_ID` yerine yazın, ardından gizli anahtarları yükleyin:
```bash
npx wrangler secret put GOOGLE_ADS_CLIENT_ID
npx wrangler secret put GOOGLE_ADS_CLIENT_SECRET
npx wrangler secret put GOOGLE_ADS_DEVELOPER_TOKEN
npx wrangler secret put GOOGLE_ADS_REFRESH_TOKEN
npx wrangler secret put GOOGLE_ADS_LOGIN_CUSTOMER_ID
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put SESSION_SECRET
npx wrangler deploy
```


## 3) Gebze "Kapanan İş" (Telegram + Google Ads Offline Conversion)
Yalnızca `gebze` hesabında aktiftir (`leadTrackingEnabled`). Tuzla/Marmara etkilenmez.

**Telegram (30 sn):** `@BotFather` → `/newbot` → token. Panel → *Müşteri & Kurulum* → token'ı yapıştırıp **Kaydet & Webhook Bağla**. Bota `/start` yaz → bot Chat ID'ni verir → panele yapıştır → **Test Mesajı Gönder** (başarılı olursa Chat ID kaydedilir).

**Google Ads'e "İş Aldım" aktarımı için tek seferlik yetki:** Google, yeni entegrasyonlarda eski `UploadClickConversions` yolunu kapattı; **Data Manager API** gerekir.
1. Google Cloud Console → (OAuth projesi) → **Data Manager API**'yi etkinleştir.
2. `google-ads-mcp` klasöründe `python authenticate.py` çalıştır (artık hem `adwords` hem `datamanager` kapsamını ister) → tarayıcıda MCC hesabınla onayla. Yeni refresh token `.env`'e yazılır.
3. Aynı token'ı Worker'a ver: `npx wrangler secret put GOOGLE_ADS_REFRESH_TOKEN`
4. Panel → **Ads Aktarım Yetkisini Test Et**. "TAMAM" gelince, yetki beklerken onaylanan işler (*Yetki Bekliyor* rozeti) 15 dk içinde otomatik Google Ads'e gönderilir.

Yetki verilene kadar sistem eksiksiz çalışır: aramalar, Telegram soruları, ciro/ROAS raporu. Yalnızca Google Ads'e geri besleme bekler; hiçbir kayıt kaybolmaz.

Not: Aktarım yalnızca **site üzerinden gelen** aramalarda (gclid var) yapılır. Direkt reklam aramaları (CALLS) kelime bazlı ciro raporuna işlenir; Google bunlar için tıklama kimliği vermez.
