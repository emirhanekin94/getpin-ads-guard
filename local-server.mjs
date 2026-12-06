// Local Node 22 Runner for Getpin Ads Guard (identical Worker logic + live Google Ads .env)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from './src/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KV_FILE = path.join(__dirname, '.local-kv.json');
const PORT = Number(process.env.PORT || 8787);

// Load Google Ads credentials from local .env
function loadEnvFile(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#') || !t.includes('=')) continue;
    const idx = t.indexOf('=');
    const k = t.slice(0, idx).trim();
    const v = t.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
    out[k] = v;
  }
  return out;
}

class FileKV {
  constructor(file) {
    this.file = file;
    this.data = {};
    if (fs.existsSync(file)) {
      try { this.data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
    }
  }
  _save() {
    fs.writeFileSync(this.file, JSON.stringify(this.data, null, 2), 'utf8');
  }
  async get(key, type) {
    const val = this.data[key];
    if (val === undefined) return null;
    if (type === 'json') return JSON.parse(val);
    return val;
  }
  async put(key, val) {
    this.data[key] = typeof val === 'string' ? val : JSON.stringify(val);
    this._save();
  }
  async delete(key) {
    delete this.data[key];
    this._save();
  }
}

const adsEnv = loadEnvFile('C:\\Users\\emirh\\Desktop\\google-ads-mcp\\.env');
const localEnv = loadEnvFile(path.join(__dirname, '.env'));

const env = {
  APP_BRAND: 'Getpin Ads Guard',
  AGENCY_NAME: 'Getpin Dijital',
  ADMIN_USERNAME: 'admin',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'Getpin2026!',
  SESSION_SECRET: process.env.SESSION_SECRET || 'getpin_local_session_secret_2026',
  ...adsEnv,
  ...localEnv,
  GUARD_KV: new FileKV(KV_FILE)
};

const server = http.createServer(async (req, res) => {
  try {
    const url = `http://127.0.0.1:${PORT}${req.url}`;
    const chunks = [];
    for await (const ch of req) chunks.push(ch);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;

    const webReq = new Request(url, {
      method: req.method,
      headers: req.headers,
      body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body
    });

    const webRes = await worker.fetch(webReq, env);
    res.statusCode = webRes.status;
    webRes.headers.forEach((v, k) => {
      res.setHeader(k, v);
    });
    const arrBuf = await webRes.arrayBuffer();
    res.end(Buffer.from(arrBuf));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ ok: false, error: err.message || String(err) }));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Getpin Ads Guard local server running at http://127.0.0.1:${PORT}`);
  console.log(`Admin login: admin / ${env.ADMIN_PASSWORD}`);
  console.log(`Client logins: gebze / gebze2026 | tuzla / tuzla2026 | marmara / marmara2026`);
});
