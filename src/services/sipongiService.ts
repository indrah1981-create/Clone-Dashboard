import { TitikHotspotKarhutla } from '../types/dlh';
import {
  SIPONGI_KALIMANTAN_FALLBACK_HOTSPOTS,
  SIPONGI_KALIMANTAN_SNAPSHOT_TIMESTAMP
} from '../data/sipongiKalimantanFallback';

export const SIPONGI_PETA_URL = 'https://sipongi.gakkum.kehutanan.go.id/peta';

export const KALIMANTAN_PROVINCES = [
  'Kalimantan Tengah',
  'Kalimantan Barat',
  'Kalimantan Selatan',
  'Kalimantan Timur',
  'Kalimantan Utara',
  'IKN (Kalimantan Timur)'
] as const;

export interface SipongiSyncResult {
  items: TitikHotspotKarhutla[];
  source: 'live-sipongi' | 'snapshot-fallback';
  fetchedAt: string;
  lateHours: '12' | '24' | '48';
  byProvince: Record<string, number>;
}

/**
 * Menentukan nama provinsi Kalimantan dari record hotspot (baik dari field provinsi maupun namaLokasi).
 */
export function getHotspotProvinceLabel(item: TitikHotspotKarhutla): string {
  if (item.provinsi && item.provinsi.trim()) return item.provinsi.trim();
  const nama = (item.namaLokasi || '').toLowerCase();
  if (nama.includes('ikn')) return 'IKN (Kalimantan Timur)';
  if (nama.includes('kalimantan barat')) return 'Kalimantan Barat';
  if (nama.includes('kalimantan selatan')) return 'Kalimantan Selatan';
  if (nama.includes('kalimantan timur')) return 'Kalimantan Timur';
  if (nama.includes('kalimantan utara')) return 'Kalimantan Utara';
  if (nama.includes('kalimantan tengah')) return 'Kalimantan Tengah';
  // Titik pantau lokal DLH Katingan berada di Kalimantan Tengah
  return 'Kalimantan Tengah (Kab. Katingan)';
}

/**
 * Mengambil data titik api SiPongi+ khusus wilayah Pulau Kalimantan melalui proxy server.
 * Jika koneksi ke server SiPongi sedang terganggu, otomatis memakai snapshot resmi Kalimantan terbaru.
 */
export async function fetchSipongiKalimantanHotspots(options?: {
  lateHours?: '12' | '24' | '48';
  refresh?: boolean;
}): Promise<SipongiSyncResult> {
  const lateHours = options?.lateHours || '24';
  const refreshFlag = options?.refresh ? '&refresh=1' : '';

  try {
    const res = await fetch(
      `/api/sipongi/kalimantan-hotspots?late=${lateHours}${refreshFlag}`,
      { cache: 'no-store' }
    );
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = (await res.json()) as {
          ok?: boolean;
          items?: TitikHotspotKarhutla[];
          fetchedAt?: string;
          byProvince?: Record<string, number>;
        };
        if (data.ok && Array.isArray(data.items) && data.items.length > 0) {
          return {
            items: data.items,
            source: 'live-sipongi',
            fetchedAt: data.fetchedAt || new Date().toISOString(),
            lateHours,
            byProvince: data.byProvince || countByProvince(data.items)
          };
        }
      }
    }
  } catch (err) {
    console.warn('Sinkronisasi live SiPongi gagal, menggunakan snapshot Pulau Kalimantan:', err);
  }

  return {
    items: SIPONGI_KALIMANTAN_FALLBACK_HOTSPOTS,
    source: 'snapshot-fallback',
    fetchedAt: SIPONGI_KALIMANTAN_SNAPSHOT_TIMESTAMP,
    lateHours,
    byProvince: countByProvince(SIPONGI_KALIMANTAN_FALLBACK_HOTSPOTS)
  };
}

export function countByProvince(items: TitikHotspotKarhutla[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const prov = getHotspotProvinceLabel(item);
    counts[prov] = (counts[prov] || 0) + 1;
  }
  return counts;
}

/**
 * Menggabungkan titik api lokal/manual (non-sipongi) dengan data hasil sinkronisasi SiPongi Pulau Kalimantan.
 * Titik manual admin tetap dipertahankan; titik sipongi-* diperbarui agar tidak duplikat.
 */
export function mergeSipongiHotspots(
  existing: TitikHotspotKarhutla[],
  sipongiPoints: TitikHotspotKarhutla[]
): TitikHotspotKarhutla[] {
  const manualOrLocal = (existing || []).filter(
    (item) => !String(item.id || '').startsWith('sipongi-')
  );
  const dedupedSipongi: TitikHotspotKarhutla[] = [];
  const seenIds = new Set<string>();

  for (const pt of sipongiPoints) {
    if (!pt.id || seenIds.has(pt.id)) continue;
    seenIds.add(pt.id);
    dedupedSipongi.push(pt);
  }

  return [...manualOrLocal, ...dedupedSipongi];
}

export interface SipongiBoundaryFeature {
  type: 'Feature';
  properties?: {
    id?: string;
    kode_prov?: string;
    provinsi?: string;
    level?: string;
    nama_wilayah?: string;
    kabupaten?: string;
    KAB_KOTA?: string;
    NAMOBJ?: string;
  };
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: any;
  };
}

export interface SipongiBoundaryCollection {
  type: 'FeatureCollection';
  features: SipongiBoundaryFeature[];
}

const boundaryMemoryCache: Partial<Record<'provinsi' | 'kabupaten', SipongiBoundaryCollection>> = {};

/**
 * Mengambil GeoJSON batas wilayah poligon (provinsi atau kabupaten/kota) khusus Pulau Kalimantan
 * dari portal resmi SiPongi+ Gakkum Kehutanan, dengan fallback ke berkas lokal GeoJSON.
 */
export async function fetchSipongiKalimantanBoundaries(
  level: 'provinsi' | 'kabupaten'
): Promise<SipongiBoundaryCollection> {
  const cached = boundaryMemoryCache[level];
  if (cached && cached.features.length > 0) return cached;

  const urls = [
    `/api/sipongi/kalimantan-boundaries?level=${level}`,
    `/data/kalimantan_${level}.geojson`
  ];

  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('json') && !url.endsWith('.geojson')) continue;
      const data = (await res.json()) as SipongiBoundaryCollection;
      if (data && Array.isArray(data.features) && data.features.length > 0) {
        boundaryMemoryCache[level] = data;
        return data;
      }
    } catch {
      // Coba sumber berikutnya
    }
  }

  return { type: 'FeatureCollection', features: [] };
}

