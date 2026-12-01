import React, { useState } from 'react';
import { PengelolaanSampahData, MonthlySampahData } from '../../types/dlh';
import { summarizeMonthlySampah, calculateIKPS, formatAngka } from '../../utils/calculations';
import { Trash2, TrendingUp, Check, Download, AlertCircle, Lock, FileSpreadsheet } from 'lucide-react';
import { VisitorModeBanner } from '../common/VisitorModeBanner';
import { ExcelTemplateActions } from '../common/ExcelTemplateActions';
import { ExcelTemplateConfig } from '../../utils/excelTemplateHelpers';

interface IkpsTabProps {
  data: PengelolaanSampahData;
  year: number;
  onUpdateData: (newData: PengelolaanSampahData) => void;
  isAdmin?: boolean;
  onOpenLogin?: () => void;
}

export const IkpsTab: React.FC<IkpsTabProps> = ({
  data,
  year,
  onUpdateData,
  isAdmin = false,
  onOpenLogin
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'pengurangan' | 'penanganan'>('pengurangan');

  const summaryPengurangan = summarizeMonthlySampah(data.pengurangan);
  const summaryPenanganan = summarizeMonthlySampah(data.penanganan);
  const ikpsScore = calculateIKPS(data);

  const handleUpdateMonth = (
    type: 'pengurangan' | 'penanganan',
    index: number,
    field: keyof MonthlySampahData,
    value: number
  ) => {
    const list = [...data[type]];
    const updatedItem = { ...list[index], [field]: value };
    // recalculate percentage
    if (field === 'target' || field === 'realisasi') {
      const tgt = field === 'target' ? value : updatedItem.target;
      const rel = field === 'realisasi' ? value : updatedItem.realisasi;
      updatedItem.persentase = tgt > 0 ? Number(((rel / tgt) * 100).toFixed(2)) : 0;
    }
    list[index] = updatedItem;
    onUpdateData({
      ...data,
      [type]: list
    });
  };

  const handleExportCsv = () => {
    const rows = [
      ['LAPORAN INDEKS KINERJA PENGELOLAAN PERSAMPAHAN (IKPS) KABUPATEN KATINGAN', `TAHUN ${year}`],
      [],
      ['1. PENGURANGAN SAMPAH'],
      ['Bulan', 'Target (Ton)', 'Realisasi (Ton)', 'Persentase (%)'],
      ...data.pengurangan.map((m) => [m.bulan, m.target, m.realisasi, `${m.persentase}%`]),
      ['TOTAL TAHUNAN', summaryPengurangan.totalTarget, summaryPengurangan.totalRealisasi, `${summaryPengurangan.avgPersentase}%`],
      [],
      ['2. PENANGANAN SAMPAH'],
      ['Bulan', 'Target (Ton)', 'Realisasi (Ton)', 'Persentase (%)', 'Sampah Diangkut ke TPA (M3)'],
      ...data.penanganan.map((m) => [m.bulan, m.target, m.realisasi, `${m.persentase}%`, m.sampahKeTpaM3 || 0]),
      ['TOTAL TAHUNAN', summaryPenanganan.totalTarget, summaryPenanganan.totalRealisasi, `${summaryPenanganan.avgPersentase}%`, summaryPenanganan.totalM3],
      [],
      ['SKOR INDEKS KINERJA PENGELOLAAN SAMPAH (IKPS)', ikpsScore]
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((r) => r.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `IKPS_Persampahan_Katingan_${year}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Excel template config for IKPS (Pengurangan & Penanganan Sampah)
  const excelIkpsConfig: ExcelTemplateConfig<{ kategori: 'pengurangan' | 'penanganan'; bulan: string; target: number; realisasi: number; sampahKeTpaM3?: number }> = {
    templateName: `Template_IKPS_Persampahan_${year}`,
    sheetName: 'Data_Persampahan',
    columns: [
      { header: 'Kategori (Pengurangan / Penanganan)', key: 'kategori', example: 'Pengurangan' },
      { header: 'Bulan (Januari - Desember)', key: 'bulan', example: 'Januari' },
      { header: 'Target (Ton)', key: 'target', example: 120.5, type: 'number' },
      { header: 'Realisasi (Ton)', key: 'realisasi', example: 98.4, type: 'number' },
      { header: 'Sampah Ke TPA (M3) - Khusus Penanganan', key: 'sampahKeTpaM3', example: 1250, type: 'number' }
    ],
    sampleRows: [
      { kategori: 'Pengurangan', bulan: 'Januari', target: 120.5, realisasi: 98.4, sampahKeTpaM3: '' },
      { kategori: 'Penanganan', bulan: 'Januari', target: 450.0, realisasi: 412.5, sampahKeTpaM3: 1250 }
    ],
    mapRowToItem: (row) => {
      const katStr = String(row.kategori || '').toLowerCase();
      const kategori: 'pengurangan' | 'penanganan' = katStr.includes('tpa') || katStr.includes('penanganan') ? 'penanganan' : 'pengurangan';
      const bulan = String(row.bulan || '').trim();
      if (!bulan) return null;
      const target = parseFloat(row.target) || 0;
      const realisasi = parseFloat(row.realisasi) || 0;
      const sampahKeTpaM3 = row.sampahKeTpaM3 ? parseFloat(row.sampahKeTpaM3) : undefined;
      return { kategori, bulan, target, realisasi, sampahKeTpaM3 };
    }
  };

  const handleIkpsLoadedFromExcel = (
    newItems: Array<{ kategori: 'pengurangan' | 'penanganan'; bulan: string; target: number; realisasi: number; sampahKeTpaM3?: number }>,
    mode: 'replace' | 'append'
  ) => {
    const newPengurangan = [...data.pengurangan];
    const newPenanganan = [...data.penanganan];

    newItems.forEach((item) => {
      const targetList = item.kategori === 'penanganan' ? newPenanganan : newPengurangan;
      const idx = targetList.findIndex((m) => m.bulan.toLowerCase() === item.bulan.toLowerCase());
      const persentase = item.target > 0 ? Number(((item.realisasi / item.target) * 100).toFixed(2)) : 0;
      if (idx !== -1) {
        targetList[idx] = {
          ...targetList[idx],
          target: item.target,
          realisasi: item.realisasi,
          persentase,
          ...(item.sampahKeTpaM3 !== undefined ? { sampahKeTpaM3: item.sampahKeTpaM3 } : {})
        };
      }
    });

    onUpdateData({
      pengurangan: newPengurangan,
      penanganan: newPenanganan
    });
  };

  return (
    <div className="space-y-6">
      {/* Title Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            V. Indeks Kinerja Pengelolaan Persampahan (IKPS) Tahun {year}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitoring capaian bulanan Pengurangan Sampah dan Penanganan Sampah di Tempat Pemrosesan Akhir (TPA) Kasongan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Download & Upload Template Excel */}
          <ExcelTemplateActions
            config={excelIkpsConfig}
            onDataLoaded={handleIkpsLoadedFromExcel}
            isAdmin={isAdmin}
            onOpenLogin={onOpenLogin}
          />

          <button
            onClick={handleExportCsv}
            className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Ekspor Tabel Persampahan</span>
          </button>
        </div>
      </div>

      {/* Visitor / Admin Status Banner */}
      <VisitorModeBanner isAdmin={isAdmin} onOpenLogin={onOpenLogin} formName="Pengelolaan Persampahan (IKPS)" />

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-slate-500">Skor Indeks IKPS</span>
            <Trash2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-700 tabular-nums">{ikpsScore}</div>
          <div className="text-xs text-slate-400 mt-1">Bobot 40% Pengurangan + 60% Penanganan</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-slate-500">Rerata Pengurangan</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {formatAngka(summaryPengurangan.avgPersentase)}%
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Realisasi: {formatAngka(summaryPengurangan.totalRealisasi)} Ton / Tahun
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-slate-500">Rerata Penanganan</span>
            <TrendingUp className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {formatAngka(summaryPenanganan.avgPersentase)}%
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Realisasi: {formatAngka(summaryPenanganan.totalRealisasi)} Ton / Tahun
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-slate-500">Sampah Masuk TPA</span>
            <span className="text-xs font-mono font-bold text-slate-500">M³</span>
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {formatAngka(summaryPenanganan.totalM3)}
          </div>
          <div className="text-xs text-slate-400 mt-1">Total volume kubik sampah diangkut ke TPA Kasongan</div>
        </div>
      </div>

      {/* Segmented Sub-Tab Switcher */}
      <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-lg w-fit border border-slate-200">
        <button
          onClick={() => setActiveSubTab('pengurangan')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
            activeSubTab === 'pengurangan'
              ? 'bg-white text-emerald-800 shadow-xs border border-slate-200/80'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          1. Pengurangan Sampah (Januari – Desember)
        </button>
        <button
          onClick={() => setActiveSubTab('penanganan')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
            activeSubTab === 'penanganan'
              ? 'bg-white text-emerald-800 shadow-xs border border-slate-200/80'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          2. Penanganan Sampah & TPA (Januari – Desember)
        </button>
      </div>

      {/* Sub-Tab 1: Pengurangan Sampah */}
      {activeSubTab === 'pengurangan' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row justify-between sm:items-center gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Tabel Capaian Pengurangan Sampah per Bulan (Tahun {year})
              </h3>
              <p className="text-xs text-slate-500">
                Anda dapat langsung mengedit nilai Target dan Realisasi pada kolom tabel di bawah ini.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
              <Check className="w-3.5 h-3.5" />
              <span>Perhitungan persentase diperbarui otomatis</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                  <th className="py-3 px-4 w-12 text-center">No</th>
                  <th className="py-3 px-4">Bulan (Januari – Desember)</th>
                  <th className="py-3 px-4 w-40">Target (Ton)</th>
                  <th className="py-3 px-4 w-40">Realisasi (Ton)</th>
                  <th className="py-3 px-4 w-36 text-right">Persentase (%)</th>
                  <th className="py-3 px-4 text-center">Status Capaian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {data.pengurangan.map((m, idx) => (
                  <tr key={m.bulan} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-2.5 px-4 text-center font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{m.bulan}</td>
                    <td className="py-2.5 px-4">
                      <input
                        type="number"
                        disabled={!isAdmin}
                        step="0.1"
                        value={m.target}
                        onChange={(e) =>
                          handleUpdateMonth('pengurangan', idx, 'target', parseFloat(e.target.value) || 0)
                        }
                        className={`w-full px-2.5 py-1 text-xs font-mono border rounded tabular-nums ${
                          isAdmin
                            ? 'border-slate-200 focus:ring-1 focus:ring-emerald-500 bg-white'
                            : 'border-transparent bg-slate-100/60 text-slate-700 cursor-default'
                        }`}
                      />
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="number"
                        disabled={!isAdmin}
                        step="0.1"
                        value={m.realisasi}
                        onChange={(e) =>
                          handleUpdateMonth('pengurangan', idx, 'realisasi', parseFloat(e.target.value) || 0)
                        }
                        className={`w-full px-2.5 py-1 text-xs font-mono border rounded font-bold tabular-nums ${
                          isAdmin
                            ? 'border-slate-200 focus:ring-1 focus:ring-emerald-500 bg-white text-slate-900'
                            : 'border-transparent bg-slate-100/60 text-slate-800 cursor-default'
                        }`}
                      />
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums">
                      <span className={m.persentase >= 80 ? 'text-emerald-700' : 'text-amber-700'}>
                        {formatAngka(m.persentase)}%
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded ${
                          m.persentase >= 80 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {m.persentase >= 80 ? 'Optimal' : 'Evaluasi'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 font-bold border-t border-slate-200 text-slate-900">
                  <td colSpan={2} className="py-3 px-4 text-right">
                    TOTAL & RERATA TAHUN {year}:
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums">{formatAngka(summaryPengurangan.totalTarget)} Ton</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-emerald-800">
                    {formatAngka(summaryPengurangan.totalRealisasi)} Ton
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                    {formatAngka(summaryPengurangan.avgPersentase)}%
                  </td>
                  <td className="py-3 px-4 text-center text-xs text-slate-500 font-normal">
                    Target Rerata Pengurangan
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Sub-Tab 2: Penanganan Sampah */}
      {activeSubTab === 'penanganan' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row justify-between sm:items-center gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Tabel Penanganan Sampah & Volume Diangkut ke TPA (Tahun {year})
              </h3>
              <p className="text-xs text-slate-500">
                Termasuk pencatatan volume kubikasi sampah (M³) yang diangkut ke TPA Telangkah / Kasongan.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
              <Check className="w-3.5 h-3.5" />
              <span>Semua kolom dapat diedit langsung</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                  <th className="py-3 px-4 w-12 text-center">No</th>
                  <th className="py-3 px-4">Bulan (Januari – Desember)</th>
                  <th className="py-3 px-4 w-36">Target (Ton)</th>
                  <th className="py-3 px-4 w-36">Realisasi (Ton)</th>
                  <th className="py-3 px-4 w-32 text-right">Persentase (%)</th>
                  <th className="py-3 px-4 w-44">Sampah ke TPA (M³)</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {data.penanganan.map((m, idx) => (
                  <tr key={m.bulan} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-2.5 px-4 text-center font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{m.bulan}</td>
                    <td className="py-2.5 px-4">
                      <input
                        type="number"
                        disabled={!isAdmin}
                        step="0.1"
                        value={m.target}
                        onChange={(e) =>
                          handleUpdateMonth('penanganan', idx, 'target', parseFloat(e.target.value) || 0)
                        }
                        className={`w-full px-2.5 py-1 text-xs font-mono border rounded tabular-nums ${
                          isAdmin
                            ? 'border-slate-200 focus:ring-1 focus:ring-emerald-500 bg-white'
                            : 'border-transparent bg-slate-100/60 text-slate-700 cursor-default'
                        }`}
                      />
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="number"
                        disabled={!isAdmin}
                        step="0.1"
                        value={m.realisasi}
                        onChange={(e) =>
                          handleUpdateMonth('penanganan', idx, 'realisasi', parseFloat(e.target.value) || 0)
                        }
                        className={`w-full px-2.5 py-1 text-xs font-mono border rounded font-bold tabular-nums ${
                          isAdmin
                            ? 'border-slate-200 focus:ring-1 focus:ring-emerald-500 bg-white text-slate-900'
                            : 'border-transparent bg-slate-100/60 text-slate-800 cursor-default'
                        }`}
                      />
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums">
                      <span className={m.persentase >= 80 ? 'text-emerald-700' : 'text-amber-700'}>
                        {formatAngka(m.persentase)}%
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="number"
                        disabled={!isAdmin}
                        step="1"
                        value={m.sampahKeTpaM3 || 0}
                        onChange={(e) =>
                          handleUpdateMonth('penanganan', idx, 'sampahKeTpaM3', parseFloat(e.target.value) || 0)
                        }
                        className={`w-full px-2.5 py-1 text-xs font-mono border rounded font-semibold tabular-nums ${
                          isAdmin
                            ? 'border-slate-200 focus:ring-1 focus:ring-emerald-500 bg-white text-teal-800'
                            : 'border-transparent bg-slate-100/60 text-teal-900 cursor-default'
                        }`}
                      />
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <span className="text-xs font-medium px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                        Tertangani
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 font-bold border-t border-slate-200 text-slate-900">
                  <td colSpan={2} className="py-3 px-4 text-right">
                    TOTAL TAHUNAN {year}:
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums">{formatAngka(summaryPenanganan.totalTarget)} Ton</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-emerald-800">
                    {formatAngka(summaryPenanganan.totalRealisasi)} Ton
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                    {formatAngka(summaryPenanganan.avgPersentase)}%
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-teal-800">
                    {formatAngka(summaryPenanganan.totalM3)} M³
                  </td>
                  <td className="py-3 px-4 text-center text-xs text-slate-500 font-normal">
                    Sanitary Landfill
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Note on Regulation & Waste Management */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong className="text-slate-800 block mb-0.5">Dasar Hukum & Standard Operasional Persampahan:</strong>
          Sesuai Kebijakan dan Strategi Daerah (JAKSTRADA) Pengelolaan Sampah Rumah Tangga Kabupaten Katingan dan Permen LHK No. 10/2018, target pengurangan sampah difokuskan pada pembatasan timbulan, pemanfaatan kembali, dan daur ulang (3R), sedangkan penanganan meliputi pemilahan, pengumpulan, pengangkutan, hingga pemrosesan akhir di TPA.
        </div>
      </div>
    </div>
  );
};
