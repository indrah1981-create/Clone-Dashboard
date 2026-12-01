import React, { useState, useMemo } from 'react';
import {
  Wind,
  Activity,
  Calendar,
  Filter,
  Plus,
  Trash2,
  Edit2,
  Download,
  Search,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Info,
  Clock,
  MapPin,
  Thermometer,
  Droplets,
  CloudSun,
  ShieldCheck,
  ChevronRight,
  TrendingUp,
  BarChart3,
  X,
  FileSpreadsheet,
  Globe,
  RefreshCw,
  ExternalLink,
  Minus,
  Maximize2,
  Minimize2,
  Lock
} from 'lucide-react';
import { IndicatorRow, IspuHarianData, IspuCategory } from '../../types/dlh';
import { formatAngka, getIspuClassification } from '../../utils/calculations';
import { VisitorModeBanner } from '../common/VisitorModeBanner';
import { ExcelTemplateActions } from '../common/ExcelTemplateActions';
import { ExcelTemplateConfig } from '../../utils/excelTemplateHelpers';

interface KualitasUdaraTabProps {
  ikuList: IndicatorRow[];
  ispuHarianList?: IspuHarianData[];
  year: number;
  isAdmin?: boolean;
  onOpenLogin?: () => void;
  onUpdateIkuList: (items: IndicatorRow[]) => void;
  onUpdateIspuList: (items: IspuHarianData[]) => void;
}

export const KualitasUdaraTab: React.FC<KualitasUdaraTabProps> = ({
  ikuList,
  ispuHarianList = [],
  year,
  isAdmin = false,
  onOpenLogin,
  onUpdateIkuList,
  onUpdateIspuList
}) => {
  // Main Sub-form Toggle: 'iku' | 'ispu' | 'siapi' | 'sipongi'
  const [subForm, setSubForm] = useState<'iku' | 'ispu' | 'siapi' | 'sipongi'>('ispu');

  // Minimalist embedded window state for SIAPI Katingan
  const SIAPI_URL = 'https://siapi.katingankab.go.id/';
  const [siapiMinimized, setSiapiMinimized] = useState(false);
  const [siapiWindowSize, setSiapiWindowSize] = useState<'mini' | 'standar' | 'luas'>('mini');
  const [siapiReloadKey, setSiapiReloadKey] = useState(0);
  const [siapiLoading, setSiapiLoading] = useState(true);

  // Minimalist embedded window state for SiPongi+ Gakkum Kehutanan (Sub-Form 4)
  const SIPONGI_URL = 'https://sipongi.gakkum.kehutanan.go.id/peta';
  const [sipongiMinimized, setSipongiMinimized] = useState(false);
  const [sipongiWindowSize, setSipongiWindowSize] = useState<'mini' | 'standar' | 'luas'>('mini');
  const [sipongiReloadKey, setSipongiReloadKey] = useState(0);
  const [sipongiLoading, setSipongiLoading] = useState(true);

  // ==========================================
  // STATE: SUB-FORM 1 (IKU LOKASI / TAHUNAN)
  // ==========================================
  const [ikuSearch, setIkuSearch] = useState('');
  const [editingIkuId, setEditingIkuId] = useState<string | null>(null);
  const [showIkuModal, setShowIkuModal] = useState(false);
  const [ikuNama, setIkuNama] = useState('');
  const [ikuTarget, setIkuTarget] = useState<number | ''>('');
  const [ikuRealisasi, setIkuRealisasi] = useState<number | ''>('');
  const [ikuKeterangan, setIkuKeterangan] = useState('');

  // Calculations for IKU
  const totalIkuTarget = ikuList.reduce((acc, c) => acc + (c.target || 0), 0);
  const totalIkuRealisasi = ikuList.reduce((acc, c) => acc + (c.realisasi || 0), 0);
  const avgIkuTarget = ikuList.length > 0 ? Number((totalIkuTarget / ikuList.length).toFixed(2)) : 0;
  const avgIkuRealisasi = ikuList.length > 0 ? Number((totalIkuRealisasi / ikuList.length).toFixed(2)) : 0;
  const ikuPercentage = avgIkuTarget > 0 ? Number(((avgIkuRealisasi / avgIkuTarget) * 100).toFixed(2)) : 0;

  const filteredIkuList = useMemo(() => {
    return ikuList.filter(
      (item) =>
        item.nama.toLowerCase().includes(ikuSearch.toLowerCase()) ||
        (item.keterangan || '').toLowerCase().includes(ikuSearch.toLowerCase())
    );
  }, [ikuList, ikuSearch]);

  const handleOpenAddIku = () => {
    setEditingIkuId(null);
    setIkuNama('');
    setIkuTarget('');
    setIkuRealisasi('');
    setIkuKeterangan('');
    setShowIkuModal(true);
  };

  const handleOpenEditIku = (item: IndicatorRow) => {
    setEditingIkuId(item.id);
    setIkuNama(item.nama);
    setIkuTarget(item.target);
    setIkuRealisasi(item.realisasi);
    setIkuKeterangan(item.keterangan || '');
    setShowIkuModal(true);
  };

  const handleDeleteIku = (id: string) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus titik uji IKU ini?')) {
      onUpdateIkuList(ikuList.filter((it) => it.id !== id));
    }
  };

  const handleSubmitIku = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ikuNama.trim() || ikuTarget === '' || ikuRealisasi === '') return;
    const numTarget = Number(ikuTarget);
    const numRealisasi = Number(ikuRealisasi);
    const persentase = numTarget > 0 ? Number(((numRealisasi / numTarget) * 100).toFixed(2)) : 0;

    if (editingIkuId) {
      onUpdateIkuList(
        ikuList.map((it) =>
          it.id === editingIkuId
            ? { ...it, nama: ikuNama, target: numTarget, realisasi: numRealisasi, persentase, keterangan: ikuKeterangan }
            : it
        )
      );
    } else {
      const newItem: IndicatorRow = {
        id: `iku-${Date.now()}`,
        nama: ikuNama,
        target: numTarget,
        realisasi: numRealisasi,
        persentase,
        keterangan: ikuKeterangan,
        satuan: 'Indeks'
      };
      onUpdateIkuList([...ikuList, newItem]);
    }
    setShowIkuModal(false);
    setEditingIkuId(null);
  };

  // ==========================================
  // STATE: SUB-FORM 2 (ISPU HARIAN)
  // ==========================================
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [ispuSearch, setIspuSearch] = useState('');
  const [quickDaysRange, setQuickDaysRange] = useState<'all' | '7' | '30'>('all');

  // Modal form states
  const [showIspuModal, setShowIspuModal] = useState(false);
  const [editingIspuId, setEditingIspuId] = useState<string | null>(null);
  const [ispuTanggal, setIspuTanggal] = useState<string>(() => {
    const today = new Date();
    return `${year}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  });
  const [ispuWaktu, setIspuWaktu] = useState('15:00 WIB');
  const [ispuStasiun, setIspuStasiun] = useState('Stasiun AQMS Kasongan');
  const [ispuNilai, setIspuNilai] = useState<number | ''>(42);
  const [ispuParamKritis, setIspuParamKritis] = useState('PM2.5');
  const [ispuPm25, setIspuPm25] = useState<number | ''>(12.5);
  const [ispuPm10, setIspuPm10] = useState<number | ''>(24.0);
  const [ispuSo2, setIspuSo2] = useState<number | ''>(14.0);
  const [ispuCo, setIspuCo] = useState<number | ''>(540);
  const [ispuO3, setIspuO3] = useState<number | ''>(32.0);
  const [ispuNo2, setIspuNo2] = useState<number | ''>(15.5);
  const [ispuSuhu, setIspuSuhu] = useState<number | ''>(30.5);
  const [ispuKelembaban, setIspuKelembaban] = useState<number | ''>(76);
  const [ispuCuaca, setIspuCuaca] = useState('Cerah Berawan');
  const [ispuKeterangan, setIspuKeterangan] = useState('Pengukuran otomatis Stasiun AQMS Kasongan');

  // Sorted and filtered ISPU list
  const sortedIspuList = useMemo(() => {
    return [...ispuHarianList].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  }, [ispuHarianList]);

  const filteredIspuList = useMemo(() => {
    return sortedIspuList.filter((item) => {
      // Month filter
      if (selectedMonth !== 'all') {
        const itemMonth = item.tanggal.split('-')[1];
        if (itemMonth !== selectedMonth) return false;
      }
      // Category filter
      if (selectedCategory !== 'all' && item.kategori !== selectedCategory) {
        return false;
      }
      // Search
      if (ispuSearch.trim()) {
        const q = ispuSearch.toLowerCase();
        const match =
          item.tanggal.toLowerCase().includes(q) ||
          item.stasiun.toLowerCase().includes(q) ||
          item.parameterKritis.toLowerCase().includes(q) ||
          item.kategori.toLowerCase().includes(q) ||
          (item.cuaca || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [sortedIspuList, selectedMonth, selectedCategory, ispuSearch]);

  // Quick range slice
  const displayIspuList = useMemo(() => {
    if (quickDaysRange === '7') return filteredIspuList.slice(0, 7);
    if (quickDaysRange === '30') return filteredIspuList.slice(0, 30);
    return filteredIspuList;
  }, [filteredIspuList, quickDaysRange]);

  // Statistics for ISPU
  const totalHariPantau = ispuHarianList.length;
  const countBaik = ispuHarianList.filter((it) => it.kategori === 'Baik').length;
  const countSedang = ispuHarianList.filter((it) => it.kategori === 'Sedang').length;
  const countTidakSehat = ispuHarianList.filter((it) => it.kategori === 'Tidak Sehat').length;
  const countSangatTidakSehat = ispuHarianList.filter((it) => it.kategori === 'Sangat Tidak Sehat').length;
  const countBerbahaya = ispuHarianList.filter((it) => it.kategori === 'Berbahaya').length;

  const avgIspuScore =
    totalHariPantau > 0
      ? Number((ispuHarianList.reduce((acc, it) => acc + it.nilaiIspu, 0) / totalHariPantau).toFixed(1))
      : 0;
  const avgIspuInfo = getIspuClassification(avgIspuScore);

  // Latest reading (Hari ini / Pembacaan Terakhir)
  const latestIspu = sortedIspuList.length > 0 ? sortedIspuList[0] : null;
  const latestInfo = latestIspu ? getIspuClassification(latestIspu.nilaiIspu) : null;

  // Live preview for Modal
  const modalIspuValue = typeof ispuNilai === 'number' ? ispuNilai : 0;
  const modalClassification = getIspuClassification(modalIspuValue);

  const handleOpenAddIspu = () => {
    setEditingIspuId(null);
    const today = new Date();
    setIspuTanggal(`${year}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`);
    setIspuWaktu('15:00 WIB');
    setIspuStasiun('Stasiun AQMS Kasongan');
    setIspuNilai(40);
    setIspuParamKritis('PM2.5');
    setIspuPm25(12.0);
    setIspuPm10(23.0);
    setIspuSo2(14.0);
    setIspuCo(520);
    setIspuO3(31.0);
    setIspuNo2(15.0);
    setIspuSuhu(30.0);
    setIspuKelembaban(78);
    setIspuCuaca('Cerah Berawan');
    setIspuKeterangan('Pengukuran harian stasiun pemantau kualitas udara ambien');
    setShowIspuModal(true);
  };

  const handleOpenEditIspu = (item: IspuHarianData) => {
    setEditingIspuId(item.id);
    setIspuTanggal(item.tanggal);
    setIspuWaktu(item.waktuPantau);
    setIspuStasiun(item.stasiun);
    setIspuNilai(item.nilaiIspu);
    setIspuParamKritis(item.parameterKritis);
    setIspuPm25(item.pm25 ?? '');
    setIspuPm10(item.pm10 ?? '');
    setIspuSo2(item.so2 ?? '');
    setIspuCo(item.co ?? '');
    setIspuO3(item.o3 ?? '');
    setIspuNo2(item.no2 ?? '');
    setIspuSuhu(item.suhuC ?? '');
    setIspuKelembaban(item.kelembabanPersen ?? '');
    setIspuCuaca(item.cuaca || 'Cerah');
    setIspuKeterangan(item.keterangan || '');
    setShowIspuModal(true);
  };

  const handleDeleteIspu = (id: string) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus data harian ISPU ini?')) {
      onUpdateIspuList(ispuHarianList.filter((it) => it.id !== id));
    }
  };

  const handleSubmitIspu = (e: React.FormEvent) => {
    e.preventDefault();
    if (ispuNilai === '' || !ispuTanggal.trim()) return;

    const numIspu = Number(ispuNilai);
    const classification = getIspuClassification(numIspu);

    const payload: IspuHarianData = {
      id: editingIspuId || `ispu-${Date.now()}`,
      tanggal: ispuTanggal,
      waktuPantau: ispuWaktu || '15:00 WIB',
      stasiun: ispuStasiun || 'Stasiun AQMS Kasongan',
      nilaiIspu: numIspu,
      parameterKritis: ispuParamKritis,
      kategori: classification.category,
      pm25: ispuPm25 === '' ? undefined : Number(ispuPm25),
      pm10: ispuPm10 === '' ? undefined : Number(ispuPm10),
      so2: ispuSo2 === '' ? undefined : Number(ispuSo2),
      co: ispuCo === '' ? undefined : Number(ispuCo),
      o3: ispuO3 === '' ? undefined : Number(ispuO3),
      no2: ispuNo2 === '' ? undefined : Number(ispuNo2),
      suhuC: ispuSuhu === '' ? undefined : Number(ispuSuhu),
      kelembabanPersen: ispuKelembaban === '' ? undefined : Number(ispuKelembaban),
      cuaca: ispuCuaca,
      keterangan: ispuKeterangan,
      rekomendasiKesehatan: classification.recommendation
    };

    if (editingIspuId) {
      onUpdateIspuList(ispuHarianList.map((it) => (it.id === editingIspuId ? payload : it)));
    } else {
      onUpdateIspuList([payload, ...ispuHarianList]);
    }
    setShowIspuModal(false);
    setEditingIspuId(null);
  };

  const handleExportIspuCsv = () => {
    const headers = [
      'Tanggal',
      'Waktu',
      'Stasiun AQMS',
      'Nilai ISPU',
      'Kategori',
      'Parameter Kritis',
      'PM2.5 (ug/m3)',
      'PM10 (ug/m3)',
      'SO2 (ug/m3)',
      'CO (ug/m3)',
      'O3 (ug/m3)',
      'NO2 (ug/m3)',
      'Suhu (C)',
      'Kelembaban (%)',
      'Cuaca',
      'Rekomendasi Kesehatan'
    ];
    const rows = sortedIspuList.map((r) => [
      `"${r.tanggal}"`,
      `"${r.waktuPantau}"`,
      `"${r.stasiun}"`,
      r.nilaiIspu,
      `"${r.kategori}"`,
      `"${r.parameterKritis}"`,
      r.pm25 ?? '',
      r.pm10 ?? '',
      r.so2 ?? '',
      r.co ?? '',
      r.o3 ?? '',
      r.no2 ?? '',
      r.suhuC ?? '',
      r.kelembabanPersen ?? '',
      `"${r.cuaca ?? ''}"`,
      `"${r.rekomendasiKesehatan ?? ''}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ISPU_Harian_Katingan_${year}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Excel Config for Sub-Form 1: IKU Tahunan / Lokasi
  const excelIkuConfig: ExcelTemplateConfig<IndicatorRow> = {
    templateName: `Template_IKU_Kualitas_Udara_${year}`,
    sheetName: 'Data_IKU_Katingan',
    columns: [
      { header: 'Nama Titik / Lokasi Kawasan', key: 'nama', example: 'Kawasan Perkantoran Pemkab Katingan' },
      { header: 'Target', key: 'target', example: 88.00, type: 'number' },
      { header: 'Realisasi', key: 'realisasi', example: 91.20, type: 'number' },
      { header: 'Keterangan', key: 'keterangan', example: 'Kualitas udara bersih parameter SO2 & NO2 rendah' }
    ],
    sampleRows: ikuList.slice(0, 3).map((it) => ({
      nama: it.nama,
      target: it.target,
      realisasi: it.realisasi,
      keterangan: it.keterangan || ''
    })),
    mapRowToItem: (row) => {
      const namaVal = String(row.nama || '').trim();
      if (!namaVal) return null;
      const targetVal = parseFloat(row.target) || 0;
      const realisasiVal = parseFloat(row.realisasi) || 0;
      const persentase = targetVal > 0 ? Number(((realisasiVal / targetVal) * 100).toFixed(2)) : 0;
      return {
        id: `iku-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        nama: namaVal,
        target: targetVal,
        realisasi: realisasiVal,
        persentase,
        keterangan: String(row.keterangan || '').trim(),
        satuan: 'Indeks'
      };
    }
  };

  const handleIkuLoadedFromExcel = (newItems: IndicatorRow[], mode: 'replace' | 'append') => {
    if (mode === 'replace') {
      onUpdateIkuList(newItems);
    } else {
      onUpdateIkuList([...ikuList, ...newItems]);
    }
  };

  // Excel Config for Sub-Form 2: ISPU Harian
  const excelIspuConfig: ExcelTemplateConfig<IspuHarianData> = {
    templateName: `Template_ISPU_Harian_${year}`,
    sheetName: 'Data_ISPU_Harian',
    columns: [
      { header: 'Tanggal (YYYY-MM-DD)', key: 'tanggal', example: `${year}-10-25` },
      { header: 'Waktu Pantau', key: 'waktuPantau', example: '15:00 WIB' },
      { header: 'Stasiun AQMS', key: 'stasiun', example: 'Stasiun AQMS Kasongan' },
      { header: 'Nilai ISPU', key: 'nilaiIspu', example: 42, type: 'number' },
      { header: 'Parameter Kritis', key: 'parameterKritis', example: 'PM2.5' },
      { header: 'PM2.5 (ug/m3)', key: 'pm25', example: 12.5, type: 'number' },
      { header: 'PM10 (ug/m3)', key: 'pm10', example: 24.0, type: 'number' },
      { header: 'SO2 (ug/m3)', key: 'so2', example: 14.0, type: 'number' },
      { header: 'CO (ug/m3)', key: 'co', example: 540, type: 'number' },
      { header: 'O3 (ug/m3)', key: 'o3', example: 32.0, type: 'number' },
      { header: 'NO2 (ug/m3)', key: 'no2', example: 15.5, type: 'number' },
      { header: 'Suhu Udara (C)', key: 'suhuC', example: 30.5, type: 'number' },
      { header: 'Kelembaban (%)', key: 'kelembabanPersen', example: 76, type: 'number' },
      { header: 'Cuaca', key: 'cuaca', example: 'Cerah Berawan' },
      { header: 'Keterangan', key: 'keterangan', example: 'Pemantauan otomatis Stasiun AQMS Kasongan' }
    ],
    sampleRows: (ispuHarianList || []).slice(0, 3).map((it) => ({
      tanggal: it.tanggal,
      waktuPantau: it.waktuPantau,
      stasiun: it.stasiun,
      nilaiIspu: it.nilaiIspu,
      parameterKritis: it.parameterKritis,
      pm25: it.pm25 ?? '',
      pm10: it.pm10 ?? '',
      so2: it.so2 ?? '',
      co: it.co ?? '',
      o3: it.o3 ?? '',
      no2: it.no2 ?? '',
      suhuC: it.suhuC ?? '',
      kelembabanPersen: it.kelembabanPersen ?? '',
      cuaca: it.cuaca ?? '',
      keterangan: it.keterangan ?? ''
    })),
    mapRowToItem: (row) => {
      const tanggalVal = String(row.tanggal || '').trim();
      if (!tanggalVal) return null;
      const ispuVal = parseInt(row.nilaiIspu) || 0;
      const classification = getIspuClassification(ispuVal);
      return {
        id: `ispu-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        tanggal: tanggalVal,
        waktuPantau: String(row.waktuPantau || '15:00 WIB').trim(),
        stasiun: String(row.stasiun || 'Stasiun AQMS Kasongan').trim(),
        nilaiIspu: ispuVal,
        parameterKritis: String(row.parameterKritis || 'PM2.5').trim(),
        kategori: classification.category,
        pm25: row.pm25 !== '' && row.pm25 !== undefined ? parseFloat(row.pm25) : undefined,
        pm10: row.pm10 !== '' && row.pm10 !== undefined ? parseFloat(row.pm10) : undefined,
        so2: row.so2 !== '' && row.so2 !== undefined ? parseFloat(row.so2) : undefined,
        co: row.co !== '' && row.co !== undefined ? parseFloat(row.co) : undefined,
        o3: row.o3 !== '' && row.o3 !== undefined ? parseFloat(row.o3) : undefined,
        no2: row.no2 !== '' && row.no2 !== undefined ? parseFloat(row.no2) : undefined,
        suhuC: row.suhuC !== '' && row.suhuC !== undefined ? parseFloat(row.suhuC) : undefined,
        kelembabanPersen: row.kelembabanPersen !== '' && row.kelembabanPersen !== undefined ? parseFloat(row.kelembabanPersen) : undefined,
        cuaca: String(row.cuaca || 'Cerah').trim(),
        keterangan: String(row.keterangan || '').trim(),
        rekomendasiKesehatan: classification.recommendation
      };
    }
  };

  const handleIspuLoadedFromExcel = (newItems: IspuHarianData[], mode: 'replace' | 'append') => {
    if (mode === 'replace') {
      onUpdateIspuList(newItems);
    } else {
      onUpdateIspuList([...newItems, ...(ispuHarianList || [])]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Visitor Banner if not logged in */}
      {!isAdmin && (
        <VisitorModeBanner
          formName="Kualitas Udara (IKU & ISPU Harian)"
          isAdmin={isAdmin}
          onOpenLogin={onOpenLogin}
        />
      )}

      {/* Main Header Card with DLH Identity */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2 py-0.5 rounded text-[11px] font-bold tracking-wide uppercase bg-emerald-100 text-emerald-800 border border-emerald-200">
                Pilar Lingkungan III
              </span>
              <span className="text-xs font-semibold text-slate-500">
                Tahun Kinerja {year}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
              <Wind className="w-6 h-6 text-emerald-600 shrink-0" />
              <span>III. Pengukuran Kualitas Udara (IKU & ISPU)</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-3xl leading-relaxed">
              Pemantauan mutu udara ambien Kabupaten Katingan secara berkala melalui sub-form terintegrasi:
              perhitungan IKU tahunan, pemantauan ISPU harian stasiun AQMS Kasongan, Portal SIAPI Katingan, serta Peta SiPongi+ Gakkum Kehutanan.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Mode Admin Aktif
              </span>
            ) : (
              <button
                onClick={onOpenLogin}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300 transition-colors"
              >
                Login Admin untuk Input
              </button>
            )}
          </div>
        </div>

        {/* Sub-Form Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 pt-4">
          <button
            onClick={() => setSubForm('ispu')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-all ${
              subForm === 'ispu'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Sub-Form 2: ISPU Harian (AQMS Per Hari)</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
              subForm === 'ispu' ? 'bg-emerald-800 text-emerald-100' : 'bg-slate-200 text-slate-600'
            }`}>
              {ispuHarianList.length} Hari
            </span>
          </button>

          <button
            onClick={() => setSubForm('iku')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-all ${
              subForm === 'iku'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            <Wind className="w-4 h-4" />
            <span>Sub-Form 1: Indeks Kualitas Udara (IKU Tahunan)</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
              subForm === 'iku' ? 'bg-emerald-800 text-emerald-100' : 'bg-slate-200 text-slate-600'
            }`}>
              {ikuList.length} Lokasi
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubForm('siapi');
              setSiapiMinimized(false);
            }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              subForm === 'siapi'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>Sub-Form 3: Portal SIAPI Katingan</span>
            <span className={`text-[10px] font-mono ${
              subForm === 'siapi' ? 'text-emerald-100' : 'text-slate-500'
            }`}>
              siapi.katingankab.go.id
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubForm('sipongi');
              setSipongiMinimized(false);
            }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              subForm === 'sipongi'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            <Flame className="w-4 h-4" />
            <span>Sub-Form 4: Peta SiPongi+ Gakkum</span>
            <span className={`text-[10px] font-mono ${
              subForm === 'sipongi' ? 'text-emerald-100' : 'text-slate-500'
            }`}>
              sipongi.gakkum.kehutanan.go.id/peta
            </span>
          </button>
        </div>
      </div>

      {/* =========================================================
          SUB-FORM 1: INDEKS KUALITAS UDARA (IKU TAHUNAN / LOKASI)
         ========================================================= */}
      {subForm === 'iku' && (
        <div className="space-y-5 animate-in fade-in duration-200">
          {/* IKU Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Target Rata-Rata IKU
              </span>
              <div className="text-2xl font-black text-slate-900 font-mono">
                {formatAngka(avgIkuTarget)}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Target agregat DLH Katingan {year}</p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Realisasi Rata-Rata IKU
              </span>
              <div className="text-2xl font-black text-emerald-700 font-mono">
                {formatAngka(avgIkuRealisasi)}
              </div>
              <p className="text-[11px] text-emerald-600 font-medium mt-1">
                {avgIkuRealisasi >= 80 ? 'Kategori Sangat Baik' : avgIkuRealisasi >= 70 ? 'Kategori Baik' : 'Kategori Sedang'}
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Capaian Target (%)
              </span>
              <div className="text-2xl font-black text-teal-700 font-mono">
                {formatAngka(ikuPercentage)}%
              </div>
              <p className="text-[11px] text-teal-600 font-medium mt-1">
                {ikuPercentage >= 100 ? 'Melampaui Target RKPD' : 'Dalam Jalur Target'}
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Jumlah Lokasi Titik Uji
              </span>
              <div className="text-2xl font-black text-slate-800 font-mono">
                {ikuList.length}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Perkantoran, transportasi, pemukiman</p>
            </div>
          </div>

          {/* IKU Table Card */}
          <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  Daftar Kawasan Pengujian Udara Ambien (IKU)
                </h3>
                <p className="text-xs text-slate-500">
                  Hasil pengujian laboratorium udara ambien parameter SO2, NO2, dan partikulat.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Cari lokasi / keterangan..."
                    value={ikuSearch}
                    onChange={(e) => setIkuSearch(e.target.value)}
                    className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 w-48 sm:w-56"
                  />
                </div>

                {/* Download & Upload Template Excel for IKU */}
                <ExcelTemplateActions
                  config={excelIkuConfig}
                  onDataLoaded={handleIkuLoadedFromExcel}
                  isAdmin={isAdmin}
                  onOpenLogin={onOpenLogin}
                />

                {isAdmin ? (
                  <button
                    onClick={handleOpenAddIku}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-2xs transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Lokasi IKU</span>
                  </button>
                ) : (
                  <button
                    onClick={onOpenLogin}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors"
                    title="Hanya Admin DLH yang dapat menambah titik uji"
                  >
                    <Plus className="w-3.5 h-3.5 text-slate-400" />
                    <span>Tambah Lokasi (Login)</span>
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-slate-600 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 w-12 text-center">No</th>
                    <th className="py-3 px-4">Nama Titik / Lokasi Kawasan Pantau</th>
                    <th className="py-3 px-4 text-right w-24">Target</th>
                    <th className="py-3 px-4 text-right w-24">Realisasi</th>
                    <th className="py-3 px-4 text-right w-28">Capaian (%)</th>
                    <th className="py-3 px-4">Keterangan / Kondisi Mutu</th>
                    <th className="py-3 px-4 text-center w-28">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredIkuList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        Tidak ada data lokasi pengujian IKU yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    filteredIkuList.map((item, idx) => (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 text-center font-mono text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {item.nama}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-600">
                          {formatAngka(item.target)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                          {formatAngka(item.realisasi)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[11px] ${
                              item.persentase >= 100
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {formatAngka(item.persentase)}%
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                          {item.keterangan || '-'}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {isAdmin ? (
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => handleOpenEditIku(item)}
                                className="p-1 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded"
                                title="Edit Lokasi"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteIku(item.id)}
                                className="p-1 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded"
                                title="Hapus Lokasi"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Lihat</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          SUB-FORM 2: INDEKS STANDAR PENCEMARAN UDARA (ISPU HARIAN)
         ========================================================= */}
      {subForm === 'ispu' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* KLHK Permen LHK No. P.14/2020 Standard Banner */}
          <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-xl p-5 shadow-sm border border-slate-700">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Baku Mutu KLHK RI
                  </span>
                  <span className="text-xs text-slate-300">
                    Permen LHK No. P.14/MENLHK/SETJEN/KUM.1/7/2020
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-white">
                  Stasiun Pemantau Kualitas Udara Otomatis (AQMS) Kasongan
                </h3>
                <p className="text-xs text-slate-300 max-w-2xl mt-1 leading-relaxed">
                  Data pengukuran harian Indeks Standar Pencemaran Udara (ISPU) mencakup 7 parameter kritis
                  (PM2.5, PM10, SO2, CO, O3, NO2, HC) untuk perlindungan kesehatan publik di Kabupaten Katingan.
                </p>
              </div>

              {/* ISPU 5 Categories Legend Badge Row */}
              <div className="flex flex-wrap items-center gap-1.5 shrink-0 bg-slate-800/80 p-2.5 rounded-lg border border-slate-700">
                <span className="text-[10px] text-slate-400 block w-full mb-1 font-semibold">
                  5 Rentang Kategori ISPU:
                </span>
                <span className="px-2 py-1 rounded text-[10px] font-bold bg-emerald-600 text-white">
                  1-50 Baik
                </span>
                <span className="px-2 py-1 rounded text-[10px] font-bold bg-blue-600 text-white">
                  51-100 Sedang
                </span>
                <span className="px-2 py-1 rounded text-[10px] font-bold bg-amber-500 text-slate-900">
                  101-200 Tdk Sehat
                </span>
                <span className="px-2 py-1 rounded text-[10px] font-bold bg-rose-600 text-white">
                  201-300 S.Tdk Sehat
                </span>
                <span className="px-2 py-1 rounded text-[10px] font-bold bg-purple-900 text-white">
                  &gt;300 Berbahaya
                </span>
              </div>
            </div>
          </div>

          {/* Real-time / Latest Reading Card & Aggregate Stats */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Latest ISPU Featured Card */}
            <div className="lg:col-span-1 bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between relative overflow-hidden">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></div>
                  <span className="text-xs font-bold text-slate-800">
                    ISPU Hari Ini / Terkini
                  </span>
                </div>
                <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {latestIspu?.tanggal || `${year}-10-25`} ({latestIspu?.waktuPantau || '15:00 WIB'})
                </span>
              </div>

              {latestIspu && latestInfo ? (
                <div className="py-4 space-y-3">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <div className="text-4xl sm:text-5xl font-black font-mono tracking-tight text-slate-900">
                        {latestIspu.nilaiIspu}
                      </div>
                      <span className="text-[11px] text-slate-500 font-medium">
                        Nilai ISPU (Skala 0 - 500)
                      </span>
                    </div>

                    <div className="text-right">
                      <span
                        className={`inline-block px-3 py-1 rounded-lg text-xs font-black shadow-xs ${latestInfo.bgClass} text-white`}
                      >
                        {latestIspu.kategori}
                      </span>
                      <div className="text-[11px] font-mono text-slate-600 font-semibold mt-1">
                        Kritis: <span className="text-rose-600 font-bold">{latestIspu.parameterKritis}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100 text-[11px] space-y-1">
                    <div className="flex items-center justify-between text-slate-600">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        Lokasi:
                      </span>
                      <span className="font-semibold text-slate-800 truncate max-w-[180px]">
                        {latestIspu.stasiun}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span className="flex items-center gap-1">
                        <CloudSun className="w-3.5 h-3.5 text-slate-400" />
                        Cuaca & Suhu:
                      </span>
                      <span className="font-semibold text-slate-800">
                        {latestIspu.cuaca || 'Cerah'} ({latestIspu.suhuC ?? 30.5}°C, RH {latestIspu.kelembabanPersen ?? 76}%)
                      </span>
                    </div>
                  </div>

                  <div className={`p-3 rounded-lg border text-xs leading-relaxed ${latestInfo.lightBgClass} ${latestInfo.borderClass} ${latestInfo.textClass}`}>
                    <div className="font-bold mb-0.5 flex items-center gap-1">
                      <Info className="w-3.5 h-3.5 shrink-0" />
                      Rekomendasi Kesehatan:
                    </div>
                    <div>{latestInfo.recommendation}</div>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center text-slate-400 text-xs">
                  Belum ada data ISPU untuk tahun {year}.
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 text-[10px] text-slate-400 text-right">
                Diperbarui otomatis oleh sistem sensor DLH
              </div>
            </div>

            {/* Distribution Cards & Summary */}
            <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Rata-rata ISPU
                </span>
                <div className="text-2xl font-black text-slate-900 font-mono">
                  {avgIspuScore}
                </div>
                <div className="mt-1">
                  <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${avgIspuInfo.lightBgClass} ${avgIspuInfo.textClass}`}>
                    {avgIspuInfo.category}
                  </span>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Total Hari Pantau
                </span>
                <div className="text-2xl font-black text-slate-900 font-mono">
                  {totalHariPantau}
                </div>
                <span className="text-[11px] text-slate-500 mt-1 block">Hari pengamatan</span>
              </div>

              <div className="bg-emerald-50/70 rounded-xl border border-emerald-200 p-4 shadow-2xs">
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block mb-1">
                  Hari Mutu BAIK
                </span>
                <div className="text-2xl font-black text-emerald-700 font-mono">
                  {countBaik}
                </div>
                <span className="text-[11px] text-emerald-600 font-medium mt-1 block">
                  {totalHariPantau > 0 ? Number(((countBaik / totalHariPantau) * 100).toFixed(0)) : 0}% dari total hari
                </span>
              </div>

              <div className="bg-blue-50/70 rounded-xl border border-blue-200 p-4 shadow-2xs">
                <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider block mb-1">
                  Hari Mutu SEDANG
                </span>
                <div className="text-2xl font-black text-blue-700 font-mono">
                  {countSedang}
                </div>
                <span className="text-[11px] text-blue-600 font-medium mt-1 block">
                  {totalHariPantau > 0 ? Number(((countSedang / totalHariPantau) * 100).toFixed(0)) : 0}% dari total hari
                </span>
              </div>

              {/* Sub-row with warning statistics */}
              <div className="col-span-2 sm:col-span-4 bg-slate-50 rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs shrink-0">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-800">
                      Hari Kualitas Udara Mengkhawatirkan
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Hari tidak sehat akibat kabut asap karhutla atau emisi tinggi
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-xs font-mono font-bold text-amber-700">
                      Tidak Sehat: {countTidakSehat} hari
                    </span>
                    <span className="mx-2 text-slate-300">|</span>
                    <span className="text-xs font-mono font-bold text-rose-700">
                      Sgt Tdk Sehat: {countSangatTidakSehat}
                    </span>
                    <span className="mx-2 text-slate-300">|</span>
                    <span className="text-xs font-mono font-bold text-purple-900">
                      Berbahaya: {countBerbahaya}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Daily Trend Chart */}
          <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-emerald-600" />
                  <span>Grafik Tren ISPU Harian (Warna Sesuai Standar KLHK)</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Batang grafik diwarnai otomatis sesuai kategori: Hijau (Baik ≤50), Biru (Sedang ≤100), Kuning (Tidak Sehat ≤200).
                </p>
              </div>

              {/* Quick range selector */}
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg">
                <button
                  onClick={() => setQuickDaysRange('7')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded ${
                    quickDaysRange === '7' ? 'bg-white text-emerald-800 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  7 Hari
                </button>
                <button
                  onClick={() => setQuickDaysRange('30')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded ${
                    quickDaysRange === '30' ? 'bg-white text-emerald-800 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  30 Hari
                </button>
                <button
                  onClick={() => setQuickDaysRange('all')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded ${
                    quickDaysRange === 'all' ? 'bg-white text-emerald-800 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Semua
                </button>
              </div>
            </div>

            {/* Visual SVG / Bar representation */}
            <div className="pt-5 pb-2">
              {displayIspuList.length === 0 ? (
                <div className="h-44 flex items-center justify-center text-xs text-slate-400">
                  Tidak ada data untuk rentang filter ini.
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="h-48 flex items-end gap-1.5 sm:gap-2 px-1 overflow-x-auto pb-4 scrollbar-thin">
                    {/* Render in chronological order for the trend (reverse of sorted list) */}
                    {[...displayIspuList].reverse().map((item) => {
                      const info = getIspuClassification(item.nilaiIspu);
                      // Max scale height reference 200
                      const heightPercent = Math.min(100, Math.max(12, (item.nilaiIspu / 160) * 100));
                      const dateParts = item.tanggal.split('-');
                      const displayDate = `${dateParts[2]}/${dateParts[1]}`;

                      return (
                        <div
                          key={item.id}
                          className="flex-1 min-w-[28px] max-w-[42px] flex flex-col items-center group relative cursor-pointer"
                        >
                          {/* Tooltip on hover */}
                          <div className="absolute bottom-full mb-2 hidden group-hover:flex flex-col items-center z-30 pointer-events-none">
                            <div className="bg-slate-900 text-white text-[10px] rounded-lg py-1.5 px-2.5 shadow-lg whitespace-nowrap space-y-0.5 text-center">
                              <div className="font-bold text-slate-200">{item.tanggal} ({item.waktuPantau})</div>
                              <div className="text-emerald-300 font-mono font-bold">ISPU: {item.nilaiIspu} ({item.kategori})</div>
                              <div className="text-slate-300">Param Kritis: {item.parameterKritis}</div>
                              {item.pm25 !== undefined && <div className="text-slate-400 text-[9px]">PM2.5: {item.pm25} µg/m³</div>}
                            </div>
                            <div className="w-2 h-2 bg-slate-900 rotate-45 -mt-1"></div>
                          </div>

                          {/* Value above bar */}
                          <span className="text-[10px] font-mono font-bold text-slate-600 mb-1 opacity-70 group-hover:opacity-100 transition-opacity">
                            {item.nilaiIspu}
                          </span>

                          {/* The Bar itself */}
                          <div
                            style={{ height: `${heightPercent}%` }}
                            className={`w-full rounded-t-sm transition-all duration-300 group-hover:brightness-110 shadow-2xs ${
                              item.kategori === 'Baik'
                                ? 'bg-emerald-500'
                                : item.kategori === 'Sedang'
                                ? 'bg-blue-500'
                                : item.kategori === 'Tidak Sehat'
                                ? 'bg-amber-500'
                                : item.kategori === 'Sangat Tidak Sehat'
                                ? 'bg-rose-500'
                                : 'bg-purple-900'
                            }`}
                          />

                          {/* Date label */}
                          <span className="text-[9px] font-mono text-slate-500 mt-1.5 truncate">
                            {displayDate}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Threshold line reference legend */}
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between text-[11px] text-slate-500 gap-2">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block"></span>
                        Baik (0-50)
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-xs bg-blue-500 inline-block"></span>
                        Sedang (51-100)
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block"></span>
                        Tidak Sehat (101-200)
                      </span>
                    </div>

                    <span className="text-[10px] text-slate-400 italic">
                      Arahkan kursor pada batang untuk detail konsentrasi polutan
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Daily Table with Filters & Controls */}
          <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  Tabel Pemantauan ISPU Harian {year}
                </h3>
                <p className="text-xs text-slate-500">
                  Log pengukuran harian stasiun AQMS Kasongan dan mobile sensor DLH.
                </p>
              </div>

              {/* Action Buttons: Template Excel, Export CSV, Add (Admin) */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Download & Upload Template Excel for ISPU */}
                <ExcelTemplateActions
                  config={excelIspuConfig}
                  onDataLoaded={handleIspuLoadedFromExcel}
                  isAdmin={isAdmin}
                  onOpenLogin={onOpenLogin}
                />

                <button
                  onClick={handleExportIspuCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span>Export CSV</span>
                </button>

                {isAdmin ? (
                  <button
                    onClick={handleOpenAddIspu}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-2xs transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Input ISPU Harian</span>
                  </button>
                ) : (
                  <button
                    onClick={onOpenLogin}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors"
                    title="Hanya Admin DLH yang dapat menginput data harian"
                  >
                    <Plus className="w-3.5 h-3.5 text-slate-400" />
                    <span>Input Harian (Login)</span>
                  </button>
                )}
              </div>
            </div>

            {/* Filter Bar */}
            <div className="p-3 bg-slate-50/90 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {/* Month Filter */}
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 text-[11px] font-semibold">Bulan:</span>
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="py-1 px-2.5 text-xs bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 font-medium"
                  >
                    <option value="all">Semua Bulan (12 Bulan)</option>
                    <option value="10">Oktober</option>
                    <option value="09">September</option>
                    <option value="08">Agustus</option>
                    <option value="07">Juli</option>
                    <option value="06">Juni</option>
                    <option value="05">Mei</option>
                    <option value="04">April</option>
                    <option value="03">Maret</option>
                    <option value="02">Februari</option>
                    <option value="01">Januari</option>
                  </select>
                </div>

                {/* Category Filter */}
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 text-[11px] font-semibold">Kategori:</span>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="py-1 px-2.5 text-xs bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 font-medium"
                  >
                    <option value="all">Semua Kategori</option>
                    <option value="Baik">Baik (0 - 50)</option>
                    <option value="Sedang">Sedang (51 - 100)</option>
                    <option value="Tidak Sehat">Tidak Sehat (101 - 200)</option>
                    <option value="Sangat Tidak Sehat">Sangat Tidak Sehat (201 - 300)</option>
                    <option value="Berbahaya">Berbahaya (&gt; 300)</option>
                  </select>
                </div>
              </div>

              {/* Search */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari tanggal / stasiun / param..."
                  value={ispuSearch}
                  onChange={(e) => setIspuSearch(e.target.value)}
                  className="pl-8 pr-3 py-1 text-xs bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 w-48 sm:w-64"
                />
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-100/80 text-slate-600 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-3.5 w-10 text-center">No</th>
                    <th className="py-3 px-3.5">Tanggal & Waktu</th>
                    <th className="py-3 px-3.5">Stasiun AQMS</th>
                    <th className="py-3 px-3.5 text-center">Nilai ISPU</th>
                    <th className="py-3 px-3.5 text-center">Kategori Mutu</th>
                    <th className="py-3 px-3.5 text-center">Param Kritis</th>
                    <th className="py-3 px-3.5 text-right">PM2.5 (µg/m³)</th>
                    <th className="py-3 px-3.5 text-right">PM10 (µg/m³)</th>
                    <th className="py-3 px-3.5">Cuaca & Suhu</th>
                    <th className="py-3 px-3.5 max-w-xs">Rekomendasi Kesehatan</th>
                    <th className="py-3 px-3.5 text-center w-20">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayIspuList.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-10 text-center text-slate-400">
                        Tidak ada log ISPU harian yang memenuhi kriteria filter.
                      </td>
                    </tr>
                  ) : (
                    displayIspuList.map((item, idx) => {
                      const info = getIspuClassification(item.nilaiIspu);
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-3.5 text-center font-mono text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-3.5 whitespace-nowrap font-medium text-slate-900">
                            <div>{item.tanggal}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{item.waktuPantau}</div>
                          </td>
                          <td className="py-3 px-3.5 font-medium text-slate-700 whitespace-nowrap">
                            {item.stasiun}
                          </td>
                          <td className="py-3 px-3.5 text-center font-mono font-black text-sm">
                            <span className={info.textClass}>{item.nilaiIspu}</span>
                          </td>
                          <td className="py-3 px-3.5 text-center whitespace-nowrap">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${info.lightBgClass} ${info.textClass} border ${info.borderClass}`}
                            >
                              {item.kategori}
                            </span>
                          </td>
                          <td className="py-3 px-3.5 text-center font-mono font-bold text-slate-800">
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                              {item.parameterKritis}
                            </span>
                          </td>
                          <td className="py-3 px-3.5 text-right font-mono text-slate-600">
                            {item.pm25 !== undefined ? item.pm25 : '-'}
                          </td>
                          <td className="py-3 px-3.5 text-right font-mono text-slate-600">
                            {item.pm10 !== undefined ? item.pm10 : '-'}
                          </td>
                          <td className="py-3 px-3.5 whitespace-nowrap text-slate-600">
                            <div>{item.cuaca || 'Cerah'}</div>
                            <div className="text-[10px] text-slate-400">
                              {item.suhuC ? `${item.suhuC}°C` : ''} {item.kelembabanPersen ? `· ${item.kelembabanPersen}%` : ''}
                            </div>
                          </td>
                          <td className="py-3 px-3.5 text-[11px] text-slate-600 max-w-xs leading-tight">
                            {item.rekomendasiKesehatan || info.recommendation}
                          </td>
                          <td className="py-3 px-3.5 text-center">
                            {isAdmin ? (
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  onClick={() => handleOpenEditIspu(item)}
                                  className="p-1 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded"
                                  title="Edit Data ISPU"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteIspu(item.id)}
                                  className="p-1 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded"
                                  title="Hapus Data ISPU"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400 italic">Lihat</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Table Footer info */}
            <div className="p-3 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                Menampilkan <span className="font-semibold">{displayIspuList.length}</span> dari <span className="font-semibold">{ispuHarianList.length}</span> log harian tahun {year}.
              </div>
              <div className="text-[10px] text-slate-400">
                Pencatatan resmi terintegrasi Sistem Informasi Standar Pencemaran Udara (SISPU) KLHK
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          SUB-FORM 3: PORTAL SIAPI KATINGAN (MINIMALIST WINDOWS VIEW)
         ========================================================= */}
      {subForm === 'siapi' && (
        <div className="flex justify-center">
          <div
            className={`w-full transition-all duration-200 bg-white rounded-xl border border-slate-300 shadow-sm overflow-hidden ${
              siapiWindowSize === 'mini'
                ? 'max-w-4xl'
                : siapiWindowSize === 'standar'
                ? 'max-w-5xl'
                : 'max-w-full'
            }`}
          >
            {/* Minimalist Windows Title Bar */}
            <div className="bg-slate-900 text-white px-3.5 py-2 flex items-center justify-between gap-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5 min-w-0">
                <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs font-bold truncate">
                  SIAPI Kabupaten Katingan
                </span>
                <span className="hidden sm:inline text-[11px] text-slate-400 truncate">
                  · Tampilan Mini Windows
                </span>
              </div>

              {/* Window Controls: Size Presets, Minimize, Expand, External Fallback */}
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="hidden sm:inline-flex items-center bg-slate-800 rounded-md p-0.5 border border-slate-700 text-[11px]">
                  {(
                    [
                      { id: 'mini', label: 'Mini' },
                      { id: 'standar', label: 'Sedang' },
                      { id: 'luas', label: 'Penuh' }
                    ] as const
                  ).map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => {
                        setSiapiWindowSize(sz.id);
                        setSiapiMinimized(false);
                      }}
                      className={`px-2 py-0.5 rounded font-semibold transition-colors cursor-pointer ${
                        siapiWindowSize === sz.id && !siapiMinimized
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setSiapiMinimized((prev) => !prev)}
                  title={siapiMinimized ? 'Tampilkan Jendela' : 'Kecilkan Jendela (Minimize)'}
                  className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSiapiMinimized(false);
                    setSiapiWindowSize((prev) => (prev === 'luas' ? 'mini' : 'luas'));
                  }}
                  title={siapiWindowSize === 'luas' ? 'Kembalikan ke Ukuran Mini' : 'Perbesar Jendela'}
                  className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {siapiWindowSize === 'luas' ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Minimalist Address / Navigation Bar */}
            <div className="bg-slate-100 px-3 py-2 border-b border-slate-200 flex flex-wrap sm:flex-nowrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSiapiLoading(true);
                  setSiapiReloadKey((k) => k + 1);
                  setSiapiMinimized(false);
                }}
                title="Muat Ulang Halaman"
                className="p-1.5 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${siapiLoading ? 'animate-spin text-emerald-600' : ''}`} />
              </button>

              <div className="flex-1 min-w-0 flex items-center gap-2 px-3 py-1 bg-white border border-slate-200 rounded-md text-xs">
                <Lock className="w-3 h-3 text-emerald-600 shrink-0" />
                <span className="font-mono text-slate-700 truncate select-all">
                  {SIAPI_URL}
                </span>
              </div>

              <a
                href={SIAPI_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white border border-slate-200 hover:border-emerald-400 hover:text-emerald-700 text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Buka Tab Baru</span>
              </a>
            </div>

            {/* Embedded Window Body */}
            {!siapiMinimized ? (
              <div className="relative bg-slate-50">
                {siapiLoading && (
                  <div className="absolute inset-x-0 top-0 h-0.5 bg-emerald-100 overflow-hidden z-10">
                    <div className="h-full w-1/3 bg-emerald-600 animate-pulse" />
                  </div>
                )}
                <iframe
                  key={siapiReloadKey}
                  src={SIAPI_URL}
                  title="Portal SIAPI Kabupaten Katingan"
                  onLoad={() => setSiapiLoading(false)}
                  className={`w-full border-0 bg-white block transition-all duration-200 ${
                    siapiWindowSize === 'mini'
                      ? 'h-[420px]'
                      : siapiWindowSize === 'standar'
                      ? 'h-[560px]'
                      : 'h-[720px]'
                  }`}
                  referrerPolicy="no-referrer-when-downgrade"
                  allow="geolocation; fullscreen"
                />
              </div>
            ) : (
              <div className="px-4 py-3 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
                <span>Jendela SIAPI sedang diperkecil (Minimize).</span>
                <button
                  type="button"
                  onClick={() => setSiapiMinimized(false)}
                  className="font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                >
                  Tampilkan Kembali
                </button>
              </div>
            )}

            {/* Minimalist Window Status Footer */}
            <div className="px-3.5 py-2 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] text-slate-500">
              <span>
                Tampilan jendela mini tetap berada di portal DLH Kabupaten Katingan.
              </span>
              <span>
                Jika situs tujuan membatasi tampilan frame, gunakan tombol <strong className="text-slate-700">Buka Tab Baru</strong>.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          SUB-FORM 4: PETA SIPONGI+ GAKKUM KEHUTANAN (MINIMALIST WINDOWS VIEW)
         ========================================================= */}
      {subForm === 'sipongi' && (
        <div className="flex justify-center">
          <div
            className={`w-full transition-all duration-200 bg-white rounded-xl border border-slate-300 shadow-sm overflow-hidden ${
              sipongiWindowSize === 'mini'
                ? 'max-w-4xl'
                : sipongiWindowSize === 'standar'
                ? 'max-w-5xl'
                : 'max-w-full'
            }`}
          >
            {/* Minimalist Windows Title Bar */}
            <div className="bg-slate-900 text-white px-3.5 py-2 flex items-center justify-between gap-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5 min-w-0">
                <Flame className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-xs font-bold truncate">
                  SiPongi+ Gakkum Kehutanan (Peta Karhutla)
                </span>
                <span className="hidden sm:inline text-[11px] text-slate-400 truncate">
                  · Tampilan Mini Windows
                </span>
              </div>

              {/* Window Controls: Size Presets, Minimize, Expand */}
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="hidden sm:inline-flex items-center bg-slate-800 rounded-md p-0.5 border border-slate-700 text-[11px]">
                  {(
                    [
                      { id: 'mini', label: 'Mini' },
                      { id: 'standar', label: 'Sedang' },
                      { id: 'luas', label: 'Penuh' }
                    ] as const
                  ).map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => {
                        setSipongiWindowSize(sz.id);
                        setSipongiMinimized(false);
                      }}
                      className={`px-2 py-0.5 rounded font-semibold transition-colors cursor-pointer ${
                        sipongiWindowSize === sz.id && !sipongiMinimized
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setSipongiMinimized((prev) => !prev)}
                  title={sipongiMinimized ? 'Tampilkan Jendela' : 'Kecilkan Jendela (Minimize)'}
                  className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSipongiMinimized(false);
                    setSipongiWindowSize((prev) => (prev === 'luas' ? 'mini' : 'luas'));
                  }}
                  title={sipongiWindowSize === 'luas' ? 'Kembalikan ke Ukuran Mini' : 'Perbesar Jendela'}
                  className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {sipongiWindowSize === 'luas' ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Minimalist Address / Navigation Bar */}
            <div className="bg-slate-100 px-3 py-2 border-b border-slate-200 flex flex-wrap sm:flex-nowrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSipongiLoading(true);
                  setSipongiReloadKey((k) => k + 1);
                  setSipongiMinimized(false);
                }}
                title="Muat Ulang Halaman"
                className="p-1.5 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${sipongiLoading ? 'animate-spin text-emerald-600' : ''}`} />
              </button>

              <div className="flex-1 min-w-0 flex items-center gap-2 px-3 py-1 bg-white border border-slate-200 rounded-md text-xs">
                <Lock className="w-3 h-3 text-emerald-600 shrink-0" />
                <span className="font-mono text-slate-700 truncate select-all">
                  {SIPONGI_URL}
                </span>
              </div>

              <a
                href={SIPONGI_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white border border-slate-200 hover:border-emerald-400 hover:text-emerald-700 text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Buka Tab Baru</span>
              </a>
            </div>

            {/* Embedded Window Body */}
            {!sipongiMinimized ? (
              <div className="relative bg-slate-50">
                {sipongiLoading && (
                  <div className="absolute inset-x-0 top-0 h-0.5 bg-emerald-100 overflow-hidden z-10">
                    <div className="h-full w-1/3 bg-emerald-600 animate-pulse" />
                  </div>
                )}
                <iframe
                  key={sipongiReloadKey}
                  src={SIPONGI_URL}
                  title="Peta SiPongi+ Gakkum Kehutanan"
                  onLoad={() => setSipongiLoading(false)}
                  className={`w-full border-0 bg-white block transition-all duration-200 ${
                    sipongiWindowSize === 'mini'
                      ? 'h-[420px]'
                      : sipongiWindowSize === 'standar'
                      ? 'h-[560px]'
                      : 'h-[720px]'
                  }`}
                  referrerPolicy="no-referrer-when-downgrade"
                  allow="geolocation; fullscreen"
                />
              </div>
            ) : (
              <div className="px-4 py-3 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
                <span>Jendela Peta SiPongi+ sedang diperkecil (Minimize).</span>
                <button
                  type="button"
                  onClick={() => setSipongiMinimized(false)}
                  className="font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                >
                  Tampilkan Kembali
                </button>
              </div>
            )}

            {/* Minimalist Window Status Footer */}
            <div className="px-3.5 py-2 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] text-slate-500">
              <span>
                Tampilan jendela mini tetap berada di portal DLH Kabupaten Katingan.
              </span>
              <span>
                Jika situs tujuan membatasi tampilan frame, gunakan tombol <strong className="text-slate-700">Buka Tab Baru</strong>.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 1: FORM TAMBAH / EDIT IKU LOKASI (ADMIN)
         ========================================================= */}
      {showIkuModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg p-6 animate-in fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {editingIkuId ? 'Edit Lokasi Pengujian IKU' : 'Tambah Lokasi Pengujian IKU Baru'}
              </h3>
              <button
                onClick={() => setShowIkuModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitIku} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Kawasan / Titik Uji Udara Ambien:
                </label>
                <input
                  type="text"
                  value={ikuNama}
                  onChange={(e) => setIkuNama(e.target.value)}
                  placeholder="Contoh: Kawasan Transportasi Jalan Tjilik Riwut Kasongan"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nilai Target IKU:
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={ikuTarget}
                    onChange={(e) => setIkuTarget(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="Contoh: 82.00"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nilai Realisasi IKU:
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={ikuRealisasi}
                    onChange={(e) => setIkuRealisasi(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="Contoh: 84.50"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keterangan / Kondisi Udara Ambien:
                </label>
                <textarea
                  rows={3}
                  value={ikuKeterangan}
                  onChange={(e) => setIkuKeterangan(e.target.value)}
                  placeholder="Contoh: Kualitas udara baik, parameter SO2 & NO2 memenuhi baku mutu Permen LHK."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowIkuModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs"
                >
                  {editingIkuId ? 'Simpan Perubahan' : 'Tambahkan Lokasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 2: FORM TAMBAH / EDIT ISPU HARIAN (ADMIN)
         ========================================================= */}
      {showIspuModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-2xl p-6 my-8 animate-in fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingIspuId ? 'Edit Data Pemantauan ISPU Harian' : 'Input Data ISPU Harian Baru'}
                </h3>
                <p className="text-xs text-slate-500">
                  Standar Permen LHK No. P.14/MENLHK/SETJEN/KUM.1/7/2020
                </p>
              </div>
              <button
                onClick={() => setShowIspuModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitIspu} className="space-y-4">
              {/* Row 1: Tanggal, Waktu, Stasiun */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Pantau:
                  </label>
                  <input
                    type="date"
                    value={ispuTanggal}
                    onChange={(e) => setIspuTanggal(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Waktu Pantau:
                  </label>
                  <input
                    type="text"
                    value={ispuWaktu}
                    onChange={(e) => setIspuWaktu(e.target.value)}
                    placeholder="Contoh: 15:00 WIB"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Stasiun AQMS:
                  </label>
                  <input
                    type="text"
                    value={ispuStasiun}
                    onChange={(e) => setIspuStasiun(e.target.value)}
                    placeholder="Stasiun AQMS Kasongan"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>
              </div>

              {/* Row 2: ISPU Score & Critical Parameter */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Nilai ISPU (Angka Indeks):
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="500"
                    value={ispuNilai}
                    onChange={(e) => setIspuNilai(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="Contoh: 42"
                    className="w-full px-3 py-2 text-sm font-bold text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 font-mono"
                    required
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">
                    Kategori otomatis ditentukan berdasarkan nilai ISPU ini.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Parameter Kritis:
                  </label>
                  <select
                    value={ispuParamKritis}
                    onChange={(e) => setIspuParamKritis(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="PM2.5">PM2.5 (Partikulat Halus &lt; 2.5 µm)</option>
                    <option value="PM10">PM10 (Partikulat &lt; 10 µm)</option>
                    <option value="SO2">SO2 (Sulfur Dioksida)</option>
                    <option value="CO">CO (Karbon Monoksida)</option>
                    <option value="O3">O3 (Ozon Permukaan)</option>
                    <option value="NO2">NO2 (Nitrogen Dioksida)</option>
                    <option value="HC">HC (Hidrokarbon)</option>
                  </select>
                  <span className="text-[10px] text-slate-500 mt-0.5 block">
                    Parameter yang menghasilkan nilai ISPU tertinggi pada hari ini.
                  </span>
                </div>

                {/* Live Category Preview */}
                <div className="col-span-1 sm:col-span-2 pt-2 border-t border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600">Kategori Terhitung:</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-black ${modalClassification.lightBgClass} ${modalClassification.textClass} border ${modalClassification.borderClass}`}>
                      {modalClassification.category}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 italic">
                    Warna Standar: {modalClassification.colorName}
                  </span>
                </div>
              </div>

              {/* Row 3: Parameter Konsentrasi Rinci (PM2.5, PM10, SO2, CO, O3, NO2) */}
              <div>
                <span className="block text-xs font-bold text-slate-700 mb-2">
                  Konsentrasi Parameter Tambahan (µg/m³):
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">PM2.5</label>
                    <input
                      type="number"
                      step="0.1"
                      value={ispuPm25}
                      onChange={(e) => setIspuPm25(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="µg/m³"
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">PM10</label>
                    <input
                      type="number"
                      step="0.1"
                      value={ispuPm10}
                      onChange={(e) => setIspuPm10(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="µg/m³"
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">SO2</label>
                    <input
                      type="number"
                      step="0.1"
                      value={ispuSo2}
                      onChange={(e) => setIspuSo2(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="µg/m³"
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">CO</label>
                    <input
                      type="number"
                      step="1"
                      value={ispuCo}
                      onChange={(e) => setIspuCo(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="µg/m³"
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">O3</label>
                    <input
                      type="number"
                      step="0.1"
                      value={ispuO3}
                      onChange={(e) => setIspuO3(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="µg/m³"
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">NO2</label>
                    <input
                      type="number"
                      step="0.1"
                      value={ispuNo2}
                      onChange={(e) => setIspuNo2(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="µg/m³"
                      className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Row 4: Meteorologi (Cuaca, Suhu, Kelembaban) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kondisi Cuaca:
                  </label>
                  <select
                    value={ispuCuaca}
                    onChange={(e) => setIspuCuaca(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="Cerah">Cerah</option>
                    <option value="Cerah Berawan">Cerah Berawan</option>
                    <option value="Berawan">Berawan</option>
                    <option value="Hujan Ringan">Hujan Ringan</option>
                    <option value="Hujan Sedang">Hujan Sedang</option>
                    <option value="Asap Tipis">Asap Tipis</option>
                    <option value="Berkabut Asap">Berkabut Asap (Haze)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Suhu Udara (°C):
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={ispuSuhu}
                    onChange={(e) => setIspuSuhu(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="30.5"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kelembaban (% RH):
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    max="100"
                    value={ispuKelembaban}
                    onChange={(e) => setIspuKelembaban(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="75"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 font-mono"
                  />
                </div>
              </div>

              {/* Row 5: Catatan / Keterangan */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keterangan Petugas / Catatan Lapangan:
                </label>
                <textarea
                  rows={2}
                  value={ispuKeterangan}
                  onChange={(e) => setIspuKeterangan(e.target.value)}
                  placeholder="Catatan tambahan mengenai kondisi cuaca atau aktivitas pemantauan..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowIspuModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs"
                >
                  {editingIspuId ? 'Simpan Perubahan ISPU' : 'Simpan Data ISPU Harian'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
