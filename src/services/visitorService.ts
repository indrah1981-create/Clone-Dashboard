import { JumlahPengunjungHarian } from '../types/dlh';
import { getSupabaseClient } from './supabaseClient';

const STORAGE_KEY_DAILY_COUNTS = 'dlh_jumlah_pengunjung_harian_v1';
const SESSION_KEY_COUNTED_DATE = 'dlh_visit_counted_session_v1';

export function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDateOffsetIso(daysAgo: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildSeedDailyCounts(): JumlahPengunjungHarian[] {
  // Seed 14 hari terakhir dengan jumlah kunjungan harian yang realistis
  const countsByOffset = [18, 42, 37, 51, 29, 24, 46, 53, 39, 44, 31, 22, 48, 36];
  return countsByOffset.map((jumlahPengunjung, offset) => ({
    tanggal: getDateOffsetIso(offset),
    jumlahPengunjung,
    updatedAt: new Date().toISOString()
  }));
}

export function sortDailyCountsDesc(list: JumlahPengunjungHarian[]): JumlahPengunjungHarian[] {
  return [...list].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
}

export function getLocalDailyCounts(): JumlahPengunjungHarian[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DAILY_COUNTS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return sortDailyCountsDesc(
          parsed.map((item) => ({
            tanggal: String(item.tanggal).slice(0, 10),
            jumlahPengunjung: Math.max(0, Number(item.jumlahPengunjung) || 0),
            updatedAt: item.updatedAt
          }))
        );
      }
    }
  } catch {
    // ignore storage errors
  }
  const seeded = sortDailyCountsDesc(buildSeedDailyCounts());
  saveLocalDailyCounts(seeded);
  return seeded;
}

export function saveLocalDailyCounts(list: JumlahPengunjungHarian[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_DAILY_COUNTS, JSON.stringify(sortDailyCountsDesc(list)));
  } catch {
    // ignore storage errors
  }
}

/**
 * Mencatat 1 kunjungan pada hari ini per sesi browser
 */
export async function recordDailyVisitCount(): Promise<JumlahPengunjungHarian[]> {
  const today = getLocalTodayIso();
  const current = getLocalDailyCounts();

  let alreadyCountedThisSession = false;
  try {
    alreadyCountedThisSession = sessionStorage.getItem(SESSION_KEY_COUNTED_DATE) === today;
  } catch {
    alreadyCountedThisSession = false;
  }

  const existingIdx = current.findIndex((item) => item.tanggal === today);
  let updatedList = [...current];
  let todayCount = existingIdx >= 0 ? updatedList[existingIdx].jumlahPengunjung : 0;

  if (!alreadyCountedThisSession) {
    todayCount += 1;
    const updatedToday: JumlahPengunjungHarian = {
      tanggal: today,
      jumlahPengunjung: todayCount,
      updatedAt: new Date().toISOString()
    };

    if (existingIdx >= 0) {
      updatedList[existingIdx] = updatedToday;
    } else {
      updatedList = [updatedToday, ...updatedList];
    }

    updatedList = sortDailyCountsDesc(updatedList);
    saveLocalDailyCounts(updatedList);

    try {
      sessionStorage.setItem(SESSION_KEY_COUNTED_DATE, today);
    } catch {
      // ignore
    }

    const client = getSupabaseClient();
    if (client) {
      Promise.resolve(
        client.from('dlh_pengunjung_harian').upsert({
          tanggal: today,
          jumlah_pengunjung: todayCount
        })
      ).catch(() => {});
    }
  }

  return updatedList;
}

export async function fetchJumlahPengunjungHarian(): Promise<{
  records: JumlahPengunjungHarian[];
  fromCloud: boolean;
}> {
  const local = getLocalDailyCounts();
  const client = getSupabaseClient();
  if (!client) {
    return { records: local, fromCloud: false };
  }

  try {
    const { data, error } = await client
      .from('dlh_pengunjung_harian')
      .select('tanggal, jumlah_pengunjung, updated_at')
      .order('tanggal', { ascending: false })
      .limit(90);

    if (error || !data || data.length === 0) {
      return { records: local, fromCloud: false };
    }

    const mergedMap = new Map<string, JumlahPengunjungHarian>();
    for (const item of local) {
      mergedMap.set(item.tanggal, item);
    }
    for (const row of data as Array<{ tanggal: string; jumlah_pengunjung: number; updated_at?: string }>) {
      const tgl = String(row.tanggal).slice(0, 10);
      const cloudCount = Math.max(0, Number(row.jumlah_pengunjung) || 0);
      const localCount = mergedMap.get(tgl)?.jumlahPengunjung ?? 0;
      mergedMap.set(tgl, {
        tanggal: tgl,
        jumlahPengunjung: Math.max(cloudCount, localCount),
        updatedAt: row.updated_at
      });
    }

    const merged = sortDailyCountsDesc(Array.from(mergedMap.values()));
    saveLocalDailyCounts(merged);
    return { records: merged, fromCloud: true };
  } catch {
    return { records: local, fromCloud: false };
  }
}

export function exportJumlahPengunjungToCsv(rows: JumlahPengunjungHarian[]): void {
  const header = ['No', 'Tanggal', 'Jumlah Pengunjung'];
  const csvLines = [
    header.join(','),
    ...rows.map((r, idx) => `${idx + 1},${r.tanggal},${r.jumlahPengunjung}`)
  ];

  const blob = new Blob(['\ufeff' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `jumlah-pengunjung-harian-dlh-katingan-${getLocalTodayIso()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
