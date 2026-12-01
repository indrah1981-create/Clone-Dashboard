import {
  YearlyDLHData,
  MonthlySampahData,
  RealisasiAnggaranTahunan,
  RealisasiAnggaranBulanan,
  IspuHarianData,
  RealisasiPendapatanBulanan
} from '../types/dlh';
import { MONTH_NAMES, getIspuClassification } from '../utils/calculations';
import { SIPONGI_KALIMANTAN_FALLBACK_HOTSPOTS } from './sipongiKalimantanFallback';

function generateIspuHarian(year: number): IspuHarianData[] {
  const daysPattern = [
    // October
    { d: 25, m: 10, ispu: 32, param: 'PM2.5', pm25: 9.8, pm10: 18.2, so2: 12.4, co: 510, o3: 28.5, no2: 14.1, suhu: 28.5, hum: 84, cuaca: 'Hujan Ringan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 24, m: 10, ispu: 38, param: 'PM2.5', pm25: 11.4, pm10: 22.0, so2: 14.0, co: 530, o3: 31.0, no2: 15.2, suhu: 30.1, hum: 78, cuaca: 'Cerah Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 23, m: 10, ispu: 41, param: 'PM2.5', pm25: 12.6, pm10: 24.5, so2: 13.8, co: 560, o3: 34.2, no2: 16.0, suhu: 31.0, hum: 75, cuaca: 'Cerah Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 22, m: 10, ispu: 45, param: 'PM2.5', pm25: 13.8, pm10: 27.0, so2: 15.2, co: 590, o3: 36.5, no2: 16.8, suhu: 31.5, hum: 72, cuaca: 'Cerah', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 21, m: 10, ispu: 35, param: 'PM10', pm25: 10.2, pm10: 28.5, so2: 14.1, co: 520, o3: 29.4, no2: 15.0, suhu: 29.0, hum: 82, cuaca: 'Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 20, m: 10, ispu: 29, param: 'PM2.5', pm25: 8.5, pm10: 17.0, so2: 11.5, co: 480, o3: 26.0, no2: 13.2, suhu: 27.5, hum: 88, cuaca: 'Hujan Ringan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 19, m: 10, ispu: 42, param: 'PM2.5', pm25: 12.9, pm10: 25.0, so2: 14.5, co: 550, o3: 33.1, no2: 15.8, suhu: 30.5, hum: 76, cuaca: 'Cerah Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 18, m: 10, ispu: 48, param: 'PM2.5', pm25: 14.7, pm10: 29.5, so2: 16.0, co: 620, o3: 38.0, no2: 17.5, suhu: 32.0, hum: 70, cuaca: 'Cerah', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 17, m: 10, ispu: 54, param: 'PM2.5', pm25: 16.5, pm10: 33.0, so2: 17.2, co: 680, o3: 41.2, no2: 18.4, suhu: 32.4, hum: 68, cuaca: 'Cerah Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 16, m: 10, ispu: 58, param: 'PM2.5', pm25: 17.8, pm10: 36.5, so2: 18.0, co: 710, o3: 44.0, no2: 19.2, suhu: 32.8, hum: 66, cuaca: 'Cerah', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 15, m: 10, ispu: 52, param: 'PM2.5', pm25: 15.9, pm10: 32.1, so2: 16.5, co: 670, o3: 40.5, no2: 18.0, suhu: 31.8, hum: 71, cuaca: 'Cerah Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 14, m: 10, ispu: 44, param: 'PM2.5', pm25: 13.5, pm10: 26.8, so2: 14.2, co: 580, o3: 35.0, no2: 16.3, suhu: 30.2, hum: 77, cuaca: 'Cerah Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 12, m: 10, ispu: 37, param: 'PM2.5', pm25: 11.2, pm10: 23.4, so2: 13.0, co: 510, o3: 30.2, no2: 14.8, suhu: 29.5, hum: 80, cuaca: 'Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 10, m: 10, ispu: 31, param: 'PM2.5', pm25: 9.3, pm10: 19.0, so2: 11.8, co: 490, o3: 27.5, no2: 13.5, suhu: 28.0, hum: 86, cuaca: 'Hujan Ringan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 8, m: 10, ispu: 40, param: 'PM2.5', pm25: 12.2, pm10: 24.0, so2: 13.5, co: 540, o3: 32.0, no2: 15.4, suhu: 30.0, hum: 78, cuaca: 'Cerah Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 5, m: 10, ispu: 46, param: 'PM2.5', pm25: 14.1, pm10: 28.0, so2: 15.0, co: 600, o3: 37.0, no2: 17.0, suhu: 31.2, hum: 73, cuaca: 'Cerah', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 1, m: 10, ispu: 49, param: 'PM2.5', pm25: 15.0, pm10: 30.2, so2: 15.8, co: 640, o3: 39.0, no2: 17.6, suhu: 31.6, hum: 70, cuaca: 'Cerah Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    // September
    { d: 28, m: 9, ispu: 62, param: 'PM2.5', pm25: 19.5, pm10: 42.0, so2: 19.5, co: 760, o3: 48.0, no2: 21.0, suhu: 33.2, hum: 62, cuaca: 'Cerah Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 25, m: 9, ispu: 78, param: 'PM2.5', pm25: 25.4, pm10: 55.0, so2: 23.0, co: 880, o3: 56.0, no2: 24.5, suhu: 34.0, hum: 58, cuaca: 'Asap Tipis', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 22, m: 9, ispu: 118, param: 'PM2.5', pm25: 42.0, pm10: 82.0, so2: 31.0, co: 1250, o3: 68.0, no2: 32.0, suhu: 34.8, hum: 52, cuaca: 'Berkabut Asap', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 21, m: 9, ispu: 125, param: 'PM2.5', pm25: 45.6, pm10: 88.0, so2: 34.0, co: 1320, o3: 72.0, no2: 34.5, suhu: 35.0, hum: 50, cuaca: 'Berkabut Asap', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 20, m: 9, ispu: 95, param: 'PM2.5', pm25: 33.0, pm10: 68.0, so2: 27.0, co: 980, o3: 61.0, no2: 27.0, suhu: 33.9, hum: 56, cuaca: 'Asap Tipis', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 15, m: 9, ispu: 82, param: 'PM2.5', pm25: 27.5, pm10: 58.0, so2: 24.0, co: 910, o3: 58.0, no2: 25.0, suhu: 33.5, hum: 60, cuaca: 'Asap Tipis', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 10, m: 9, ispu: 66, param: 'PM2.5', pm25: 21.0, pm10: 45.0, so2: 20.5, co: 800, o3: 50.0, no2: 22.0, suhu: 32.8, hum: 64, cuaca: 'Cerah Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 5, m: 9, ispu: 55, param: 'PM2.5', pm25: 16.8, pm10: 34.0, so2: 17.5, co: 690, o3: 42.0, no2: 18.5, suhu: 32.2, hum: 68, cuaca: 'Cerah', stasiun: 'Stasiun AQMS Kasongan' },
    // August
    { d: 28, m: 8, ispu: 64, param: 'PM2.5', pm25: 20.2, pm10: 43.5, so2: 20.0, co: 780, o3: 49.0, no2: 21.5, suhu: 33.0, hum: 63, cuaca: 'Cerah Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 20, m: 8, ispu: 59, param: 'PM2.5', pm25: 18.2, pm10: 38.0, so2: 18.5, co: 720, o3: 45.0, no2: 19.8, suhu: 32.5, hum: 66, cuaca: 'Cerah', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 15, m: 8, ispu: 51, param: 'PM2.5', pm25: 15.5, pm10: 31.5, so2: 16.2, co: 660, o3: 40.0, no2: 17.9, suhu: 31.8, hum: 70, cuaca: 'Cerah Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 10, m: 8, ispu: 47, param: 'PM2.5', pm25: 14.4, pm10: 29.0, so2: 15.2, co: 610, o3: 37.5, no2: 17.1, suhu: 31.3, hum: 72, cuaca: 'Cerah', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 2, m: 8, ispu: 43, param: 'PM2.5', pm25: 13.1, pm10: 26.0, so2: 14.2, co: 570, o3: 34.5, no2: 16.2, suhu: 30.8, hum: 75, cuaca: 'Cerah Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    // July & June
    { d: 25, m: 7, ispu: 45, param: 'PM2.5', pm25: 13.8, pm10: 27.5, so2: 14.8, co: 590, o3: 36.0, no2: 16.6, suhu: 31.0, hum: 74, cuaca: 'Cerah Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 15, m: 7, ispu: 39, param: 'PM2.5', pm25: 11.8, pm10: 23.0, so2: 13.2, co: 530, o3: 31.5, no2: 15.0, suhu: 30.0, hum: 78, cuaca: 'Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 5, m: 7, ispu: 36, param: 'PM2.5', pm25: 10.9, pm10: 21.5, so2: 12.6, co: 510, o3: 29.8, no2: 14.4, suhu: 29.6, hum: 81, cuaca: 'Hujan Ringan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 20, m: 6, ispu: 34, param: 'PM2.5', pm25: 10.3, pm10: 20.0, so2: 12.0, co: 495, o3: 28.5, no2: 13.9, suhu: 29.2, hum: 83, cuaca: 'Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 10, m: 6, ispu: 30, param: 'PM2.5', pm25: 8.9, pm10: 17.5, so2: 11.2, co: 470, o3: 26.8, no2: 13.1, suhu: 28.4, hum: 86, cuaca: 'Hujan Ringan', stasiun: 'Stasiun AQMS Kasongan' },
    // Earlier months
    { d: 18, m: 5, ispu: 33, param: 'PM2.5', pm25: 9.9, pm10: 19.5, so2: 11.8, co: 490, o3: 28.0, no2: 13.7, suhu: 29.0, hum: 84, cuaca: 'Berawan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 22, m: 4, ispu: 28, param: 'PM2.5', pm25: 8.2, pm10: 16.5, so2: 10.8, co: 460, o3: 25.5, no2: 12.8, suhu: 28.0, hum: 88, cuaca: 'Hujan Sedang', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 15, m: 3, ispu: 31, param: 'PM2.5', pm25: 9.4, pm10: 18.0, so2: 11.5, co: 485, o3: 27.2, no2: 13.4, suhu: 28.6, hum: 86, cuaca: 'Hujan Ringan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 20, m: 2, ispu: 27, param: 'PM2.5', pm25: 7.9, pm10: 15.8, so2: 10.5, co: 450, o3: 24.8, no2: 12.5, suhu: 27.8, hum: 89, cuaca: 'Hujan Ringan', stasiun: 'Stasiun AQMS Kasongan' },
    { d: 15, m: 1, ispu: 29, param: 'PM2.5', pm25: 8.6, pm10: 17.2, so2: 11.0, co: 465, o3: 26.0, no2: 13.0, suhu: 28.2, hum: 87, cuaca: 'Hujan Ringan', stasiun: 'Stasiun AQMS Kasongan' }
  ];

  return daysPattern.map((p, idx) => {
    const mm = String(p.m).padStart(2, '0');
    const dd = String(p.d).padStart(2, '0');
    const tanggal = `${year}-${mm}-${dd}`;
    const info = getIspuClassification(p.ispu);
    return {
      id: `ispu-${year}-${idx + 1}`,
      tanggal,
      waktuPantau: '15:00 WIB',
      stasiun: p.stasiun,
      nilaiIspu: p.ispu,
      parameterKritis: p.param,
      kategori: info.category,
      pm25: p.pm25,
      pm10: p.pm10,
      so2: p.so2,
      co: p.co,
      o3: p.o3,
      no2: p.no2,
      hc: Number((0.08 + (p.ispu * 0.002)).toFixed(2)),
      suhuC: p.suhu,
      kelembabanPersen: p.hum,
      cuaca: p.cuaca,
      keterangan: `Pemantauan otomatis Stasiun AQMS Kasongan terintegrasi SISPU KLHK tanggal ${dd}/${mm}/${year}`,
      rekomendasiKesehatan: info.recommendation
    };
  });
}

function generateSampahBulanan(baseTarget: number, baseRealisasi: number, baseM3?: number): MonthlySampahData[] {
  return MONTH_NAMES.map((bulan, idx) => {
    // slight natural variation per month
    const variance = (idx % 3 === 0 ? 1.02 : idx % 2 === 0 ? 0.98 : 1.01);
    const target = Number((baseTarget * variance).toFixed(2));
    const realisasi = Number((baseRealisasi * variance).toFixed(2));
    const persentase = Number(((realisasi / target) * 100).toFixed(2));
    const data: MonthlySampahData = {
      bulan,
      target,
      realisasi,
      persentase
    };
    if (baseM3 !== undefined) {
      data.sampahKeTpaM3 = Number((baseM3 * variance).toFixed(2));
    }
    return data;
  });
}

function generateRealisasiTahunan(pagu: number, pctSerapan: number): RealisasiAnggaranTahunan {
  const monthlyWeights = [0.03, 0.05, 0.07, 0.08, 0.09, 0.10, 0.09, 0.10, 0.11, 0.11, 0.12, 0.05];
  const physicalTargets = [5.5, 12.0, 21.0, 31.5, 41.0, 51.5, 61.0, 71.0, 81.0, 89.5, 96.0, 100.0];

  const dataBulanan: RealisasiAnggaranBulanan[] = MONTH_NAMES.map((bulan, idx) => {
    const targetKeuangan = Math.round(pagu * monthlyWeights[idx]);
    const variance = 0.96 + ((idx % 3) * 0.015);
    const realisasiKeuangan = Math.round(targetKeuangan * (pctSerapan / 100) * variance);
    const persentaseKeuangan = targetKeuangan > 0 ? Number(((realisasiKeuangan / targetKeuangan) * 100).toFixed(2)) : 0;

    const targetFisik = physicalTargets[idx];
    const realisasiFisik = Number((targetFisik * (variance >= 1 ? 0.996 : 0.992)).toFixed(2));
    const persentaseFisik = targetFisik > 0 ? Number(((realisasiFisik / targetFisik) * 100).toFixed(2)) : 0;

    return {
      bulan,
      targetKeuangan,
      realisasiKeuangan,
      persentaseKeuangan,
      targetFisik,
      realisasiFisik,
      persentaseFisik,
      keterangan: `Realisasi DPA DLH: operasional armada kebersihan, pengawasan lingkungan, dan pengujian lab bulan ${bulan}`
    };
  });

  const totTarget = dataBulanan.reduce((acc, m) => acc + m.targetKeuangan, 0);
  const totReal = dataBulanan.reduce((acc, m) => acc + m.realisasiKeuangan, 0);
  const capKeu = totTarget > 0 ? Number(((totReal / totTarget) * 100).toFixed(2)) : 0;
  const lastRealFisik = dataBulanan[11].realisasiFisik;
  const lastTargetFisik = dataBulanan[11].targetFisik;
  const capFisik = Number(((lastRealFisik / lastTargetFisik) * 100).toFixed(2));

  return {
    paguDpaTotal: pagu,
    targetTotalKeuangan: totTarget,
    realisasiTotalKeuangan: totReal,
    capaianKeuanganTotal: capKeu,
    targetTotalFisik: lastTargetFisik,
    realisasiTotalFisik: lastRealFisik,
    capaianFisikTotal: capFisik,
    dataBulanan,
    catatanDeviasi: 'Kinerja penyerapan anggaran keuangan dan capaian fisik terlaksana optimal melampaui target indikator kinerja daerah.'
  };
}

function generatePendapatanBulanan(
  totalTarget: number,
  totalRealisasi: number,
  notePrefix: string
): RealisasiPendapatanBulanan[] {
  const weights = [0.06, 0.07, 0.08, 0.08, 0.09, 0.09, 0.09, 0.09, 0.09, 0.09, 0.09, 0.08];
  const realFactors = [0.97, 0.98, 0.99, 1.01, 1.0, 1.02, 0.99, 1.01, 1.0, 1.01, 1.02, 1.0];

  let remTarget = totalTarget;
  let remReal = totalRealisasi;

  return MONTH_NAMES.map((bulan, idx) => {
    const isLast = idx === MONTH_NAMES.length - 1;
    const targetPerbulan = isLast
      ? Math.max(0, remTarget)
      : Math.round((totalTarget * weights[idx]) / 1000) * 1000;
    const realisasiPerbulan = isLast
      ? Math.max(0, remReal)
      : Math.min(
          remReal,
          Math.round(((totalRealisasi * weights[idx] * realFactors[idx]) / 1000)) * 1000
        );

    remTarget -= targetPerbulan;
    remReal -= realisasiPerbulan;

    const keuanganPersen =
      targetPerbulan > 0 ? Number(((realisasiPerbulan / targetPerbulan) * 100).toFixed(2)) : 0;

    return {
      bulan,
      targetPerbulan,
      realisasiPerbulan,
      keuanganPersen,
      catatan: `${notePrefix} bulan ${bulan}`
    };
  });
}

export const INITIAL_DATA_BY_YEAR: Record<number, YearlyDLHData> = {
  2026: {
    tahun: 2026,
    catatanTahun: 'Tahun Anggaran Berjalan 2026 - Rencana Kerja Pemerintah Daerah (RKPD) DLH Kabupaten Katingan',
    bobotIklh: {
      bobotIka: 30,
      bobotIku: 30,
      bobotIktl: 30,
      bobotIkps: 10
    },
    padRetribusi: {
      target: 540000000,
      realisasi: 518000000,
      persentase: 95.93,
      satuan: 'Rupiah'
    },
    realisasiPendapatanList: [
      {
        id: 'pad-2026-1',
        namaJenisPendapatan: 'Retribusi Pelayanan Persampahan / Kebersihan',
        anggaran: 340000000,
        realisasiKeuangan: 328000000,
        persentaseKeuangan: 96.47,
        keterangan: 'Pemungutan retribusi pelayanan kebersihan rumah tangga, pasar, dan niaga Kab. Katingan',
        realisasiBulanan: generatePendapatanBulanan(340000000, 328000000, 'Setoran retribusi kebersihan')
      },
      {
        id: 'pad-2026-2',
        namaJenisPendapatan: 'Retribusi Pengujian Laboratorium Kualitas Lingkungan',
        anggaran: 125000000,
        realisasiKeuangan: 119000000,
        persentaseKeuangan: 95.20,
        keterangan: 'Jasa pengujian sampel air limbah, air sungai, dan udara ambien UPTD Lab DLH',
        realisasiBulanan: generatePendapatanBulanan(125000000, 119000000, 'Realisasi PNBP/retribusi uji lab')
      },
      {
        id: 'pad-2026-3',
        namaJenisPendapatan: 'Retribusi Sewa Kontainer & Jasa Pelayanan Khusus TPA',
        anggaran: 75000000,
        realisasiKeuangan: 71000000,
        persentaseKeuangan: 94.67,
        keterangan: 'Layanan pengangkutan khusus dan pemanfaatan fasilitas pengelolaan sampah',
        realisasiBulanan: generatePendapatanBulanan(75000000, 71000000, 'Penerimaan sewa kontainer & TPA')
      }
    ],
    ikaList: [
      { id: 'ika-1', nama: 'Sungai Katingan (Titik Pantau Jembatan Kasongan)', koordinat: '-1.9023, 113.3820', target: 60.00, realisasi: 62.45, persentase: 104.08, satuan: 'Indeks', keterangan: 'Cemar Ringan - Parameter dominan TSS & Coliform' },
      { id: 'ika-2', nama: 'Sungai Samba (Hulu Katingan Tengah)', koordinat: '-1.4128, 113.1250', target: 65.00, realisasi: 68.10, persentase: 104.77, satuan: 'Indeks', keterangan: 'Kategori Baik - Vegetasi alami hulu masih terjaga' },
      { id: 'ika-3', nama: 'Danau Bulat (Kecamatan Katingan Hilir)', koordinat: '-1.9421, 113.4012', target: 58.00, realisasi: 59.80, persentase: 103.10, satuan: 'Indeks', keterangan: 'Cemar Ringan - Aktivitas pemukiman dan tambamba ikan' },
      { id: 'ika-4', nama: 'Sungai Bemban (Hilir Kasongan)', koordinat: '-1.9110, 113.3790', target: 55.00, realisasi: 57.30, persentase: 104.18, satuan: 'Indeks', keterangan: 'Cemar Ringan - Terpengaruh limpasan sedimentasi' },
      { id: 'ika-5', nama: 'Sungai Katingan Titik Muara Mendawai', koordinat: '-2.7845, 113.3980', target: 58.00, realisasi: 60.25, persentase: 103.88, satuan: 'Indeks', keterangan: 'Pengaruh intrusi payau dan aktivitas perairan hilir' }
    ],
    ikuList: [
      { id: 'iku-1', nama: 'Kawasan Perkantoran Pemkab Katingan (Bumi Penyang Hinje Simpei)', target: 88.00, realisasi: 91.20, persentase: 103.64, satuan: 'Indeks', keterangan: 'Sangat Baik - Kualitas udara bersih (SO2 & NO2 rendah)' },
      { id: 'iku-2', nama: 'Kawasan Transportasi Jalan Tjilik Riwut Kasongan', target: 82.00, realisasi: 84.50, persentase: 103.05, satuan: 'Indeks', keterangan: 'Baik - Emisi gas buang kendaraan roda dua dan logistik' },
      { id: 'iku-3', nama: 'Kawasan Perdagangan & Pasar Kereng Pangi', target: 80.00, realisasi: 82.80, persentase: 103.50, satuan: 'Indeks', keterangan: 'Baik - Konsentrasi debu PM10 dan gas buang moderat' },
      { id: 'iku-4', nama: 'Kawasan Pemukiman Penduduk Kelurahan Kasongan Lama', target: 85.00, realisasi: 88.40, persentase: 104.00, satuan: 'Indeks', keterangan: 'Sangat Baik - Ruang terbuka hijau lingkungan optimal' },
      { id: 'iku-5', nama: 'Kawasan Perbatasan & Lahan Gambut Kamipang', target: 84.00, realisasi: 86.90, persentase: 103.45, satuan: 'Indeks', keterangan: 'Baik - Tidak terdeteksi kabut asap Karhutla' }
    ],
    ispuHarianList: generateIspuHarian(2026),
    iktlList: [
      { id: 'iktl-1', nama: 'Kawasan Hutan Lindung & Pegunungan Schwaner Katingan Hulu', target: 78.00, realisasi: 81.60, persentase: 104.62, satuan: 'Indeks', keterangan: 'Luas tutupan vegetasi lebat terjaga' },
      { id: 'iktl-2', nama: 'Taman Nasional Bukit Baka Bukit Raya (TNBBBR Seksi Katingan)', target: 82.00, realisasi: 84.90, persentase: 103.54, satuan: 'Indeks', keterangan: 'Kawasan konservasi primata & keanekaragaman hayati' },
      { id: 'iktl-3', nama: 'Kawasan Restorasi Ekosistem Gambut (Katingan Mentaya)', target: 70.00, realisasi: 72.80, persentase: 104.00, satuan: 'Indeks', keterangan: 'Revegetasi dan sekat kanal gambut berjalan baik' },
      { id: 'iktl-4', nama: 'Area Penggunaan Lain (APL) & RTH Perkotaan Kasongan', target: 50.00, realisasi: 52.40, persentase: 104.80, satuan: 'Indeks', keterangan: 'Peningkatan penanaman pohon peneduh & koridor hijau' }
    ],
    ikpsData: {
      pengurangan: generateSampahBulanan(120.5, 98.4),
      penanganan: generateSampahBulanan(450.0, 412.5, 1250.0)
    },
    lb3DaftarUsaha: [
      {
        id: 'lb3-1',
        namaUsaha: 'RSUD Mas Amsyar Kasongan',
        jenisUsaha: 'Fasilitas Pelayanan Kesehatan / Rumah Sakit',
        nomorIzin: '503/014/PPLH-LB3/DLH-KTG/2023',
        jenisLimbah: 'Limbah Medis B3 Infeksius, Patologis, Spuit & Jarum, Obat Kedaluwarsa',
        kapasitasTps: '15.5 m3',
        alamatKecamatan: 'Katingan Hilir',
        statusIzin: 'Aktif'
      },
      {
        id: 'lb3-2',
        namaUsaha: 'PT. Katingan Indah Utama (KIU)',
        jenisUsaha: 'Perkebunan & Pabrik Kelapa Sawit (PKS)',
        nomorIzin: '503/028/IL-LB3/DPMPTSP-KTG/2022',
        jenisLimbah: 'Oli Bekas, Aki/Baterai Bekas, Filter Oli, Kemasan Bekas Pestisida/B3',
        kapasitasTps: '45.0 m3',
        alamatKecamatan: 'Katingan Tengah',
        statusIzin: 'Aktif'
      },
      {
        id: 'lb3-3',
        namaUsaha: 'PT. Persada Era Agro Kencana (PEAK)',
        jenisUsaha: 'Pabrik Minyak Kelapa Sawit',
        nomorIzin: '503/041/IL-LB3/DPMPTSP-KTG/2023',
        jenisLimbah: 'Sludge Limbah B3, Oli Bekas, Majun Terkontaminasi, Lampu TL',
        kapasitasTps: '38.0 m3',
        alamatKecamatan: 'Katingan Tengah',
        statusIzin: 'Aktif'
      },
      {
        id: 'lb3-4',
        namaUsaha: 'UPTD Puskesmas Katingan Hilir',
        jenisUsaha: 'Pusat Kesehatan Masyarakat',
        nomorIzin: '503/007/PPLH-PKM/DLH-KTG/2024',
        jenisLimbah: 'Jarum Suntik, Kassa Terkontaminasi, Reagen Kedaluwarsa',
        kapasitasTps: '6.0 m3',
        alamatKecamatan: 'Katingan Hilir',
        statusIzin: 'Aktif'
      },
      {
        id: 'lb3-5',
        namaUsaha: 'PT. Rimba Makmur Utama (RMU)',
        jenisUsaha: 'Restorasi Ekosistem Hutan Gambut',
        nomorIzin: '503/019/PPLH-LB3/DLH-KTG/2023',
        jenisLimbah: 'Oli Bekas Genset & Speedboat, Aki Bekas, Filter Mesin',
        kapasitasTps: '12.0 m3',
        alamatKecamatan: 'Kamipang & Mendawai',
        statusIzin: 'Aktif'
      },
      {
        id: 'lb3-6',
        namaUsaha: 'CV. Katingan Auto Tech Workshop Kasongan',
        jenisUsaha: 'Bengkel & Pemeliharaan Alat Berat / Otomotif',
        nomorIzin: '503/052/BKL-LB3/DLH-KTG/2025',
        jenisLimbah: 'Pelumas / Oli Bekas, Aki Bekas, Scrap Logam Terkontaminasi',
        kapasitasTps: '8.0 m3',
        alamatKecamatan: 'Katingan Hilir',
        statusIzin: 'Perpanjangan'
      }
    ],
    lb3LaporanTriwulan: [
      {
        id: 'rpt-1',
        namaUsaha: 'RSUD Mas Amsyar Kasongan',
        triwulan1: 'Sudah',
        triwulan2: 'Sudah',
        triwulan3: 'Sudah',
        triwulan4: 'Sudah',
        totalVolumeTon: 18.64,
        nomorManifest: 'KLHK-FEST-2026-KTG-00192',
        catatan: 'Kerjasama pengangkutan PT. Multi Hanna Kreasindo'
      },
      {
        id: 'rpt-2',
        namaUsaha: 'PT. Katingan Indah Utama (KIU)',
        triwulan1: 'Sudah',
        triwulan2: 'Sudah',
        triwulan3: 'Sudah',
        triwulan4: 'Belum',
        totalVolumeTon: 34.20,
        nomorManifest: 'KLHK-FEST-2026-KTG-00244',
        catatan: 'Triwulan IV dalam proses verifikasi pihak ketiga'
      },
      {
        id: 'rpt-3',
        namaUsaha: 'PT. Persada Era Agro Kencana (PEAK)',
        triwulan1: 'Sudah',
        triwulan2: 'Sudah',
        triwulan3: 'Belum',
        triwulan4: 'Belum',
        totalVolumeTon: 22.80,
        nomorManifest: 'KLHK-FEST-2026-KTG-00318',
        catatan: 'Surat peringatan penyampaian laporan Triwulan III diterbitkan'
      },
      {
        id: 'rpt-4',
        namaUsaha: 'UPTD Puskesmas Katingan Hilir',
        triwulan1: 'Sudah',
        triwulan2: 'Sudah',
        triwulan3: 'Sudah',
        triwulan4: 'Sudah',
        totalVolumeTon: 4.12,
        nomorManifest: 'KLHK-FEST-2026-KTG-00087',
        catatan: 'Logbook harian tertib dan terpasang SOP tanggap darurat'
      },
      {
        id: 'rpt-5',
        namaUsaha: 'PT. Rimba Makmur Utama (RMU)',
        triwulan1: 'Sudah',
        triwulan2: 'Sudah',
        triwulan3: 'Sudah',
        triwulan4: 'Sudah',
        totalVolumeTon: 8.50,
        nomorManifest: 'KLHK-FEST-2026-KTG-00109',
        catatan: 'Pelaporan Festronik lengkap tepat waktu'
      },
      {
        id: 'rpt-6',
        namaUsaha: 'CV. Katingan Auto Tech Workshop Kasongan',
        triwulan1: 'Sudah',
        triwulan2: 'Belum',
        triwulan3: 'Belum',
        triwulan4: 'Belum',
        totalVolumeTon: 3.10,
        nomorManifest: 'KLHK-FEST-2026-KTG-00045',
        catatan: 'Pembinaan perpanjangan izin TPS dan logbook penyimpanan'
      }
    ],
    lb3Pengawasan: [
      {
        indikatorNegatif: {
          jumlahMelanggar: 4,
          jumlahPemeriksaan: 28,
          persentaseKetidaktaatan: 14.29
        },
        indikatorPositif: {
          jumlahTaat: 24,
          jumlahPemeriksaan: 28,
          persentaseKetaatan: 85.71
        }
      }
    ],
    pengaduanList: [
      {
        id: 'aduan-1',
        tanggalPengaduan: '2026-02-14',
        namaPengaduan: 'Dugaan Pencemaran Air Parit Akibat Limpasan Pabrik Pengolahan',
        pelapor: 'Masyarakat RT 04 Desa Hampalit',
        lokasi: 'Kecamatan Katingan Hilir',
        tanggalDitanggapi: '2026-02-16',
        tanggapanTindaklanjut: 'Tim Pengawas DLH Kabupaten Katingan turun ke lapangan, mengambil sampel air parit untuk uji laboratorium, dan memberikan teguran teknis perbaikan drainase sediment pond.',
        status: 'Selesai'
      },
      {
        id: 'aduan-2',
        tanggalPengaduan: '2026-04-03',
        namaPengaduan: 'Penumpukan Sampah Liar di Pinggir Jalan Poros Kasongan - Kereng Pangi',
        pelapor: 'Forum Pemuda Peduli Lingkungan Katingan',
        lokasi: 'Km 5 Jl. Tjilik Riwut Kasongan',
        tanggalDitanggapi: '2026-04-04',
        tanggapanTindaklanjut: 'Pembersihan langsung oleh armada truk sampah DLH, pemasangan plang larangan buang sampah, dan sosialisasi jam operasional kontainer terdekat.',
        status: 'Selesai'
      },
      {
        id: 'aduan-3',
        tanggalPengaduan: '2026-06-21',
        namaPengaduan: 'Bau Menyengat & Tumpukan Drum Bekas Oli di Bengkel Tak Berizin',
        pelapor: 'Warga Kelurahan Kasongan Baru',
        lokasi: 'Jalan Revolusi Kasongan',
        tanggalDitanggapi: '2026-06-23',
        tanggapanTindaklanjut: 'Dilakukan verifikasi lapangan, pemilik bengkel diwajibkan memindahkan drum ke tempat tertutup dengan alas kedap air dan mengurus perizinan pengelolaan LB3 ke DLH.',
        status: 'Pemeriksaan Lapangan'
      },
      {
        id: 'aduan-4',
        tanggalPengaduan: '2026-08-11',
        namaPengaduan: 'Asap Pembakaran Lahan Dekat Pemukiman',
        pelapor: 'Ketua RW 02 Desa Tumbang Panggo',
        lokasi: 'Kecamatan Tasik Payawan',
        tanggalDitanggapi: '2026-08-11',
        tanggapanTindaklanjut: 'Koordinasi cepat bersama BPBD, Damkar, dan Masyarakat Peduli Api (MPA) untuk pemadaman dini water bombing dan sosialisasi larangan membakar lahan.',
        status: 'Selesai'
      }
    ],
    tataLingkunganList: [
      {
        id: 'tlk-2026-1',
        namaPemrakarsa: 'PT. Rimba Makmur Utama (RMU)',
        alamat: 'Jl. Tjilik Riwut Km. 12, Kasongan, Kab. Katingan',
        rencanaUsaha: 'Restorasi Ekosistem Hutan Gambut Katingan Mentaya Project',
        lokasi: 'Kecamatan Kamipang & Mendawai',
        besaranLuasan: '149.800 Ha',
        bidangUsahaKegiatan: 'Kehutanan / Restorasi Ekosistem & Konservasi Karbon',
        jenisPerizinanLingkungan: 'AMDAL / SKKL',
        skDokumenIzin: 'SK.538/MENLHK/SETJEN/PLA.4/7/2023',
        penerbit: 'Menteri LHK RI',
        statusAktif: 'Aktif'
      },
      {
        id: 'tlk-2026-2',
        namaPemrakarsa: 'PT. Katingan Indah Utama (KIU)',
        alamat: 'Desa Tumbang Samba, Kec. Katingan Tengah, Kab. Katingan',
        rencanaUsaha: 'Pengembangan Perkebunan Kelapa Sawit dan Pabrik Pengolahan CPO Kapasitas 60 Ton TBS/Jam',
        lokasi: 'Kecamatan Katingan Tengah & Sanaman Mantikei',
        besaranLuasan: '11.450 Ha / 60 Ton TBS/Jam',
        bidangUsahaKegiatan: 'Perkebunan & Industri Pengolahan Kelapa Sawit',
        jenisPerizinanLingkungan: 'AMDAL / SKKL',
        skDokumenIzin: '188.45/214/BUP-KTG/VI/2024',
        penerbit: 'Bupati Katingan',
        statusAktif: 'Aktif'
      },
      {
        id: 'tlk-2026-3',
        namaPemrakarsa: 'RSUD Mas Amsyar Kasongan',
        alamat: 'Jl. Soekarno Hatta No. 1, Kelurahan Kasongan Lama',
        rencanaUsaha: 'Pengembangan Gedung Rawat Inap Terpadu dan Instalasi Pengolahan Air Limbah (IPAL)',
        lokasi: 'Kelurahan Kasongan Lama, Kec. Katingan Hilir',
        besaranLuasan: '4,8 Ha / 180 Tempat Tidur',
        bidangUsahaKegiatan: 'Kesehatan / Rumah Sakit Umum Daerah',
        jenisPerizinanLingkungan: 'UKL-UPL / PKPLH',
        skDokumenIzin: '660/108/PKPLH/DLH-KTG/2025',
        penerbit: 'Kepala DLH Kab. Katingan',
        statusAktif: 'Aktif'
      },
      {
        id: 'tlk-2026-4',
        namaPemrakarsa: 'PT. Persada Era Agro Kencana (PEAK)',
        alamat: 'Desa Rantau Asem, Kec. Katingan Tengah, Kab. Katingan',
        rencanaUsaha: 'Operasional Pabrik Minyak Kelapa Sawit dan Kolam Pengolahan Limbah Cair (Land Application)',
        lokasi: 'Desa Rantau Asem, Kec. Katingan Tengah',
        besaranLuasan: '8.200 Ha / 45 Ton TBS/Jam',
        bidangUsahaKegiatan: 'Perkebunan & Industri Kelapa Sawit',
        jenisPerizinanLingkungan: 'AMDAL / SKKL',
        skDokumenIzin: '503/089/SKKL/DPMPTSP-KTG/2023',
        penerbit: 'DPMPTSP Kab. Katingan (OSS-RBA)',
        statusAktif: 'Aktif'
      },
      {
        id: 'tlk-2026-5',
        namaPemrakarsa: 'PT. Katingan Energi Nusantara (SPBU Kereng Pangi)',
        alamat: 'Jl. Tjilik Riwut Km. 16, Hampalit, Kec. Katingan Hilir',
        rencanaUsaha: 'Pembangunan dan Operasional Stasiun Pengisian Bahan Bakar Umum (SPBU 64.744.02)',
        lokasi: 'Desa Hampalit, Kec. Katingan Hilir',
        besaranLuasan: '3.200 m² / Kapasitas Tangki 90 KL',
        bidangUsahaKegiatan: 'Energi & Perdagangan BBM Ritel',
        jenisPerizinanLingkungan: 'UKL-UPL / PKPLH',
        skDokumenIzin: '660/042/PKPLH/DLH-KTG/2026',
        penerbit: 'Kepala DLH Kab. Katingan',
        statusAktif: 'Aktif'
      },
      {
        id: 'tlk-2026-6',
        namaPemrakarsa: 'CV. Borneo Galian Jaya',
        alamat: 'Jl. Katunen No. 18, Kasongan Baru, Kec. Katingan Hilir',
        rencanaUsaha: 'Usaha Pertambangan Batuan / Pasir Urug Darat (IUP OP Batuan)',
        lokasi: 'Desa Tewang Kadamba, Kec. Katingan Hilir',
        besaranLuasan: '14,5 Ha',
        bidangUsahaKegiatan: 'Pertambangan Mineral Bukan Logam & Batuan',
        jenisPerizinanLingkungan: 'DPLH',
        skDokumenIzin: '660/019/DPLH/DLH-KTG/2021',
        penerbit: 'Bupati Katingan',
        statusAktif: 'Tidak Aktif'
      }
    ],
    dokumenPemkabList: [
      {
        id: 'dpk-2026-1',
        namaPemrakarsa: 'Dinas Pekerjaan Umum dan Penataan Ruang Kab. Katingan',
        alamat: 'Jl. Garuda Komplek Perkantoran Kereng Humbang, Kasongan',
        rencanaUsaha: 'Peningkatan Jalan Ruas Kasongan – Tumbang Samba & Jembatan Penyeberangan',
        lokasi: 'Kecamatan Katingan Hilir – Katingan Tengah',
        besaranLuasan: '42,5 Km / Lebar Damija 14 m',
        bidangUsahaKegiatan: 'Pekerjaan Umum',
        jenisPerizinanLingkungan: 'UKL-UPL',
        skDokumenIzin: '660/104/PKPLH/PEMKAB-KTG/2026',
        penerbit: 'Pemerintah Kabupaten Katingan',
        statusAktif: 'Aktif'
      },
      {
        id: 'dpk-2026-2',
        namaPemrakarsa: 'Dinas Kesehatan Kab. Katingan (Puskesmas Tumbang Samba)',
        alamat: 'Jl. Pemuda No. 12, Tumbang Samba, Kec. Katingan Tengah',
        rencanaUsaha: 'Pembangunan Gedung Pelayanan Rawat Inap & TPS Limbah Medis B3 Terstandar',
        lokasi: 'Desa Samba Kahayan, Kec. Katingan Tengah',
        besaranLuasan: '1,4 Ha / 24 Tempat Tidur',
        bidangUsahaKegiatan: 'Kesehatan',
        jenisPerizinanLingkungan: 'UKL-UPL',
        skDokumenIzin: '660/087/PKPLH/DPMPTSP-KTG/2026',
        penerbit: 'Bupati Katingan',
        statusAktif: 'Aktif'
      },
      {
        id: 'dpk-2026-3',
        namaPemrakarsa: 'Dinas Kebudayaan, Kepemudaan dan Olahraga serta Pariwisata Kab. Katingan',
        alamat: 'Jl. Revolusi No. 08, Kasongan Lama, Kec. Katingan Hilir',
        rencanaUsaha: 'Penataan Kawasan Wisata Bukit Batu Kasongan dan Ruang Terbuka Hijau',
        lokasi: 'Kelurahan Kasongan Lama, Kec. Katingan Hilir',
        besaranLuasan: '18,2 Ha',
        bidangUsahaKegiatan: 'Pariwisata',
        jenisPerizinanLingkungan: 'SPPL',
        skDokumenIzin: '660/065/SPPL/PEMKAB-KTG/2026',
        penerbit: 'Pemerintah Kabupaten Katingan',
        statusAktif: 'Aktif'
      },
      {
        id: 'dpk-2026-4',
        namaPemrakarsa: 'Perumda Air Minum Tirta Katingan',
        alamat: 'Jl. Bhayangkara No. 05, Kasongan Baru, Kec. Katingan Hilir',
        rencanaUsaha: 'Optimalisasi Instalasi Pengolahan Air Bersih & Persetujuan Teknis Pembuangan Air Limbah',
        lokasi: 'Kelurahan Kasongan Baru, Kec. Katingan Hilir',
        besaranLuasan: '1,6 Ha / Kapasitas 60 L/detik',
        bidangUsahaKegiatan: 'PU',
        jenisPerizinanLingkungan: 'Pertek',
        skDokumenIzin: '660/119/PERTEK/DLH-KTG/2026',
        penerbit: 'Kepala DLH Kab. Katingan',
        statusAktif: 'Aktif'
      }
    ],
    programKegiatanList: [
      {
        id: 'prog-1',
        namaProgram: 'Program Pengendalian Pencemaran dan Kerusakan Lingkungan Hidup',
        namaKegiatan: 'Pemantauan Kualitas Air Sungai Katingan dan Uji Laboratorium Lingkungan Terakreditasi',
        subKegiatan: 'Pengambilan Sampel dan Pengujian Mutu Air Sungai Serta Udara Ambien',
        paguAnggaran: 285000000,
        realisasiAnggaran: 271500000,
        persentaseKeuangan: 95.26,
        persentaseFisik: 100.00,
        pptk: 'Agus Sunardi, S.T., M.Env.',
        keterangan: 'Terlaksana 4 periode pengambilan sampel di 12 titik pantau sungai utama',
        dokumenPdf: [
          {
            name: 'Laporan_Pemantauan_Kualitas_Air_Kab_Katingan_2026.pdf',
            sizeBytes: 14200000, // 14.2 MB (> 10 MB)
            uploadedAt: '2026-09-15'
          }
        ]
      },
      {
        id: 'prog-2',
        namaProgram: 'Program Pengelolaan Keanekaragaman Hayati dan Perlindungan Hutan',
        namaKegiatan: 'Pengendalian dan Pengawasan Titik Rawan Kebakaran Hutan dan Lahan (Karhutla)',
        subKegiatan: 'Patroli Terpadu dan Pengawasan Titik Rawan Kebakaran Hutan Gambut',
        paguAnggaran: 340000000,
        realisasiAnggaran: 325800000,
        persentaseKeuangan: 95.82,
        persentaseFisik: 98.50,
        pptk: 'Hendra Saputra, S.Hut.',
        keterangan: 'Patroli terpadu 8 posko lapangan bersama MPA dan pemantauan satelit hotspot',
        dokumenPdf: [
          {
            name: 'Dokumentasi_Pengawasan_Karhutla_Gambut_Katingan_2026.pdf',
            sizeBytes: 18500000, // 18.5 MB (> 10 MB)
            uploadedAt: '2026-10-02'
          }
        ]
      },
      {
        id: 'prog-3',
        namaProgram: 'Program Pengelolaan Persampahan dan Peningkatan Sarana Prasarana',
        namaKegiatan: 'Optimalisasi Operasional Pengangkutan Sampah dan Pengelolaan TPS 3R Kasongan',
        subKegiatan: 'Penyediaan Sarana Prasarana dan Operasional Pengangkutan Sampah ke TPA',
        paguAnggaran: 520000000,
        realisasiAnggaran: 498000000,
        persentaseKeuangan: 95.77,
        persentaseFisik: 97.00,
        pptk: 'Bambang Irawan, S.Sos.',
        keterangan: 'Pemeliharaan 6 unit dump truck armada sampah dan penambahan kontainer arm roll',
        dokumenPdf: [
          {
            name: 'Laporan_Kinerja_Persampahan_TPA_Kasongan_2026.pdf',
            sizeBytes: 11800000, // 11.8 MB (> 10 MB)
            uploadedAt: '2026-10-18'
          }
        ]
      }
    ],
    realisasiAnggaranTahunan: generateRealisasiTahunan(17250000000, 97.4),
    petaTitikAir: [
      {
        id: 'pta-1',
        namaLokasi: 'Jembatan Kasongan - Sungai Katingan Hilir',
        koordinat: { lat: -1.9023, lng: 113.3820 },
        parameterUji: 'pH: 6.7, DO: 5.4 mg/L, BOD: 4.8 mg/L, COD: 18 mg/L, TSS: 32 mg/L',
        hasilIka: 62.45,
        statusMutu: 'Cemar Ringan',
        periodePantau: 'Triwulan III 2026'
      },
      {
        id: 'pta-2',
        namaLokasi: 'Muara Sungai Samba - Katingan Hulu',
        koordinat: { lat: -1.4128, lng: 113.1250 },
        parameterUji: 'pH: 7.1, DO: 6.8 mg/L, BOD: 2.1 mg/L, COD: 9.5 mg/L, TSS: 14 mg/L',
        hasilIka: 68.10,
        statusMutu: 'Memenuhi Baku Mutu',
        periodePantau: 'Triwulan III 2026'
      },
      {
        id: 'pta-3',
        namaLokasi: 'Danau Bulat - Kawasan Konservasi Wisata',
        koordinat: { lat: -1.9421, lng: 113.4012 },
        parameterUji: 'pH: 6.4, DO: 5.1 mg/L, BOD: 5.6 mg/L, COD: 22 mg/L, TSS: 28 mg/L',
        hasilIka: 59.80,
        statusMutu: 'Cemar Ringan',
        periodePantau: 'Triwulan III 2026'
      },
      {
        id: 'pta-4',
        namaLokasi: 'Intake PDAM Kasongan - Sungai Katingan',
        koordinat: { lat: -1.9110, lng: 113.3790 },
        parameterUji: 'pH: 6.8, DO: 5.8 mg/L, BOD: 3.9 mg/L, COD: 15 mg/L, TSS: 24 mg/L',
        hasilIka: 64.30,
        statusMutu: 'Memenuhi Baku Mutu',
        periodePantau: 'Triwulan III 2026'
      },
      {
        id: 'pta-5',
        namaLokasi: 'Dermaga Kereng Pangi - Hilir Pasar',
        koordinat: { lat: -1.8654, lng: 113.3512 },
        parameterUji: 'pH: 6.3, DO: 4.8 mg/L, BOD: 6.2 mg/L, COD: 26 mg/L, TSS: 45 mg/L',
        hasilIka: 57.30,
        statusMutu: 'Cemar Ringan',
        periodePantau: 'Triwulan III 2026'
      }
    ],
    petaHotspot: [
      {
        id: 'hot-1',
        namaLokasi: 'Rawa Gambut Kamipang Blok A',
        kecamatan: 'Kamipang',
        koordinat: { lat: -2.3120, lng: 113.3421 },
        tingkatKepercayaan: 'Sedang',
        tanggal: '2026-08-14',
        satelit: 'SNPP / VIIRS',
        statusVerifikasi: 'Diverifikasi Groundcheck'
      },
      {
        id: 'hot-2',
        namaLokasi: 'Perbatasan Mendawai - Muara Katingan',
        kecamatan: 'Mendawai',
        koordinat: { lat: -2.7845, lng: 113.3980 },
        tingkatKepercayaan: 'Rendah',
        tanggal: '2026-08-22',
        satelit: 'MODIS Aqua',
        statusVerifikasi: 'Terpantau'
      },
      {
        id: 'hot-3',
        namaLokasi: 'Lahan Terbuka Belakang Hampalit Km 9',
        kecamatan: 'Katingan Hilir',
        koordinat: { lat: -1.8840, lng: 113.3120 },
        tingkatKepercayaan: 'Tinggi',
        tanggal: '2026-09-02',
        satelit: 'NOAA-20',
        statusVerifikasi: 'Dipadamkan'
      },
      {
        id: 'hot-4',
        namaLokasi: 'Kawasan APL Desa Petak Bahandang',
        kecamatan: 'Tasik Payawan',
        koordinat: { lat: -2.0450, lng: 113.4510 },
        tingkatKepercayaan: 'Sedang',
        tanggal: '2026-09-18',
        satelit: 'SNPP / VIIRS',
        statusVerifikasi: 'Dipadamkan'
      },
      ...SIPONGI_KALIMANTAN_FALLBACK_HOTSPOTS
    ],
    petaPelayananSampah: [
      {
        id: 'smp-1',
        namaLokasi: 'TPS Pasar Tradisional Kasongan',
        jenis: 'Kontainer Sampah',
        koordinat: { lat: -1.9045, lng: 113.3860 },
        kapasitasM3: 8.0,
        frekuensiAngkut: '2 kali sehari (Pagi & Sore)',
        petugasArmada: 'Truk DLH Plat Merah KH-8012-AU'
      },
      {
        id: 'smp-2',
        namaLokasi: 'TPS 3R Mandiri Bersih Kereng Pangi',
        jenis: 'TPS 3R',
        koordinat: { lat: -1.8680, lng: 113.3520 },
        kapasitasM3: 15.0,
        frekuensiAngkut: 'Setiap hari pukul 08.00 WIB',
        petugasArmada: 'KSM Bersih Sejahtera & Pick-up Sampah'
      },
      {
        id: 'smp-3',
        namaLokasi: 'TPS Komplek Perkantoran Pemkab Katingan',
        jenis: 'Kontainer Sampah',
        koordinat: { lat: -1.8950, lng: 113.3910 },
        kapasitasM3: 6.0,
        frekuensiAngkut: '1 kali sehari (Pagi)',
        petugasArmada: 'Truk DLH KH-8015-AU'
      },
      {
        id: 'smp-4',
        namaLokasi: 'Kontainer Simpang Hampalit Km 2',
        jenis: 'Kontainer Sampah',
        koordinat: { lat: -1.8710, lng: 113.3440 },
        kapasitasM3: 10.0,
        frekuensiAngkut: '1 kali sehari (Malam)',
        petugasArmada: 'Arm Roll DLH KH-8020-AU'
      },
      {
        id: 'smp-5',
        namaLokasi: 'TPA Telangkah (Tempat Pemrosesan Akhir)',
        jenis: 'Bank Sampah',
        koordinat: { lat: -1.8450, lng: 113.2980 },
        kapasitasM3: 350.0,
        frekuensiAngkut: 'Pusat Pemrosesan Akhir (Sanitary Landfill)',
        petugasArmada: 'Regu UPT Pengelolaan Sampah TPA'
      }
    ],
    evaluasiCatatan: {
      kesimpulanUmum: 'Capaian kinerja Dinas Lingkungan Hidup Kabupaten Katingan Tahun 2026 secara umum menunjukkan tren positif dengan Indeks Kualitas Lingkungan Hidup (IKLH) terkategori BAIK. Penanganan persampahan dan pengawasan ketaatan izin lingkungan terus ditingkatkan melalui kolaborasi dengan pelaku usaha.',
      kendalaTantangan: '1. Luasnya bentang wilayah Kabupaten Katingan dan keterbatasan armada pengangkut sampah di kecamatan luar ibukota.\n2. Tingkat kepatuhan pelaporan triwulan limbah B3 oleh bengkel otomotif mandiri masih memerlukan pembinaan intensif.\n3. Ancaman kebakaran hutan dan lahan gambut saat musim kemarau di wilayah hilir (Kamipang, Mendawai, Tasik Payawan).',
      rekomendasiSolusi: '1. Mengajukan penambahan unit armada truk compactor dan kontainer sampah baru pada APBD-P.\n2. Mengintensifkan bimbingan teknis aplikasi Festronik KLHK kepada seluruh penanggung jawab usaha/kegiatan penghasil LB3.\n3. Memperkuat kemitraan dengan Masyarakat Peduli Api (MPA) dan perusahaan perkebunan untuk deteksi dini hotspot karhutla.',
      namaKepalaDinas: 'Drs. Yobie Sandra, M.Si.',
      nipKepalaDinas: '19740512 199403 1 004',
      pangkatGolongan: 'Pembina Utama Muda (IV/c)',
      tanggalLaporan: 'Kasongan, 21 Oktober 2026'
    }
  },
  2025: {
    tahun: 2025,
    catatanTahun: 'Laporan Kinerja Instansi Pemerintah (LKjIP) DLH Kabupaten Katingan Tahun 2025',
    bobotIklh: { bobotIka: 30, bobotIku: 30, bobotIktl: 30, bobotIkps: 10 },
    padRetribusi: {
      target: 525000000,
      realisasi: 504570000,
      persentase: 96.11,
      satuan: 'Rupiah'
    },
    realisasiPendapatanList: [
      {
        id: 'pad-2025-1',
        namaJenisPendapatan: 'Retribusi Pelayanan Persampahan / Kebersihan',
        anggaran: 330000000,
        realisasiKeuangan: 318570000,
        persentaseKeuangan: 96.54,
        keterangan: 'Retribusi layanan kebersihan wilayah perkotaan Kasongan & Kereng Pangi',
        realisasiBulanan: generatePendapatanBulanan(330000000, 318570000, 'Setoran retribusi kebersihan')
      },
      {
        id: 'pad-2025-2',
        namaJenisPendapatan: 'Retribusi Pengujian Laboratorium Kualitas Lingkungan',
        anggaran: 120000000,
        realisasiKeuangan: 114500000,
        persentaseKeuangan: 95.42,
        keterangan: 'Uji laboratorium kualitas air dan limbah usaha/kegiatan',
        realisasiBulanan: generatePendapatanBulanan(120000000, 114500000, 'Realisasi retribusi uji lab')
      },
      {
        id: 'pad-2025-3',
        namaJenisPendapatan: 'Retribusi Sewa Kontainer & Pengangkutan Sampah Khusus',
        anggaran: 75000000,
        realisasiKeuangan: 71500000,
        persentaseKeuangan: 95.33,
        keterangan: 'Layanan penyediaan kontainer sampah dan pengangkutan limbah non-B3',
        realisasiBulanan: generatePendapatanBulanan(75000000, 71500000, 'Penerimaan layanan kontainer khusus')
      }
    ],
    ikaList: [
      { id: 'ika-2025-1', nama: 'Sungai Katingan (Titik Pantau Jembatan Kasongan)', koordinat: '-1.9023, 113.3820', target: 62.50, realisasi: 71.51, persentase: 114.42, satuan: 'Indeks', keterangan: 'Memenuhi Baku Mutu - Pemantauan berkala' },
      { id: 'ika-2025-2', nama: 'Sungai Samba (Hulu Katingan Tengah)', koordinat: '-1.4128, 113.1250', target: 65.00, realisasi: 73.20, persentase: 112.62, satuan: 'Indeks', keterangan: 'Kategori Baik' },
      { id: 'ika-2025-3', nama: 'Danau Bulat (Kecamatan Katingan Hilir)', koordinat: '-1.9421, 113.4012', target: 60.00, realisasi: 69.80, persentase: 116.33, satuan: 'Indeks', keterangan: 'Kategori Baik' }
    ],
    ikuList: [
      { id: 'iku-2025-1', nama: 'Kawasan Perkantoran Pemkab Katingan', target: 83.20, realisasi: 79.74, persentase: 95.81, satuan: 'Indeks', keterangan: 'Baik - Bebas polusi kabut asap' },
      { id: 'iku-2025-2', nama: 'Kawasan Transportasi Jalan Tjilik Riwut Kasongan', target: 80.00, realisasi: 78.50, persentase: 98.13, satuan: 'Indeks', keterangan: 'Baik' },
      { id: 'iku-2025-3', nama: 'Kawasan Pemukiman Penduduk Kelurahan Kasongan Lama', target: 84.00, realisasi: 80.98, persentase: 96.40, satuan: 'Indeks', keterangan: 'Baik' }
    ],
    ispuHarianList: generateIspuHarian(2025),
    iktlList: [
      { id: 'iktl-2025-1', nama: 'Kawasan Hutan Lindung Pegunungan Schwaner', target: 88.00, realisasi: 89.68, persentase: 101.91, satuan: 'Indeks', keterangan: 'Sangat Baik - Tutupan lebat alami' },
      { id: 'iktl-2025-2', nama: 'Taman Nasional Bukit Baka Bukit Raya (TNBBBR)', target: 85.00, realisasi: 91.20, persentase: 107.29, satuan: 'Indeks', keterangan: 'Sangat Baik' }
    ],
    ikpsData: {
      pengurangan: generateSampahBulanan(110.0, 88.75),
      penanganan: generateSampahBulanan(420.0, 338.86, 1250.0)
    },
    lb3DaftarUsaha: [
      {
        id: 'lb3-2025-1',
        namaUsaha: 'RSUD Mas Amsyar Kasongan',
        jenisUsaha: 'Rumah Sakit Umum Daerah',
        nomorIzin: '503/014/PPLH-LB3/DLH-KTG/2023',
        jenisLimbah: 'Limbah Medis B3 Infeksius, Obat Kadaluarsa',
        kapasitasTps: '15.5 m3',
        alamatKecamatan: 'Katingan Hilir',
        statusIzin: 'Aktif'
      },
      {
        id: 'lb3-2025-2',
        namaUsaha: 'PT. Katingan Indah Utama (KIU)',
        jenisUsaha: 'Perkebunan & PKS',
        nomorIzin: '503/028/IL-LB3/DPMPTSP-KTG/2022',
        jenisLimbah: 'Oli Bekas, Baterai Aki, Filter',
        kapasitasTps: '45.0 m3',
        alamatKecamatan: 'Katingan Tengah',
        statusIzin: 'Aktif'
      }
    ],
    lb3LaporanTriwulan: [
      {
        id: 'rpt-2025-1',
        namaUsaha: 'RSUD Mas Amsyar Kasongan',
        triwulan1: 'Sudah',
        triwulan2: 'Sudah',
        triwulan3: 'Sudah',
        triwulan4: 'Sudah',
        totalVolumeTon: 16.80,
        nomorManifest: 'KLHK-FEST-2025-KTG-00140'
      },
      {
        id: 'rpt-2025-2',
        namaUsaha: 'PT. Katingan Indah Utama (KIU)',
        triwulan1: 'Sudah',
        triwulan2: 'Sudah',
        triwulan3: 'Sudah',
        triwulan4: 'Sudah',
        totalVolumeTon: 31.50,
        nomorManifest: 'KLHK-FEST-2025-KTG-00185'
      }
    ],
    lb3Pengawasan: [
      {
        indikatorNegatif: {
          jumlahMelanggar: 6,
          jumlahPemeriksaan: 25,
          persentaseKetidaktaatan: 24.00
        },
        indikatorPositif: {
          jumlahTaat: 19,
          jumlahPemeriksaan: 25,
          persentaseKetaatan: 76.00
        }
      }
    ],
    pengaduanList: [
      {
        id: 'aduan-2025-1',
        tanggalPengaduan: '2025-05-12',
        namaPengaduan: 'Keluhan Asap Pembakaran Jerami & Semak Belukar',
        pelapor: 'Warga Kelurahan Kasongan Lama',
        lokasi: 'Kecamatan Katingan Hilir',
        tanggalDitanggapi: '2025-05-13',
        tanggapanTindaklanjut: 'Sosialisasi perda larangan pembakaran dan pembagian bibit tanaman pengganti pembersih lahan.',
        status: 'Selesai'
      }
    ],
    tataLingkunganList: [
      {
        id: 'tlk-2025-1',
        namaPemrakarsa: 'RSUD Mas Amsyar Kasongan',
        alamat: 'Jl. Soekarno Hatta No. 1, Kelurahan Kasongan Lama',
        rencanaUsaha: 'Pengembangan Gedung Rawat Inap Terpadu dan IPAL Medis',
        lokasi: 'Kelurahan Kasongan Lama, Kec. Katingan Hilir',
        besaranLuasan: '4,8 Ha / 180 Tempat Tidur',
        bidangUsahaKegiatan: 'Kesehatan / Rumah Sakit Umum Daerah',
        jenisPerizinanLingkungan: 'UKL-UPL / PKPLH',
        skDokumenIzin: '660/108/PKPLH/DLH-KTG/2025',
        penerbit: 'Kepala DLH Kab. Katingan',
        statusAktif: 'Aktif'
      },
      {
        id: 'tlk-2025-2',
        namaPemrakarsa: 'PT. Rimba Makmur Utama (RMU)',
        alamat: 'Jl. Tjilik Riwut Km. 12, Kasongan',
        rencanaUsaha: 'Restorasi Ekosistem Hutan Gambut Katingan Mentaya',
        lokasi: 'Kecamatan Kamipang & Mendawai',
        besaranLuasan: '149.800 Ha',
        bidangUsahaKegiatan: 'Kehutanan / Restorasi Ekosistem',
        jenisPerizinanLingkungan: 'AMDAL / SKKL',
        skDokumenIzin: 'SK.538/MENLHK/SETJEN/PLA.4/7/2023',
        penerbit: 'Menteri LHK RI',
        statusAktif: 'Aktif'
      },
      {
        id: 'tlk-2025-3',
        namaPemrakarsa: 'Perumda Air Minum Tirta Katingan',
        alamat: 'Jl. Bhayangkara No. 05, Kasongan Baru',
        rencanaUsaha: 'Peningkatan Kapasitas IPA (Instalasi Pengolahan Air) Kota Kasongan',
        lokasi: 'Kelurahan Kasongan Baru, Kec. Katingan Hilir',
        besaranLuasan: '1,2 Ha / 50 Liter/Detik',
        bidangUsahaKegiatan: 'Pengadaan Air Bersih & Infrastruktur Daerah',
        jenisPerizinanLingkungan: 'UKL-UPL / PKPLH',
        skDokumenIzin: '660/077/PKPLH/DLH-KTG/2025',
        penerbit: 'DPMPTSP Kab. Katingan (OSS-RBA)',
        statusAktif: 'Aktif'
      },
      {
        id: 'tlk-2025-4',
        namaPemrakarsa: 'UD. Kayu Jaya Abadi',
        alamat: 'Jl. Bukit Raya Km. 3, Tumbang Samba',
        rencanaUsaha: 'Industri Pengolahan Kayu Gergajian Skala Kecil (Sawmill)',
        lokasi: 'Kecamatan Katingan Tengah',
        besaranLuasan: '4.500 m² / 1.800 m³/Tahun',
        bidangUsahaKegiatan: 'Industri Pengolahan Hasil Hutan',
        jenisPerizinanLingkungan: 'SPPL',
        skDokumenIzin: '660/031/SPPL/DLH-KTG/2020',
        penerbit: 'Kepala DLH Kab. Katingan',
        statusAktif: 'Tidak Aktif'
      }
    ],
    dokumenPemkabList: [
      {
        id: 'dpk-2025-1',
        namaPemrakarsa: 'Dinas Pekerjaan Umum dan Penataan Ruang Kab. Katingan',
        alamat: 'Jl. Garuda Komplek Perkantoran Kereng Humbang, Kasongan',
        rencanaUsaha: 'Pembangunan Drainase Perkotaan & Turap Penahan Banjir Kasongan',
        lokasi: 'Kelurahan Kasongan Baru & Kasongan Lama, Kec. Katingan Hilir',
        besaranLuasan: '8,4 Km Saluran Primer',
        bidangUsahaKegiatan: 'Pekerjaan Umum',
        jenisPerizinanLingkungan: 'UKL-UPL',
        skDokumenIzin: '660/092/PKPLH/PEMKAB-KTG/2025',
        penerbit: 'Pemerintah Kabupaten Katingan',
        statusAktif: 'Aktif'
      },
      {
        id: 'dpk-2025-2',
        namaPemrakarsa: 'Dinas Ketahanan Pangan dan Pertanian Kab. Katingan',
        alamat: 'Jl. Tjilik Riwut Km. 6, Kasongan Baru',
        rencanaUsaha: 'Pengembangan Sentra Padi Rawa & Rehabilitasi Saluran Irigasi Mendawai',
        lokasi: 'Kecamatan Mendawai & Katingan Kuala',
        besaranLuasan: '1.250 Ha',
        bidangUsahaKegiatan: 'Pertanian',
        jenisPerizinanLingkungan: 'UKL-UPL',
        skDokumenIzin: '188.45/148/BUP-KTG/2025',
        penerbit: 'Bupati Katingan',
        statusAktif: 'Aktif'
      },
      {
        id: 'dpk-2025-3',
        namaPemrakarsa: 'RSUD Mas Amsyar Kasongan',
        alamat: 'Jl. Soekarno Hatta No. 1, Kelurahan Kasongan Lama',
        rencanaUsaha: 'Operasional Instalasi Pengolahan Air Limbah (IPAL) Medis Terpadu',
        lokasi: 'Kelurahan Kasongan Lama, Kec. Katingan Hilir',
        besaranLuasan: '120 m³/Hari',
        bidangUsahaKegiatan: 'Kesehatan',
        jenisPerizinanLingkungan: 'SLO',
        skDokumenIzin: '660/041/SLO/DLH-KTG/2025',
        penerbit: 'Kepala DLH Kab. Katingan',
        statusAktif: 'Aktif'
      }
    ],
    programKegiatanList: [
      {
        id: 'prog-2025-1',
        namaProgram: 'Pengendalian Pencemaran Lingkungan',
        namaKegiatan: 'Pengujian Mutu Kualitas Air dan Udara Kabupaten Katingan',
        subKegiatan: 'Pemantauan Kualitas Air dan Pengawasan Titik Penaatan Izin Lingkungan',
        paguAnggaran: 260000000,
        realisasiAnggaran: 251000000,
        persentaseKeuangan: 96.54,
        persentaseFisik: 100.00,
        pptk: 'Agus Sunardi, S.T.',
        keterangan: 'Tercapai 100% target fisik',
        dokumenPdf: [
          {
            name: 'Laporan_Tahunan_PPLH_Katingan_2025.pdf',
            sizeBytes: 12500000,
            uploadedAt: '2025-12-10'
          }
        ]
      }
    ],
    realisasiAnggaranTahunan: generateRealisasiTahunan(16500000000, 96.8),
    petaTitikAir: [
      {
        id: 'pta-2025-1',
        namaLokasi: 'Jembatan Kasongan - Sungai Katingan Hilir',
        koordinat: { lat: -1.9023, lng: 113.3820 },
        parameterUji: 'pH: 6.6, DO: 5.2 mg/L, BOD: 5.0 mg/L',
        hasilIka: 60.10,
        statusMutu: 'Cemar Ringan',
        periodePantau: 'Semester II 2025'
      },
      {
        id: 'pta-2025-2',
        namaLokasi: 'Muara Sungai Samba - Katingan Tengah',
        koordinat: { lat: -1.6520, lng: 113.1520 },
        parameterUji: 'pH: 7.0, DO: 6.5 mg/L, BOD: 2.3 mg/L',
        hasilIka: 67.50,
        statusMutu: 'Memenuhi Baku Mutu',
        periodePantau: 'Semester II 2025'
      },
      {
        id: 'pta-2025-3',
        namaLokasi: 'Danau Bulat - Kawasan Wisata Kasongan',
        koordinat: { lat: -1.9421, lng: 113.4012 },
        parameterUji: 'pH: 6.3, DO: 5.0 mg/L, BOD: 5.8 mg/L',
        hasilIka: 58.90,
        statusMutu: 'Cemar Ringan',
        periodePantau: 'Semester II 2025'
      },
      {
        id: 'pta-2025-4',
        namaLokasi: 'Muara Pagatan - Katingan Kuala',
        koordinat: { lat: -3.1500, lng: 113.3100 },
        parameterUji: 'Salinitas, pH: 7.1, DO: 5.4 mg/L',
        hasilIka: 59.80,
        statusMutu: 'Cemar Ringan',
        periodePantau: 'Semester II 2025'
      }
    ],
    petaHotspot: [
      {
        id: 'hot-2025-1',
        namaLokasi: 'Posko Pantau Karhutla Rawa Baun Bango',
        kecamatan: 'Kamipang',
        koordinat: { lat: -2.1500, lng: 113.4000 },
        tingkatKepercayaan: 'Sedang',
        tanggal: '2025-09-04',
        satelit: 'SNPP / VIIRS',
        statusVerifikasi: 'Dipadamkan'
      },
      {
        id: 'hot-2025-2',
        namaLokasi: 'Moratorium Gambut Mendawai',
        kecamatan: 'Mendawai',
        koordinat: { lat: -2.8500, lng: 113.3000 },
        tingkatKepercayaan: 'Sedang',
        tanggal: '2025-09-12',
        satelit: 'MODIS Aqua',
        statusVerifikasi: 'Dipadamkan'
      },
      {
        id: 'hot-2025-3',
        namaLokasi: 'Kawasan Hampalit Km 9',
        kecamatan: 'Katingan Hilir',
        koordinat: { lat: -1.8840, lng: 113.3120 },
        tingkatKepercayaan: 'Tinggi',
        tanggal: '2025-09-20',
        satelit: 'NOAA-20',
        statusVerifikasi: 'Dipadamkan'
      }
    ],
    petaPelayananSampah: [
      {
        id: 'smp-2025-1',
        namaLokasi: 'TPS Pasar Tradisional Kasongan',
        jenis: 'Kontainer Sampah',
        koordinat: { lat: -1.9045, lng: 113.3860 },
        kapasitasM3: 8.0,
        frekuensiAngkut: 'Setiap hari',
        petugasArmada: 'Truk DLH KH-8012-AU'
      },
      {
        id: 'smp-2025-2',
        namaLokasi: 'TPS 3R Mandiri Bersih Kereng Pangi',
        jenis: 'TPS 3R',
        koordinat: { lat: -1.8680, lng: 113.3520 },
        kapasitasM3: 15.0,
        frekuensiAngkut: 'Setiap hari',
        petugasArmada: 'KSM Bersih Sejahtera'
      },
      {
        id: 'smp-2025-3',
        namaLokasi: 'TPA Telangkah Sanitary Landfill',
        jenis: 'Bank Sampah',
        koordinat: { lat: -1.9650, lng: 113.3450 },
        kapasitasM3: 350.0,
        frekuensiAngkut: 'Pusat Pemrosesan Akhir',
        petugasArmada: 'Regu UPT Pengelolaan Sampah TPA'
      },
      {
        id: 'smp-2025-4',
        namaLokasi: 'Transfer Depo Sampah Tumbang Samba',
        jenis: 'Kontainer Sampah',
        koordinat: { lat: -1.6380, lng: 113.1650 },
        kapasitasM3: 16.0,
        frekuensiAngkut: 'Setiap hari',
        petugasArmada: 'Armada DLH Katingan Tengah'
      }
    ],
    evaluasiCatatan: {
      kesimpulanUmum: 'Kinerja DLH Katingan Tahun 2025 berhasil mencapai target sasaran strategis daerah dengan skor IKLH 71.85 (Kategori BAIK).',
      kendalaTantangan: 'Kondisi geografis kepulauan sungai dan fluktuasi pasang surut air sungai mempengaruhi logistik armada pengawasan.',
      rekomendasiSolusi: 'Pengadaan speedboat patroli lingkungan untuk wilayah hulu dan penambahan depot kontainer sampah.',
      namaKepalaDinas: 'Drs. Yobie Sandra, M.Si.',
      nipKepalaDinas: '19740512 199403 1 004',
      pangkatGolongan: 'Pembina Utama Muda (IV/c)',
      tanggalLaporan: 'Kasongan, 31 Desember 2025'
    }
  },
  2024: {
    tahun: 2024,
    catatanTahun: 'Laporan Kinerja Instansi Pemerintah (LKjIP) DLH Kabupaten Katingan Tahun 2024',
    bobotIklh: { bobotIka: 30, bobotIku: 30, bobotIktl: 30, bobotIkps: 10 },
    padRetribusi: {
      target: 480000000,
      realisasi: 462000000,
      persentase: 96.25,
      satuan: 'Rupiah'
    },
    realisasiPendapatanList: [
      {
        id: 'pad-2024-1',
        namaJenisPendapatan: 'Retribusi Pelayanan Persampahan / Kebersihan',
        anggaran: 300000000,
        realisasiKeuangan: 290000000,
        persentaseKeuangan: 96.67,
        keterangan: 'Retribusi pelayanan kebersihan dan persampahan Kabupaten Katingan',
        realisasiBulanan: generatePendapatanBulanan(300000000, 290000000, 'Setoran retribusi kebersihan')
      },
      {
        id: 'pad-2024-2',
        namaJenisPendapatan: 'Retribusi Pengujian Laboratorium Kualitas Lingkungan',
        anggaran: 115000000,
        realisasiKeuangan: 109500000,
        persentaseKeuangan: 95.22,
        keterangan: 'Jasa pengujian sampel baku mutu air dan udara',
        realisasiBulanan: generatePendapatanBulanan(115000000, 109500000, 'Realisasi retribusi uji lab')
      },
      {
        id: 'pad-2024-3',
        namaJenisPendapatan: 'Retribusi Sewa Kontainer & Pengangkutan Sampah Khusus',
        anggaran: 65000000,
        realisasiKeuangan: 62500000,
        persentaseKeuangan: 96.15,
        keterangan: 'Pelayanan pengangkutan sampah khusus kawasan niaga',
        realisasiBulanan: generatePendapatanBulanan(65000000, 62500000, 'Penerimaan layanan kontainer khusus')
      }
    ],
    ikaList: [
      { id: 'ika-2024-1', nama: 'Sungai Katingan (Titik Pantau Jembatan Kasongan)', koordinat: '-1.9023, 113.3820', target: 57.00, realisasi: 58.90, persentase: 103.33, satuan: 'Indeks', keterangan: 'Cemar Ringan' },
      { id: 'ika-2024-2', nama: 'Sungai Samba (Hulu Katingan Tengah)', koordinat: '-1.4128, 113.1250', target: 62.00, realisasi: 64.80, persentase: 104.52, satuan: 'Indeks', keterangan: 'Baik' }
    ],
    ikuList: [
      { id: 'iku-2024-1', nama: 'Kawasan Perkantoran Pemkab Katingan', target: 85.00, realisasi: 88.20, persentase: 103.76, satuan: 'Indeks', keterangan: 'Sangat Baik' },
      { id: 'iku-2024-2', nama: 'Kawasan Transportasi Jalan Tjilik Riwut Kasongan', target: 79.00, realisasi: 81.30, persentase: 102.91, satuan: 'Indeks', keterangan: 'Baik' }
    ],
    ispuHarianList: generateIspuHarian(2024),
    iktlList: [
      { id: 'iktl-2024-1', nama: 'Kawasan Hutan Lindung Pegunungan Schwaner', target: 75.00, realisasi: 78.90, persentase: 105.20, satuan: 'Indeks', keterangan: 'Baik' },
      { id: 'iktl-2024-2', nama: 'Taman Nasional Bukit Baka Bukit Raya (TNBBBR)', target: 80.00, realisasi: 82.40, persentase: 103.00, satuan: 'Indeks', keterangan: 'Sangat Baik' }
    ],
    ikpsData: {
      pengurangan: generateSampahBulanan(100.0, 78.0),
      penanganan: generateSampahBulanan(400.0, 350.0, 1080.0)
    },
    lb3DaftarUsaha: [
      {
        id: 'lb3-2024-1',
        namaUsaha: 'RSUD Mas Amsyar Kasongan',
        jenisUsaha: 'Rumah Sakit Umum Daerah',
        nomorIzin: '503/014/PPLH-LB3/DLH-KTG/2023',
        jenisLimbah: 'Limbah Medis B3 Infeksius',
        kapasitasTps: '15.5 m3',
        alamatKecamatan: 'Katingan Hilir',
        statusIzin: 'Aktif'
      }
    ],
    lb3LaporanTriwulan: [
      {
        id: 'rpt-2024-1',
        namaUsaha: 'RSUD Mas Amsyar Kasongan',
        triwulan1: 'Sudah',
        triwulan2: 'Sudah',
        triwulan3: 'Sudah',
        triwulan4: 'Sudah',
        totalVolumeTon: 15.20,
        nomorManifest: 'KLHK-FEST-2024-KTG-00098'
      }
    ],
    lb3Pengawasan: [
      {
        indikatorNegatif: {
          jumlahMelanggar: 7,
          jumlahPemeriksaan: 22,
          persentaseKetidaktaatan: 31.82
        },
        indikatorPositif: {
          jumlahTaat: 15,
          jumlahPemeriksaan: 22,
          persentaseKetaatan: 68.18
        }
      }
    ],
    pengaduanList: [
      {
        id: 'aduan-2024-1',
        tanggalPengaduan: '2024-07-19',
        namaPengaduan: 'Pencemaran Limbah Cair Rumah Tangga Parit Pasar',
        pelapor: 'Warga Pasar Kasongan',
        lokasi: 'Kecamatan Katingan Hilir',
        tanggalDitanggapi: '2024-07-21',
        tanggapanTindaklanjut: 'Normalisasi saluran parit dan penyuluhan sanitasi ramah lingkungan.',
        status: 'Selesai'
      }
    ],
    tataLingkunganList: [
      {
        id: 'tlk-2024-1',
        namaPemrakarsa: 'PT. Katingan Indah Utama (KIU)',
        alamat: 'Desa Tumbang Samba, Kec. Katingan Tengah',
        rencanaUsaha: 'Perkebunan Kelapa Sawit dan Pabrik Pengolahan CPO',
        lokasi: 'Kecamatan Katingan Tengah & Sanaman Mantikei',
        besaranLuasan: '11.450 Ha / 60 Ton TBS/Jam',
        bidangUsahaKegiatan: 'Perkebunan & Industri Kelapa Sawit',
        jenisPerizinanLingkungan: 'AMDAL / SKKL',
        skDokumenIzin: '188.45/214/BUP-KTG/VI/2024',
        penerbit: 'Bupati Katingan',
        statusAktif: 'Aktif'
      },
      {
        id: 'tlk-2024-2',
        namaPemrakarsa: 'Klinik Pratama Medika Kasongan',
        alamat: 'Jl. Soekarno Hatta No. 45, Kasongan Hilir',
        rencanaUsaha: 'Operasional Klinik Rawat Jalan & Laboratorium Sederhana',
        lokasi: 'Kelurahan Kasongan Lama, Kec. Katingan Hilir',
        besaranLuasan: '850 m²',
        bidangUsahaKegiatan: 'Pelayanan Kesehatan Swasta',
        jenisPerizinanLingkungan: 'SPPL',
        skDokumenIzin: '660/053/SPPL/OSS-KTG/2024',
        penerbit: 'DPMPTSP Kab. Katingan (OSS-RBA)',
        statusAktif: 'Aktif'
      }
    ],
    dokumenPemkabList: [
      {
        id: 'dpk-2024-1',
        namaPemrakarsa: 'Dinas Lingkungan Hidup Kab. Katingan',
        alamat: 'Jl. Tjilik Riwut Km. 2,5, Kasongan Baru',
        rencanaUsaha: 'Optimalisasi Tempat Pemrosesan Akhir (TPA) Sampah Kasongan Sistem Controlled Landfill',
        lokasi: 'Desa Hampalit, Kec. Katingan Hilir',
        besaranLuasan: '10,5 Ha',
        bidangUsahaKegiatan: 'Pekerjaan Umum',
        jenisPerizinanLingkungan: 'Amdal',
        skDokumenIzin: '188.45/112/BUP-KTG/2024',
        penerbit: 'Pemerintah Kabupaten Katingan',
        statusAktif: 'Aktif'
      },
      {
        id: 'dpk-2024-2',
        namaPemrakarsa: 'Pasar Induk Kereng Pangi (Disperindagkop Kab. Katingan)',
        alamat: 'Jl. Tjilik Riwut Km. 15, Kereng Pangi',
        rencanaUsaha: 'Revitalisasi Pasar Rakyat & Pengelolaan Sampah Organik Pasar',
        lokasi: 'Desa Hampalit, Kec. Katingan Hilir',
        besaranLuasan: '2,3 Ha',
        bidangUsahaKegiatan: 'Jasa Lainnya',
        jenisPerizinanLingkungan: 'UKL-UPL',
        skDokumenIzin: '660/059/PKPLH/DPMPTSP-KTG/2024',
        penerbit: 'DPMPTSP Kab. Katingan (OSS-RBA)',
        statusAktif: 'Aktif'
      }
    ],
    programKegiatanList: [
      {
        id: 'prog-2024-1',
        namaProgram: 'Pengendalian Pencemaran Lingkungan Hidup',
        namaKegiatan: 'Pemantauan Kualitas Lingkungan dan Laboratorium',
        subKegiatan: 'Pelaksanaan Uji Laboratorium Kualitas Air Sungai dan Pengawasan Baku Mutu',
        paguAnggaran: 240000000,
        realisasiAnggaran: 232000000,
        persentaseKeuangan: 96.67,
        persentaseFisik: 100.00,
        pptk: 'Agus Sunardi, S.T.',
        keterangan: 'Terlaksana sesuai target DPA',
        dokumenPdf: [
          {
            name: 'Laporan_Tahunan_DLH_2024.pdf',
            sizeBytes: 11200000,
            uploadedAt: '2024-12-15'
          }
        ]
      }
    ],
    realisasiAnggaranTahunan: generateRealisasiTahunan(15800000000, 96.1),
    petaTitikAir: [
      {
        id: 'pta-2024-1',
        namaLokasi: 'Jembatan Kasongan - Sungai Katingan Hilir',
        koordinat: { lat: -1.9023, lng: 113.3820 },
        parameterUji: 'pH: 6.5, DO: 5.0 mg/L',
        hasilIka: 58.90,
        statusMutu: 'Cemar Ringan',
        periodePantau: 'Semester II 2024'
      }
    ],
    petaHotspot: [],
    petaPelayananSampah: [
      {
        id: 'smp-2024-1',
        namaLokasi: 'TPS Pasar Kasongan',
        jenis: 'Kontainer Sampah',
        koordinat: { lat: -1.9045, lng: 113.3860 },
        kapasitasM3: 8.0,
        frekuensiAngkut: '1 kali sehari',
        petugasArmada: 'Truk DLH KH-8012-AU'
      }
    ],
    evaluasiCatatan: {
      kesimpulanUmum: 'Realisasi sasaran IKLH Tahun 2024 mencapai 70.42 (Kategori BAIK), melebihi target RPJMD Kabupaten Katingan.',
      kendalaTantangan: 'Kebutuhan revitalisasi laboratorium lingkungan dan penguatan armada sampah.',
      rekomendasiSolusi: 'Peningkatan alokasi DPA untuk operasional TPS 3R dan pelatihan audit lingkungan.',
      namaKepalaDinas: 'Drs. Yobie Sandra, M.Si.',
      nipKepalaDinas: '19740512 199403 1 004',
      pangkatGolongan: 'Pembina Utama Muda (IV/c)',
      tanggalLaporan: 'Kasongan, 31 Desember 2024'
    }
  }
};
