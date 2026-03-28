import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';

// --- Embedded API Plugin ---
function noiseMapApiPlugin(geminiApiKey?: string): Plugin {
  interface NoiseReading {
    id: number; lat: number; lng: number; db: number; zone: string; timestamp: string; user?: string;
  }
  interface AppUser {
    id: number; username: string; email: string; passwordHash: string; createdAt: string; recordings: number; avgNoise: number;
  }

  const readings: NoiseReading[] = [
    // Central London hotspots (high dB)
    { id:  1, lat: 51.5103, lng: -0.1277, db: 89, zone: 'Central', timestamp: new Date(Date.now() - 3600000).toISOString() },
    { id:  2, lat: 51.5140, lng: -0.1340, db: 85, zone: 'Central', timestamp: new Date(Date.now() - 3400000).toISOString() },
    { id:  3, lat: 51.5115, lng: -0.1200, db: 83, zone: 'Central', timestamp: new Date(Date.now() - 3000000).toISOString() },
    { id:  4, lat: 51.5085, lng: -0.1310, db: 87, zone: 'Central', timestamp: new Date(Date.now() - 2800000).toISOString() },
    { id:  5, lat: 51.5150, lng: -0.1419, db: 81, zone: 'Central', timestamp: new Date(Date.now() - 2600000).toISOString() },
    { id:  6, lat: 51.5060, lng: -0.1180, db: 78, zone: 'Central', timestamp: new Date(Date.now() - 2400000).toISOString() },
    { id:  7, lat: 51.5170, lng: -0.1100, db: 74, zone: 'Central', timestamp: new Date(Date.now() - 2200000).toISOString() },
    { id:  8, lat: 51.5195, lng: -0.1390, db: 76, zone: 'Central', timestamp: new Date(Date.now() - 2000000).toISOString() },
    { id:  9, lat: 51.5040, lng: -0.1420, db: 80, zone: 'Central', timestamp: new Date(Date.now() - 1800000).toISOString() },
    { id: 10, lat: 51.5225, lng: -0.1265, db: 72, zone: 'Central', timestamp: new Date(Date.now() - 1600000).toISOString() },
    // East London (medium dB)
    { id: 11, lat: 51.5000, lng: -0.0500, db: 74, zone: 'East',    timestamp: new Date(Date.now() - 1800000).toISOString() },
    { id: 12, lat: 51.5030, lng: -0.0620, db: 68, zone: 'East',    timestamp: new Date(Date.now() - 1500000).toISOString() },
    { id: 13, lat: 51.5080, lng: -0.0754, db: 65, zone: 'East',    timestamp: new Date(Date.now() - 1200000).toISOString() },
    { id: 14, lat: 51.4960, lng: -0.0680, db: 71, zone: 'East',    timestamp: new Date(Date.now() - 900000).toISOString() },
    { id: 15, lat: 51.5100, lng: -0.0400, db: 62, zone: 'East',    timestamp: new Date(Date.now() - 700000).toISOString() },
    { id: 16, lat: 51.4980, lng: -0.0300, db: 58, zone: 'East',    timestamp: new Date(Date.now() - 600000).toISOString() },
    { id: 17, lat: 51.5050, lng: -0.0150, db: 55, zone: 'East',    timestamp: new Date(Date.now() - 500000).toISOString() },
    { id: 18, lat: 51.5130, lng: -0.0560, db: 67, zone: 'East',    timestamp: new Date(Date.now() - 400000).toISOString() },
    // North London (low-medium)
    { id: 19, lat: 51.5250, lng: -0.0900, db: 65, zone: 'North',   timestamp: new Date(Date.now() - 7200000).toISOString() },
    { id: 20, lat: 51.5350, lng: -0.1245, db: 55, zone: 'North',   timestamp: new Date(Date.now() - 6500000).toISOString() },
    { id: 21, lat: 51.5410, lng: -0.1050, db: 52, zone: 'North',   timestamp: new Date(Date.now() - 6000000).toISOString() },
    { id: 22, lat: 51.5300, lng: -0.1500, db: 60, zone: 'North',   timestamp: new Date(Date.now() - 5500000).toISOString() },
    { id: 23, lat: 51.5450, lng: -0.0800, db: 48, zone: 'North',   timestamp: new Date(Date.now() - 5000000).toISOString() },
    { id: 24, lat: 51.5280, lng: -0.0700, db: 57, zone: 'North',   timestamp: new Date(Date.now() - 4500000).toISOString() },
    { id: 25, lat: 51.5380, lng: -0.1700, db: 53, zone: 'North',   timestamp: new Date(Date.now() - 4000000).toISOString() },
    // West London (medium)
    { id: 26, lat: 51.5000, lng: -0.1800, db: 62, zone: 'West',    timestamp: new Date(Date.now() - 900000).toISOString() },
    { id: 27, lat: 51.4950, lng: -0.2000, db: 58, zone: 'West',    timestamp: new Date(Date.now() - 850000).toISOString() },
    { id: 28, lat: 51.5050, lng: -0.2150, db: 66, zone: 'West',    timestamp: new Date(Date.now() - 800000).toISOString() },
    { id: 29, lat: 51.5100, lng: -0.1900, db: 70, zone: 'West',    timestamp: new Date(Date.now() - 750000).toISOString() },
    { id: 30, lat: 51.4900, lng: -0.2250, db: 55, zone: 'West',    timestamp: new Date(Date.now() - 700000).toISOString() },
    { id: 31, lat: 51.5160, lng: -0.2050, db: 63, zone: 'West',    timestamp: new Date(Date.now() - 650000).toISOString() },
    { id: 32, lat: 51.4870, lng: -0.1700, db: 59, zone: 'West',    timestamp: new Date(Date.now() - 600000).toISOString() },
    // South London (varied)
    { id: 33, lat: 51.4800, lng: -0.1277, db: 73, zone: 'South',   timestamp: new Date(Date.now() - 300000).toISOString() },
    { id: 34, lat: 51.4750, lng: -0.0950, db: 68, zone: 'South',   timestamp: new Date(Date.now() - 280000).toISOString() },
    { id: 35, lat: 51.4700, lng: -0.1500, db: 61, zone: 'South',   timestamp: new Date(Date.now() - 260000).toISOString() },
    { id: 36, lat: 51.4650, lng: -0.1200, db: 57, zone: 'South',   timestamp: new Date(Date.now() - 240000).toISOString() },
    { id: 37, lat: 51.4820, lng: -0.0650, db: 64, zone: 'South',   timestamp: new Date(Date.now() - 220000).toISOString() },
    { id: 38, lat: 51.4760, lng: -0.0400, db: 60, zone: 'South',   timestamp: new Date(Date.now() - 200000).toISOString() },
    { id: 39, lat: 51.4600, lng: -0.0800, db: 52, zone: 'South',   timestamp: new Date(Date.now() - 180000).toISOString() },
    { id: 40, lat: 51.4850, lng: -0.1800, db: 66, zone: 'South',   timestamp: new Date(Date.now() - 160000).toISOString() },
    // Sparse scattered readings (the small dots in the reference)
    { id: 41, lat: 51.5500, lng: -0.0600, db: 47, zone: 'North',   timestamp: new Date().toISOString() },
    { id: 42, lat: 51.4500, lng: -0.1400, db: 44, zone: 'South',   timestamp: new Date().toISOString() },
    { id: 43, lat: 51.5200, lng: -0.2500, db: 50, zone: 'West',    timestamp: new Date().toISOString() },
    { id: 44, lat: 51.4900, lng: -0.0100, db: 46, zone: 'East',    timestamp: new Date().toISOString() },
    { id: 45, lat: 51.5600, lng: -0.1500, db: 49, zone: 'North',   timestamp: new Date().toISOString() },
    { id: 46, lat: 51.4600, lng: -0.2000, db: 45, zone: 'West',    timestamp: new Date().toISOString() },
    { id: 47, lat: 51.5550, lng: -0.0200, db: 48, zone: 'North',   timestamp: new Date().toISOString() },
    { id: 48, lat: 51.4400, lng: -0.0600, db: 43, zone: 'South',   timestamp: new Date().toISOString() },
    { id: 49, lat: 51.5700, lng: -0.1800, db: 51, zone: 'North',   timestamp: new Date().toISOString() },
    { id: 50, lat: 51.4550, lng: -0.2400, db: 46, zone: 'West',    timestamp: new Date().toISOString() },
  ];
  let nextReadingId = readings.length + 1;
  const zones = ['Central', 'North', 'East', 'West', 'South'];

  const users: AppUser[] = [
    { id: 1, username: 'Demo_User', email: 'demo@noisemap.io', passwordHash: btoa('demo1234' + '_nm_'), createdAt: new Date(Date.now() - 30 * 86400000).toISOString(), recordings: 12, avgNoise: 68 },
  ];
  let nextUserId = 2;
  const tokens = new Map<string, number>();

  const simpleHash = (s: string) => btoa(s + '_nm_');
  const makeToken = (userId: number) => {
    const t = btoa(JSON.stringify({ userId, exp: Date.now() + 86400000 * 7 }));
    tokens.set(t, userId);
    return t;
  };
  const verifyToken = (auth: string | undefined): AppUser | null => {
    if (!auth?.startsWith('Bearer ')) return null;
    const t = auth.slice(7);
    const userId = tokens.get(t);
    if (!userId) {
      try {
        const { userId: uid, exp } = JSON.parse(atob(t));
        if (exp < Date.now()) return null;
        return users.find((u) => u.id === uid) ?? null;
      } catch { return null; }
    }
    return users.find((u) => u.id === userId) ?? null;
  };

  const readBody = (req: import('http').IncomingMessage): Promise<string> =>
    new Promise((resolve) => {
      let body = '';
      req.on('data', (c: Buffer) => { body += c.toString(); });
      req.on('end', () => resolve(body));
    });

  return {
    name: 'noisemap-api',
    configureServer(server) {
      server.middlewares.use('/api/data', (_req, res) => {
        const avg = Math.round(readings.reduce((a, b) => a + b.db, 0) / readings.length);
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({
          success: true, count: readings.length, readings,
          stats: { avg, max: Math.max(...readings.map(r => r.db)), min: Math.min(...readings.map(r => r.db)), hotspots: readings.filter(r => r.db > 70).length },
        }));
      });

      server.middlewares.use('/api/predict', (req, res) => {
        const url = new URL(req.url!, `http://localhost`);
        const lat = parseFloat(url.searchParams.get('lat') ?? '51.5074');
        const lng = parseFloat(url.searchParams.get('lng') ?? '-0.1278');
        const hour = new Date().getHours();
        const base = 55;
        const tm = hour >= 7 && hour <= 9 ? 1.4 : hour >= 17 && hour <= 19 ? 1.5 : hour >= 22 || hour <= 6 ? 0.7 : 1.1;
        const loc = Math.abs(Math.sin(lat * 100)) * 15 + Math.abs(Math.cos(lng * 100)) * 10;
        const predicted = Math.min(100, Math.round(base * tm + loc));
        const status = predicted > 75 ? 'dangerous' : predicted > 60 ? 'moderate' : 'safe';
        const forecast = Array.from({ length: 6 }, (_, i) => {
          const fh = (hour + i + 1) % 24;
          const fm = fh >= 7 && fh <= 9 ? 1.4 : fh >= 17 && fh <= 19 ? 1.5 : fh >= 22 || fh <= 6 ? 0.7 : 1.1;
          return { time: `${String(fh).padStart(2, '0')}:00`, predicted: Math.min(100, Math.round(base * fm + loc * (0.8 + Math.random() * 0.4))) };
        });
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ success: true, lat, lng, predicted, status, forecast }));
      });

      server.middlewares.use('/api/record', async (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end('Method Not Allowed'); return; }
        const body = await readBody(req);
        res.setHeader('Content-Type', 'application/json');
        try {
          const { lat, lng, db, username } = JSON.parse(body);
          if (lat === undefined || lng === undefined || db === undefined) {
            res.statusCode = 400; res.end(JSON.stringify({ success: false, error: 'lat, lng, db required' })); return;
          }
          const reading: NoiseReading = { id: nextReadingId++, lat: +lat, lng: +lng, db: +db, zone: zones[Math.floor(Math.random() * zones.length)], timestamp: new Date().toISOString(), user: username };
          readings.push(reading);
          if (username) {
            const u = users.find((u) => u.username === username);
            if (u) {
              u.recordings++;
              u.avgNoise = Math.round((u.avgNoise * (u.recordings - 1) + +db) / u.recordings);
            }
          }
          res.statusCode = 201;
          res.end(JSON.stringify({ success: true, reading }));
        } catch { res.statusCode = 400; res.end(JSON.stringify({ success: false, error: 'Invalid JSON' })); }
      });

      server.middlewares.use('/api/auth/signup', async (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
        const body = await readBody(req);
        res.setHeader('Content-Type', 'application/json');
        try {
          const { username, email, password } = JSON.parse(body);
          if (!username || !email || !password) { res.statusCode = 400; res.end(JSON.stringify({ success: false, error: 'All fields required' })); return; }
          if (users.find((u) => u.email === email)) { res.statusCode = 409; res.end(JSON.stringify({ success: false, error: 'Email already registered' })); return; }
          const user: AppUser = { id: nextUserId++, username, email, passwordHash: simpleHash(password), createdAt: new Date().toISOString(), recordings: 0, avgNoise: 0 };
          users.push(user);
          const token = makeToken(user.id);
          const { passwordHash: _, ...safeUser } = user;
          res.end(JSON.stringify({ success: true, token, user: safeUser }));
        } catch { res.statusCode = 500; res.end(JSON.stringify({ success: false, error: 'Server error' })); }
      });

      server.middlewares.use('/api/auth/login', async (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
        const body = await readBody(req);
        res.setHeader('Content-Type', 'application/json');
        try {
          const { email, password } = JSON.parse(body);
          const user = users.find((u) => u.email === email && u.passwordHash === simpleHash(password));
          if (!user) { res.statusCode = 401; res.end(JSON.stringify({ success: false, error: 'Invalid email or password' })); return; }
          const token = makeToken(user.id);
          const { passwordHash: _, ...safeUser } = user;
          res.end(JSON.stringify({ success: true, token, user: safeUser }));
        } catch { res.statusCode = 500; res.end(JSON.stringify({ success: false, error: 'Server error' })); }
      });

      server.middlewares.use('/api/auth/me', (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        const user = verifyToken(req.headers['authorization']);
        if (!user) { res.statusCode = 401; res.end(JSON.stringify({ success: false, error: 'Unauthorized' })); return; }
        const { passwordHash: _, ...safeUser } = user;
        res.end(JSON.stringify({ success: true, user: safeUser }));
      });

      server.middlewares.use('/api/chat', async (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end('Method Not Allowed'); return; }
        const body = await readBody(req);
        res.setHeader('Content-Type', 'application/json');
        if (!geminiApiKey) { res.statusCode = 503; res.end(JSON.stringify({ success: false, error: 'AI not configured' })); return; }
        try {
          const { prompt, history = [] } = JSON.parse(body);
          const { GoogleGenAI } = await import('@google/genai');
          const genAI = new GoogleGenAI({ apiKey: geminiApiKey });
          const response = await genAI.models.generateContent({
            model: 'gemini-2.0-flash',
            config: { systemInstruction: 'You are the NoiseMap AI Assistant, an expert in urban acoustics and environmental health. Provide data-driven insights about noise pollution, its health impacts, and urban planning solutions. Use a professional, technical, yet accessible tone. Keep responses concise (2-3 sentences max).' },
            contents: [
              ...history.map((h: { role: string; content: string }) => ({ role: h.role, parts: [{ text: h.content }] })),
              { role: 'user', parts: [{ text: prompt }] },
            ],
          });
          res.end(JSON.stringify({ success: true, text: response.text ?? '' }));
        } catch { res.statusCode = 500; res.end(JSON.stringify({ success: false, error: 'AI request failed' })); }
      });

      server.middlewares.use('/api/insights', async (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end('Method Not Allowed'); return; }
        const body = await readBody(req);
        res.setHeader('Content-Type', 'application/json');
        if (!geminiApiKey) { res.statusCode = 503; res.end(JSON.stringify({ success: false, error: 'AI not configured' })); return; }
        try {
          const { noiseData } = JSON.parse(body);
          const { GoogleGenAI, Type } = await import('@google/genai');
          const genAI = new GoogleGenAI({ apiKey: geminiApiKey });
          const result = await genAI.models.generateContent({
            model: 'gemini-2.0-flash',
            contents: [{ role: 'user', parts: [{ text: `Based on the following urban noise data, generate 4 smart insights.\nData: ${JSON.stringify(noiseData)}\nFormat as a JSON array with objects: { title, desc, type } where type is one of: warning, info, success, neutral.` }] }],
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: { title: { type: Type.STRING }, desc: { type: Type.STRING }, type: { type: Type.STRING, enum: ['warning', 'info', 'success', 'neutral'] } },
                  required: ['title', 'desc', 'type'],
                },
              },
            },
          });
          res.end(JSON.stringify({ success: true, insights: JSON.parse(result.text ?? '[]') }));
        } catch { res.statusCode = 500; res.end(JSON.stringify({ success: false, error: 'AI request failed' })); }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [noiseMapApiPlugin(env.GEMINI_API_KEY), react(), tailwindcss()],
    resolve: { alias: { '@': path.resolve(__dirname, '.') } },
    server: {
      host: '0.0.0.0',
      port: 5000,
      allowedHosts: true,
      hmr: { clientPort: 443, protocol: 'wss' },
      watch: {
        ignored: [
          '**/.local/**',
          '**/node_modules/**',
          '**/.git/**',
          '**/dist/**',
        ],
      },
    },
  };
});
