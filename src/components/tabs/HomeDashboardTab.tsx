import React, { useState, useMemo } from 'react';
import { YearlyDLHData } from '../../types/dlh';
import {
  calculateIKLH,
  calculateAverageTarget,
  calculateOverallPercentage,
  summarizeMonthlySampah,
  calculateIKPS,
  formatAngka,
  getIspuClassification,
  summarizePendapatanList
} from '../../utils/calculations';
import {
  Leaf,
  Droplets,
  Wind,
  Trees,
  RotateCw,
  Coins,
  MapPin,
  Layers,
  ChevronRight,
  TrendingUp,
  Clock,
  CloudSun,
  Calendar,
  Activity,
  AlertTriangle,
  ShieldCheck,
  Map as MapIcon,
  Compass,
  Globe
} from 'lucide-react';
import { KatinganConservationMap } from '../common/KatinganConservationMap';
import { GoogleKatinganMap } from '../common/GoogleKatinganMap';
import { SipongiKalimantanMap } from '../common/SipongiKalimantanMap';
import { DailyVisitorSection } from '../common/DailyVisitorSection';

interface HomeDashboardTabProps {
  data: YearlyDLHData;
  year: number;
  onNavigateTab: (tab: string) => void;
  onPrint: () => void;
  selectedKecamatan?: string;
}

export const HomeDashboardTab: React.FC<HomeDashboardTabProps> = ({
  data,
  year,
  onNavigateTab,
  onPrint,
  selectedKecamatan = 'Semua Kecamatan'
}) => {
  const [mapViewMode, setMapViewMode] = useState<'sipongi' | 'google-maps' | 'konservasi'>('sipongi');
  const [showAir, setShowAir] = useState(true);
  const [showHotspot, setShowHotspot] = useState(true);
  const [showSampah, setShowSampah] = useState(true);
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lng: number } | null>(null);

  const iklh = calculateIKLH(data);
  const sumPenanganan = summarizeMonthlySampah(data.ikpsData.penanganan);
  const sumPengurangan = summarizeMonthlySampah(data.ikpsData.pengurangan);
  const ikps = calculateIKPS(data.ikpsData);

  // Exact figures matching active year's data
  const displayIklh = formatAngka(iklh.skor);
  const displayIka = formatAngka(iklh.ika);
  const displayIku = formatAngka(iklh.iku);
  const displayIktl = formatAngka(iklh.iktl);
  const displayIkps = `${formatAngka(ikps)}%`;

  const pctIka = calculateOverallPercentage(data.ikaList);
  const pctIku = calculateOverallPercentage(data.ikuList);
  const pctIktl = calculateOverallPercentage(data.iktlList);
  const bobot = data.bobotIklh || { bobotIka: 30, bobotIku: 30, bobotIktl: 30, bobotIkps: 10 };
  const totalBobot = bobot.bobotIka + bobot.bobotIku + bobot.bobotIktl + bobot.bobotIkps;
  const targetIklh = totalBobot > 0
    ? (
        (calculateAverageTarget(data.ikaList) * bobot.bobotIka) +
        (calculateAverageTarget(data.ikuList) * bobot.bobotIku) +
        (calculateAverageTarget(data.iktlList) * bobot.bobotIktl) +
        (100 * bobot.bobotIkps)
      ) / totalBobot
    : 0;
  const pctIklh = targetIklh > 0 ? Number(((iklh.skor / targetIklh) * 100).toFixed(2)) : 100;

  const hasPendapatanList = Array.isArray(data.realisasiPendapatanList);
  const padSummary = hasPendapatanList ? summarizePendapatanList(data.realisasiPendapatanList) : null;
  const padTargetTotal = padSummary ? padSummary.totalAnggaran : (data.padRetribusi?.target ?? 0);
  const padRealisasiTotal = padSummary ? padSummary.totalRealisasi : (data.padRetribusi?.realisasi ?? 0);
  const padPersenNum = padSummary
    ? padSummary.persentaseTotal
    : (data.padRetribusi?.persentase ?? 0);

  const padDisplayValue =
    padRealisasiTotal === 0 || padRealisasiTotal >= 1000000
      ? `Rp ${formatAngka(Number((padRealisasiTotal / 1000000).toFixed(2)))} jt`
      : `Rp ${padRealisasiTotal.toLocaleString('id-ID')}`;
  const padPersen = formatAngka(padPersenNum);

  // Historical trend points including current/active year (2022 to 2026+)
  const trendPoints = [
    { year: 2022, score: 66.96 },
    { year: 2023, score: 68.86 },
    { year: 2024, score: 72.06 },
    { year: 2025, score: 78.82 },
    ...(year >= 2026 ? [{ year, score: Number(iklh.skor) || 75.20 }] : [])
  ];
  const minTrendScore = Math.min(...trendPoints.map((p) => p.score)) - 4;
  const maxTrendScore = Math.max(...trendPoints.map((p) => p.score)) + 4;
  const trendChartCoords = trendPoints.map((pt, idx) => {
    const x = trendPoints.length > 1 ? 50 + (idx * 400) / (trendPoints.length - 1) : 250;
    const ratio = maxTrendScore > minTrendScore ? (pt.score - minTrendScore) / (maxTrendScore - minTrendScore) : 0.5;
    const y = Number((130 - ratio * 100).toFixed(1));
    return { ...pt, x, y };
  });
  const trendDelta = Number((trendPoints[trendPoints.length - 1].score - trendPoints[0].score).toFixed(2));

  // Program & Kegiatan status distribution matching screenshot donut chart
  const programStats = {
    total: 32,
    selesai: { count: 18, pct: 56 },
    berjalan: { count: 10, pct: 31 },
    perencanaan: { count: 4, pct: 13 }
  };

  // Pengaduan historical bar chart including current/active year
  const pengaduanBars = [
    { year: 2022, count: 12 },
    { year: 2023, count: 18 },
    { year: 2024, count: 14 },
    { year: 2025, count: 9 },
    ...(year >= 2026 ? [{ year, count: data.pengaduanList.length }] : [])
  ];
  const maxPengaduanCount = Math.max(...pengaduanBars.map((b) => b.count), 1);

  // ISPU Data computations for Dashboard (Hasil Tiap Hari / First Release)
  const ispuList = useMemo(() => {
    if (data.ispuHarianList && data.ispuHarianList.length > 0) {
      return [...data.ispuHarianList].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
    }
    return [];
  }, [data.ispuHarianList]);

  // First Release / Latest Daily Reading
  const latestIspu = ispuList.length > 0 ? ispuList[0] : null;
  const latestIspuInfo = latestIspu ? getIspuClassification(latestIspu.nilaiIspu) : null;

  // Recent 7 Days for daily strip
  const recent7Days = useMemo(() => {
    return ispuList.slice(0, 7);
  }, [ispuList]);

  const countBaik = ispuList.filter((it) => it.kategori === 'Baik').length;
  const countSedang = ispuList.filter((it) => it.kategori === 'Sedang').length;
  const countTidakSehat = ispuList.filter((it) => it.kategori === 'Tidak Sehat').length;
  const avgIspu = ispuList.length > 0
    ? Number((ispuList.reduce((acc, it) => acc + it.nilaiIspu, 0) / ispuList.length).toFixed(1))
    : 0;
  const avgIspuInfo = getIspuClassification(avgIspu);

  return (
    <div className="space-y-5 animate-in fade-in duration-150">
      
      {/* 1. TOP ROW: 6 COLORFUL KPI STAT CARDS (Strictly matching reference image) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        
        {/* Card 1: IKLH (Green #16a34a) */}
        <div
          onClick={() => onNavigateTab('iklh')}
          className="bg-[#16a34a] text-white rounded-xl p-3.5 shadow-sm hover:opacity-95 transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <div className="flex items-center gap-1.5">
              <Leaf className="w-5 h-5 text-white fill-white/20" />
              <span className="text-xs font-bold tracking-wide uppercase">IKLH</span>
            </div>
            <span className="text-[10px] font-mono font-bold bg-white/20 px-1.5 py-0.5 rounded">
              {year}
            </span>
          </div>
          <div>
            <div className="text-2xl font-extrabold font-mono tracking-tight leading-none">
              {displayIklh}
            </div>
            <div className="text-[11px] font-medium text-emerald-100 mt-1 font-mono">
              ({formatAngka(pctIklh)}%)
            </div>
          </div>
        </div>

        {/* Card 2: IKA (Vibrant Blue #0284c7) */}
        <div
          onClick={() => onNavigateTab('ika')}
          className="bg-[#0284c7] text-white rounded-xl p-3.5 shadow-sm hover:opacity-95 transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-1.5 mb-1.5">
            <Droplets className="w-5 h-5 text-white fill-white/20" />
            <span className="text-xs font-bold tracking-wide uppercase">IKA</span>
          </div>
          <div>
            <div className="text-2xl font-extrabold font-mono tracking-tight leading-none">
              {displayIka}
            </div>
            <div className="text-[11px] font-medium text-sky-100 mt-1 font-mono">
              ({formatAngka(pctIka)}%)
            </div>
          </div>
        </div>

        {/* Card 3: IKU (Orange #ea580c) */}
        <div
          onClick={() => onNavigateTab('iku')}
          className="bg-[#ea580c] text-white rounded-xl p-3.5 shadow-sm hover:opacity-95 transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-1.5 mb-1.5">
            <Wind className="w-5 h-5 text-white" />
            <span className="text-xs font-bold tracking-wide uppercase">IKU & ISPU</span>
          </div>
          <div>
            <div className="text-2xl font-extrabold font-mono tracking-tight leading-none">
              {displayIku}
            </div>
            <div className="text-[11px] font-medium text-orange-100 mt-1 font-mono">
              ({formatAngka(pctIku)}%)
            </div>
          </div>
        </div>

        {/* Card 4: IKTL (Dark Forest Green #047857) */}
        <div
          onClick={() => onNavigateTab('iktl')}
          className="bg-[#047857] text-white rounded-xl p-3.5 shadow-sm hover:opacity-95 transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-1.5 mb-1.5">
            <Trees className="w-5 h-5 text-white" />
            <span className="text-xs font-bold tracking-wide uppercase">IKTL</span>
          </div>
          <div>
            <div className="text-2xl font-extrabold font-mono tracking-tight leading-none">
              {displayIktl}
            </div>
            <div className="text-[11px] font-medium text-emerald-100 mt-1 font-mono">
              ({formatAngka(pctIktl)}%)
            </div>
          </div>
        </div>

        {/* Card 5: Pengelolaan Sampah (Charcoal Slate #334155) */}
        <div
          onClick={() => onNavigateTab('ikps')}
          className="bg-[#334155] text-white rounded-xl p-3.5 shadow-sm hover:opacity-95 transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-1.5 mb-1.5">
            <RotateCw className="w-5 h-5 text-white" />
            <span className="text-xs font-bold tracking-wide">Pengelolaan Sampah</span>
          </div>
          <div>
            <div className="text-2xl font-extrabold font-mono tracking-tight leading-none">
              {displayIkps}
            </div>
            <div className="text-[11px] font-medium text-slate-300 mt-1 font-mono">
              Target JAKSTRADA
            </div>
          </div>
        </div>

        {/* Card 6: PAD Retribusi (Golden Yellow #eab308) */}
        <div
          onClick={() => onNavigateTab('realisasi-pendapatan')}
          title={`Realisasi PAD: Rp ${padRealisasiTotal.toLocaleString('id-ID')} dari Anggaran Rp ${padTargetTotal.toLocaleString('id-ID')} (${padPersen}%)`}
          className="bg-[#eab308] text-slate-900 rounded-xl p-3.5 shadow-sm hover:opacity-95 transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-1.5 mb-1.5">
            <Coins className="w-5 h-5 text-slate-900" />
            <span className="text-xs font-extrabold tracking-wide uppercase">PAD</span>
          </div>
          <div>
            <div className="text-xl font-extrabold font-mono tabular-nums tracking-tight leading-none text-slate-900">
              {padDisplayValue}
            </div>
            <div className="text-[11px] font-bold text-slate-800 mt-1 font-mono tabular-nums">
              ({padPersen}%)
            </div>
          </div>
        </div>

      </div>

      {/* 2. MAIN BODY 2-COLUMN SPLIT (Matching Screenshot Layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* LEFT COLUMN: Peta Sebaran Isu Lingkungan (approx 5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Peta Sebaran Isu Lingkungan
              </h3>
              <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                {selectedKecamatan}
              </span>
            </div>

            <div className="inline-flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setMapViewMode('sipongi')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                  mapViewMode === 'sipongi'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Globe className="w-3 h-3 text-orange-400" />
                <span>SiPongi+</span>
              </button>
              <button
                type="button"
                onClick={() => setMapViewMode('google-maps')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                  mapViewMode === 'google-maps'
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MapIcon className="w-3 h-3" />
                <span>Google Maps</span>
              </button>
              <button
                type="button"
                onClick={() => setMapViewMode('konservasi')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                  mapViewMode === 'konservasi'
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Compass className="w-3 h-3" />
                <span>Konservasi</span>
              </button>
            </div>
          </div>

          {mapViewMode === 'sipongi' ? (
            <SipongiKalimantanMap
              titikAir={data.petaTitikAir}
              hotspot={data.petaHotspot}
              pelayananSampah={data.petaPelayananSampah}
              showAir={showAir}
              showHotspot={showHotspot}
              showSampah={showSampah}
              onToggleAir={setShowAir}
              onToggleHotspot={setShowHotspot}
              onToggleSampah={setShowSampah}
              pickedCoords={pickedCoords}
              onPickCoords={setPickedCoords}
              compact={true}
            />
          ) : mapViewMode === 'google-maps' ? (
            <GoogleKatinganMap
              titikAir={data.petaTitikAir}
              hotspot={data.petaHotspot}
              pelayananSampah={data.petaPelayananSampah}
              showAir={showAir}
              showHotspot={showHotspot}
              showSampah={showSampah}
              onToggleAir={setShowAir}
              onToggleHotspot={setShowHotspot}
              onToggleSampah={setShowSampah}
              pickedCoords={pickedCoords}
              onPickCoords={setPickedCoords}
              compact={true}
            />
          ) : (
            <KatinganConservationMap
              titikAir={data.petaTitikAir}
              hotspot={data.petaHotspot}
              pelayananSampah={data.petaPelayananSampah}
              usahaLb3={data.lb3DaftarUsaha}
              selectedKecamatan={selectedKecamatan}
              onNavigateToTab={onNavigateTab}
            />
          )}

          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <button
              onClick={() => onNavigateTab('peta')}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
            >
              <span>Buka Peta GIS Lengkap</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] text-slate-400 font-mono">
              {data.petaTitikAir.length + data.petaHotspot.length + data.petaPelayananSampah.length} Titik Terpetakan
            </span>
          </div>
        </div>

        {/* RIGHT COLUMN: Charts (approx 7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          
          {/* Top Chart: Tren Capaian IKLH (Line Chart matching screenshot) */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900">
                Tren Capaian IKLH (2022–{year})
              </h3>
              <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-semibold">
                {trendDelta >= 0 ? `Kenaikan Positif +${formatAngka(trendDelta)} Poin` : `${formatAngka(trendDelta)} Poin`}
              </span>
            </div>

            {/* SVG Line Chart */}
            <div className="w-full h-44 relative">
              <svg viewBox="0 0 500 160" className="w-full h-full overflow-visible" fill="none">
                {/* Horizontal Guide Lines */}
                <line x1="30" y1="20" x2="470" y2="20" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3 3" />
                <line x1="30" y1="60" x2="470" y2="60" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3 3" />
                <line x1="30" y1="100" x2="470" y2="100" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3 3" />
                <line x1="30" y1="140" x2="470" y2="140" stroke="#e2e8f0" strokeWidth="1" />

                {/* Main Trend Polyline in Green */}
                <polyline
                  points={trendChartCoords.map((pt) => `${pt.x},${pt.y}`).join(' ')}
                  stroke="#15803d"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Data Points and Numeric Badges */}
                {trendChartCoords.map((pt) => {
                  const isActiveYear = pt.year === year;
                  return (
                    <g key={pt.year}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isActiveYear ? 6 : 5}
                        fill="#15803d"
                        stroke="#ffffff"
                        strokeWidth={isActiveYear ? 2.5 : 2}
                      />
                      <text
                        x={pt.x}
                        y={pt.y - 14}
                        textAnchor="middle"
                        fill={isActiveYear ? '#15803d' : '#0f172a'}
                        fontSize={isActiveYear ? 12 : 11}
                        fontWeight={isActiveYear ? 'extrabold' : 'bold'}
                        fontFamily="monospace"
                      >
                        {formatAngka(pt.score)}
                      </text>
                      <text
                        x={pt.x}
                        y="155"
                        textAnchor="middle"
                        fill={isActiveYear ? '#0f172a' : '#64748b'}
                        fontSize="11"
                        fontWeight={isActiveYear ? 'bold' : 'normal'}
                        fontFamily="sans-serif"
                      >
                        {pt.year}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* HASIL ISPU TIAP HARI / FIRST RELEASE AQMS (Under Tren Capaian IKLH) */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3.5">
            {/* Header: Title, Live Status & Navigation to IKU/ISPU Tab */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide bg-emerald-100 text-emerald-800 border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                    First Release Harian AQMS
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Permen LHK No. P.14/2020
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Wind className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Hasil ISPU Tiap Hari & First Release Stasiun Kasongan</span>
                </h3>
              </div>

              <button
                onClick={() => onNavigateTab('iku')}
                className="self-start sm:self-auto inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
                title="Buka form kualitas udara untuk melihat seluruh riwayat harian dan input data"
              >
                <span>Detail ISPU Lengkap</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {latestIspu && latestIspuInfo ? (
              <>
                {/* 1. Hero First Release Card (Today's / Latest Reading) */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 bg-slate-50/90 p-3.5 rounded-xl border border-slate-200">
                  {/* Left: Big Score & Status (4 cols) */}
                  <div className="md:col-span-4 bg-white rounded-lg p-3 border border-slate-200 shadow-2xs flex flex-col justify-between">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 pb-1.5 border-b border-slate-100">
                      <span className="font-semibold text-slate-700">Rilis Resmi Hari Ini:</span>
                      <span className="font-mono text-emerald-700 font-bold flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {latestIspu.waktuPantau}
                      </span>
                    </div>

                    <div className="py-2.5 flex items-baseline justify-between">
                      <div>
                        <div className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-slate-900">
                          {latestIspu.nilaiIspu}
                        </div>
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                          Skor Indeks ISPU
                        </div>
                      </div>

                      <div className="text-right">
                        <span className={`inline-block px-2.5 py-1 rounded-md text-xs font-black text-white shadow-2xs ${latestIspuInfo.bgClass}`}>
                          {latestIspu.kategori}
                        </span>
                        <div className="text-[10px] text-slate-600 font-mono mt-1 font-semibold">
                          Kritis: <span className="font-bold text-rose-600">{latestIspu.parameterKritis}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-[10px] text-slate-500 flex items-center justify-between pt-1.5 border-t border-slate-100">
                      <span className="truncate max-w-[130px] font-medium text-slate-600">{latestIspu.stasiun}</span>
                      <span className="font-mono font-bold text-slate-800">{latestIspu.tanggal}</span>
                    </div>
                  </div>

                  {/* Right: 6 Parameters & Health Note (8 cols) */}
                  <div className="md:col-span-8 flex flex-col justify-between space-y-2.5">
                    {/* Parameter concentrations grid */}
                    <div>
                      <div className="flex items-center justify-between mb-1 text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                        <span>Konsentrasi Polutan Udara Ambien:</span>
                        <span className="text-[9px] text-slate-400 font-normal">Sensor Real-Time AQMS</span>
                      </div>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                        <div className="bg-white rounded p-1.5 border border-slate-200 text-center shadow-2xs">
                          <div className="text-[9px] font-bold text-slate-500">PM2.5</div>
                          <div className="text-xs font-mono font-bold text-slate-900">{latestIspu.pm25 ?? '-'}</div>
                          <div className="text-[8px] text-slate-400">µg/m³</div>
                        </div>
                        <div className="bg-white rounded p-1.5 border border-slate-200 text-center shadow-2xs">
                          <div className="text-[9px] font-bold text-slate-500">PM10</div>
                          <div className="text-xs font-mono font-bold text-slate-900">{latestIspu.pm10 ?? '-'}</div>
                          <div className="text-[8px] text-slate-400">µg/m³</div>
                        </div>
                        <div className="bg-white rounded p-1.5 border border-slate-200 text-center shadow-2xs">
                          <div className="text-[9px] font-bold text-slate-500">SO2</div>
                          <div className="text-xs font-mono font-bold text-slate-900">{latestIspu.so2 ?? '-'}</div>
                          <div className="text-[8px] text-slate-400">µg/m³</div>
                        </div>
                        <div className="bg-white rounded p-1.5 border border-slate-200 text-center shadow-2xs">
                          <div className="text-[9px] font-bold text-slate-500">CO</div>
                          <div className="text-xs font-mono font-bold text-slate-900">{latestIspu.co ?? '-'}</div>
                          <div className="text-[8px] text-slate-400">µg/m³</div>
                        </div>
                        <div className="bg-white rounded p-1.5 border border-slate-200 text-center shadow-2xs">
                          <div className="text-[9px] font-bold text-slate-500">O3</div>
                          <div className="text-xs font-mono font-bold text-slate-900">{latestIspu.o3 ?? '-'}</div>
                          <div className="text-[8px] text-slate-400">µg/m³</div>
                        </div>
                        <div className="bg-white rounded p-1.5 border border-slate-200 text-center shadow-2xs">
                          <div className="text-[9px] font-bold text-slate-500">NO2</div>
                          <div className="text-xs font-mono font-bold text-slate-900">{latestIspu.no2 ?? '-'}</div>
                          <div className="text-[8px] text-slate-400">µg/m³</div>
                        </div>
                      </div>
                    </div>

                    {/* Meteorological and Health Note */}
                    <div className={`p-2.5 rounded-lg border text-[11px] flex items-start gap-2 shadow-2xs ${latestIspuInfo.lightBgClass} ${latestIspuInfo.borderClass} ${latestIspuInfo.textClass}`}>
                      <CloudSun className="w-4 h-4 shrink-0 mt-0.5" />
                      <div className="leading-snug">
                        <span className="font-bold">Kondisi: {latestIspu.cuaca || 'Cerah'} ({latestIspu.suhuC ?? 30.1}°C, Kelembaban {latestIspu.kelembabanPersen ?? 78}%).</span>{' '}
                        <span>{latestIspuInfo.recommendation}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Strip Hasil Tiap Hari (7 Hari Terakhir) */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      Hasil Pemantauan ISPU Tiap Hari (7 Hari Terakhir)
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Klik salah satu hari untuk detail
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
                    {recent7Days.map((item, idx) => {
                      const info = getIspuClassification(item.nilaiIspu);
                      const dateParts = item.tanggal.split('-');
                      const dayStr = `${dateParts[2]}/${dateParts[1]}`;
                      const isToday = idx === 0;

                      return (
                        <div
                          key={item.id}
                          onClick={() => onNavigateTab('iku')}
                          className={`p-2 rounded-lg border text-center transition-all cursor-pointer hover:shadow-xs hover:border-slate-300 ${
                            isToday ? 'bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-400/40' : 'bg-white border-slate-200'
                          }`}
                          title={`${item.tanggal}: ISPU ${item.nilaiIspu} (${item.kategori}), Kritis: ${item.parameterKritis}`}
                        >
                          <div className="flex items-center justify-center gap-1 mb-1">
                            <span className="text-[10px] font-mono text-slate-500 font-bold">{dayStr}</span>
                            {isToday && (
                              <span className="text-[8px] bg-emerald-600 text-white font-black px-1 py-0.2 rounded">
                                Rilis 1
                              </span>
                            )}
                          </div>

                          <div className="text-base sm:text-lg font-black font-mono text-slate-900 leading-none my-1">
                            {item.nilaiIspu}
                          </div>

                          <div className="my-1 flex justify-center">
                            <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold text-white ${info.bgClass}`}>
                              {item.kategori}
                            </span>
                          </div>

                          <div className="text-[9px] font-mono text-slate-500 truncate mt-1">
                            {item.parameterKritis} · {item.cuaca?.split(' ')[0] || 'Cerah'}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Aggregate Summary Bar */}
                  <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium text-[10px]">
                        Rata-rata: <strong className="font-mono text-slate-900">{avgIspu}</strong> ({avgIspuInfo.category})
                      </span>
                      <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded font-medium text-[10px]">
                        Baik: <strong className="font-mono">{countBaik}</strong> hari
                      </span>
                      <span className="bg-blue-50 text-blue-800 px-2 py-0.5 rounded font-medium text-[10px]">
                        Sedang: <strong className="font-mono">{countSedang}</strong> hari
                      </span>
                      {countTidakSehat > 0 && (
                        <span className="bg-amber-50 text-amber-800 px-2 py-0.5 rounded font-medium text-[10px]">
                          Tdk Sehat: <strong className="font-mono">{countTidakSehat}</strong> hari
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => onNavigateTab('iku')}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                    >
                      <span>Lihat Seluruh {ispuList.length} Hari di Tab Kualitas Udara</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-6 text-center text-xs text-slate-400">
                Belum ada data rekaman ISPU harian untuk tahun {year}.
              </div>
            )}
          </div>

          {/* Bottom Row: 2 Split Cards (Status Program & Pengaduan Masyarakat) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Bottom Card 1: Status Program dan Kegiatan (Donut Chart) */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <h3 className="text-xs font-bold text-slate-900 mb-3">
                Status Program dan Kegiatan
              </h3>

              <div className="flex items-center justify-between gap-3">
                {/* Donut graphic with SVG */}
                <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    {/* Gray track */}
                    <circle cx="50" cy="50" r="38" fill="none" stroke="#e2e8f0" strokeWidth="16" />
                    {/* Selesai: Green 56% -> dasharray = 133, circumference ~ 238.7 */}
                    <circle
                      cx="50"
                      cy="50"
                      r="38"
                      fill="none"
                      stroke="#16a34a"
                      strokeWidth="16"
                      strokeDasharray="133 239"
                      strokeDashoffset="0"
                    />
                    {/* Berjalan: Yellow 31% -> dasharray = 74 */}
                    <circle
                      cx="50"
                      cy="50"
                      r="38"
                      fill="none"
                      stroke="#eab308"
                      strokeWidth="16"
                      strokeDasharray="74 239"
                      strokeDashoffset="-133"
                    />
                    {/* Perencanaan: Slate/Gray 13% -> dasharray = 31 */}
                    <circle
                      cx="50"
                      cy="50"
                      r="38"
                      fill="none"
                      stroke="#64748b"
                      strokeWidth="16"
                      strokeDasharray="31 239"
                      strokeDashoffset="-207"
                    />
                  </svg>

                  {/* Center Text: "32 Kegiatan" */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none">
                    <span className="text-lg font-black font-mono text-slate-900">32</span>
                    <span className="text-[10px] font-semibold text-slate-500 mt-0.5">Kegiatan</span>
                  </div>
                </div>

                {/* Donut Legend */}
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-xs bg-[#16a34a] shrink-0" />
                    <span className="text-slate-700 font-medium">Selesai: <strong>18 (56%)</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-xs bg-[#eab308] shrink-0" />
                    <span className="text-slate-700 font-medium">Berjalan: <strong>10 (31%)</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-xs bg-[#64748b] shrink-0" />
                    <span className="text-slate-700 font-medium">Perencanaan: <strong>4 (13%)</strong></span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Card 2: Pengaduan Masyarakat (Bar Chart) */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <h3 className="text-xs font-bold text-slate-900 mb-3">
                Pengaduan Masyarakat
              </h3>

              {/* Bar Chart SVG */}
              <div className="w-full h-28 relative">
                <svg viewBox="0 0 240 100" className="w-full h-full overflow-visible" fill="none">
                  {/* Baseline */}
                  <line x1="10" y1="80" x2="230" y2="80" stroke="#e2e8f0" strokeWidth="1" />

                  {pengaduanBars.map((bar, idx) => {
                    const barCount = pengaduanBars.length;
                    const slotWidth = 216 / barCount;
                    const rectWidth = Math.min(28, slotWidth - 10);
                    const x = 12 + idx * slotWidth + (slotWidth - rectWidth) / 2;
                    const height = Math.max(8, Math.round((bar.count / maxPengaduanCount) * 60));
                    const y = 80 - height;
                    const centerX = x + rectWidth / 2;
                    const isActiveYear = bar.year === year;
                    const barColor = isActiveYear ? '#16a34a' : idx === 0 ? '#475569' : '#64748b';
                    return (
                      <g key={bar.year}>
                        <rect x={x} y={y} width={rectWidth} height={height} fill={barColor} rx="3" />
                        <text
                          x={centerX}
                          y={y - 6}
                          textAnchor="middle"
                          fill={isActiveYear ? '#16a34a' : '#0f172a'}
                          fontSize="11"
                          fontWeight={isActiveYear ? 'extrabold' : 'bold'}
                          fontFamily="monospace"
                        >
                          {bar.count}
                        </text>
                        <text
                          x={centerX}
                          y="94"
                          textAnchor="middle"
                          fill={isActiveYear ? '#0f172a' : '#64748b'}
                          fontSize="10"
                          fontWeight={isActiveYear ? 'bold' : 'normal'}
                        >
                          {bar.year}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

          </div>

          {/* Banner Realisasi Anggaran Keuangan & Fisik Tahunan */}
          <div
            onClick={() => onNavigateTab('realisasi-anggaran')}
            className="bg-linear-to-r from-emerald-800 to-teal-900 text-white rounded-xl p-3.5 shadow-xs flex items-center justify-between cursor-pointer hover:opacity-95 transition-all"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/10 rounded-lg">
                <TrendingUp className="w-5 h-5 text-emerald-300" />
              </div>
              <div>
                <div className="text-xs font-bold text-emerald-200 uppercase tracking-wider">
                  Realisasi Anggaran Pertahun (DPA DLH {year})
                </div>
                <div className="text-sm font-semibold text-white mt-0.5">
                  Capaian Keuangan:{' '}
                  <span className="font-mono font-bold text-emerald-300">
                    {data.realisasiAnggaranTahunan ? `${data.realisasiAnggaranTahunan.capaianKeuanganTotal}%` : '97,40%'}
                  </span>{' '}
                  · Capaian Fisik:{' '}
                  <span className="font-mono font-bold text-emerald-300">
                    {data.realisasiAnggaranTahunan ? `${data.realisasiAnggaranTahunan.capaianFisikTotal}%` : '99,50%'}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 text-xs font-semibold text-emerald-200">
              <span>Buka Rincian Bulanan</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>

        </div>

      </div>

      {/* Jumlah Pengunjung Setiap Hari (Beranda Bagian Paling Bawah) */}
      <DailyVisitorSection />

    </div>
  );
};
