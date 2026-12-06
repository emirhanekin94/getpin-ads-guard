// Default managed Google Ads accounts & fraud detection configuration

export const DEFAULT_ACCOUNTS = [
  {
    id: 'gebze',
    name: 'Gebze Çekici',
    domain: 'gebzecekici.tr',
    customerId: '8754671480',
    campaignId: '24538258041',
    awTagId: 'AW-18592243052',
    safeRegions: ['Kocaeli', 'Istanbul', 'İstanbul', 'Sakarya', 'Yalova'],
    legacyFraudLogUrl: 'https://gebzecekici.tr/.netlify/functions/fraud-log?token=gck_9f8e7d6c5b4a3210_gebze2026',
    clientUsername: 'gebze',
    clientPasswordHash: '', // initialized on first boot to default 'gebze2026' (changeable in Admin panel)
    defaultClientPassword: 'gebze2026',
    enabled: true,
    crossAccountBlock: true,
    leadTrackingEnabled: true,
    telegramChatId: '',
    offlineConversionActionId: ''
  },
  {
    id: 'tuzla',
    name: 'Tuzla Yol Yardım',
    domain: 'tuzlayolyardim.com',
    customerId: '2098446709',
    campaignId: '23138780865',
    awTagId: 'AW-17658182538',
    safeRegions: ['Istanbul', 'İstanbul', 'Kocaeli', 'Yalova', 'Sakarya'],
    legacyFraudLogUrl: 'https://tuzlayolyardim.com/.netlify/functions/fraud-log?token=tzk_8a7b6c5d4e3f2109_tuzla2026',
    clientUsername: 'tuzla',
    clientPasswordHash: '',
    defaultClientPassword: 'tuzla2026',
    enabled: true,
    crossAccountBlock: true,
    leadTrackingEnabled: true,
    telegramChatId: '',
    offlineConversionActionId: ''
  },
  {
    id: 'marmara',
    name: 'Marmara Çekici',
    domain: 'marmaracekici.com',
    customerId: '5413577815',
    campaignId: '24411438386',
    awTagId: 'AW-18535534712',
    safeRegions: ['Istanbul', 'İstanbul', 'Kocaeli', 'Yalova', 'Sakarya'],
    legacyFraudLogUrl: '',
    clientUsername: 'marmara',
    clientPasswordHash: '',
    defaultClientPassword: 'marmara2026',
    enabled: true,
    crossAccountBlock: true,
    leadTrackingEnabled: true,
    telegramChatId: '',
    offlineConversionActionId: ''
  }
];

export const RISK_RULES = {
  BAN_THRESHOLD_NORMAL: 60,
  BAN_THRESHOLD_ATTACK_MODE: 45,
  VELOCITY_WINDOW_MS: 15 * 60 * 1000,   // 15 dk
  VELOCITY_TRIGGER_COUNT: 3,            // 15 dk'da 3+ supheli tiklama -> Saldiri Modu
  ATTACK_MODE_DURATION_MS: 60 * 60 * 1000, // 1 saat
  CROSS_HOP_WINDOW_MS: 2 * 60 * 60 * 1000, // 2 saat
  MAX_IP_BLOCKS: 500,
  VPN_SUBNET_24_THRESHOLD: 3,
  FAST_BOUNCE_MS: 3000,
  RETENTION_MS: 90 * 24 * 60 * 60 * 1000,         // 90 gün ortak sabıka hafızası
  CROSS_ACCOUNT_HOP_WINDOW_MS: 60 * 60 * 1000,   // 1 saat içinde 2 farklı hesaba aramasız tık -> Katman 3
  TEL_RETRY_GRACE_MS: 10 * 60 * 1000,            // 10 dk içinde tekrar tel: arama koruması
  TEL_POST_CALL_WINDOW_MS: 24 * 60 * 60 * 1000,  // 24 saat sonra aramasız tekrar -> dokunulmazlık iptal
  TEL_MAX_CLICKS_90D: 3,                         // 90 günde maks tel: toleransı (3+ tık -> Katman 3)
  CGNAT_GRACE_MS: 5000                           // Farklı cihaz + eski mobil IP için 5 sn tel: bekleme
};

export const LEAD_RULES = {
  ASK_DELAY_MS: 15 * 60 * 1000,                  // Site tel: aramasından 15 dk sonra Telegram'dan sor
  DEDUPE_WINDOW_MS: 30 * 60 * 1000,              // Aynı kişi 30 dk içinde tekrar tel: basarsa tek arama say
  RETENTION_MS: 90 * 24 * 60 * 60 * 1000,        // 90 gün arama & ciro geçmişi
  MAX_LEADS: 500,
  DEFAULT_JOB_VALUE_TRY: 1500,
  OFFLINE_CONV_NAME: 'Kapanan İş — Getpin Ads Guard (Offline)',
  ADS_UPLOAD_MAX_RETRIES: 32                     // TOO_RECENT_CLICK durumunda Cron ile 8+ saat boyunca tekrar dene
};

// Known Datacenter / Cloud / VPN ASNs & organization keywords
// NOTE: Cloudflare (13335) and Akamai are intentionally EXCLUDED from auto-VPN ban
// because iPhone users in Turkey with iCloud Private Relay enabled exit via Cloudflare/Akamai TR IPs!
export const VPN_DC_ASN_SET = new Set([
  16509, 14618, // AWS
  15169, 396982, // Google Cloud
  8075, // Microsoft Azure
  14061, // DigitalOcean
  24940, // Hetzner
  16276, // OVH
  20473, // Vultr / Choopa
  63949, // Linode
  9009,  // M247 (NordVPN / Surfshark / ExpressVPN)
  212238, // Datacamp (VPNs)
  60068, // Datacamp CDN77
  136787, // Packethub (NordVPN)
  209854, // Surfshark / CyberGhost
  39351, // 31173 / Mullvad
  49505, // Selectel
  51167, // Contabo
  40676  // Psychz
]);

export const VPN_DC_ORG_RE = /amazon|aws|google cloud|microsoft|azure|digitalocean|hetzner|ovh|vultr|linode|m247|datacamp|nordvpn|surfshark|mullvad|proton|expressvpn|cyberghost|private internet|contabo|oracle cloud|alibaba|tencent|choopa|leaseweb|scaleway|upcloud|hostinger|hostgator|godaddy|bluehost|\bproxy\b|\bvpn\b/i;

export const TR_MOBILE_ORG_RE = /turkcell|vodafone.*mobil|vodafone.*telekom|avea|tt\s*mobil|turk telekom.*mobil/i;
export const TR_FIXED_WIFI_ORG_RE = /ttnet|tt\s*net|tt\s*adsl|\badsl\b|\bvdsl\b|turk\s*telekom(?!.*mobil)|superonline|turknet|kablonet|turksat|millenicom|netspeed|comnet|d-smart|fixnet|gibinet|vodafone\s*net|goknet|atlantisnet|poyraz\s*net/i;

export const GOOD_BOT_UA_RE = /adsbot-google|googlebot|mediapartners-google|google-read-aloud|chrome-lighthouse|pagespeed|google-safety|storebot-google|googleother|google-inspectiontool|duplexweb-google|apis-google|bingbot|applebot/i;
export const GOOGLE_CRAWLER_IP_RE = /^(?:66\.249\.|66\.102\.|72\.14\.19[2-9]\.|72\.14\.2[0-5][0-9]\.|74\.125\.|209\.85\.)/;
export const BAD_BOT_UA_RE = /headlesschrome|phantomjs|puppeteer|playwright|selenium|webdriver|curl\/|python-requests|wget\/|scrapy|httpclient|go-http-client|axios\/|node-fetch|postman/i;
