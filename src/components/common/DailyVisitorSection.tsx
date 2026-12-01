import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Download,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { JumlahPengunjungHarian } from '../../types/dlh';
import {
  exportJumlahPengunjungToCsv,
  fetchJumlahPengunjungHarian,
  getLocalDailyCounts,
  getLocalTodayIso,
  recordDailyVisitCount
} from '../../services/visitorService';

type RangeOption = '7' | '14' | 'ALL';

const ROWS_PER_PAGE = 7;

function formatTanggalLengkap(isoDate: string, todayIso: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return isoDate;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  const formatted = dt.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  return isoDate === todayIso ? `${formatted} (Hari Ini)` : formatted;
}

function formatTanggalSingkat(isoDate: string, todayIso: string): string {
  if (isoDate === todayIso) return 'Hari Ini';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return isoDate;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short'
  });
}

export const DailyVisitorSection: React.FC = () => {
  const todayIso = useMemo(() => getLocalTodayIso(), []);
  const [records, setRecords] = useState<JumlahPengunjungHarian[]>(() => getLocalDailyCounts());
  const [isLoading, setIsLoading] = useState(true);
  const [range, setRange] = useState<RangeOption>('7');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let mounted = true;
    const initCounts = async () => {
      await recordDailyVisitCount();
      const res = await fetchJumlahPengunjungHarian();
      if (mounted) {
        setRecords(res.records);
        setIsLoading(false);
      }
    };
    initCounts();
    return () => {
      mounted = false;
    };
  }, []);

  const yesterdayIso = useMemo(() => {
    const dt = new Date();
    dt.setDate(dt.getDate() - 1);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
      dt.getDate()
    ).padStart(2, '0')}`;
  }, []);

  const todayCount = useMemo(
    () => records.find((r) => r.tanggal === todayIso)?.jumlahPengunjung ?? 0,
    [records, todayIso]
  );

  const yesterdayCount = useMemo(
    () => records.find((r) => r.tanggal === yesterdayIso)?.jumlahPengunjung ?? 0,
    [records, yesterdayIso]
  );

  const last7DaysSum = useMemo(
    () => records.slice(0, 7).reduce((acc, r) => acc + r.jumlahPengunjung, 0),
    [records]
  );

  const totalVisitors = useMemo(
    () => records.reduce((acc, r) => acc + r.jumlahPengunjung, 0),
    [records]
  );

  const avgPerDay = useMemo(() => {
    if (records.length === 0) return '0';
    return (totalVisitors / records.length).toFixed(1).replace('.', ',');
  }, [records.length, totalVisitors]);

  const rangedRecords = useMemo(() => {
    if (range === '7') return records.slice(0, 7);
    if (range === '14') return records.slice(0, 14);
    return records;
  }, [records, range]);

  // Urut kronologis (lama -> baru) untuk grafik batang kiri ke kanan
  const chartBars = useMemo(() => {
    const slice = range === 'ALL' ? records.slice(0, 14) : rangedRecords;
    return [...slice].reverse();
  }, [records, rangedRecords, range]);

  const maxChartCount = useMemo(
    () => Math.max(...chartBars.map((b) => b.jumlahPengunjung), 1),
    [chartBars]
  );

  const maxTableCount = useMemo(
    () => Math.max(...rangedRecords.map((r) => r.jumlahPengunjung), 1),
    [rangedRecords]
  );

  const totalPages = Math.max(1, Math.ceil(rangedRecords.length / ROWS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = useMemo(() => {
    const startIdx = (safePage - 1) * ROWS_PER_PAGE;
    return rangedRecords.slice(startIdx, startIdx + ROWS_PER_PAGE);
  }, [rangedRecords, safePage]);

  return (
    <section
      aria-label="Jumlah Pengunjung Setiap Hari"
      className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden"
    >
      {/* Top Header Row */}
      <div className="px-4 py-3.5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0 mt-0.5">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Jumlah Pengunjung Setiap Hari
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Statistik kunjungan harian Portal DLH Kabupaten Katingan
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          {/* Tabular KPI summary */}
          <div className="flex items-center gap-4 text-xs sm:border-r sm:border-slate-200 sm:pr-4">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Hari Ini
              </div>
              <div className="text-sm font-black font-mono tabular-nums text-emerald-700">
                {todayCount}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Kemarin
              </div>
              <div className="text-sm font-black font-mono tabular-nums text-slate-900">
                {yesterdayCount}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                7 Hari
              </div>
              <div className="text-sm font-black font-mono tabular-nums text-slate-900">
                {last7DaysSum}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Rata-rata/Hari
              </div>
              <div className="text-sm font-black font-mono tabular-nums text-slate-900">
                {avgPerDay}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Total
              </div>
              <div className="text-sm font-black font-mono tabular-nums text-slate-900">
                {totalVisitors}
              </div>
            </div>
          </div>

          {/* Range Filter + CSV Export */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
              {(
                [
                  { id: '7', label: '7 Hari' },
                  { id: '14', label: '14 Hari' },
                  { id: 'ALL', label: 'Semua' }
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setRange(opt.id);
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    range === opt.id
                      ? 'bg-white text-slate-900 shadow-2xs border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => exportJumlahPengunjungToCsv(rangedRecords)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Unduh CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content: Bar Chart + Daily Count Table */}
      {isLoading ? (
        <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 h-48 rounded-lg bg-slate-100 animate-pulse" />
          <div className="lg:col-span-6 h-48 rounded-lg bg-slate-100 animate-pulse" />
        </div>
      ) : rangedRecords.length === 0 ? (
        <div className="px-4 py-10 text-center">
          <p className="text-sm font-semibold text-slate-800">
            Belum ada data jumlah pengunjung harian
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Statistik jumlah kunjungan akan terisi otomatis setiap hari saat portal diakses.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Left: Daily Visitor Bar Chart */}
          <div className="lg:col-span-6 p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-slate-800">
                Grafik Jumlah Pengunjung ({chartBars.length} Hari Terakhir)
              </h3>
              <span className="text-[11px] text-slate-500">
                Hijau: Hari Ini · Abu-abu: Hari Sebelumnya
              </span>
            </div>

            <div className="w-full h-52">
              <svg viewBox="0 0 520 175" className="w-full h-full overflow-visible" fill="none">
                {/* Horizontal gridlines */}
                {[30, 80, 130].map((yPos) => (
                  <line
                    key={yPos}
                    x1="12"
                    y1={yPos}
                    x2="508"
                    y2={yPos}
                    stroke="#e2e8f0"
                    strokeDasharray={yPos === 130 ? undefined : '3 3'}
                    strokeWidth="1"
                  />
                ))}

                {chartBars.map((bar, idx) => {
                  const count = chartBars.length;
                  const plotWidth = 492;
                  const slotWidth = plotWidth / count;
                  const rectWidth = Math.min(34, Math.max(12, slotWidth - 10));
                  const x = 14 + idx * slotWidth + (slotWidth - rectWidth) / 2;
                  const barHeight = Math.max(8, Math.round((bar.jumlahPengunjung / maxChartCount) * 96));
                  const y = 130 - barHeight;
                  const centerX = x + rectWidth / 2;
                  const isToday = bar.tanggal === todayIso;
                  const fill = isToday ? '#16a34a' : '#475569';
                  const showEveryLabel = count <= 10 || idx % 2 === 0 || isToday;

                  return (
                    <g key={bar.tanggal}>
                      <rect x={x} y={y} width={rectWidth} height={barHeight} fill={fill} rx="3" />
                      <text
                        x={centerX}
                        y={y - 6}
                        textAnchor="middle"
                        fill={isToday ? '#15803d' : '#0f172a'}
                        fontSize="11"
                        fontWeight="700"
                        fontFamily="monospace"
                      >
                        {bar.jumlahPengunjung}
                      </text>
                      {showEveryLabel && (
                        <text
                          x={centerX}
                          y="150"
                          textAnchor="middle"
                          fill={isToday ? '#0f172a' : '#64748b'}
                          fontSize="10"
                          fontWeight={isToday ? '700' : '500'}
                        >
                          {formatTanggalSingkat(bar.tanggal, todayIso)}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Right: Clean Daily Count Table */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-4 w-12 text-right">No</th>
                    <th className="py-2.5 px-3">Hari / Tanggal</th>
                    <th className="py-2.5 px-4 text-right">Jumlah Pengunjung</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {paginatedRows.map((row, idx) => {
                    const rowNumber = (safePage - 1) * ROWS_PER_PAGE + idx + 1;
                    const isToday = row.tanggal === todayIso;
                    const pct = Math.max(4, Math.round((row.jumlahPengunjung / maxTableCount) * 100));

                    return (
                      <tr key={row.tanggal} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-500">
                          {rowNumber}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={isToday ? 'font-bold text-emerald-800' : 'font-medium text-slate-800'}>
                            {formatTanggalLengkap(row.tanggal, todayIso)}
                          </span>
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="flex items-center justify-end gap-3">
                            <div className="hidden sm:block w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${isToday ? 'bg-emerald-600' : 'bg-slate-500'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span
                              className={`font-mono tabular-nums font-bold min-w-[3.5rem] text-right ${
                                isToday ? 'text-emerald-700' : 'text-slate-900'
                              }`}
                            >
                              {row.jumlahPengunjung} orang
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50/60 flex items-center justify-between text-xs text-slate-600">
              <div>
                Menampilkan{' '}
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {(safePage - 1) * ROWS_PER_PAGE + 1}–{Math.min(safePage * ROWS_PER_PAGE, rangedRecords.length)}
                </span>{' '}
                dari{' '}
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {rangedRecords.length}
                </span>{' '}
                hari
              </div>

              {totalPages > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    aria-label="Halaman sebelumnya"
                    className="p-1 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-default"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-1.5 font-mono tabular-nums font-semibold text-slate-800">
                    {safePage}/{totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Halaman berikutnya"
                    className="p-1 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-default"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
