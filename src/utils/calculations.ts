import {
  YearlyDLHData,
  IndicatorRow,
  MonthlySampahData,
  RealisasiPendapatanBulanan,
  RealisasiPendapatanItem,
  IspuCategory
} from '../types/dlh';

export const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

/**
 * Calculates average realization index from an indicator list
 */
export function calculateAverageRealisasi(items: IndicatorRow[]): number {
  if (!items || items.length === 0) return 0;
  const sum = items.reduce((acc, curr) => acc + (curr.realisasi || 0), 0);
  return Number((sum / items.length).toFixed(2));
}

/**
 * Calculates average target from an indicator list
 */
export function calculateAverageTarget(items: IndicatorRow[]): number {
  if (!items || items.length === 0) return 0;
  const sum = items.reduce((acc, curr) => acc + (curr.target || 0), 0);
  return Number((sum / items.length).toFixed(2));
}

/**
 * Overall percentage for indicator list = (avg realisasi / avg target) * 100
 */
export function calculateOverallPercentage(items: IndicatorRow[]): number {
  const avgTarget = calculateAverageTarget(items);
  const avgRealisasi = calculateAverageRealisasi(items);
  if (avgTarget === 0) return 0;
  return Number(((avgRealisasi / avgTarget) * 100).toFixed(2));
}

/**
 * Summarizes monthly waste data
 */
export function summarizeMonthlySampah(months: MonthlySampahData[]) {
  if (!months || months.length === 0) {
    return { totalTarget: 0, totalRealisasi: 0, avgPersentase: 0, totalM3: 0 };
  }
  const totalTarget = months.reduce((acc, m) => acc + (m.target || 0), 0);
  const totalRealisasi = months.reduce((acc, m) => acc + (m.realisasi || 0), 0);
  const totalM3 = months.reduce((acc, m) => acc + (m.sampahKeTpaM3 || 0), 0);
  const avgPersentase = totalTarget > 0 ? Number(((totalRealisasi / totalTarget) * 100).toFixed(2)) : 0;

  return {
    totalTarget: Number(totalTarget.toFixed(2)),
    totalRealisasi: Number(totalRealisasi.toFixed(2)),
    avgPersentase,
    totalM3: Number(totalM3.toFixed(2))
  };
}

/**
 * Calculates Indeks Kinerja Pengelolaan Sampah (IKPS)
 * Standard index on 0 - 100 scale based on weighted pengurangan and penanganan
 */
export function calculateIKPS(data: YearlyDLHData['ikpsData']): number {
  const sumPengurangan = summarizeMonthlySampah(data.pengurangan);
  const sumPenanganan = summarizeMonthlySampah(data.penanganan);

  // KLHK standard weighting: Pengurangan (30% - 50%), Penanganan (50% - 70%)
  // Normalized to 100 index point
  const pctPengurangan = Math.min(100, sumPengurangan.avgPersentase);
  const pctPenanganan = Math.min(100, sumPenanganan.avgPersentase);

  const ikps = (pctPengurangan * 0.4) + (pctPenanganan * 0.6);
  return Number(ikps.toFixed(2));
}

/**
 * Calculates composite IKLH
 */
export function calculateIKLH(data: YearlyDLHData) {
  const ika = calculateAverageRealisasi(data.ikaList);
  const iku = calculateAverageRealisasi(data.ikuList);
  const iktl = calculateAverageRealisasi(data.iktlList);
  const ikps = calculateIKPS(data.ikpsData);

  const bobot = data.bobotIklh || { bobotIka: 30, bobotIku: 30, bobotIktl: 30, bobotIkps: 10 };
  const totalBobot = bobot.bobotIka + bobot.bobotIku + bobot.bobotIktl + bobot.bobotIkps;

  const normalBobotIka = totalBobot > 0 ? bobot.bobotIka / totalBobot : 0.3;
  const normalBobotIku = totalBobot > 0 ? bobot.bobotIku / totalBobot : 0.3;
  const normalBobotIktl = totalBobot > 0 ? bobot.bobotIktl / totalBobot : 0.3;
  const normalBobotIkps = totalBobot > 0 ? bobot.bobotIkps / totalBobot : 0.1;

  const skor = (ika * normalBobotIka) + (iku * normalBobotIku) + (iktl * normalBobotIktl) + (ikps * normalBobotIkps);
  const formattedSkor = Number(skor.toFixed(2));

  let kategori = 'Kurang';
  let deskripsi = 'Kualitas lingkungan memerlukan upaya perbaikan terpadu.';
  let badgeColor = 'text-amber-700 bg-amber-50 border-amber-200';

  if (formattedSkor >= 80) {
    kategori = 'Sangat Baik';
    deskripsi = 'Kondisi daya dukung dan kualitas lingkungan hidup sangat terjaga.';
    badgeColor = 'text-emerald-700 bg-emerald-50 border-emerald-200';
  } else if (formattedSkor >= 70) {
    kategori = 'Baik';
    deskripsi = 'Kualitas lingkungan hidup berada dalam kondisi baik dan terkendali.';
    badgeColor = 'text-teal-700 bg-teal-50 border-teal-200';
  } else if (formattedSkor >= 60) {
    kategori = 'Cukup / Sedang';
    deskripsi = 'Kualitas lingkungan hidup memadai, namun perlu peningkatan pada parameter kritis.';
    badgeColor = 'text-blue-700 bg-blue-50 border-blue-200';
  } else if (formattedSkor >= 50) {
    kategori = 'Kurang';
    deskripsi = 'Kualitas lingkungan menunjukkan penurunan, perlu penegakan hukum dan restorasi.';
    badgeColor = 'text-orange-700 bg-orange-50 border-orange-200';
  } else {
    kategori = 'Sangat Kurang';
    deskripsi = 'Kualitas lingkungan tertekan berat dan membutuhkan intervensi darurat.';
    badgeColor = 'text-rose-700 bg-rose-50 border-rose-200';
  }

  return {
    ika,
    iku,
    iktl,
    ikps,
    skor: formattedSkor,
    kategori,
    deskripsi,
    badgeColor
  };
}

/**
 * Format currency to IDR Rupiah
 */
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(amount);
}

/**
 * Format number with comma
 */
export function formatAngka(val: number): string {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2
  }).format(val);
}

/**
 * Format file size in KB or MB
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function calcPendapatanPersen(target: number, realisasi: number): number {
  if (!Number.isFinite(target) || target <= 0) return 0;
  const pct = (realisasi / target) * 100;
  return Number.isFinite(pct) ? Number(pct.toFixed(2)) : 0;
}

export function normalizePendapatanBulanan(
  rows?: RealisasiPendapatanBulanan[],
  legacyAnggaran = 0,
  legacyRealisasi = 0
): RealisasiPendapatanBulanan[] {
  const existingMap = new Map<string, RealisasiPendapatanBulanan>();
  (rows || []).forEach((r) => {
    if (r && r.bulan) {
      existingMap.set(r.bulan.toLowerCase(), r);
    }
  });

  const hasMonthlyRows = existingMap.size > 0;

  return MONTH_NAMES.map((bulan, idx) => {
    const match = existingMap.get(bulan.toLowerCase());
    if (hasMonthlyRows) {
      const targetPerbulan = Math.max(0, Number(match?.targetPerbulan) || 0);
      const realisasiPerbulan = Math.max(0, Number(match?.realisasiPerbulan) || 0);
      return {
        bulan,
        targetPerbulan,
        realisasiPerbulan,
        keuanganPersen: calcPendapatanPersen(targetPerbulan, realisasiPerbulan),
        catatan: match?.catatan || ''
      };
    }

    // Legacy fallback: map single-total items cleanly onto month 1 so existing data isn't lost
    const targetPerbulan = idx === 0 ? Math.max(0, Number(legacyAnggaran) || 0) : 0;
    const realisasiPerbulan = idx === 0 ? Math.max(0, Number(legacyRealisasi) || 0) : 0;
    return {
      bulan,
      targetPerbulan,
      realisasiPerbulan,
      keuanganPersen: calcPendapatanPersen(targetPerbulan, realisasiPerbulan),
      catatan: ''
    };
  });
}

export function computePendapatanItemTotals(item: RealisasiPendapatanItem): {
  anggaran: number;
  realisasiKeuangan: number;
  persentaseKeuangan: number;
} {
  if (Array.isArray(item.realisasiBulanan) && item.realisasiBulanan.length > 0) {
    const anggaran = item.realisasiBulanan.reduce(
      (acc, m) => acc + Math.max(0, Number(m.targetPerbulan) || 0),
      0
    );
    const realisasiKeuangan = item.realisasiBulanan.reduce(
      (acc, m) => acc + Math.max(0, Number(m.realisasiPerbulan) || 0),
      0
    );
    return {
      anggaran,
      realisasiKeuangan,
      persentaseKeuangan: calcPendapatanPersen(anggaran, realisasiKeuangan)
    };
  }

  const anggaran = Math.max(0, Number(item.anggaran) || 0);
  const realisasiKeuangan = Math.max(0, Number(item.realisasiKeuangan) || 0);
  return {
    anggaran,
    realisasiKeuangan,
    persentaseKeuangan: calcPendapatanPersen(anggaran, realisasiKeuangan)
  };
}

export function summarizePendapatanList(items: RealisasiPendapatanItem[] = []) {
  let totalAnggaran = 0;
  let totalRealisasi = 0;

  for (const item of items) {
    const totals = computePendapatanItemTotals(item);
    totalAnggaran += totals.anggaran;
    totalRealisasi += totals.realisasiKeuangan;
  }

  const persentaseTotal = calcPendapatanPersen(totalAnggaran, totalRealisasi);
  return {
    totalAnggaran,
    totalRealisasi,
    persentaseTotal,
    selisih: totalAnggaran - totalRealisasi
  };
}

export interface IspuClassification {
  category: IspuCategory;
  label: string;
  colorName: string;
  hex: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  lightBgClass: string;
  description: string;
  recommendation: string;
}

/**
 * Permen LHK No. P.14/MENLHK/SETJEN/KUM.1/7/2020
 * Rentang Indeks Standar Pencemaran Udara (ISPU):
 * 1 - 50: Baik (Hijau)
 * 51 - 100: Sedang (Biru)
 * 101 - 200: Tidak Sehat (Kuning)
 * 201 - 300: Sangat Tidak Sehat (Merah)
 * > 300: Berbahaya (Hitam / Ungu)
 */
export function getIspuClassification(val: number): IspuClassification {
  const ispu = Math.max(0, Math.round(val));
  if (ispu <= 50) {
    return {
      category: 'Baik',
      label: 'Baik',
      colorName: 'Hijau (Green)',
      hex: '#10b981',
      bgClass: 'bg-emerald-600',
      textClass: 'text-emerald-700',
      borderClass: 'border-emerald-300',
      lightBgClass: 'bg-emerald-50',
      description: 'Tingkat mutu udara yang tidak memberikan efek negatif terhadap manusia atau hewan dan tidak berpengaruh pada tumbuhan, bangunan ataupun nilai estetika.',
      recommendation: 'Sangat baik untuk melakukan aktivitas luar ruangan bagi seluruh kelompok masyarakat.'
    };
  } else if (ispu <= 100) {
    return {
      category: 'Sedang',
      label: 'Sedang',
      colorName: 'Biru (Blue)',
      hex: '#3b82f6',
      bgClass: 'bg-blue-600',
      textClass: 'text-blue-700',
      borderClass: 'border-blue-300',
      lightBgClass: 'bg-blue-50',
      description: 'Tingkat mutu udara yang masih dapat diterima pada kesehatan manusia, hewan dan tumbuhan.',
      recommendation: 'Aman untuk beraktivitas luar ruangan. Kelompok sensitif disarankan mengurangi aktivitas berat berkepanjangan.'
    };
  } else if (ispu <= 200) {
    return {
      category: 'Tidak Sehat',
      label: 'Tidak Sehat',
      colorName: 'Kuning (Yellow/Amber)',
      hex: '#f59e0b',
      bgClass: 'bg-amber-500',
      textClass: 'text-amber-800',
      borderClass: 'border-amber-300',
      lightBgClass: 'bg-amber-50',
      description: 'Tingkat mutu udara yang bersifat merugikan pada manusia ataupun kelompok hewan yang sensitif atau dapat menimbulkan kerusakan pada tumbuhan ataupun nilai estetika.',
      recommendation: 'Kelompok rentan (anak-anak, lansia, penderita asma/jantung) hindari aktivitas fisik luar ruangan. Gunakan masker pelindung.'
    };
  } else if (ispu <= 300) {
    return {
      category: 'Sangat Tidak Sehat',
      label: 'Sangat Tidak Sehat',
      colorName: 'Merah (Red)',
      hex: '#ef4444',
      bgClass: 'bg-rose-600',
      textClass: 'text-rose-700',
      borderClass: 'border-rose-300',
      lightBgClass: 'bg-rose-50',
      description: 'Tingkat mutu udara yang dapat meningkatkan risiko kesehatan pada sejumlah segmen populasi yang terpapar.',
      recommendation: 'Hindari aktivitas di luar ruangan. Tutup jendela, gunakan masker particulate (N95/KN95) jika terpaksa keluar.'
    };
  } else {
    return {
      category: 'Berbahaya',
      label: 'Berbahaya',
      colorName: 'Hitam / Ungu Gelap (Hazardous)',
      hex: '#7e22ce',
      bgClass: 'bg-purple-900',
      textClass: 'text-purple-900',
      borderClass: 'border-purple-400',
      lightBgClass: 'bg-purple-100',
      description: 'Tingkat mutu udara berbahaya yang secara umum dapat merugikan kesehatan yang serius pada populasi dan membutuhkan penanganan darurat.',
      recommendation: 'Tetap berada di dalam ruangan. Nyalakan pembersih udara (air purifier). Semua orang harus menghindari aktivitas luar ruangan.'
    };
  }
}
