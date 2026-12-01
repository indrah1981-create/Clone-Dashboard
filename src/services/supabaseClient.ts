import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  YearlyDLHData,
  DLHUser,
  UserRole,
  ProfilKantorData,
  JabatanStrukturNode,
  LevelStrukturOrganisasi
} from '../types/dlh';
import {
  getDefaultProfilKantorData,
  loadProfilKantorData,
  saveProfilKantorData
} from './officeProfileService';
import {
  buildAllOpenPermissions,
  buildPermissionsForBidang,
  normalizeFormPermissions
} from '../constants/formPermissions';
import {
  ProgramMasterCatalog,
  loadProgramMasterCatalog,
  saveProgramMasterCatalog
} from './programMasterService';
import { fetchSipongiKalimantanBoundaries } from './sipongiService';
import { computePendapatanItemTotals, summarizePendapatanList } from '../utils/calculations';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  source: 'env' | 'custom' | 'none';
}

const STORAGE_KEY_URL = 'dlh_custom_supabase_url';
const STORAGE_KEY_KEY = 'dlh_custom_supabase_anon_key';

let cachedClient: SupabaseClient | null = null;
let lastUsedUrl = '';
let lastUsedKey = '';

/**
 * Sanitizes and normalizes Supabase URL to avoid PGRST125: Invalid path specified in request URL.
 * Automatically removes trailing slashes, accidental /rest/v1 subpaths, or extracts project ID from dashboard URLs.
 */
export function sanitizeSupabaseUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  let url = rawUrl.trim();

  // If user pasted dashboard project URL: e.g. https://supabase.com/dashboard/project/abcdefghijkl/...
  const dashboardMatch = url.match(/supabase\.com\/dashboard\/project\/([a-zA-Z0-9_-]+)/i);
  if (dashboardMatch && dashboardMatch[1]) {
    return `https://${dashboardMatch[1]}.supabase.co`;
  }

  // Prepend https:// if protocol is omitted
  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }

  try {
    const parsed = new URL(url);
    // If it's a *.supabase.co domain, the base API URL is strictly https://<ref>.supabase.co
    if (parsed.hostname.toLowerCase().endsWith('.supabase.co')) {
      return `https://${parsed.hostname.toLowerCase()}`;
    }

    // For self-hosted or custom domain: strip any /rest/v1 or trailing slashes
    const cleanPath = parsed.pathname
      .replace(/\/rest\/v1\/?.*$/i, '')
      .replace(/\/+$/, '');
    
    return `${parsed.protocol}//${parsed.host}${cleanPath}`;
  } catch {
    return url
      .replace(/\/rest\/v1\/?.*$/i, '')
      .replace(/\/+$/, '');
  }
}

export const DEFAULT_PROJECT_URL = 'https://llldgzdtgdfhreufudzz.supabase.co';
export const DEFAULT_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsbGRnemR0Z2RmaHJldWZ1ZHp6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ0MjI3NTIsImV4cCI6MjEwOTk5ODc1Mn0.n6GAKYB9qkyM53nuPW-z2Z1WijE_98V-J_AGWCDWkFE';

/**
 * Returns current Supabase config (prioritizing custom localStorage setting, then VITE_* env vars, then project defaults)
 */
export function getSupabaseConfig(): SupabaseConfig {
  let customUrl = '';
  let customKey = '';
  try {
    customUrl = localStorage.getItem(STORAGE_KEY_URL) || '';
    customKey = localStorage.getItem(STORAGE_KEY_KEY) || '';
  } catch {
    // ignore
  }

  if (customUrl && customKey) {
    return {
      url: sanitizeSupabaseUrl(customUrl),
      anonKey: customKey.trim(),
      source: 'custom'
    };
  }

  const envUrl = ((typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) || '').trim();
  const envKey = ((typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) || '').trim();

  if (envUrl && envKey && !envUrl.includes('your-project-id')) {
    return {
      url: sanitizeSupabaseUrl(envUrl),
      anonKey: envKey,
      source: 'env'
    };
  }

  return {
    url: sanitizeSupabaseUrl(DEFAULT_PROJECT_URL),
    anonKey: DEFAULT_ANON_KEY,
    source: 'custom'
  };
}

/**
 * Saves custom Supabase credentials to localStorage with automatic URL normalization
 */
export function saveSupabaseConfig(url: string, anonKey: string): void {
  try {
    const cleanUrl = sanitizeSupabaseUrl(url);
    const cleanKey = anonKey.trim();
    if (cleanUrl && cleanKey) {
      localStorage.setItem(STORAGE_KEY_URL, cleanUrl);
      localStorage.setItem(STORAGE_KEY_KEY, cleanKey);
    } else {
      localStorage.removeItem(STORAGE_KEY_URL);
      localStorage.removeItem(STORAGE_KEY_KEY);
    }
  } catch (e) {
    console.warn('Failed to save Supabase config in localStorage:', e);
  }
  // Invalidate cache
  cachedClient = null;
  lastUsedUrl = '';
  lastUsedKey = '';
}

/**
 * Get or create Supabase client instance
 */
export function getSupabaseClient(): SupabaseClient | null {
  const config = getSupabaseConfig();
  if (!config.url || !config.anonKey) {
    return null;
  }

  if (cachedClient && lastUsedUrl === config.url && lastUsedKey === config.anonKey) {
    return cachedClient;
  }

  try {
    cachedClient = createClient(config.url, config.anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      }
    });
    lastUsedUrl = config.url;
    lastUsedKey = config.anonKey;
    return cachedClient;
  } catch (err) {
    console.error('Error creating Supabase client:', err);
    return null;
  }
}

/**
 * Tests connection to the Supabase endpoint
 */
export async function testSupabaseConnection(): Promise<{
  success: boolean;
  message: string;
  latencyMs?: number;
  tablesReady?: boolean;
}> {
  const config = getSupabaseConfig();
  if (!config.url || !config.anonKey) {
    return {
      success: false,
      message: 'Kredensial Supabase (URL dan Anon Key) belum diisi.'
    };
  }

  // Pre-validate URL format
  if (!config.url.startsWith('http://') && !config.url.startsWith('https://')) {
    return {
      success: false,
      message: 'Format URL Supabase tidak valid. Gunakan format https://[project-ref].supabase.co'
    };
  }

  const client = getSupabaseClient();
  if (!client) {
    return {
      success: false,
      message: 'Gagal menginisialisasi Supabase client. Periksa format URL dan Key.'
    };
  }

  const start = performance.now();
  try {
    // 1. Probe network & API auth reachability
    try {
      const { error: authError } = await client.auth.getSession();
      if (authError) {
        const latency = Math.round(performance.now() - start);
        return {
          success: false,
          latencyMs: latency,
          message: `Otorisasi gagal (${authError.message}). Periksa kembali Anon Key (Project Settings → API).`
        };
      }
    } catch (netErr: any) {
      return {
        success: false,
        message: `Gagal menghubungi server Supabase: ${netErr?.message || 'Periksa koneksi internet atau Project URL'}.`
      };
    }

    // 2. Probe all 25 schema tables (including latest migrated columns)
    const probes: Array<{ table: string; column: string }> = [
      { table: 'dlh_years', column: 'target_pad' },
      { table: 'dlh_ika_records', column: 'status_mutu' },
      { table: 'dlh_iku_records', column: 'koordinat' },
      { table: 'dlh_ispu_harian', column: 'waktu_pantau' },
      { table: 'dlh_iktl_records', column: 'id' },
      { table: 'dlh_ikps_bulanan', column: 'sampah_ke_tpa_m3' },
      { table: 'dlh_lb3_daftar_usaha', column: 'status_izin' },
      { table: 'dlh_lb3_laporan_triwulan', column: 'nomor_manifest' },
      { table: 'dlh_lb3_pengawasan', column: 'persentase_ketaatan' },
      { table: 'dlh_pengaduan_masyarakat', column: 'pelapor' },
      { table: 'dlh_tata_lingkungan', column: 'bidang_usaha_kegiatan' },
      { table: 'dlh_dokumen_pemkab', column: 'bidang_usaha_kegiatan' },
      { table: 'dlh_program_kegiatan', column: 'saldo_anggaran' },
      { table: 'dlh_realisasi_anggaran_tahunan', column: 'catatan_deviasi' },
      { table: 'dlh_realisasi_anggaran_bulanan', column: 'kendala' },
      { table: 'dlh_peta_spasial', column: 'provinsi' },
      { table: 'dlh_peta_batas_wilayah', column: 'id' },
      { table: 'dlh_users', column: 'form_permissions' },
      { table: 'dlh_pengunjung_harian', column: 'jumlah_pengunjung' },
      { table: 'dlh_profil_instansi', column: 'id' },
      { table: 'dlh_struktur_organisasi', column: 'id' },
      { table: 'dlh_master_program', column: 'id' },
      { table: 'dlh_master_kegiatan', column: 'id' },
      { table: 'dlh_master_sub_kegiatan', column: 'id' },
      { table: 'dlh_realisasi_pendapatan', column: 'realisasi_bulanan' }
    ];

    const probeResults = await Promise.all(
      probes.map((p) => client.from(p.table).select(p.column).limit(1))
    );

    const latency = Math.round(performance.now() - start);
    const failedIdx = probeResults.findIndex((res) => Boolean(res.error));
    const tableError = failedIdx >= 0 ? probeResults[failedIdx].error : null;
    const missingTableName = failedIdx >= 0 ? probes[failedIdx].table : 'dlh_years';

    if (tableError) {
      const msgLower = (tableError.message || '').toLowerCase();
      const isMissingTableOrColumn =
        tableError.code === 'PGRST125' ||
        tableError.code === 'PGRST205' ||
        tableError.code === 'PGRST200' ||
        tableError.code === 'PGRST204' ||
        tableError.code === '42P01' ||
        tableError.code === '42703' ||
        msgLower.includes('does not exist') ||
        msgLower.includes('schema cache') ||
        msgLower.includes('invalid path') ||
        msgLower.includes('column');

      if (isMissingTableOrColumn) {
        return {
          success: true,
          tablesReady: false,
          latencyMs: latency,
          message: `Terkoneksi ke server Supabase! Namun struktur tabel "${missingTableName}" belum lengkap atau belum dibuat. Buka tab "Struktur Database (25 Tabel SQL)", klik "Salin SQL Script", lalu jalankan di Supabase SQL Editor.`
        };
      }

      // Check if invalid API key
      if (
        tableError.code === 'PGRST301' ||
        msgLower.includes('jwt') ||
        msgLower.includes('apikey')
      ) {
        return {
          success: false,
          tablesReady: false,
          latencyMs: latency,
          message: 'Kredensial ditolak: Anon API Key tidak valid. Salin ulang dari menu Project Settings → API di dashboard Supabase.'
        };
      }

      return {
        success: false,
        tablesReady: false,
        latencyMs: latency,
        message: `Koneksi ditolak (${tableError.code || 'Error'}): ${tableError.message}`
      };
    }

    return {
      success: true,
      tablesReady: true,
      latencyMs: latency,
      message: `Terkoneksi ke Supabase (${latency}ms)! Seluruh 25 tabel database siap digunakan.`
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Gagal menghubungi server Supabase: ${err?.message || 'Periksa URL dan koneksi internet Anda.'}`
    };
  }
}

/**
 * Sync local state to Supabase tables
 */
export async function syncLocalDataToSupabase(
  dataStore: Record<number, YearlyDLHData>
): Promise<{ success: boolean; message: string; details?: Record<string, number> }> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      success: false,
      message: 'Supabase client belum terkonfigurasi. Silakan isi URL dan Anon Key terlebih dahulu.'
    };
  }

  const counts: Record<string, number> = {
    years: 0,
    ika: 0,
    iku: 0,
    ispu: 0,
    iktl: 0,
    ikps: 0,
    lb3Usaha: 0,
    lb3Laporan: 0,
    lb3Pengawasan: 0,
    pengaduan: 0,
    tataLingkungan: 0,
    dokumenPemkab: 0,
    program: 0,
    realisasiPendapatan: 0,
    masterProgram: 0,
    masterKegiatan: 0,
    masterSubKegiatan: 0,
    anggaranBulanan: 0,
    peta: 0,
    batasWilayah: 0,
    pengunjungHarian: 0,
    profilInstansi: 0,
    strukturOrganisasi: 0
  };

  const warnings: string[] = [];

  const dedupeByKey = <T>(rows: T[], keyFn: (r: T) => string): T[] => {
    const map = new Map<string, T>();
    for (const r of rows) {
      map.set(keyFn(r), r);
    }
    return Array.from(map.values());
  };

  const cleanupStaleYearRows = async (
    table: string,
    year: number,
    activeIds: Set<string>
  ): Promise<void> => {
    try {
      const { data: existing } = await client.from(table).select('id').eq('tahun', year);
      const staleIds = (existing || [])
        .map((r: any) => String(r.id))
        .filter((id) => id && !activeIds.has(id));
      if (staleIds.length > 0) {
        for (let i = 0; i < staleIds.length; i += 200) {
          await client
            .from(table)
            .delete()
            .eq('tahun', year)
            .in('id', staleIds.slice(i, i + 200));
        }
      }
    } catch {
      // ignore cleanup failures when table does not exist yet
    }
  };

  const normalizePgDate = (raw: string | undefined | null, fallback: string | null): string | null => {
    if (!raw || typeof raw !== 'string') return fallback;
    const trimmed = raw.trim();
    if (!trimmed) return fallback;
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
    const dmy = trimmed.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
    if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
    return fallback;
  };

  try {
    for (const yearStr of Object.keys(dataStore)) {
      const year = Number(yearStr);
      const data = dataStore[year];
      if (!data) continue;

      const hasPendapatanList = Array.isArray(data.realisasiPendapatanList);
      const padSummary = hasPendapatanList ? summarizePendapatanList(data.realisasiPendapatanList) : null;
      const computedTargetPad = padSummary ? padSummary.totalAnggaran : (data.padRetribusi?.target ?? 350000000);
      const computedRealisasiPad = padSummary ? padSummary.totalRealisasi : (data.padRetribusi?.realisasi ?? 342500000);
      const computedPersentasePad = padSummary
        ? padSummary.persentaseTotal
        : (data.padRetribusi?.persentase ?? 97.86);

      // 1. Upsert dlh_years
      const { error: errYear } = await client.from('dlh_years').upsert({
        tahun: year,
        catatan_tahun: data.catatanTahun || '',
        bobot_ika: data.bobotIklh?.bobotIka ?? 30,
        bobot_iku: data.bobotIklh?.bobotIku ?? 30,
        bobot_iktl: data.bobotIklh?.bobotIktl ?? 30,
        bobot_ikps: data.bobotIklh?.bobotIkps ?? 10,
        target_pad: computedTargetPad,
        realisasi_pad: computedRealisasiPad,
        persentase_pad: computedPersentasePad,
        kesimpulan_umum: data.evaluasiCatatan?.kesimpulanUmum || '',
        kendala_tantangan: data.evaluasiCatatan?.kendalaTantangan || '',
        rekomendasi_solusi: data.evaluasiCatatan?.rekomendasiSolusi || '',
        nama_kepala_dinas: data.evaluasiCatatan?.namaKepalaDinas || 'Drs. Yobie Sandra, M.Si.',
        nip_kepala_dinas: data.evaluasiCatatan?.nipKepalaDinas || '19740512 199403 1 004',
        pangkat_golongan: data.evaluasiCatatan?.pangkatGolongan || 'Pembina Utama Muda (IV/c)',
        tanggal_laporan: data.evaluasiCatatan?.tanggalLaporan || `Kasongan, 31 Desember ${year}`
      });
      if (errYear) throw errYear;
      counts.years++;

      // 1.b Upsert & Clean Sync Realisasi Anggaran Pendapatan (PAD)
      const normText = (v?: string | null) => (v || '').trim().replace(/\s+/g, ' ').toLowerCase();
      if (Array.isArray(data.realisasiPendapatanList)) {
        const padRows = dedupeByKey(
          data.realisasiPendapatanList.map((item, idx) => {
            const totals = computePendapatanItemTotals(item);
            return {
              id: item.id || `pad-${year}-${idx + 1}`,
              tahun: year,
              nama_jenis_pendapatan: (item.namaJenisPendapatan || `Pendapatan ${idx + 1}`).trim(),
              anggaran: totals.anggaran,
              realisasi_keuangan: totals.realisasiKeuangan,
              persentase_keuangan: totals.persentaseKeuangan,
              keterangan: item.keterangan || '',
              realisasi_bulanan: item.realisasiBulanan || [],
              urutan: idx + 1
            };
          }),
          (r) => normText(r.nama_jenis_pendapatan) || r.id
        );
        await cleanupStaleYearRows(
          'dlh_realisasi_pendapatan',
          year,
          new Set(padRows.map((r) => String(r.id)))
        );
        if (padRows.length > 0) {
          const { error: errPad } = await client.from('dlh_realisasi_pendapatan').upsert(padRows);
          if (errPad) {
            if (errPad.message?.toLowerCase().includes('realisasi_bulanan')) {
              const legacyRows = padRows.map(({ realisasi_bulanan: _omit, ...rest }) => rest);
              const { error: errPadLegacy } = await client.from('dlh_realisasi_pendapatan').upsert(legacyRows);
              if (errPadLegacy) {
                console.warn('Realisasi Pendapatan upsert warning:', errPadLegacy.message);
                warnings.push(`dlh_realisasi_pendapatan (${year}): ${errPadLegacy.message}`);
              } else {
                counts.realisasiPendapatan += legacyRows.length;
                warnings.push(`Kolom realisasi_bulanan belum ada pada dlh_realisasi_pendapatan (${year}). Jalankan ulang SQL Schema terbaru agar rincian bulanan PAD tersimpan di Supabase.`);
              }
            } else {
              console.warn('Realisasi Pendapatan upsert warning:', errPad.message);
              warnings.push(`dlh_realisasi_pendapatan (${year}): ${errPad.message}`);
            }
          } else {
            counts.realisasiPendapatan += padRows.length;
          }
        }
      }

      // 2. Upsert & Clean Sync IKA
      if (Array.isArray(data.ikaList)) {
        const rows = dedupeByKey(
          data.ikaList.map((item, idx) => ({
            id: item.id || `ika-${year}-${idx + 1}`,
            tahun: year,
            nama: item.nama || `Titik Pantau ${idx + 1}`,
            koordinat: item.koordinat || '',
            lat: item.lat ?? null,
            lng: item.lng ?? null,
            target: Number(item.target) || 0,
            realisasi: Number(item.realisasi) || 0,
            persentase: Number(item.persentase) || 0,
            satuan: item.satuan || 'Poin',
            keterangan: item.keterangan || ''
          })),
          (r) => r.id
        );
        await cleanupStaleYearRows('dlh_ika_records', year, new Set(rows.map((r) => String(r.id))));
        if (rows.length > 0) {
          const { error } = await client.from('dlh_ika_records').upsert(rows);
          if (error) {
            console.warn('IKA upsert warning:', error.message);
            warnings.push(`dlh_ika_records (${year}): ${error.message}`);
          } else counts.ika += rows.length;
        }
      }

      // 3. Upsert & Clean Sync IKU
      if (Array.isArray(data.ikuList)) {
        const rows = dedupeByKey(
          data.ikuList.map((item, idx) => ({
            id: item.id || `iku-${year}-${idx + 1}`,
            tahun: year,
            nama: item.nama || `Lokasi Pantau ${idx + 1}`,
            koordinat: item.koordinat || '',
            lat: item.lat ?? null,
            lng: item.lng ?? null,
            target: Number(item.target) || 0,
            realisasi: Number(item.realisasi) || 0,
            persentase: Number(item.persentase) || 0,
            satuan: item.satuan || 'Poin',
            keterangan: item.keterangan || ''
          })),
          (r) => r.id
        );
        await cleanupStaleYearRows('dlh_iku_records', year, new Set(rows.map((r) => String(r.id))));
        if (rows.length > 0) {
          const { error } = await client.from('dlh_iku_records').upsert(rows);
          if (error) {
            console.warn('IKU upsert warning:', error.message);
            warnings.push(`dlh_iku_records (${year}): ${error.message}`);
          } else counts.iku += rows.length;
        }
      }

      // 4. Upsert & Clean Sync ISPU Harian
      if (Array.isArray(data.ispuHarianList)) {
        const rows = dedupeByKey(
          data.ispuHarianList.map((item, idx) => ({
            id: item.id || `ispu-${year}-${idx + 1}`,
            tahun: year,
            tanggal: normalizePgDate(item.tanggal, `${year}-01-01`)!,
            waktu_pantau: item.waktuPantau || '15:00 WIB',
            stasiun: item.stasiun || 'Stasiun AQMS Kasongan',
            nilai_ispu: Number(item.nilaiIspu) || 0,
            parameter_kritis: item.parameterKritis || 'PM2.5',
            kategori: item.kategori || 'Baik',
            pm25: item.pm25 ?? null,
            pm10: item.pm10 ?? null,
            so2: item.so2 ?? null,
            co: item.co ?? null,
            o3: item.o3 ?? null,
            no2: item.no2 ?? null,
            hc: item.hc ?? null,
            suhu_c: item.suhuC ?? null,
            kelembaban_persen: item.kelembabanPersen ?? null,
            cuaca: item.cuaca || '',
            keterangan: item.keterangan || '',
            rekomendasi_kesehatan: item.rekomendasiKesehatan || ''
          })),
          (r) => r.id
        );
        await cleanupStaleYearRows('dlh_ispu_harian', year, new Set(rows.map((r) => String(r.id))));
        if (rows.length > 0) {
          const { error } = await client.from('dlh_ispu_harian').upsert(rows);
          if (error) {
            console.warn('ISPU upsert warning:', error.message);
            warnings.push(`dlh_ispu_harian (${year}): ${error.message}`);
          } else counts.ispu += rows.length;
        }
      }

      // 5. Upsert & Clean Sync IKTL
      if (Array.isArray(data.iktlList)) {
        const rows = dedupeByKey(
          data.iktlList.map((item, idx) => ({
            id: item.id || `iktl-${year}-${idx + 1}`,
            tahun: year,
            nama: item.nama || `Kawasan ${idx + 1}`,
            target: Number(item.target) || 0,
            realisasi: Number(item.realisasi) || 0,
            persentase: Number(item.persentase) || 0,
            satuan: item.satuan || 'Poin',
            keterangan: item.keterangan || ''
          })),
          (r) => r.id
        );
        await cleanupStaleYearRows('dlh_iktl_records', year, new Set(rows.map((r) => String(r.id))));
        if (rows.length > 0) {
          const { error } = await client.from('dlh_iktl_records').upsert(rows);
          if (error) {
            console.warn('IKTL upsert warning:', error.message);
            warnings.push(`dlh_iktl_records (${year}): ${error.message}`);
          } else counts.iktl += rows.length;
        }
      }

      // 6. Upsert IKPS Bulanan
      if (data.ikpsData) {
        const penguranganRows = (data.ikpsData.pengurangan || []).map((m, idx) => ({
          id: `ikps-pengurangan-${year}-${idx + 1}`,
          tahun: year,
          kategori_sampah: 'pengurangan',
          bulan: m.bulan,
          bulan_urutan: idx + 1,
          target: m.target,
          realisasi: m.realisasi,
          persentase: m.persentase,
          sampah_ke_tpa_m3: m.sampahKeTpaM3 ?? 0
        }));
        const penangananRows = (data.ikpsData.penanganan || []).map((m, idx) => ({
          id: `ikps-penanganan-${year}-${idx + 1}`,
          tahun: year,
          kategori_sampah: 'penanganan',
          bulan: m.bulan,
          bulan_urutan: idx + 1,
          target: m.target,
          realisasi: m.realisasi,
          persentase: m.persentase,
          sampah_ke_tpa_m3: m.sampahKeTpaM3 ?? 0
        }));
        const allRows = [...penguranganRows, ...penangananRows];
        await cleanupStaleYearRows('dlh_ikps_bulanan', year, new Set(allRows.map((r) => String(r.id))));
        if (allRows.length > 0) {
          const { error } = await client.from('dlh_ikps_bulanan').upsert(allRows);
          if (error) {
            console.warn('IKPS upsert warning:', error.message);
            warnings.push(`dlh_ikps_bulanan (${year}): ${error.message}`);
          } else counts.ikps += allRows.length;
        }
      }

      // 7. Upsert & Clean Sync LB3 Usaha
      if (Array.isArray(data.lb3DaftarUsaha)) {
        const rows = dedupeByKey(
          data.lb3DaftarUsaha.map((u, idx) => ({
            id: u.id || `lb3-usaha-${year}-${idx + 1}`,
            tahun: year,
            nama_usaha: u.namaUsaha || `Usaha ${idx + 1}`,
            jenis_usaha: u.jenisUsaha || '',
            nomor_izin: u.nomorIzin || '',
            jenis_limbah: u.jenisLimbah || '',
            kapasitas_tps: u.kapasitasTps || '',
            alamat_kecamatan: u.alamatKecamatan || '',
            status_izin: u.statusIzin || 'Aktif'
          })),
          (r) => r.id
        );
        await cleanupStaleYearRows('dlh_lb3_daftar_usaha', year, new Set(rows.map((r) => String(r.id))));
        if (rows.length > 0) {
          const { error } = await client.from('dlh_lb3_daftar_usaha').upsert(rows);
          if (error) {
            console.warn('LB3 Usaha upsert warning:', error.message);
            warnings.push(`dlh_lb3_daftar_usaha (${year}): ${error.message}`);
          } else counts.lb3Usaha += rows.length;
        }
      }

      // 8. Upsert & Clean Sync LB3 Laporan Triwulan
      if (Array.isArray(data.lb3LaporanTriwulan)) {
        const rows = dedupeByKey(
          data.lb3LaporanTriwulan.map((l, idx) => ({
            id: l.id || `lb3-lapor-${year}-${idx + 1}`,
            tahun: year,
            nama_usaha: l.namaUsaha || `Usaha ${idx + 1}`,
            triwulan1: Number(l.triwulan1) || 0,
            triwulan2: Number(l.triwulan2) || 0,
            triwulan3: Number(l.triwulan3) || 0,
            triwulan4: Number(l.triwulan4) || 0,
            total_volume_ton: Number(l.totalVolumeTon) || 0,
            nomor_manifest: l.nomorManifest || '',
            catatan: l.catatan || ''
          })),
          (r) => r.id
        );
        await cleanupStaleYearRows('dlh_lb3_laporan_triwulan', year, new Set(rows.map((r) => String(r.id))));
        if (rows.length > 0) {
          const { error } = await client.from('dlh_lb3_laporan_triwulan').upsert(rows);
          if (error) {
            console.warn('LB3 Laporan upsert warning:', error.message);
            warnings.push(`dlh_lb3_laporan_triwulan (${year}): ${error.message}`);
          } else counts.lb3Laporan += rows.length;
        }
      }

      // 8.b Upsert & Clean Sync LB3 Pengawasan
      if (Array.isArray(data.lb3Pengawasan)) {
        const rows = data.lb3Pengawasan.map((p, idx) => ({
          id: `lb3-pengawasan-${year}-${idx + 1}`,
          tahun: year,
          jumlah_melanggar: p.indikatorNegatif?.jumlahMelanggar ?? 0,
          jumlah_taat: p.indikatorPositif?.jumlahTaat ?? 0,
          jumlah_pemeriksaan: p.indikatorPositif?.jumlahPemeriksaan ?? p.indikatorNegatif?.jumlahPemeriksaan ?? 0,
          persentase_ketidaktaatan: p.indikatorNegatif?.persentaseKetidaktaatan ?? 0,
          persentase_ketaatan: p.indikatorPositif?.persentaseKetaatan ?? 100
        }));
        await cleanupStaleYearRows('dlh_lb3_pengawasan', year, new Set(rows.map((r) => String(r.id))));
        if (rows.length > 0) {
          const { error } = await client.from('dlh_lb3_pengawasan').upsert(rows);
          if (error) {
            console.warn('LB3 Pengawasan upsert warning:', error.message);
            warnings.push(`dlh_lb3_pengawasan (${year}): ${error.message}`);
          } else counts.lb3Pengawasan += rows.length;
        }
      }

      // 9. Upsert & Clean Sync Pengaduan
      if (Array.isArray(data.pengaduanList)) {
        const rows = dedupeByKey(
          data.pengaduanList.map((p, idx) => ({
            id: p.id || `adu-${year}-${idx + 1}`,
            tahun: year,
            tanggal_pengaduan: normalizePgDate(p.tanggalPengaduan, `${year}-01-01`)!,
            nama_pengaduan: p.namaPengaduan || '-',
            pelapor: p.pelapor || '-',
            lokasi: p.lokasi || '-',
            tanggal_ditanggapi: normalizePgDate(p.tanggalDitanggapi, null),
            tanggapan_tindaklanjut: p.tanggapanTindaklanjut || '',
            status: p.status || 'Diterima'
          })),
          (r) => r.id
        );
        await cleanupStaleYearRows('dlh_pengaduan_masyarakat', year, new Set(rows.map((r) => String(r.id))));
        if (rows.length > 0) {
          const { error } = await client.from('dlh_pengaduan_masyarakat').upsert(rows);
          if (error) {
            console.warn('Pengaduan upsert warning:', error.message);
            warnings.push(`dlh_pengaduan_masyarakat (${year}): ${error.message}`);
          } else counts.pengaduan += rows.length;
        }
      }

      // 9.b Upsert & Clean Sync Tata Lingkungan & Kehutanan
      if (Array.isArray(data.tataLingkunganList)) {
        const rows = dedupeByKey(
          data.tataLingkunganList.map((t, idx) => ({
            id: t.id || `tlk-${year}-${idx + 1}`,
            tahun: year,
            nama_pemrakarsa: t.namaPemrakarsa || '-',
            alamat: t.alamat || '',
            rencana_usaha: t.rencanaUsaha || '',
            lokasi: t.lokasi || '',
            besaran_luasan: t.besaranLuasan || '',
            bidang_usaha_kegiatan: t.bidangUsahaKegiatan || '',
            jenis_perizinan_lingkungan: t.jenisPerizinanLingkungan || 'UKL-UPL',
            sk_dokumen_izin: t.skDokumenIzin || '',
            penerbit: t.penerbit || '',
            status_aktif: t.statusAktif === 'Tidak Aktif' ? 'Tidak Aktif' : 'Aktif'
          })),
          (r) => r.id
        );
        await cleanupStaleYearRows('dlh_tata_lingkungan', year, new Set(rows.map((r) => String(r.id))));
        if (rows.length > 0) {
          const { error } = await client.from('dlh_tata_lingkungan').upsert(rows);
          if (error) {
            console.warn('Tata Lingkungan upsert warning:', error.message);
            warnings.push(`dlh_tata_lingkungan (${year}): ${error.message}`);
          } else counts.tataLingkungan += rows.length;
        }
      }

      // 9.c Upsert & Clean Sync Daftar Dokumen Diterbitkan Pemerintah Kabupaten Katingan
      if (Array.isArray(data.dokumenPemkabList)) {
        const rows = dedupeByKey(
          data.dokumenPemkabList.map((d, idx) => ({
            id: d.id || `dpk-${year}-${idx + 1}`,
            tahun: year,
            nama_pemrakarsa: d.namaPemrakarsa || '-',
            alamat: d.alamat || '',
            rencana_usaha: d.rencanaUsaha || '',
            lokasi: d.lokasi || '',
            besaran_luasan: d.besaranLuasan || '',
            bidang_usaha_kegiatan: d.bidangUsahaKegiatan || '',
            jenis_perizinan_lingkungan: d.jenisPerizinanLingkungan || 'UKL-UPL',
            sk_dokumen_izin: d.skDokumenIzin || '',
            penerbit: d.penerbit || 'Pemerintah Kabupaten Katingan',
            status_aktif: d.statusAktif === 'Tidak Aktif' ? 'Tidak Aktif' : 'Aktif'
          })),
          (r) => r.id
        );
        await cleanupStaleYearRows('dlh_dokumen_pemkab', year, new Set(rows.map((r) => String(r.id))));
        if (rows.length > 0) {
          const { error } = await client.from('dlh_dokumen_pemkab').upsert(rows);
          if (error) {
            console.warn('Dokumen Pemkab upsert warning:', error.message);
            warnings.push(`dlh_dokumen_pemkab (${year}): ${error.message}`);
          } else counts.dokumenPemkab += rows.length;
        }
      }

      // 10.a Upsert Master Program, Kegiatan & Sub Kegiatan (Tabs 1, 2, 3)
      const masterCatalog = loadProgramMasterCatalog(year, data.programKegiatanList || []);
      const masterSyncRes = await syncProgramMasterCatalogToSupabase(year, masterCatalog);
      if (masterSyncRes.success) {
        counts.masterProgram += masterCatalog.programs.length;
        counts.masterKegiatan += masterCatalog.kegiatan.length;
        counts.masterSubKegiatan += masterCatalog.subKegiatan.length;
      } else if (masterSyncRes.message) {
        warnings.push(masterSyncRes.message);
      }

      // 10.b Upsert & Clean Sync Program & Kegiatan
      const normTxt = (v?: string | null) => (v || '').trim().replace(/\s+/g, ' ').toLowerCase();
      const dpaListRaw = Array.isArray(data.programKegiatanList) ? data.programKegiatanList : [];
      const dpaListDeduped = dedupeByKey(
        dpaListRaw,
        (p) => `${normTxt(p.namaProgram)}::${normTxt(p.namaKegiatan)}::${normTxt(p.subKegiatan)}`
      );
      const activeDpaIds = new Set(dpaListDeduped.map((p) => p.id));

      // Hapus baris DPA yang sudah dihapus di UI sebelum upsert agar tidak bentrok unique constraint
      await cleanupStaleYearRows('dlh_program_kegiatan', year, activeDpaIds);

      if (dpaListDeduped.length > 0) {
        const calcJumlahPaket = (bulanan: any[] = []) =>
          bulanan.reduce((sum, b) => {
            const sumJenis =
              (Number(b?.jumlahPaketOperasi) || 0) +
              (Number(b?.jumlahPaketModal) || 0);
            return sum + (sumJenis > 0 ? sumJenis : Number(b?.jumlahPaket) || 0);
          }, 0);
        const calcRealPaket = (bulanan: any[] = []) =>
          bulanan.reduce((sum, b) => {
            const sumJenis =
              (Number(b?.realisasiPaketOperasi) || 0) +
              (Number(b?.realisasiPaketModal) || 0);
            return sum + (sumJenis > 0 ? sumJenis : Number(b?.realisasiPaket) || 0);
          }, 0);

        const baseRows = dpaListDeduped.map((p) => ({
          id: p.id,
          tahun: year,
          nama_program: (p.namaProgram || '').trim(),
          nama_kegiatan: (p.namaKegiatan || '').trim(),
          sub_kegiatan: (p.subKegiatan || '').trim(),
          pagu_anggaran: p.paguAnggaran,
          realisasi_anggaran: p.realisasiAnggaran,
          persentase_keuangan: p.persentaseKeuangan,
          persentase_fisik: p.persentaseFisik,
          pptk: p.pptk,
          keterangan: p.keterangan || '',
          dokumen_pdf: p.dokumenPdf || []
        }));
        const fullRows = dpaListDeduped.map((p, idx) => {
          const matchedProg = masterCatalog.programs.find(
            (mp) => normTxt(mp.namaProgram) === normTxt(p.namaProgram)
          );
          const matchedKeg = masterCatalog.kegiatan.find(
            (mk) =>
              normTxt(mk.namaProgram) === normTxt(p.namaProgram) &&
              normTxt(mk.namaKegiatan) === normTxt(p.namaKegiatan)
          );
          const matchedSub = masterCatalog.subKegiatan.find(
            (ms) =>
              normTxt(ms.namaProgram) === normTxt(p.namaProgram) &&
              normTxt(ms.namaKegiatan) === normTxt(p.namaKegiatan) &&
              normTxt(ms.subKegiatan) === normTxt(p.subKegiatan)
          );
          return {
            ...baseRows[idx],
            saldo_anggaran: (Number(p.paguAnggaran) || 0) - (Number(p.realisasiAnggaran) || 0),
            master_program_id: matchedProg?.id || null,
            input_program: p.inputProgram || '',
            master_kegiatan_id: matchedKeg?.id || null,
            output_kegiatan: p.outputKegiatan || '',
            master_sub_kegiatan_id: matchedSub?.id || null,
            outcome_sub_kegiatan: p.outcomeSubKegiatan || '',
            jumlah_paket: calcJumlahPaket(p.realisasiBulanan || []),
            realisasi_paket: calcRealPaket(p.realisasiBulanan || []),
            urutan: idx + 1,
            realisasi_bulanan: p.realisasiBulanan || []
          };
        });
        const { error } = await client.from('dlh_program_kegiatan').upsert(fullRows);
        if (error) {
          const msgLower = (error.message || '').toLowerCase();
          if (
            msgLower.includes('saldo_anggaran') ||
            msgLower.includes('realisasi_bulanan') ||
            msgLower.includes('input_program') ||
            msgLower.includes('output_kegiatan') ||
            msgLower.includes('outcome_sub_kegiatan') ||
            msgLower.includes('master_program_id') ||
            msgLower.includes('master_kegiatan_id') ||
            msgLower.includes('master_sub_kegiatan_id') ||
            msgLower.includes('jumlah_paket') ||
            msgLower.includes('realisasi_paket') ||
            msgLower.includes('urutan')
          ) {
            const { error: fallbackError } = await client.from('dlh_program_kegiatan').upsert(baseRows);
            if (fallbackError) {
              console.warn('Program upsert warning:', fallbackError.message);
              warnings.push(`dlh_program_kegiatan (${year}): ${fallbackError.message}`);
            } else {
              counts.program += baseRows.length;
              warnings.push(`Kolom tambahan Program & Kegiatan (Saldo Anggaran/Master ID/Paket/Input/Output/Outcome/Bulanan) belum tersedia di Supabase (${year}). Jalankan ulang SQL Schema terbaru agar semua field tersimpan di cloud.`);
            }
          } else {
            console.warn('Program upsert warning:', error.message);
            warnings.push(`dlh_program_kegiatan (${year}): ${error.message}`);
          }
        } else {
          counts.program += fullRows.length;
        }
      }

      // 11. Upsert Realisasi Anggaran Tahunan & Bulanan
      if (data.realisasiAnggaranTahunan) {
        const tah = data.realisasiAnggaranTahunan;
        const { error: errAnggaranTahunan } = await client.from('dlh_realisasi_anggaran_tahunan').upsert({
          tahun: year,
          pagu_dpa_total: tah.paguDpaTotal,
          target_total_keuangan: tah.targetTotalKeuangan,
          realisasi_total_keuangan: tah.realisasiTotalKeuangan,
          capaian_keuangan_total: tah.capaianKeuanganTotal,
          target_total_fisik: tah.targetTotalFisik,
          realisasi_total_fisik: tah.realisasiTotalFisik,
          capaian_fisik_total: tah.capaianFisikTotal,
          catatan_deviasi: tah.catatanDeviasi || ''
        });
        if (errAnggaranTahunan) {
          console.warn('Anggaran tahunan upsert warning:', errAnggaranTahunan.message);
          warnings.push(`dlh_realisasi_anggaran_tahunan (${year}): ${errAnggaranTahunan.message}`);
        }

        if (tah.dataBulanan && tah.dataBulanan.length > 0) {
          const baseBulananRows = tah.dataBulanan.map((b, idx) => ({
            id: `anggaran-bulan-${year}-${idx + 1}`,
            tahun: year,
            bulan: b.bulan,
            bulan_urutan: idx + 1,
            target_keuangan: b.targetKeuangan,
            realisasi_keuangan: b.realisasiKeuangan,
            persentase_keuangan: b.persentaseKeuangan,
            target_fisik: b.targetFisik,
            realisasi_fisik: b.realisasiFisik,
            persentase_fisik: b.persentaseFisik,
            keterangan: b.kendala
              ? JSON.stringify({ keterangan: b.keterangan || '', kendala: b.kendala })
              : b.keterangan || ''
          }));
          const fullBulananRows = tah.dataBulanan.map((b, idx) => ({
            id: `anggaran-bulan-${year}-${idx + 1}`,
            tahun: year,
            bulan: b.bulan,
            bulan_urutan: idx + 1,
            target_keuangan: b.targetKeuangan,
            realisasi_keuangan: b.realisasiKeuangan,
            persentase_keuangan: b.persentaseKeuangan,
            target_fisik: b.targetFisik,
            realisasi_fisik: b.realisasiFisik,
            persentase_fisik: b.persentaseFisik,
            keterangan: b.keterangan || '',
            kendala: b.kendala || ''
          }));
          await cleanupStaleYearRows(
            'dlh_realisasi_anggaran_bulanan',
            year,
            new Set(fullBulananRows.map((r) => String(r.id)))
          );
          const { error } = await client.from('dlh_realisasi_anggaran_bulanan').upsert(fullBulananRows);
          if (error) {
            if ((error.message || '').toLowerCase().includes('kendala')) {
              const { error: fallbackErr } = await client
                .from('dlh_realisasi_anggaran_bulanan')
                .upsert(baseBulananRows);
              if (fallbackErr) {
                console.warn('Anggaran bulanan upsert warning:', fallbackErr.message);
                warnings.push(`dlh_realisasi_anggaran_bulanan (${year}): ${fallbackErr.message}`);
              } else counts.anggaranBulanan += baseBulananRows.length;
            } else {
              console.warn('Anggaran bulanan upsert warning:', error.message);
              warnings.push(`dlh_realisasi_anggaran_bulanan (${year}): ${error.message}`);
            }
          } else counts.anggaranBulanan += fullBulananRows.length;
        }
      }

      // 12. Upsert Peta Spasial (uniform keys across all layer types for PostgREST bulk upsert)
      const createEmptyPetaRow = (id: string, tipeLayer: string, namaLokasi: string, latVal: number, lngVal: number) => ({
        id,
        tahun: year,
        tipe_layer: tipeLayer,
        nama_lokasi: namaLokasi,
        lat: Number.isFinite(latVal) ? latVal : -1.8942,
        lng: Number.isFinite(lngVal) ? lngVal : 113.3831,
        kecamatan: null as string | null,
        provinsi: null as string | null,
        kabkota: null as string | null,
        parameter_uji: null as string | null,
        hasil_ika: null as number | null,
        status_mutu: null as string | null,
        periode_pantau: null as string | null,
        tingkat_kepercayaan: null as string | null,
        tanggal: null as string | null,
        waktu_deteksi: null as string | null,
        satelit: null as string | null,
        status_verifikasi: null as string | null,
        sumber_data: null as string | null,
        jenis_fasilitas: null as string | null,
        kapasitas_m3: null as number | null,
        frekuensi_angkut: null as string | null,
        petugas_armada: null as string | null
      });

      const petaRows: any[] = [];
      if (data.petaTitikAir) {
        data.petaTitikAir.forEach((item, idx) => {
          const lat = Number(item.koordinat?.lat);
          const lng = Number(item.koordinat?.lng);
          petaRows.push({
            ...createEmptyPetaRow(
              item.id || `peta-air-${year}-${idx + 1}`,
              'air',
              item.namaLokasi || `Titik Air ${idx + 1}`,
              lat,
              lng
            ),
            provinsi: 'Kalimantan Tengah',
            kabkota: 'Kabupaten Katingan',
            parameter_uji: item.parameterUji || '',
            hasil_ika: Number(item.hasilIka) || 0,
            status_mutu: item.statusMutu || 'Cemar Ringan',
            periode_pantau: item.periodePantau || 'Triwulan II'
          });
        });
      }
      if (data.petaHotspot) {
        data.petaHotspot.forEach((item, idx) => {
          const lat = Number(item.koordinat?.lat);
          const lng = Number(item.koordinat?.lng);
          petaRows.push({
            ...createEmptyPetaRow(
              item.id || `peta-hotspot-${year}-${idx + 1}`,
              'hotspot',
              item.namaLokasi || `Hotspot ${idx + 1}`,
              lat,
              lng
            ),
            kecamatan: item.kecamatan || 'Katingan Hilir',
            provinsi: item.provinsi || 'Kalimantan Tengah',
            kabkota: item.kabkota || 'Kabupaten Katingan',
            tingkat_kepercayaan: item.tingkatKepercayaan || 'Sedang',
            tanggal: normalizePgDate(item.tanggal, null),
            waktu_deteksi: item.waktuDeteksi || null,
            satelit: item.satelit || 'SNPP / VIIRS',
            status_verifikasi: item.statusVerifikasi || 'Terpantau',
            sumber_data: item.sumberData || (String(item.id || '').startsWith('sipongi-') ? 'SiPongi+ Gakkum Kehutanan' : 'DLH Kab. Katingan')
          });
        });
      }
      if (data.petaPelayananSampah) {
        data.petaPelayananSampah.forEach((item, idx) => {
          const lat = Number(item.koordinat?.lat);
          const lng = Number(item.koordinat?.lng);
          petaRows.push({
            ...createEmptyPetaRow(
              item.id || `peta-sampah-${year}-${idx + 1}`,
              'sampah',
              item.namaLokasi || `Fasilitas Sampah ${idx + 1}`,
              lat,
              lng
            ),
            provinsi: 'Kalimantan Tengah',
            kabkota: 'Kabupaten Katingan',
            jenis_fasilitas: item.jenis || 'TPS / Kontainer',
            kapasitas_m3: Number(item.kapasitasM3) || 0,
            frekuensi_angkut: item.frekuensiAngkut || '1 kali sehari',
            petugas_armada: item.petugasArmada || 'Armada DLH'
          });
        });
      }

      const dedupedPeta = dedupeByKey(petaRows, (r) => r.id);
      await cleanupStaleYearRows(
        'dlh_peta_spasial',
        year,
        new Set(dedupedPeta.map((r) => String(r.id)))
      );

      if (dedupedPeta.length > 0) {
        const { error } = await client.from('dlh_peta_spasial').upsert(dedupedPeta);
        if (error) {
          const msgLower = (error.message || '').toLowerCase();
          if (
            msgLower.includes('provinsi') ||
            msgLower.includes('kabkota') ||
            msgLower.includes('waktu_deteksi') ||
            msgLower.includes('sumber_data')
          ) {
            const legacyPeta = dedupedPeta.map(({ provinsi, kabkota, waktu_deteksi, sumber_data, ...rest }) => rest);
            const { error: fallbackErr } = await client.from('dlh_peta_spasial').upsert(legacyPeta);
            if (fallbackErr) {
              console.warn('Peta spasial upsert warning:', fallbackErr.message);
              warnings.push(`dlh_peta_spasial (${year}): ${fallbackErr.message}`);
            } else {
              counts.peta += legacyPeta.length;
              warnings.push(`Kolom tambahan Peta Spasial SiPongi+ (provinsi, kabkota, waktu_deteksi, sumber_data) belum tersedia di Supabase (${year}). Jalankan ulang SQL Schema terbaru.`);
            }
          } else {
            console.warn('Peta spasial upsert warning:', error.message);
            warnings.push(`dlh_peta_spasial (${year}): ${error.message}`);
          }
        } else {
          counts.peta += dedupedPeta.length;
        }
      }
    }

    // 13. Upsert Jumlah Pengunjung Harian (dlh_pengunjung_harian)
    try {
      const rawVisitors = localStorage.getItem('dlh_jumlah_pengunjung_harian_v1');
      if (rawVisitors) {
        const parsedVisitors = JSON.parse(rawVisitors);
        if (Array.isArray(parsedVisitors) && parsedVisitors.length > 0) {
          const visitorRows = dedupeByKey(
            parsedVisitors
              .filter((v: any) => v && v.tanggal)
              .map((v: any) => ({
                tanggal: normalizePgDate(String(v.tanggal), '')!,
                jumlah_pengunjung: Math.max(0, Number(v.jumlahPengunjung) || 0)
              }))
              .filter((v) => Boolean(v.tanggal)),
            (r) => r.tanggal
          );
          if (visitorRows.length > 0) {
            const { error } = await client.from('dlh_pengunjung_harian').upsert(visitorRows);
            if (error) {
              console.warn('Pengunjung harian upsert warning:', error.message);
              warnings.push(`dlh_pengunjung_harian: ${error.message}`);
            } else {
              counts.pengunjungHarian = visitorRows.length;
            }
          }
        }
      }
    } catch {
      // ignore localStorage read failures
    }

    // 14. Upsert Profil Kantor Instansi & Struktur Organisasi (dlh_profil_instansi & dlh_struktur_organisasi)
    const officeProfile = loadProfilKantorData();
    const officeSync = await syncProfilKantorToSupabase(officeProfile);
    if (!officeSync.success) {
      warnings.push(officeSync.message);
    } else {
      counts.profilInstansi = 1;
      counts.strukturOrganisasi = officeProfile.struktur.length;
    }

    // 15. Upsert Poligon Batas Wilayah SiPongi+ Kalimantan (dlh_peta_batas_wilayah)
    const boundarySync = await syncKalimantanBoundariesToSupabase();
    if (!boundarySync.success) {
      warnings.push(boundarySync.message);
    } else {
      counts.batasWilayah = boundarySync.count;
    }

    if (warnings.length > 0) {
      return {
        success: false,
        message: `Sinkronisasi selesai sebagian dengan ${warnings.length} kendala (${warnings[0]}). Pastikan SQL terbaru pada tab "Struktur Database (25 Tabel SQL)" sudah dijalankan di Supabase SQL Editor.`,
        details: counts
      };
    }

    return {
      success: true,
      message: 'Seluruh data (25 tabel relasional) berhasil disinkronkan ke Supabase Database!',
      details: counts
    };
  } catch (err: any) {
    console.error('Error syncing data to Supabase:', err);
    let msg = err?.message || 'Pastikan skema tabel sudah dibuat di Supabase.';
    if (
      err?.code === 'PGRST125' ||
      err?.code === 'PGRST205' ||
      err?.code === '42P01' ||
      msg.includes('Invalid path') ||
      msg.includes('schema cache')
    ) {
      msg = 'Tabel database belum dibuat di Supabase (Error PGRST125 / Tabel tidak ditemukan). Silakan buka tab "Struktur Database (25 Tabel SQL)", klik "Salin SQL Script", lalu tempel dan jalankan di Supabase SQL Editor terlebih dahulu.';
    }
    return {
      success: false,
      message: `Sinkronisasi gagal: ${msg}`
    };
  }
}

/**
 * Fetch and assemble yearly data from Supabase
 */
export async function fetchAllDataFromSupabase(): Promise<{
  success: boolean;
  dataStore?: Record<number, YearlyDLHData>;
  message: string;
}> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      success: false,
      message: 'Supabase client belum terkonfigurasi.'
    };
  }

  try {
    const { data: years, error: errYears } = await client.from('dlh_years').select('*');
    if (errYears) {
      if (
        errYears.code === 'PGRST125' ||
        errYears.code === 'PGRST205' ||
        errYears.code === '42P01' ||
        errYears.message?.includes('Invalid path') ||
        errYears.message?.includes('schema cache')
      ) {
        return {
          success: false,
          message: 'Tabel database belum dibuat di Supabase (Error PGRST125: Tabel dlh_years belum ada). Buka tab "Struktur Database (25 Tabel SQL)", salin SQL Script, dan jalankan di Supabase SQL Editor.'
        };
      }
      throw errYears;
    }

    if (!years || years.length === 0) {
      return {
        success: false,
        message: 'Tabel dlh_years di Supabase masih kosong.'
      };
    }

    const resultStore: Record<number, YearlyDLHData> = {};

    for (const yr of years) {
      const year = yr.tahun;

      const [
        resIka,
        resIku,
        resIspu,
        resIktl,
        resIkps,
        resLb3Usaha,
        resLb3Laporan,
        resLb3Pengawasan,
        resPengaduan,
        resProgram,
        resAnggaranTahunan,
        resAnggaranBulanan,
        resPeta,
        resTataLingkungan,
        resDokumenPemkab,
        resPendapatan
      ] = await Promise.all([
        client.from('dlh_ika_records').select('*').eq('tahun', year),
        client.from('dlh_iku_records').select('*').eq('tahun', year),
        client.from('dlh_ispu_harian').select('*').eq('tahun', year).order('tanggal', { ascending: false }),
        client.from('dlh_iktl_records').select('*').eq('tahun', year),
        client.from('dlh_ikps_bulanan').select('*').eq('tahun', year).order('bulan_urutan', { ascending: true }),
        client.from('dlh_lb3_daftar_usaha').select('*').eq('tahun', year),
        client.from('dlh_lb3_laporan_triwulan').select('*').eq('tahun', year),
        client.from('dlh_lb3_pengawasan').select('*').eq('tahun', year),
        client.from('dlh_pengaduan_masyarakat').select('*').eq('tahun', year).order('tanggal_pengaduan', { ascending: false }),
        client
          .from('dlh_program_kegiatan')
          .select('*')
          .eq('tahun', year)
          .order('nama_program', { ascending: true })
          .order('nama_kegiatan', { ascending: true })
          .order('sub_kegiatan', { ascending: true }),
        client.from('dlh_realisasi_anggaran_tahunan').select('*').eq('tahun', year).maybeSingle(),
        client.from('dlh_realisasi_anggaran_bulanan').select('*').eq('tahun', year).order('bulan_urutan', { ascending: true }),
        client.from('dlh_peta_spasial').select('*').eq('tahun', year),
        client.from('dlh_tata_lingkungan').select('*').eq('tahun', year),
        client.from('dlh_dokumen_pemkab').select('*').eq('tahun', year),
        client.from('dlh_realisasi_pendapatan').select('*').eq('tahun', year).order('urutan', { ascending: true })
      ]);

      const ikpsPengurangan = (resIkps.data || [])
        .filter(r => r.kategori_sampah === 'pengurangan')
        .map(r => ({
          bulan: r.bulan,
          target: Number(r.target),
          realisasi: Number(r.realisasi),
          persentase: Number(r.persentase),
          sampahKeTpaM3: Number(r.sampah_ke_tpa_m3 || 0)
        }));

      const ikpsPenanganan = (resIkps.data || [])
        .filter(r => r.kategori_sampah === 'penanganan')
        .map(r => ({
          bulan: r.bulan,
          target: Number(r.target),
          realisasi: Number(r.realisasi),
          persentase: Number(r.persentase),
          sampahKeTpaM3: Number(r.sampah_ke_tpa_m3 || 0)
        }));

      const petaTitikAir = (resPeta.data || [])
        .filter(p => p.tipe_layer === 'air')
        .map(p => ({
          id: p.id,
          namaLokasi: p.nama_lokasi,
          koordinat: { lat: Number(p.lat), lng: Number(p.lng) },
          parameterUji: p.parameter_uji || '',
          hasilIka: Number(p.hasil_ika || 0),
          statusMutu: p.status_mutu || 'Cemar Ringan',
          periodePantau: p.periode_pantau || 'Triwulan II'
        }));

      const petaHotspot = (resPeta.data || [])
        .filter(p => p.tipe_layer === 'hotspot')
        .map(p => ({
          id: p.id,
          namaLokasi: p.nama_lokasi,
          kecamatan: p.kecamatan || 'Katingan Hilir',
          koordinat: { lat: Number(p.lat), lng: Number(p.lng) },
          tingkatKepercayaan: p.tingkat_kepercayaan || 'Sedang',
          tanggal: p.tanggal || '',
          satelit: p.satelit || 'SNPP / VIIRS',
          statusVerifikasi: p.status_verifikasi || 'Terpantau',
          provinsi: p.provinsi || undefined,
          kabkota: p.kabkota || undefined,
          waktuDeteksi: p.waktu_deteksi || undefined,
          sumberData: p.sumber_data || undefined
        }));

      const petaPelayananSampah = (resPeta.data || [])
        .filter(p => p.tipe_layer === 'sampah')
        .map(p => ({
          id: p.id,
          namaLokasi: p.nama_lokasi,
          jenis: p.jenis_fasilitas || 'Kontainer Sampah',
          koordinat: { lat: Number(p.lat), lng: Number(p.lng) },
          kapasitasM3: Number(p.kapasitas_m3 || 8),
          frekuensiAngkut: p.frekuensi_angkut || '1 kali sehari',
          petugasArmada: p.petugas_armada || 'Armada DLH'
        }));

      resultStore[year] = {
        tahun: year,
        catatanTahun: yr.catatan_tahun || undefined,
        bobotIklh: {
          bobotIka: Number(yr.bobot_ika ?? 30),
          bobotIku: Number(yr.bobot_iku ?? 30),
          bobotIktl: Number(yr.bobot_iktl ?? 30),
          bobotIkps: Number(yr.bobot_ikps ?? 10)
        },
        ikaList: (resIka.data || []).map(r => ({
          id: r.id,
          nama: r.nama,
          koordinat: r.koordinat,
          lat: r.lat != null ? Number(r.lat) : undefined,
          lng: r.lng != null ? Number(r.lng) : undefined,
          target: Number(r.target),
          realisasi: Number(r.realisasi),
          persentase: Number(r.persentase),
          satuan: r.satuan || 'Poin',
          keterangan: r.keterangan || ''
        })),
        ikuList: (resIku.data || []).map(r => ({
          id: r.id,
          nama: r.nama,
          koordinat: r.koordinat,
          lat: r.lat != null ? Number(r.lat) : undefined,
          lng: r.lng != null ? Number(r.lng) : undefined,
          target: Number(r.target),
          realisasi: Number(r.realisasi),
          persentase: Number(r.persentase),
          satuan: r.satuan || 'Poin',
          keterangan: r.keterangan || ''
        })),
        ispuHarianList: (resIspu.data || []).map(r => ({
          id: r.id,
          tanggal: r.tanggal,
          waktuPantau: r.waktu_pantau,
          stasiun: r.stasiun,
          nilaiIspu: Number(r.nilai_ispu),
          parameterKritis: r.parameter_kritis,
          kategori: r.kategori,
          pm25: r.pm25 != null ? Number(r.pm25) : undefined,
          pm10: r.pm10 != null ? Number(r.pm10) : undefined,
          so2: r.so2 != null ? Number(r.so2) : undefined,
          co: r.co != null ? Number(r.co) : undefined,
          o3: r.o3 != null ? Number(r.o3) : undefined,
          no2: r.no2 != null ? Number(r.no2) : undefined,
          hc: r.hc != null ? Number(r.hc) : undefined,
          suhuC: r.suhu_c != null ? Number(r.suhu_c) : undefined,
          kelembabanPersen: r.kelembaban_persen != null ? Number(r.kelembaban_persen) : undefined,
          cuaca: r.cuaca || '',
          keterangan: r.keterangan || '',
          rekomendasiKesehatan: r.rekomendasi_kesehatan || ''
        })),
        iktlList: (resIktl.data || []).map(r => ({
          id: r.id,
          nama: r.nama,
          target: Number(r.target),
          realisasi: Number(r.realisasi),
          persentase: Number(r.persentase),
          satuan: r.satuan || 'Poin',
          keterangan: r.keterangan || ''
        })),
        ikpsData: {
          pengurangan: ikpsPengurangan,
          penanganan: ikpsPenanganan
        },
        lb3DaftarUsaha: (resLb3Usaha.data || []).map(r => ({
          id: r.id,
          namaUsaha: r.nama_usaha,
          jenisUsaha: r.jenis_usaha,
          nomorIzin: r.nomor_izin,
          jenisLimbah: r.jenis_limbah,
          kapasitasTps: r.kapasitas_tps,
          alamatKecamatan: r.alamat_kecamatan,
          statusIzin: r.status_izin
        })),
        lb3LaporanTriwulan: (resLb3Laporan.data || []).map(r => ({
          id: r.id,
          namaUsaha: r.nama_usaha,
          triwulan1: r.triwulan1,
          triwulan2: r.triwulan2,
          triwulan3: r.triwulan3,
          triwulan4: r.triwulan4,
          totalVolumeTon: Number(r.total_volume_ton),
          nomorManifest: r.nomor_manifest,
          catatan: r.catatan || ''
        })),
        lb3Pengawasan:
          resLb3Pengawasan.data && resLb3Pengawasan.data.length > 0
            ? resLb3Pengawasan.data.map(r => ({
                indikatorNegatif: {
                  jumlahMelanggar: Number(r.jumlah_melanggar ?? 0),
                  jumlahPemeriksaan: Number(r.jumlah_pemeriksaan ?? 0),
                  persentaseKetidaktaatan: Number(r.persentase_ketidaktaatan ?? 0)
                },
                indikatorPositif: {
                  jumlahTaat: Number(r.jumlah_taat ?? 0),
                  jumlahPemeriksaan: Number(r.jumlah_pemeriksaan ?? 0),
                  persentaseKetaatan: Number(r.persentase_ketaatan ?? 100)
                }
              }))
            : [
                {
                  indikatorNegatif: { jumlahMelanggar: 0, jumlahPemeriksaan: 8, persentaseKetidaktaatan: 0 },
                  indikatorPositif: { jumlahTaat: 8, jumlahPemeriksaan: 8, persentaseKetaatan: 100 }
                }
              ],
        pengaduanList: (resPengaduan.data || []).map(r => ({
          id: r.id,
          tanggalPengaduan: r.tanggal_pengaduan,
          namaPengaduan: r.nama_pengaduan,
          pelapor: r.pelapor,
          lokasi: r.lokasi,
          tanggalDitanggapi: r.tanggal_ditanggapi || '',
          tanggapanTindaklanjut: r.tanggapan_tindaklanjut || '',
          status: r.status
        })),
        tataLingkunganList: (resTataLingkungan.data || []).map(r => ({
          id: r.id,
          namaPemrakarsa: r.nama_pemrakarsa,
          alamat: r.alamat,
          rencanaUsaha: r.rencana_usaha,
          lokasi: r.lokasi,
          besaranLuasan: r.besaran_luasan || '',
          bidangUsahaKegiatan: r.bidang_usaha_kegiatan || '',
          jenisPerizinanLingkungan: r.jenis_perizinan_lingkungan,
          skDokumenIzin: r.sk_dokumen_izin,
          penerbit: r.penerbit,
          statusAktif: r.status_aktif === 'Tidak Aktif' ? 'Tidak Aktif' : 'Aktif'
        })),
        dokumenPemkabList: (resDokumenPemkab.data || []).map(r => ({
          id: r.id,
          namaPemrakarsa: r.nama_pemrakarsa,
          alamat: r.alamat,
          rencanaUsaha: r.rencana_usaha,
          lokasi: r.lokasi,
          besaranLuasan: r.besaran_luasan || '',
          bidangUsahaKegiatan: r.bidang_usaha_kegiatan || '',
          jenisPerizinanLingkungan: r.jenis_perizinan_lingkungan,
          skDokumenIzin: r.sk_dokumen_izin,
          penerbit: r.penerbit,
          statusAktif: r.status_aktif === 'Tidak Aktif' ? 'Tidak Aktif' : 'Aktif'
        })),
        programKegiatanList: (resProgram.data || []).map(r => ({
          id: r.id,
          namaProgram: r.nama_program,
          inputProgram: r.input_program || '',
          namaKegiatan: r.nama_kegiatan,
          outputKegiatan: r.output_kegiatan || '',
          subKegiatan: r.sub_kegiatan || '',
          outcomeSubKegiatan: r.outcome_sub_kegiatan || '',
          paguAnggaran: Number(r.pagu_anggaran),
          realisasiAnggaran: Number(r.realisasi_anggaran),
          persentaseKeuangan: Number(r.persentase_keuangan),
          persentaseFisik: Number(r.persentase_fisik),
          pptk: r.pptk,
          keterangan: r.keterangan || '',
          dokumenPdf: r.dokumen_pdf || [],
          realisasiBulanan: Array.isArray(r.realisasi_bulanan) ? r.realisasi_bulanan : []
        })),
        realisasiAnggaranTahunan: resAnggaranTahunan.data ? {
          paguDpaTotal: Number(resAnggaranTahunan.data.pagu_dpa_total),
          targetTotalKeuangan: Number(resAnggaranTahunan.data.target_total_keuangan),
          realisasiTotalKeuangan: Number(resAnggaranTahunan.data.realisasi_total_keuangan),
          capaianKeuanganTotal: Number(resAnggaranTahunan.data.capaian_keuangan_total),
          targetTotalFisik: Number(resAnggaranTahunan.data.target_total_fisik),
          realisasiTotalFisik: Number(resAnggaranTahunan.data.realisasi_total_fisik),
          capaianFisikTotal: Number(resAnggaranTahunan.data.capaian_fisik_total),
          catatanDeviasi: resAnggaranTahunan.data.catatan_deviasi || '',
          dataBulanan: (resAnggaranBulanan.data || []).map(b => {
            let parsedKeterangan = b.keterangan || '';
            let parsedKendala = b.kendala || '';
            if (typeof b.keterangan === 'string' && b.keterangan.startsWith('{')) {
              try {
                const obj = JSON.parse(b.keterangan);
                if (obj && typeof obj === 'object' && 'kendala' in obj) {
                  parsedKeterangan = String(obj.keterangan || '');
                  if (!parsedKendala) {
                    parsedKendala = String(obj.kendala || '');
                  }
                }
              } catch {
                // fallback to plain string
              }
            }
            return {
              bulan: b.bulan,
              targetKeuangan: Number(b.target_keuangan),
              realisasiKeuangan: Number(b.realisasi_keuangan),
              persentaseKeuangan: Number(b.persentase_keuangan),
              targetFisik: Number(b.target_fisik),
              realisasiFisik: Number(b.realisasi_fisik),
              persentaseFisik: Number(b.persentase_fisik),
              keterangan: parsedKeterangan,
              kendala: parsedKendala
            };
          })
        } : undefined,
        petaTitikAir,
        petaHotspot,
        petaPelayananSampah,
        ...(() => {
          const fetchedPendapatanList =
            !resPendapatan.error && Array.isArray(resPendapatan.data) && resPendapatan.data.length > 0
              ? resPendapatan.data.map(r => {
                  const rawBulanan = Array.isArray(r.realisasi_bulanan) && r.realisasi_bulanan.length > 0
                    ? r.realisasi_bulanan
                    : undefined;
                  const baseItem = {
                    id: r.id,
                    namaJenisPendapatan: r.nama_jenis_pendapatan,
                    anggaran: Number(r.anggaran) || 0,
                    realisasiKeuangan: Number(r.realisasi_keuangan) || 0,
                    persentaseKeuangan: Number(r.persentase_keuangan) || 0,
                    keterangan: r.keterangan || '',
                    realisasiBulanan: rawBulanan
                  };
                  const totals = computePendapatanItemTotals(baseItem);
                  return {
                    ...baseItem,
                    anggaran: totals.anggaran,
                    realisasiKeuangan: totals.realisasiKeuangan,
                    persentaseKeuangan: totals.persentaseKeuangan
                  };
                })
              : undefined;

          const padSummary = fetchedPendapatanList
            ? summarizePendapatanList(fetchedPendapatanList)
            : null;

          return {
            realisasiPendapatanList: fetchedPendapatanList,
            padRetribusi: padSummary
              ? {
                  target: padSummary.totalAnggaran,
                  realisasi: padSummary.totalRealisasi,
                  persentase: padSummary.persentaseTotal,
                  satuan: 'Rupiah'
                }
              : {
                  target: Number(yr.target_pad ?? 350000000),
                  realisasi: Number(yr.realisasi_pad ?? 342500000),
                  persentase: Number(yr.persentase_pad ?? 97.86),
                  satuan: 'Rupiah'
                }
          };
        })(),
        evaluasiCatatan: {
          kesimpulanUmum: yr.kesimpulan_umum || '',
          kendalaTantangan: yr.kendala_tantangan || '',
          rekomendasiSolusi: yr.rekomendasi_solusi || '',
          namaKepalaDinas: yr.nama_kepala_dinas || 'Drs. Yobie Sandra, M.Si.',
          nipKepalaDinas: yr.nip_kepala_dinas || '19740512 199403 1 004',
          pangkatGolongan: yr.pangkat_golongan || 'Pembina Utama Muda (IV/c)',
          tanggalLaporan: yr.tanggal_laporan || `Kasongan, 31 Desember ${year}`
        }
      };
    }

    // Also refresh Profil Kantor, Struktur Organisasi & Master Program/Kegiatan/Sub-Kegiatan
    await Promise.all([
      fetchProfilKantorFromSupabase().catch(() => null),
      ...Object.keys(resultStore).map((y) =>
        fetchProgramMasterCatalogFromSupabase(Number(y)).catch(() => null)
      )
    ]);

    return {
      success: true,
      dataStore: resultStore,
      message: `Berhasil mengimpor data ${Object.keys(resultStore).length} tahun anggaran, Master Program/Kegiatan, serta Profil Kantor DLH dari Supabase!`
    };
  } catch (err: any) {
    console.error('Error fetching data from Supabase:', err);
    return {
      success: false,
      message: `Gagal mengambil data dari Supabase: ${err?.message || 'Periksa tabel dan izin akses RLS.'}`
    };
  }
}

// ====================================================================
// USER & ADMIN MANAGEMENT (dlh_users)
// ====================================================================

const USERS_CACHE_KEY = 'dlh_users_local_cache_v1';

export const DEFAULT_USERS: DLHUser[] = [
  {
    id: 'user-admin-1',
    username: 'admin',
    email: 'indrah1981@gmail.com',
    namaLengkap: 'Indra (Super Administrator)',
    nip: '19810815 200501 1 003',
    jabatan: 'Pranata Komputer / Super Admin DLH',
    namaBidang: 'Sekretariat (Umum, Kepegawaian, Keuangan & Pelaporan)',
    role: 'superadmin',
    formPermissions: buildAllOpenPermissions(),
    password: '123indrairfan123',
    status: 'aktif',
    telepon: '0812-3456-7890',
    createdAt: '2025-01-01T08:00:00Z'
  },
  {
    id: 'user-admin-2',
    username: 'dlh_admin',
    email: 'admin@dlhkatingan.go.id',
    namaLengkap: 'Administrator Kinerja DLH',
    nip: '19790412 200604 1 008',
    jabatan: 'Staff Perencanaan & Evaluasi Kinerja',
    namaBidang: 'Sekretariat (Umum, Kepegawaian, Keuangan & Pelaporan)',
    role: 'admin',
    formPermissions: buildAllOpenPermissions(),
    password: 'admin123',
    status: 'aktif',
    telepon: '0852-9876-5432',
    createdAt: '2025-01-05T09:00:00Z'
  },
  {
    id: 'user-op-1',
    username: 'operator_lingkungan',
    email: 'operator@dlhkatingan.go.id',
    namaLengkap: 'Operator Pengendalian Pencemaran',
    nip: '19851120 201001 2 005',
    jabatan: 'Pengawas Lingkungan Hidup Ahli Pertama',
    namaBidang: 'Bidang Pengendalian Pencemaran dan Kerusakan Lingkungan',
    role: 'operator',
    formPermissions: buildPermissionsForBidang('Bidang Pengendalian Pencemaran dan Kerusakan Lingkungan'),
    password: 'operator123',
    status: 'aktif',
    telepon: '0813-1122-3344',
    createdAt: '2025-01-10T10:00:00Z'
  },
  {
    id: 'user-guest-1',
    username: 'tamu_katingan',
    email: 'tamu@katingankab.go.id',
    namaLengkap: 'Pengunjung Publik & OPD Terkait',
    jabatan: 'Masyarakat / Tamu Pemantau',
    namaBidang: 'Umum / Publik',
    role: 'user',
    formPermissions: buildAllOpenPermissions(),
    password: 'tamu123',
    status: 'aktif',
    createdAt: '2025-02-01T11:00:00Z'
  }
];

export function getLocalUsers(): DLHUser[] {
  try {
    const raw = localStorage.getItem(USERS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_USERS;
}

export function saveLocalUsers(users: DLHUser[]): void {
  try {
    localStorage.setItem(USERS_CACHE_KEY, JSON.stringify(users));
  } catch {
    // ignore
  }
}

/**
 * Fetch all users from Supabase dlh_users table (with local cache fallback)
 */
export async function fetchUsersFromSupabase(): Promise<{
  success: boolean;
  users: DLHUser[];
  message: string;
  isFromCloud: boolean;
}> {
  const client = getSupabaseClient();
  const localList = getLocalUsers();

  if (!client) {
    return {
      success: true,
      users: localList,
      message: 'Menggunakan data pengguna lokal (client belum terhubung).',
      isFromCloud: false
    };
  }

  try {
    const { data, error } = await client
      .from('dlh_users')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      console.warn('Gagal memuat dlh_users dari Supabase:', error.message);
      return {
        success: true,
        users: localList,
        message: `Tabel dlh_users belum ada di Supabase. Menggunakan akun lokal. (${error.message})`,
        isFromCloud: false
      };
    }

    if (!data || data.length === 0) {
      // If table exists but empty, seed default users
      const seedRows = DEFAULT_USERS.map((u) => ({
        id: u.id,
        username: u.username,
        email: u.email,
        nama_lengkap: u.namaLengkap,
        nip: u.nip || null,
        jabatan: u.jabatan || '',
        nama_bidang: u.namaBidang || null,
        role: u.role,
        form_permissions: normalizeFormPermissions(u.formPermissions),
        password_hash: u.password || 'admin123',
        status: u.status,
        telepon: u.telepon || null
      }));

      const { error: seedErr } = await client.from('dlh_users').upsert(seedRows);
      if (seedErr) {
        const legacySeedRows = DEFAULT_USERS.map((u) => ({
          id: u.id,
          username: u.username,
          email: u.email,
          nama_lengkap: u.namaLengkap,
          nip: u.nip || null,
          jabatan: u.jabatan || '',
          role: u.role,
          password_hash: u.password || 'admin123',
          status: u.status,
          telepon: u.telepon || null
        }));
        await client.from('dlh_users').upsert(legacySeedRows);
      }
      saveLocalUsers(DEFAULT_USERS);

      return {
        success: true,
        users: DEFAULT_USERS,
        message: 'Tabel dlh_users di Supabase berhasil diisi akun awal.',
        isFromCloud: true
      };
    }

    const localById = new Map(localList.map((u) => [u.id, u]));
    const cloudUsers: DLHUser[] = data.map((r: any) => {
      const localMatch = localById.get(r.id);
      const parsedCloudPerms =
        r.form_permissions && typeof r.form_permissions === 'object' && Object.keys(r.form_permissions).length > 0
          ? normalizeFormPermissions(r.form_permissions)
          : undefined;
      return {
        id: r.id,
        username: r.username,
        email: r.email,
        namaLengkap: r.nama_lengkap,
        nip: r.nip,
        jabatan: r.jabatan,
        namaBidang: r.nama_bidang || localMatch?.namaBidang || undefined,
        role: r.role as UserRole,
        formPermissions: parsedCloudPerms || localMatch?.formPermissions || buildAllOpenPermissions(),
        password: r.password_hash,
        status: r.status as 'aktif' | 'nonaktif',
        telepon: r.telepon,
        lastLogin: r.last_login,
        createdAt: r.created_at,
        updatedAt: r.updated_at
      };
    });

    saveLocalUsers(cloudUsers);

    return {
      success: true,
      users: cloudUsers,
      message: `Berhasil memuat ${cloudUsers.length} pengguna dari Supabase Cloud.`,
      isFromCloud: true
    };
  } catch (err: any) {
    console.error('Error fetching users from Supabase:', err);
    return {
      success: true,
      users: localList,
      message: `Offline mode: ${err?.message || 'Menggunakan data pengguna lokal'}`,
      isFromCloud: false
    };
  }
}

/**
 * Save / Update a user in Supabase dlh_users and local cache
 */
export async function saveUserToSupabase(user: DLHUser): Promise<{
  success: boolean;
  message: string;
}> {
  const normalizedUser: DLHUser = {
    ...user,
    namaBidang: user.namaBidang?.trim() || undefined,
    formPermissions: normalizeFormPermissions(user.formPermissions)
  };

  const currentList = getLocalUsers();
  const existingIdx = currentList.findIndex(
    (u) => u.id === normalizedUser.id || u.username === normalizedUser.username
  );

  let updatedList: DLHUser[];
  if (existingIdx >= 0) {
    updatedList = [...currentList];
    updatedList[existingIdx] = { ...normalizedUser, updatedAt: new Date().toISOString() };
  } else {
    updatedList = [...currentList, { ...normalizedUser, createdAt: new Date().toISOString() }];
  }
  saveLocalUsers(updatedList);

  const client = getSupabaseClient();
  if (!client) {
    return {
      success: true,
      message: 'Pengguna berhasil disimpan ke penyimpanan lokal.'
    };
  }

  try {
    const row = {
      id: normalizedUser.id || `user-${Date.now()}`,
      username: normalizedUser.username.trim().toLowerCase(),
      email: normalizedUser.email.trim().toLowerCase(),
      nama_lengkap: normalizedUser.namaLengkap,
      nip: normalizedUser.nip || null,
      jabatan: normalizedUser.jabatan || '',
      nama_bidang: normalizedUser.namaBidang || null,
      role: normalizedUser.role,
      form_permissions: normalizedUser.formPermissions || buildAllOpenPermissions(),
      password_hash: normalizedUser.password || 'admin123',
      status: normalizedUser.status,
      telepon: normalizedUser.telepon || null,
      updated_at: new Date().toISOString()
    };

    const { error } = await client.from('dlh_users').upsert(row);
    if (error) {
      const msgLower = (error.message || '').toLowerCase();
      if (
        error.code === 'PGRST204' ||
        error.code === '42703' ||
        msgLower.includes('nama_bidang') ||
        msgLower.includes('form_permissions')
      ) {
        const legacyRow = {
          id: row.id,
          username: row.username,
          email: row.email,
          nama_lengkap: row.nama_lengkap,
          nip: row.nip,
          jabatan: row.jabatan,
          role: row.role,
          password_hash: row.password_hash,
          status: row.status,
          telepon: row.telepon,
          updated_at: row.updated_at
        };
        const { error: legacyErr } = await client.from('dlh_users').upsert(legacyRow);
        if (!legacyErr) {
          return {
            success: true,
            message:
              'Pengguna tersimpan ke Supabase & otoritas bidang/form tersimpan di lokal (jalankan SQL terbaru untuk menyinkronkan kolom nama_bidang & form_permissions ke Supabase).'
          };
        }
      }
      console.warn('Supabase dlh_users upsert error:', error.message);
      return {
        success: true,
        message: `Pengguna tersimpan di lokal (Supabase: ${error.message}).`
      };
    }

    return {
      success: true,
      message: 'Data pengguna, nama bidang & otoritas form berhasil disimpan ke Supabase Cloud!'
    };
  } catch (err: any) {
    return {
      success: true,
      message: `Pengguna tersimpan lokal. (${err?.message || 'Cloud sync tertunda'})`
    };
  }
}

/**
 * Delete a user from Supabase and local cache
 */
export async function deleteUserFromSupabase(userId: string): Promise<{
  success: boolean;
  message: string;
}> {
  const currentList = getLocalUsers();
  const updatedList = currentList.filter((u) => u.id !== userId);
  saveLocalUsers(updatedList);

  const client = getSupabaseClient();
  if (!client) {
    return {
      success: true,
      message: 'Pengguna dihapus dari penyimpanan lokal.'
    };
  }

  try {
    const { error } = await client.from('dlh_users').delete().eq('id', userId);
    if (error) {
      return {
        success: true,
        message: `Pengguna dihapus lokal (Supabase: ${error.message}).`
      };
    }
    return {
      success: true,
      message: 'Pengguna berhasil dihapus dari Supabase!'
    };
  } catch (err: any) {
    return {
      success: true,
      message: `Pengguna dihapus lokal. (${err?.message})`
    };
  }
}

/**
 * Authenticates user credentials against Supabase / local database
 */
export async function authenticateUser(
  usernameOrEmail: string,
  plainPassword: string
): Promise<{
  success: boolean;
  user?: DLHUser;
  message: string;
}> {
  const query = usernameOrEmail.trim().toLowerCase();
  const pwd = plainPassword.trim();

  // Try fetching fresh users
  const res = await fetchUsersFromSupabase();
  const users = res.users;

  const matched = users.find(
    (u) =>
      (u.username.toLowerCase() === query || u.email.toLowerCase() === query) &&
      u.password === pwd
  );

  if (matched) {
    if (matched.status === 'nonaktif') {
      return {
        success: false,
        message: 'Akun Anda telah dinonaktifkan oleh Administrator.'
      };
    }

    // Update last_login in background
    const client = getSupabaseClient();
    if (client) {
      Promise.resolve(
        client
          .from('dlh_users')
          .update({ last_login: new Date().toISOString() })
          .eq('id', matched.id)
      ).catch(() => {});
    }

    return {
      success: true,
      user: matched,
      message: `Login berhasil sebagai ${matched.namaLengkap} (${matched.role.toUpperCase()}).`
    };
  }

  // Fallback check for default admin credentials
  if (
    (query === 'admin' || query === 'indrah1981@gmail.com') &&
    (pwd === '123indrairfan123' || pwd === 'admin123' || pwd === 'admin')
  ) {
    const fallbackUser: DLHUser = {
      id: 'user-admin-1',
      username: 'admin',
      email: 'indrah1981@gmail.com',
      namaLengkap: 'Indra (Super Administrator)',
      role: 'superadmin',
      status: 'aktif',
      jabatan: 'Super Admin DLH'
    };
    return {
      success: true,
      user: fallbackUser,
      message: 'Login berhasil sebagai Super Administrator DLH.'
    };
  }

  return {
    success: false,
    message: 'Username/Email atau kata sandi tidak sesuai. Periksa kembali kredensial Anda.'
  };
}

// ====================================================================
// PROFIL KANTOR INSTANSI & STRUKTUR ORGANISASI (dlh_profil_instansi & dlh_struktur_organisasi)
// ====================================================================

export async function syncProfilKantorToSupabase(data: ProfilKantorData): Promise<{
  success: boolean;
  message: string;
}> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      success: false,
      message: 'Supabase client belum terkonfigurasi.'
    };
  }

  try {
    const instansiRow = {
      id: 'dlh-katingan',
      nama_instansi: data.instansi.namaInstansi,
      pemerintah_daerah: data.instansi.pemerintahDaerah,
      singkatan: data.instansi.singkatan,
      tipe_perangkat_daerah: data.instansi.tipePerangkatDaerah,
      alamat: data.instansi.alamat,
      kecamatan_kota: data.instansi.kecamatanKota,
      provinsi: data.instansi.provinsi,
      kode_pos: data.instansi.kodePos,
      telepon: data.instansi.telepon,
      email: data.instansi.email,
      website: data.instansi.website,
      jam_pelayanan: data.instansi.jamPelayanan,
      dasar_hukum: data.instansi.dasarHukum,
      visi: data.instansi.visi,
      misi: data.instansi.misi || [],
      tugas_pokok: data.instansi.tugasPokok,
      fungsi_utama: data.instansi.fungsiUtama || [],
      motto_pelayanan: data.instansi.mottoPelayanan,
      foto_kantor_data_url: data.instansi.fotoKantorDataUrl || null
    };

    const { error: errInstansi } = await client
      .from('dlh_profil_instansi')
      .upsert(instansiRow);

    if (errInstansi) {
      return {
        success: false,
        message: `dlh_profil_instansi: ${errInstansi.message}`
      };
    }

    const strukturRows = (data.struktur || []).map((node, idx) => ({
      id: node.id,
      instansi_id: 'dlh-katingan',
      jabatan: node.jabatan,
      eselon: node.eselon || '',
      level: node.level,
      parent_id: node.parentId || null,
      urutan: idx + 1,
      nama_pejabat: node.namaPejabat,
      nip: node.nip || '',
      pangkat_golongan: node.pangkatGolongan || '',
      foto_data_url: node.fotoDataUrl || null,
      tugas_singkat: node.tugasSingkat || ''
    }));

    if (strukturRows.length > 0) {
      const { error: errStruktur } = await client
        .from('dlh_struktur_organisasi')
        .upsert(strukturRows);
      if (errStruktur) {
        return {
          success: false,
          message: `dlh_struktur_organisasi: ${errStruktur.message}`
        };
      }

      const activeIds = new Set(strukturRows.map((r) => r.id));
      const { data: existingRows } = await client
        .from('dlh_struktur_organisasi')
        .select('id')
        .eq('instansi_id', 'dlh-katingan');
      const idsToDelete = (existingRows || [])
        .map((r: any) => String(r.id))
        .filter((id) => id && !activeIds.has(id));
      if (idsToDelete.length > 0) {
        await client
          .from('dlh_struktur_organisasi')
          .delete()
          .eq('instansi_id', 'dlh-katingan')
          .in('id', idsToDelete);
      }
    }

    return {
      success: true,
      message: 'Profil Kantor Instansi dan Bagan Struktur Organisasi berhasil disinkronkan ke Supabase.'
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || 'Gagal menyinkronkan profil kantor ke Supabase.'
    };
  }
}

export async function fetchProfilKantorFromSupabase(): Promise<{
  success: boolean;
  data?: ProfilKantorData;
  fromCloud: boolean;
}> {
  const client = getSupabaseClient();
  if (!client) {
    return { success: false, fromCloud: false };
  }

  try {
    const [resInstansi, resStruktur] = await Promise.all([
      client.from('dlh_profil_instansi').select('*').eq('id', 'dlh-katingan').maybeSingle(),
      client
        .from('dlh_struktur_organisasi')
        .select('*')
        .eq('instansi_id', 'dlh-katingan')
        .order('urutan', { ascending: true })
    ]);

    if (resInstansi.error || resStruktur.error) {
      return { success: false, fromCloud: false };
    }

    if (!resInstansi.data && (!resStruktur.data || resStruktur.data.length === 0)) {
      return { success: false, fromCloud: false };
    }

    const defaults = getDefaultProfilKantorData();
    const rowInst = resInstansi.data;
    const instansi = rowInst
      ? {
          namaInstansi: rowInst.nama_instansi || defaults.instansi.namaInstansi,
          pemerintahDaerah: rowInst.pemerintah_daerah || defaults.instansi.pemerintahDaerah,
          singkatan: rowInst.singkatan || defaults.instansi.singkatan,
          tipePerangkatDaerah: rowInst.tipe_perangkat_daerah || defaults.instansi.tipePerangkatDaerah,
          alamat: rowInst.alamat || defaults.instansi.alamat,
          kecamatanKota: rowInst.kecamatan_kota || defaults.instansi.kecamatanKota,
          provinsi: rowInst.provinsi || defaults.instansi.provinsi,
          kodePos: rowInst.kode_pos || defaults.instansi.kodePos,
          telepon: rowInst.telepon || defaults.instansi.telepon,
          email: rowInst.email || defaults.instansi.email,
          website: rowInst.website || defaults.instansi.website,
          jamPelayanan: rowInst.jam_pelayanan || defaults.instansi.jamPelayanan,
          dasarHukum: rowInst.dasar_hukum || defaults.instansi.dasarHukum,
          visi: rowInst.visi || defaults.instansi.visi,
          misi:
            Array.isArray(rowInst.misi) && rowInst.misi.length > 0
              ? rowInst.misi
              : defaults.instansi.misi,
          tugasPokok: rowInst.tugas_pokok || defaults.instansi.tugasPokok,
          fungsiUtama:
            Array.isArray(rowInst.fungsi_utama) && rowInst.fungsi_utama.length > 0
              ? rowInst.fungsi_utama
              : defaults.instansi.fungsiUtama,
          mottoPelayanan: rowInst.motto_pelayanan || defaults.instansi.mottoPelayanan,
          fotoKantorDataUrl: rowInst.foto_kantor_data_url || undefined,
          updatedAt: rowInst.updated_at || undefined
        }
      : defaults.instansi;

    const cloudMap = new Map<string, JabatanStrukturNode>();
    for (const r of resStruktur.data || []) {
      cloudMap.set(r.id, {
        id: r.id,
        jabatan: r.jabatan,
        eselon: r.eselon || '',
        level: r.level as LevelStrukturOrganisasi,
        parentId: r.parent_id || undefined,
        namaPejabat: r.nama_pejabat,
        nip: r.nip || '',
        pangkatGolongan: r.pangkat_golongan || '',
        fotoDataUrl: r.foto_data_url || undefined,
        tugasSingkat: r.tugas_singkat || ''
      });
    }

    const defaultIds = new Set(defaults.struktur.map((n) => n.id));
    const baseStruktur = defaults.struktur.map((defNode) => {
      const cloudNode = cloudMap.get(defNode.id);
      return cloudNode ? { ...defNode, ...cloudNode } : defNode;
    });
    const extraNodes = Array.from(cloudMap.values()).filter((n) => !defaultIds.has(n.id));
    const struktur = [...baseStruktur, ...extraNodes];

    const combined: ProfilKantorData = { instansi, struktur };
    saveProfilKantorData(combined);

    return {
      success: true,
      data: combined,
      fromCloud: true
    };
  } catch {
    return { success: false, fromCloud: false };
  }
}

// ====================================================================
// MASTER PROGRAM, KEGIATAN & SUB KEGIATAN (dlh_master_program, dlh_master_kegiatan, dlh_master_sub_kegiatan)
// ====================================================================

export async function syncProgramMasterCatalogToSupabase(
  year: number,
  catalog: ProgramMasterCatalog
): Promise<{ success: boolean; message: string }> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      success: false,
      message: 'Supabase client belum terkonfigurasi.'
    };
  }

  try {
    const norm = (v?: string | null) => (v || '').trim().replace(/\s+/g, ' ').toLowerCase();

    // Deduplikasi lokal sebelum dikirim agar selaras dengan indeks unik database
    const uniquePrograms: typeof catalog.programs = [];
    const seenProgNames = new Set<string>();
    for (const p of catalog.programs || []) {
      const k = norm(p.namaProgram);
      if (!k || seenProgNames.has(k)) continue;
      seenProgNames.add(k);
      uniquePrograms.push(p);
    }

    const uniqueKegiatan: typeof catalog.kegiatan = [];
    const seenKegNames = new Set<string>();
    for (const k of catalog.kegiatan || []) {
      const key = norm(k.namaKegiatan);
      if (!key || seenKegNames.has(key)) continue;
      seenKegNames.add(key);
      uniqueKegiatan.push(k);
    }

    const uniqueSubs: typeof catalog.subKegiatan = [];
    const seenSubNames = new Set<string>();
    for (const s of catalog.subKegiatan || []) {
      const key = norm(s.subKegiatan);
      if (!key || seenSubNames.has(key)) continue;
      seenSubNames.add(key);
      uniqueSubs.push(s);
    }

    const progMap = new Map<string, { id: string; nama_program: string }>();
    const progRows = uniquePrograms.map((p, idx) => {
      progMap.set(norm(p.namaProgram), { id: p.id, nama_program: p.namaProgram.trim() });
      return {
        id: p.id,
        tahun: year,
        nama_program: p.namaProgram.trim(),
        input_program: p.inputProgram || '',
        urutan: idx + 1
      };
    });
    const activeProgIds = new Set(progRows.map((r) => r.id));

    const kegMap = new Map<string, { id: string; programId: string | null }>();
    const kegRows = uniqueKegiatan.map((k, idx) => {
      const matchedProg = progMap.get(norm(k.namaProgram));
      const resolvedProgId = matchedProg?.id || (activeProgIds.has(k.programId) ? k.programId : null);
      kegMap.set(`${norm(k.namaProgram)}::${norm(k.namaKegiatan)}`, {
        id: k.id,
        programId: resolvedProgId
      });
      return {
        id: k.id,
        tahun: year,
        program_id: resolvedProgId,
        nama_program: k.namaProgram.trim(),
        nama_kegiatan: k.namaKegiatan.trim(),
        output_kegiatan: k.outputKegiatan || '',
        urutan: idx + 1
      };
    });
    const activeKegIds = new Set(kegRows.map((r) => r.id));

    const subRows = uniqueSubs.map((s, idx) => {
      const matchedKeg = kegMap.get(`${norm(s.namaProgram)}::${norm(s.namaKegiatan)}`);
      const matchedProg = progMap.get(norm(s.namaProgram));
      const resolvedProgId =
        matchedProg?.id || matchedKeg?.programId || (activeProgIds.has(s.programId) ? s.programId : null);
      const resolvedKegId = matchedKeg?.id || (activeKegIds.has(s.kegiatanId) ? s.kegiatanId : null);

      return {
        id: s.id,
        tahun: year,
        program_id: resolvedProgId,
        nama_program: s.namaProgram.trim(),
        kegiatan_id: resolvedKegId,
        nama_kegiatan: s.namaKegiatan.trim(),
        sub_kegiatan: s.subKegiatan.trim(),
        outcome_sub_kegiatan: s.outcomeSubKegiatan || '',
        urutan: idx + 1
      };
    });
    const activeSubIds = new Set(subRows.map((r) => r.id));

    // 0. Pastikan baris tahun induk ada pada dlh_years sebelum menyisipkan master (anti FK error)
    await client.from('dlh_years').upsert({ tahun: year }, { onConflict: 'tahun', ignoreDuplicates: true });

    // 1. Bersihkan ID lama secara bottom-up (Sub Kegiatan -> Kegiatan -> Program) sebelum upsert
    const [existingSubRes, existingKegRes, existingProgRes] = await Promise.all([
      client.from('dlh_master_sub_kegiatan').select('id').eq('tahun', year),
      client.from('dlh_master_kegiatan').select('id').eq('tahun', year),
      client.from('dlh_master_program').select('id').eq('tahun', year)
    ]);

    const subIdsToDelete = (existingSubRes.data || [])
      .map((r: any) => String(r.id))
      .filter((id) => id && !activeSubIds.has(id));
    if (subIdsToDelete.length > 0) {
      await client.from('dlh_master_sub_kegiatan').delete().eq('tahun', year).in('id', subIdsToDelete);
    }

    const kegIdsToDelete = (existingKegRes.data || [])
      .map((r: any) => String(r.id))
      .filter((id) => id && !activeKegIds.has(id));
    if (kegIdsToDelete.length > 0) {
      await client.from('dlh_master_kegiatan').delete().eq('tahun', year).in('id', kegIdsToDelete);
    }

    const progIdsToDelete = (existingProgRes.data || [])
      .map((r: any) => String(r.id))
      .filter((id) => id && !activeProgIds.has(id));
    if (progIdsToDelete.length > 0) {
      await client.from('dlh_master_program').delete().eq('tahun', year).in('id', progIdsToDelete);
    }

    // 2. Upsert top-down (Program -> Kegiatan -> Sub Kegiatan)
    if (progRows.length > 0) {
      const { error: errProg } = await client.from('dlh_master_program').upsert(progRows);
      if (errProg) {
        return { success: false, message: `dlh_master_program (${year}): ${errProg.message}` };
      }
    }

    if (kegRows.length > 0) {
      const { error: errKeg } = await client.from('dlh_master_kegiatan').upsert(kegRows);
      if (errKeg) {
        return { success: false, message: `dlh_master_kegiatan (${year}): ${errKeg.message}` };
      }
    }

    if (subRows.length > 0) {
      const { error: errSub } = await client.from('dlh_master_sub_kegiatan').upsert(subRows);
      if (errSub) {
        return { success: false, message: `dlh_master_sub_kegiatan (${year}): ${errSub.message}` };
      }
    }

    return {
      success: true,
      message: 'Master Program, Kegiatan, dan Sub Kegiatan berhasil disinkronkan ke Supabase.'
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || 'Gagal menyinkronkan master program/kegiatan ke Supabase.'
    };
  }
}

export async function fetchProgramMasterCatalogFromSupabase(year: number): Promise<{
  success: boolean;
  data?: ProgramMasterCatalog;
  fromCloud: boolean;
}> {
  const client = getSupabaseClient();
  if (!client) {
    return { success: false, fromCloud: false };
  }

  try {
    const [resProg, resKeg, resSub] = await Promise.all([
      client.from('dlh_master_program').select('*').eq('tahun', year).order('urutan', { ascending: true }),
      client.from('dlh_master_kegiatan').select('*').eq('tahun', year).order('urutan', { ascending: true }),
      client.from('dlh_master_sub_kegiatan').select('*').eq('tahun', year).order('urutan', { ascending: true })
    ]);

    if (resProg.error || resKeg.error || resSub.error) {
      return { success: false, fromCloud: false };
    }

    const hasAnyCloudData =
      (resProg.data && resProg.data.length > 0) ||
      (resKeg.data && resKeg.data.length > 0) ||
      (resSub.data && resSub.data.length > 0);

    if (!hasAnyCloudData) {
      return { success: false, fromCloud: false };
    }

    const catalog: ProgramMasterCatalog = {
      programs: (resProg.data || []).map((r: any) => ({
        id: r.id,
        namaProgram: r.nama_program,
        inputProgram: r.input_program || ''
      })),
      kegiatan: (resKeg.data || []).map((r: any) => ({
        id: r.id,
        programId: r.program_id || '',
        namaProgram: r.nama_program,
        namaKegiatan: r.nama_kegiatan,
        outputKegiatan: r.output_kegiatan || ''
      })),
      subKegiatan: (resSub.data || []).map((r: any) => ({
        id: r.id,
        programId: r.program_id || '',
        namaProgram: r.nama_program,
        kegiatanId: r.kegiatan_id || '',
        namaKegiatan: r.nama_kegiatan,
        subKegiatan: r.sub_kegiatan,
        outcomeSubKegiatan: r.outcome_sub_kegiatan || ''
      }))
    };

    saveProgramMasterCatalog(year, catalog);

    return {
      success: true,
      data: catalog,
      fromCloud: true
    };
  } catch {
    return { success: false, fromCloud: false };
  }
}

// ====================================================================
// POLIGON BATAS WILAYAH SIPONGI+ KALIMANTAN (dlh_peta_batas_wilayah)
// ====================================================================

export async function syncKalimantanBoundariesToSupabase(): Promise<{
  success: boolean;
  count: number;
  message: string;
}> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      success: false,
      count: 0,
      message: 'Supabase client belum terkonfigurasi.'
    };
  }

  try {
    const [provCol, kabCol] = await Promise.all([
      fetchSipongiKalimantanBoundaries('provinsi'),
      fetchSipongiKalimantanBoundaries('kabupaten')
    ]);

    const rows: Array<{
      id: string;
      level: 'provinsi' | 'kabupaten';
      kode_prov: string;
      provinsi: string;
      nama_wilayah: string;
      is_katingan: boolean;
      geometry: any;
      sumber_data: string;
    }> = [];

    const normalizeSlug = (val: string) =>
      val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    for (const f of provCol.features || []) {
      const p = f.properties || {};
      const provName = String(p.provinsi || p.nama_wilayah || p.NAMOBJ || '').trim();
      const kodeProv = String(p.kode_prov || '').trim();
      if (!provName || !f.geometry) continue;
      rows.push({
        id: p.id ? `prov-${p.id}` : `prov-${kodeProv || normalizeSlug(provName)}`,
        level: 'provinsi',
        kode_prov: kodeProv,
        provinsi: provName,
        nama_wilayah: provName,
        is_katingan: false,
        geometry: f.geometry,
        sumber_data: 'SiPongi+ Gakkum Kehutanan'
      });
    }

    for (const f of kabCol.features || []) {
      const p = f.properties || {};
      const provName = String(p.provinsi || '').trim();
      const kabName = String(p.nama_wilayah || p.kabupaten || p.KAB_KOTA || p.NAMOBJ || '').trim();
      const kodeProv = String(p.kode_prov || '').trim();
      if (!kabName || !f.geometry) continue;
      rows.push({
        id: p.id ? `kab-${p.id}` : `kab-${kodeProv || '62'}-${normalizeSlug(kabName)}`,
        level: 'kabupaten',
        kode_prov: kodeProv,
        provinsi: provName,
        nama_wilayah: kabName,
        is_katingan: kabName.toLowerCase().includes('katingan'),
        geometry: f.geometry,
        sumber_data: 'SiPongi+ Gakkum Kehutanan'
      });
    }

    const deduped = new Map<string, (typeof rows)[number]>();
    for (const r of rows) {
      const uniqueKey = `${r.level}::${r.provinsi.trim().toLowerCase()}::${r.nama_wilayah.trim().toLowerCase()}`;
      deduped.set(uniqueKey, r);
    }
    const payload = Array.from(deduped.values());

    if (payload.length === 0) {
      return {
        success: true,
        count: 0,
        message: 'Tidak ada fitur batas wilayah untuk disinkronkan.'
      };
    }

    for (let i = 0; i < payload.length; i += 20) {
      const batch = payload.slice(i, i + 20);
      const { error } = await client.from('dlh_peta_batas_wilayah').upsert(batch);
      if (error) {
        return {
          success: false,
          count: 0,
          message: `dlh_peta_batas_wilayah: ${error.message}`
        };
      }
    }

    return {
      success: true,
      count: payload.length,
      message: `${payload.length} poligon batas wilayah Kalimantan berhasil disinkronkan.`
    };
  } catch (err: any) {
    return {
      success: false,
      count: 0,
      message: err?.message || 'Gagal menyinkronkan poligon batas wilayah ke Supabase.'
    };
  }
}


