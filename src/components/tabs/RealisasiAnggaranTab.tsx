import React, { useMemo, useState } from 'react';
import { ProgramKegiatan, RealisasiAnggaranTahunan } from '../../types/dlh';
import { formatRupiah, formatAngka, MONTH_NAMES } from '../../utils/calculations';
import {
  TrendingUp,
  DollarSign,
  Calendar,
  Download,
  Printer,
  BarChart2,
  Layers,
  ArrowRight,
  Info
} from 'lucide-react';

interface RealisasiAnggaranTabProps {
  data?: RealisasiAnggaranTahunan;
  programKegiatanList?: ProgramKegiatan[];
  year: number;
  onUpdateData?: (data: RealisasiAnggaranTahunan) => void;
  isAdmin?: boolean;
  onOpenLogin?: () => void;
  onNavigateToProgram?: () => void;
}

export const RealisasiAnggaranTab: React.FC<RealisasiAnggaranTabProps> = ({
  data,
  programKegiatanList = [],
  year,
  onUpdateData,
  isAdmin = false,
  onOpenLogin,
  onNavigateToProgram
}) => {
  const [activeView, setActiveView] = useState<'tabel' | 'grafik'>('tabel');

  // Rekap otomatis per bulan dari seluruh Program & Kegiatan (Total Target & Total Realisasi) + Kendala per bulan
  const monthlyRecap = useMemo(() => {
    const existingMonths = data?.dataBulanan || [];
    return MONTH_NAMES.map((bulan, idx) => {
      let totalTarget = 0;
      let totalRealisasi = 0;

      programKegiatanList.forEach((prog) => {
        const row = (prog.realisasiBulanan || []).find(
          (b) => b.bulan && b.bulan.toLowerCase() === bulan.toLowerCase()
        );
        if (row) {
          const sumTargetJenis =
            (Number(row.targetBelanjaOperasi) || 0) +
            (Number(row.targetBelanjaModal) || 0);
          const sumRealJenis =
            (Number(row.belanjaOperasi) || 0) +
            (Number(row.belanjaModal) || 0);
          totalTarget += sumTargetJenis > 0 ? sumTargetJenis : Number(row.targetKeuangan) || 0;
          totalRealisasi += sumRealJenis > 0 ? sumRealJenis : Number(row.realisasiKeuangan) || 0;
        }
      });

      const persentaseKeuangan =
        totalTarget > 0 ? Number(((totalRealisasi / totalTarget) * 100).toFixed(2)) : 0;

      const existingRow =
        existingMonths.find((m) => m.bulan && m.bulan.toLowerCase() === bulan.toLowerCase()) ||
        existingMonths[idx];

      return {
        bulan,
        targetKeuangan: totalTarget,
        realisasiKeuangan: totalRealisasi,
        persentaseKeuangan,
        kendala: existingRow?.kendala || ''
      };
    });
  }, [programKegiatanList, data?.dataBulanan]);

  const totalPaguProgram = useMemo(
    () =>
      programKegiatanList.reduce((acc, p) => {
        const sumMonthlyTarget = (p.realisasiBulanan || []).reduce((s, b) => {
          const sumJenis =
            (Number(b.targetBelanjaOperasi) || 0) +
            (Number(b.targetBelanjaModal) || 0);
          return s + (sumJenis > 0 ? sumJenis : Number(b.targetKeuangan) || 0);
        }, 0);
        return acc + (sumMonthlyTarget > 0 ? sumMonthlyTarget : Number(p.paguAnggaran) || 0);
      }, 0),
    [programKegiatanList]
  );

  const programsWithMonthlyCount = useMemo(
    () =>
      programKegiatanList.filter((p) =>
        (p.realisasiBulanan || []).some(
          (b) => (Number(b.targetKeuangan) || 0) > 0 || (Number(b.realisasiKeuangan) || 0) > 0
        )
      ).length,
    [programKegiatanList]
  );

  const totalTargetKeuangan = useMemo(
    () => monthlyRecap.reduce((acc, m) => acc + m.targetKeuangan, 0),
    [monthlyRecap]
  );

  const totalRealisasiKeuangan = useMemo(
    () => monthlyRecap.reduce((acc, m) => acc + m.realisasiKeuangan, 0),
    [monthlyRecap]
  );

  const capaianKeuanganTotal =
    totalTargetKeuangan > 0
      ? Number(((totalRealisasiKeuangan / totalTargetKeuangan) * 100).toFixed(2))
      : 0;

  const persentaseSerapanPagu =
    totalPaguProgram > 0
      ? Number(((totalRealisasiKeuangan / totalPaguProgram) * 100).toFixed(2))
      : 0;

  const sisaAnggaran = Math.max(0, totalPaguProgram - totalRealisasiKeuangan);

  const maxChartScale = useMemo(() => {
    const maxVal = monthlyRecap.reduce(
      (max, m) => Math.max(max, m.targetKeuangan, m.realisasiKeuangan),
      0
    );
    return maxVal > 0 ? maxVal : 1;
  }, [monthlyRecap]);

  const kendalaFilledCount = useMemo(
    () => monthlyRecap.filter((m) => m.kendala.trim().length > 0).length,
    [monthlyRecap]
  );

  const handleKendalaChange = (bulan: string, value: string) => {
    if (!onUpdateData) return;
    const existingMonths = data?.dataBulanan || [];
    const nextDataBulanan = monthlyRecap.map((m, idx) => {
      const existingRow =
        existingMonths.find((r) => r.bulan && r.bulan.toLowerCase() === m.bulan.toLowerCase()) ||
        existingMonths[idx];
      return {
        bulan: m.bulan,
        targetKeuangan: m.targetKeuangan,
        realisasiKeuangan: m.realisasiKeuangan,
        persentaseKeuangan: m.persentaseKeuangan,
        targetFisik: existingRow?.targetFisik ?? 0,
        realisasiFisik: existingRow?.realisasiFisik ?? 0,
        persentaseFisik: existingRow?.persentaseFisik ?? 0,
        keterangan: existingRow?.keterangan || '',
        kendala: m.bulan.toLowerCase() === bulan.toLowerCase() ? value : existingRow?.kendala || ''
      };
    });

    onUpdateData({
      paguDpaTotal: totalPaguProgram,
      targetTotalKeuangan: totalTargetKeuangan,
      realisasiTotalKeuangan: totalRealisasiKeuangan,
      capaianKeuanganTotal,
      targetTotalFisik: data?.targetTotalFisik ?? 100,
      realisasiTotalFisik: data?.realisasiTotalFisik ?? 0,
      capaianFisikTotal: data?.capaianFisikTotal ?? 0,
      catatanDeviasi: data?.catatanDeviasi || '',
      dataBulanan: nextDataBulanan
    });
  };

  const handleExportCSV = () => {
    const headers = [
      'No',
      'Bulan',
      'Total Target (Rp)',
      'Total Realisasi (Rp)',
      'Capaian (%)',
      'Kendala yang Dihadapi'
    ];

    const rows = monthlyRecap.map((m, idx) => [
      idx + 1,
      m.bulan,
      m.targetKeuangan,
      m.realisasiKeuangan,
      m.persentaseKeuangan,
      `"${(m.kendala || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = [
      `REKAP REALISASI ANGGARAN PERBULAN DLH KABUPATEN KATINGAN TAHUN ${year}`,
      `Total Pagu Program & Kegiatan: Rp ${totalPaguProgram}`,
      '',
      headers.join(','),
      ...rows.map((r) => r.join(',')),
      '',
      `TOTAL REKAP TAHUN ${year},,${totalTargetKeuangan},${totalRealisasiKeuangan},${capaianKeuanganTotal}%,${kendalaFilledCount} bulan tercatat kendala`
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Rekap_Realisasi_Anggaran_DLH_Katingan_${year}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Title & Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-emerald-100 text-emerald-800 rounded-lg">
              <TrendingUp className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Realisasi Anggaran Pertahun DLH Kabupaten Katingan Tahun {year}
            </h2>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Rekapitulasi otomatis per bulan untuk Total Target dan Total Realisasi Keuangan dari menu Program &amp; Kegiatan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Toggle */}
          <div className="bg-slate-100 p-1 rounded-lg border border-slate-200 flex items-center gap-1 text-xs font-semibold">
            <button
              onClick={() => setActiveView('tabel')}
              className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 ${
                activeView === 'tabel'
                  ? 'bg-white text-emerald-800 shadow-xs border border-slate-200 font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-emerald-600" />
              <span>Tabel Rekap Bulanan</span>
            </button>
            <button
              onClick={() => setActiveView('grafik')}
              className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 ${
                activeView === 'grafik'
                  ? 'bg-white text-sky-800 shadow-xs border border-slate-200 font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5 text-sky-600" />
              <span>Grafik Realisasi</span>
            </button>
          </div>

          <button
            onClick={handleExportCSV}
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
            title="Ekspor data rekap ke file CSV / Excel"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ekspor CSV</span>
          </button>

          <button
            onClick={() => window.print()}
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
            title="Cetak format resmi dinas"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Cetak</span>
          </button>
        </div>
      </div>

      {/* Info Banner: Auto Recap Source */}
      <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5 text-xs text-emerald-900">
          <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5 sm:mt-0" />
          <div>
            <span className="font-bold">Rekap Otomatis dari Input Bulanan Program &amp; Kegiatan:</span>{' '}
            <span>
              Menjumlahkan Target Keuangan dan Realisasi Keuangan per bulan dari{' '}
              <strong>{programKegiatanList.length}</strong> kegiatan ({programsWithMonthlyCount} kegiatan memiliki rincian bulanan).
            </span>
          </div>
        </div>
        {onNavigateToProgram && (
          <button
            type="button"
            onClick={onNavigateToProgram}
            className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-white hover:bg-emerald-100 border border-emerald-300 rounded-lg transition-colors flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
          >
            <span>Buka Program &amp; Kegiatan</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* 2. Top Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Pagu Program & Kegiatan */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1.5">
            <span className="font-semibold">Total Pagu Program &amp; Kegiatan</span>
            <DollarSign className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 tracking-tight">
            {formatRupiah(totalPaguProgram)}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-slate-500">Serapan terhadap Pagu:</span>
            <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              {formatAngka(persentaseSerapanPagu)}%
            </span>
          </div>
        </div>

        {/* Card 2: Total Target Keuangan Bulanan */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1.5">
            <span className="font-semibold">Total Target Keuangan</span>
            <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-bold">Jan–Des</span>
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 tracking-tight">
            {formatRupiah(totalTargetKeuangan)}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-slate-500">Kegiatan terinci bulanan:</span>
            <span className="font-mono font-semibold text-slate-700">
              {programsWithMonthlyCount} / {programKegiatanList.length}
            </span>
          </div>
        </div>

        {/* Card 3: Total Realisasi Keuangan Bulanan */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1.5">
            <span className="font-semibold">Total Realisasi Keuangan</span>
            <span className="text-[10px] bg-sky-50 text-sky-700 px-1.5 py-0.5 rounded font-bold">Auto Rekap</span>
          </div>
          <div className="text-xl font-bold font-mono text-sky-900 tracking-tight">
            {formatRupiah(totalRealisasiKeuangan)}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-slate-500">Capaian vs Target:</span>
            <span className="font-mono font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
              {formatAngka(capaianKeuanganTotal)}%
            </span>
          </div>
        </div>

        {/* Card 4: Sisa Pagu Anggaran */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1.5">
            <span className="font-semibold">Sisa Pagu Belum Terserap</span>
            <span className="text-[10px] bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded font-bold">Sisa Pagu</span>
          </div>
          <div className="text-xl font-bold font-mono text-amber-900 tracking-tight">
            {formatRupiah(sisaAnggaran)}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-slate-500">Selisih Target vs Realisasi:</span>
            <span className="font-mono font-semibold text-slate-700">
              {formatRupiah(Math.max(0, totalTargetKeuangan - totalRealisasiKeuangan))}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Main Content: Tabel Rekap 12 Bulan OR Visual Chart */}
      {activeView === 'tabel' ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50/60 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Rekapitulasi Total Target &amp; Realisasi Keuangan Perbulan (Januari – Desember {year})
              </h3>
              <p className="text-xs text-slate-500">
                Nilai setiap bulan otomatis menjumlahkan seluruh rincian bulanan dari form Edit Data Program &amp; Kegiatan.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 text-slate-700 font-semibold bg-slate-100 px-2 py-1 rounded border border-slate-200">
                <span className="w-2 h-2 rounded-full bg-slate-500"></span>
                Total Target
              </span>
              <span className="inline-flex items-center gap-1 text-sky-700 font-semibold bg-sky-50 px-2 py-1 rounded border border-sky-200">
                <span className="w-2 h-2 rounded-full bg-sky-600"></span>
                Total Realisasi
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-semibold">
                  <th className="py-3 px-4 w-14 text-center border-r border-slate-200">No</th>
                  <th className="py-3 px-4 border-r border-slate-200">Bulan</th>
                  <th className="py-3 px-4 text-right bg-slate-100/70 border-r border-slate-200">
                    Total Target (Rp)
                  </th>
                  <th className="py-3 px-4 text-right bg-sky-50/70 text-sky-900 border-r border-slate-200">
                    Total Realisasi (Rp)
                  </th>
                  <th className="py-3 px-4 text-center bg-sky-50/70 text-sky-900 border-r border-slate-200 w-32">
                    Capaian (%)
                  </th>
                  <th className="py-3 px-4 text-left bg-amber-50/70 text-amber-950 min-w-[260px]">
                    <div className="flex items-center justify-between gap-2">
                      <span>Kendala yang Dihadapi</span>
                      {!isAdmin && onOpenLogin && (
                        <button
                          type="button"
                          onClick={onOpenLogin}
                          className="text-[10px] font-semibold text-amber-800 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-2 py-0.5 rounded transition-colors"
                        >
                          Login Admin untuk Isi
                        </button>
                      )}
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {monthlyRecap.map((m, idx) => {
                  const hasValue = m.targetKeuangan > 0 || m.realisasiKeuangan > 0;
                  const isGood = m.persentaseKeuangan >= 90;

                  return (
                    <tr key={m.bulan} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 text-center font-mono text-slate-400 border-r border-slate-100">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 border-r border-slate-100 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{m.bulan}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-700 border-r border-slate-100 whitespace-nowrap">
                        {formatRupiah(m.targetKeuangan)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-sky-950 border-r border-slate-100 whitespace-nowrap">
                        {formatRupiah(m.realisasiKeuangan)}
                      </td>
                      <td className="py-3 px-4 text-center border-r border-slate-100">
                        {hasValue ? (
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded text-[11px] font-mono font-bold ${
                              isGood
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-sky-100 text-sky-800 border border-sky-200'
                            }`}
                          >
                            {formatAngka(m.persentaseKeuangan)}%
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono">-</span>
                        )}
                      </td>
                      <td className="py-2 px-3 align-middle">
                        {isAdmin ? (
                          <textarea
                            rows={2}
                            value={m.kendala}
                            onChange={(e) => handleKendalaChange(m.bulan, e.target.value)}
                            placeholder={`Catat kendala bulan ${m.bulan}...`}
                            className="w-full px-2.5 py-1.5 text-xs text-slate-800 bg-white border border-slate-200 rounded-md focus:border-emerald-500 focus:outline-none resize-y min-h-[38px]"
                          />
                        ) : m.kendala.trim() ? (
                          <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                            {m.kendala}
                          </p>
                        ) : (
                          <span className="text-slate-400 italic text-xs">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100/90 font-bold text-slate-900 border-t-2 border-slate-300">
                  <td colSpan={2} className="py-3.5 px-4 text-center border-r border-slate-300 uppercase tracking-wide text-xs">
                    TOTAL REKAP TAHUN {year}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs border-r border-slate-200 whitespace-nowrap">
                    {formatRupiah(totalTargetKeuangan)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs text-sky-900 border-r border-slate-200 whitespace-nowrap">
                    {formatRupiah(totalRealisasiKeuangan)}
                  </td>
                  <td className="py-3.5 px-4 text-center font-mono text-xs text-sky-900 bg-sky-50/70 border-r border-slate-200">
                    {formatAngka(capaianKeuanganTotal)}%
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium text-amber-900 bg-amber-50/50">
                    {kendalaFilledCount > 0 ? `${kendalaFilledCount} bulan memiliki catatan kendala` : '-'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ) : (
        /* Visualisasi Grafik Rekap Target vs Realisasi Bulanan */
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Grafik Perbandingan Total Target vs Total Realisasi Keuangan (Januari – Desember {year})
              </h3>
              <p className="text-xs text-slate-500">
                Rekap otomatis dari seluruh inputan bulanan pada menu Program &amp; Kegiatan.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-slate-600 font-semibold">
                <span className="w-3 h-3 bg-slate-300 rounded-xs"></span>
                Total Target
              </span>
              <span className="flex items-center gap-1.5 text-sky-700 font-semibold">
                <span className="w-3 h-3 bg-sky-600 rounded-xs"></span>
                Total Realisasi
              </span>
            </div>
          </div>

          <div className="h-64 w-full relative pt-4">
            <div className="w-full h-full flex items-end justify-between gap-2 border-b border-l border-slate-200 px-2 pb-1">
              {monthlyRecap.map((m) => {
                const targetHeight = Math.min(100, Math.round((m.targetKeuangan / maxChartScale) * 100));
                const realHeight = Math.min(100, Math.round((m.realisasiKeuangan / maxChartScale) * 100));

                return (
                  <div key={m.bulan} className="flex-1 flex flex-col items-center justify-end h-full group relative">
                    <div className="absolute -top-12 hidden group-hover:flex flex-col items-center z-20 bg-slate-900 text-white text-[10px] p-1.5 rounded shadow-lg whitespace-nowrap pointer-events-none">
                      <span className="font-bold">{m.bulan}</span>
                      <span>Target: {formatRupiah(m.targetKeuangan)}</span>
                      <span>
                        Realisasi: {formatRupiah(m.realisasiKeuangan)} ({formatAngka(m.persentaseKeuangan)}%)
                      </span>
                    </div>

                    <div className="w-full flex items-end justify-center gap-1 h-[200px]">
                      <div
                        className="w-2.5 sm:w-4 bg-slate-200 rounded-t-xs transition-all group-hover:bg-slate-300"
                        style={{ height: `${targetHeight}%` }}
                        title={`Target: ${formatRupiah(m.targetKeuangan)}`}
                      />
                      <div
                        className="w-2.5 sm:w-4 bg-sky-600 rounded-t-xs transition-all group-hover:bg-sky-700 shadow-xs"
                        style={{ height: `${realHeight}%` }}
                        title={`Realisasi: ${formatRupiah(m.realisasiKeuangan)} (${formatAngka(m.persentaseKeuangan)}%)`}
                      />
                    </div>

                    <span className="text-[10px] font-semibold text-slate-500 mt-2 truncate w-full text-center">
                      {m.bulan.substring(0, 3)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

