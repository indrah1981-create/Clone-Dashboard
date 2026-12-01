/// <reference types="node" />
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express, { type Request, type Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PLACEHOLDER_KEYS = new Set([
  '',
  'MY_GOOGLE_MAPS_API_KEY',
  'YOUR_API_KEY',
  'YOUR_GOOGLE_MAPS_API_KEY',
  'undefined',
  'null'
]);

function normalizeKey(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || PLACEHOLDER_KEYS.has(trimmed)) return '';
  return trimmed;
}

function getMapsApiKey(): string {
  return (
    normalizeKey(process.env.VITE_GOOGLE_MAPS_API_KEY) ||
    normalizeKey(process.env.GOOGLE_MAPS_API_KEY) ||
    normalizeKey(process.env.MAPS_API_KEY) ||
    ''
  );
}

function injectRuntimeConfig(html: string): string {
  const payload = JSON.stringify({
    googleMapsApiKey: getMapsApiKey()
  }).replace(/</g, '\\u003c');
  const scriptTag = `<script>window.__DLH_RUNTIME_CONFIG__=${payload};</script>`;
  if (html.includes('</head>')) {
    return html.replace('</head>', `${scriptTag}\n  </head>`);
  }
  return `${scriptTag}${html}`;
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const distPath = path.resolve(__dirname, 'dist');
  const distIndexPath = path.join(distPath, 'index.html');

  const isDevMode =
    process.env.NODE_ENV === 'development' ||
    process.env.npm_lifecycle_event === 'dev';

  const isProd =
    process.env.NODE_ENV === 'production' ||
    (!isDevMode && fs.existsSync(distIndexPath));

  app.get('/api/maps-config', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ apiKey: getMapsApiKey() });
  });

  // Cache 5 menit untuk endpoint SiPongi Pulau Kalimantan agar responsif
  const sipongiCache = new Map<string, { expiresAt: number; payload: unknown }>();
  const KALIMANTAN_PROVINCE_IDS = new Set([11, 12, 13, 14, 15, 123]);
  const PROVINCE_SORT_ORDER = [
    'Kalimantan Tengah',
    'Kalimantan Barat',
    'Kalimantan Selatan',
    'Kalimantan Timur',
    'Kalimantan Utara',
    'IKN (Kalimantan Timur)'
  ];

  app.get('/api/sipongi/kalimantan-hotspots', async (req: Request, res: Response) => {
    const rawLate = String(req.query.late || '24').trim();
    const lateHours = rawLate === '12' || rawLate === '48' ? rawLate : '24';
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const cacheKey = `kalimantan-${lateHours}`;
    const now = Date.now();

    if (!forceRefresh) {
      const cached = sipongiCache.get(cacheKey);
      if (cached && cached.expiresAt > now) {
        res.setHeader('Cache-Control', 'public, max-age=120');
        return res.json(cached.payload);
      }
    }

    try {
      const params = new URLSearchParams({
        wilayah: 'IN',
        filterperiode: 'false',
        from: '',
        to: '',
        late: lateHours,
        provinsi: '',
        kabkota: ''
      });
      for (const sat of [
        'NASA-MODIS',
        'NASA-NOAA20',
        'NASA-NOAA21',
        'LPN-MODIS',
        'LPN-NPP',
        'LPN-NOAA20'
      ]) {
        params.append('satelit[]', sat);
      }
      for (const conf of ['low', 'medium', 'high']) {
        params.append('confidence[]', conf);
      }

      const upstreamUrl = `https://opsroom.sipongidata.my.id/api/opsroom/indoHotspot?${params.toString()}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const upstreamRes = await fetch(upstreamUrl, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'DLH-Katingan-GIS/1.0'
        }
      }).finally(() => clearTimeout(timeout));

      if (!upstreamRes.ok) {
        throw new Error(`SiPongi upstream status ${upstreamRes.status}`);
      }

      const geojson = (await upstreamRes.json()) as {
        features?: Array<{
          geometry?: { coordinates?: [number, number] };
          properties?: Record<string, unknown>;
        }>;
      };

      const seenCoords = new Set<string>();
      const items: Array<Record<string, unknown>> = [];
      const byProvince: Record<string, number> = {};

      for (const f of geojson.features || []) {
        const p = f.properties || {};
        const nmProv = String(p.nama_provinsi || '').trim();
        const nmLower = nmProv.toLowerCase();
        const coords = f.geometry?.coordinates || [];
        const lng = Number(coords[0] ?? p.long);
        const lat = Number(coords[1] ?? p.lat);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

        // Filter ketat: hanya provinsi di Pulau Kalimantan + batas koordinat Kalimantan
        const inKalimantanBox = lat >= -4.5 && lat <= 4.6 && lng >= 108.5 && lng <= 119.2;
        const isKalimantanProv =
          KALIMANTAN_PROVINCE_IDS.has(Number(p.provinsi_id)) ||
          nmLower.includes('kalimantan') ||
          nmLower === 'ikn';
        if (!inKalimantanBox || !isKalimantanProv) continue;

        const latR = Number(lat.toFixed(6));
        const lngR = Number(lng.toFixed(6));
        const coordKey = `${latR.toFixed(5)}_${lngR.toFixed(5)}`;
        if (seenCoords.has(coordKey)) continue;
        seenCoords.add(coordKey);

        const provNorm =
          nmLower === 'ikn'
            ? 'IKN (Kalimantan Timur)'
            : nmProv || 'Kalimantan';
        const desa = String(p.desa || '').trim();
        const kec = String(p.kecamatan || '').trim();
        const kab = String(p.kabkota || '').trim();
        const confRaw = String(p.confidence_level || '').toLowerCase();
        const tingkatKepercayaan =
          confRaw === 'high' ? 'Tinggi' : confRaw === 'medium' ? 'Sedang' : 'Rendah';
        const dateIso =
          String(p.date_hotspot_ori || p.hs_id || '').slice(0, 10) ||
          new Date().toISOString().slice(0, 10);
        const satelit = String(p.sumber || 'NASA-NOAA20').slice(0, 48);
        const namaLokasi = `${desa ? `Desa ${desa}` : 'Titik Hotspot'}${kab ? `, ${kab}` : ''}${
          provNorm ? ` (${provNorm})` : ''
        }`.slice(0, 240);
        const kecLabel = `${kec || kab || provNorm}${kec && kab ? `, ${kab}` : ''}`.slice(0, 95);
        const hemi = latR < 0 ? 'S' : 'N';
        const id = `sipongi-${hemi}${Math.round(Math.abs(latR) * 100000)}-${Math.round(lngR * 100000)}`;

        byProvince[provNorm] = (byProvince[provNorm] || 0) + 1;
        items.push({
          id,
          namaLokasi,
          kecamatan: kecLabel,
          koordinat: { lat: latR, lng: lngR },
          tingkatKepercayaan,
          tanggal: dateIso,
          satelit,
          statusVerifikasi: 'Terpantau',
          provinsi: provNorm,
          kabkota: kab || undefined,
          waktuDeteksi: String(p.date_hotspot || '').trim() || undefined,
          sumberData: 'SiPongi+ Gakkum Kehutanan'
        });
      }

      items.sort((a, b) => {
        const ia = PROVINCE_SORT_ORDER.indexOf(String(a.provinsi || ''));
        const ib = PROVINCE_SORT_ORDER.indexOf(String(b.provinsi || ''));
        if (ia !== ib) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        return String(a.kecamatan || '').localeCompare(String(b.kecamatan || ''), 'id');
      });

      const payload = {
        ok: true,
        source: 'live-sipongi',
        sourceUrl: 'https://sipongi.gakkum.kehutanan.go.id/peta',
        region: 'Pulau Kalimantan',
        lateHours,
        fetchedAt: new Date().toISOString(),
        total: items.length,
        byProvince,
        items
      };

      sipongiCache.set(cacheKey, {
        expiresAt: now + 5 * 60 * 1000,
        payload
      });

      res.setHeader('Cache-Control', 'no-store');
      return res.json(payload);
    } catch (err) {
      return res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal menghubungi server SiPongi'
      });
    }
  });

  // Cache 6 jam untuk batas wilayah poligon Kalimantan dari SiPongi+
  const boundariesCache = new Map<string, { expiresAt: number; payload: unknown }>();
  const KALIMANTAN_PROV_CODES = new Set(['61', '62', '63', '64', '65']);

  app.get('/api/sipongi/kalimantan-boundaries', async (req: Request, res: Response) => {
    const rawLevel = String(req.query.level || 'provinsi').toLowerCase();
    const level: 'provinsi' | 'kabupaten' = rawLevel === 'kabupaten' ? 'kabupaten' : 'provinsi';
    const now = Date.now();
    const cached = boundariesCache.get(level);
    if (cached && cached.expiresAt > now) {
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.json(cached.payload);
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const upstreamRes = await fetch(
        `https://opsroom-sipongi.gakkum.kehutanan.go.id/api/boundaries?level=${level}`,
        {
          signal: controller.signal,
          headers: {
            Accept: 'application/json',
            'User-Agent': 'DLH-Katingan-GIS/1.0'
          }
        }
      ).finally(() => clearTimeout(timeout));

      if (!upstreamRes.ok) {
        throw new Error(`SiPongi boundaries status ${upstreamRes.status}`);
      }

      const geojson = (await upstreamRes.json()) as {
        type?: string;
        features?: Array<{ properties?: { kode_prov?: string } }>;
      };
      const features = (geojson.features || []).filter((f) =>
        KALIMANTAN_PROV_CODES.has(String(f.properties?.kode_prov || ''))
      );
      const payload = {
        type: 'FeatureCollection',
        source: 'live-sipongi-boundaries',
        level,
        features
      };

      boundariesCache.set(level, {
        expiresAt: now + 6 * 60 * 60 * 1000,
        payload
      });
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.json(payload);
    } catch {
      // Fallback ke file GeoJSON lokal hasil sinkronisasi SiPongi
      const fallbackPath = path.resolve(__dirname, 'public', 'data', `kalimantan_${level}.geojson`);
      if (fs.existsSync(fallbackPath)) {
        const raw = fs.readFileSync(fallbackPath, 'utf-8');
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        return res.send(raw);
      }
      return res.status(502).json({ ok: false, error: 'Batas wilayah Kalimantan tidak tersedia' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const sendSpaHtml = (_req: Request, res: Response) => {
      try {
        const html = fs.readFileSync(distIndexPath, 'utf-8');
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(injectRuntimeConfig(html));
      } catch {
        res.status(500).send('Build output not found. Run npm run build first.');
      }
    };

    app.get(['/', '/index.html'], sendSpaHtml);
    app.use(express.static(distPath, { index: false }));
    app.get('*', sendSpaHtml);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${port} (${isProd ? 'production' : 'development'})`);
  });
}

startServer();
