import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DokumenTataLingkungan } from '../../types/dlh';
import {
  Plus,
  Trash2,
  Edit2,
  Download,
  Search,
  FileCheck,
  CheckCircle2,
  XCircle,
  Building2,
  X,
  Lock,
  Filter,
  ChevronDown,
  Check
} from 'lucide-react';
import { ExcelTemplateActions } from '../common/ExcelTemplateActions';
import { ExcelTemplateConfig } from '../../utils/excelTemplateHelpers';

interface TataLingkunganTabProps {
  items: DokumenTataLingkungan[];
  year: number;
  onUpdateItems: (newItems: DokumenTataLingkungan[]) => void;
  isAdmin?: boolean;
  onOpenLogin?: () => void;
  title?: string;
  subtitle?: string;
  formTitle?: string;
  formName?: string;
  modalTitlePrefix?: string;
  defaultPenerbit?: string;
  filePrefix?: string;
  emptyMessage?: string;
  idPrefix?: string;
  penerbitOptions?: string[];
}

const BIDANG_USAHA_OPTIONS = [
  'Pertanian',
  'Kehutanan',
  'Pekerjaan Umum',
  'Kesehatan',
  'Pertambangan & Energi',
  'PU',
  'Pariwisata',
  'Jasa Lainnya'
];

const JENIS_PERIZINAN_OPTIONS = [
  'Amdal',
  'UKL-UPL',
  'SPPL',
  'Pertek',
  'SLO'
];

const DEFAULT_PENERBIT_OPTIONS = [
  'Bupati Katingan',
  'Kepala DLH Kab. Katingan',
  'DPMPTSP Kab. Katingan (OSS-RBA)',
  'Gubernur Kalimantan Tengah',
  'Menteri LHK RI'
];

export const TataLingkunganTab: React.FC<TataLingkunganTabProps> = ({
  items,
  year,
  onUpdateItems,
  isAdmin = false,
  onOpenLogin,
  title,
  subtitle,
  formTitle,
  formName = 'Tata Lingkungan dan Kehutanan',
  modalTitlePrefix = 'Dokumen Tata Lingkungan & Kehutanan',
  defaultPenerbit = 'Kepala DLH Kab. Katingan',
  filePrefix = 'Tata_Lingkungan_Kehutanan',
  emptyMessage = 'Tidak ada dokumen tata lingkungan dan kehutanan yang cocok dengan pencarian.',
  idPrefix = 'tlk',
  penerbitOptions = DEFAULT_PENERBIT_OPTIONS
}) => {
  const [search, setSearch] = useState('');
  const [filterJenis, setFilterJenis] = useState<string>('Semua');
  const [filterStatus, setFilterStatus] = useState<'Semua' | 'Aktif' | 'Tidak Aktif'>('Semua');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states (a. through j.)
  const [namaPemrakarsa, setNamaPemrakarsa] = useState('');
  const [alamat, setAlamat] = useState('');
  const [rencanaUsaha, setRencanaUsaha] = useState('');
  const [lokasi, setLokasi] = useState('');
  const [besaranLuasan, setBesaranLuasan] = useState('');
  const [bidangUsahaKegiatan, setBidangUsahaKegiatan] = useState('');
  const [jenisPerizinanLingkungan, setJenisPerizinanLingkungan] = useState('');
  const [skDokumenIzin, setSkDokumenIzin] = useState('');
  const [penerbit, setPenerbit] = useState(defaultPenerbit);
  const [statusAktif, setStatusAktif] = useState<'Aktif' | 'Tidak Aktif'>('Aktif');
  const [isBidangOpen, setIsBidangOpen] = useState(false);
  const [bidangSearchActive, setBidangSearchActive] = useState(false);
  const bidangComboboxRef = useRef<HTMLDivElement>(null);
  const [isJenisOpen, setIsJenisOpen] = useState(false);
  const [jenisSearchActive, setJenisSearchActive] = useState(false);
  const jenisComboboxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        bidangComboboxRef.current &&
        !bidangComboboxRef.current.contains(event.target as Node)
      ) {
        setIsBidangOpen(false);
        setBidangSearchActive(false);
      }
      if (
        jenisComboboxRef.current &&
        !jenisComboboxRef.current.contains(event.target as Node)
      ) {
        setIsJenisOpen(false);
        setJenisSearchActive(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredBidangOptions = useMemo(() => {
    if (!bidangSearchActive || !bidangUsahaKegiatan.trim()) {
      return BIDANG_USAHA_OPTIONS;
    }
    const q = bidangUsahaKegiatan.toLowerCase();
    const matches = BIDANG_USAHA_OPTIONS.filter((opt) => opt.toLowerCase().includes(q));
    return matches.length > 0 ? matches : BIDANG_USAHA_OPTIONS;
  }, [bidangSearchActive, bidangUsahaKegiatan]);

  const filteredJenisOptions = useMemo(() => {
    if (!jenisSearchActive || !jenisPerizinanLingkungan.trim()) {
      return JENIS_PERIZINAN_OPTIONS;
    }
    const q = jenisPerizinanLingkungan.toLowerCase();
    const matches = JENIS_PERIZINAN_OPTIONS.filter((opt) => opt.toLowerCase().includes(q));
    return matches.length > 0 ? matches : JENIS_PERIZINAN_OPTIONS;
  }, [jenisSearchActive, jenisPerizinanLingkungan]);

  const excelConfig: ExcelTemplateConfig<DokumenTataLingkungan> = {
    sheetName: `${filePrefix.slice(0, 24)}_${year}`,
    filenamePrefix: `Template_${filePrefix}_${year}`,
    columns: [
      { key: 'namaPemrakarsa', label: 'a. Nama Pemrakarsa', width: 32, required: true, example: 'PT. Katingan Lestari Jaya' },
      { key: 'alamat', label: 'b. Alamat', width: 35, required: true, example: 'Jl. Tjilik Riwut Km. 8, Kasongan' },
      { key: 'rencanaUsaha', label: 'c. Rencana Usaha', width: 40, required: true, example: 'Pembangunan Pabrik Pengolahan Kayu Terpadu' },
      { key: 'lokasi', label: 'd. Lokasi', width: 28, required: true, example: 'Kecamatan Katingan Hilir' },
      { key: 'besaranLuasan', label: 'e. Besaran / Luasan', width: 22, example: '12,5 Ha / 5.000 m³/Tahun' },
      { key: 'bidangUsahaKegiatan', label: 'f. Bidang Usaha/Kegiatan', width: 30, example: 'Kehutanan & Industri Pengolahan' },
      { key: 'jenisPerizinanLingkungan', label: 'g. Jenis Perizinan Lingkungan', width: 25, example: 'UKL-UPL / PKPLH' },
      { key: 'skDokumenIzin', label: 'h. SK / Dokumen Izin Lingkungan', width: 32, example: '660/115/PKPLH/DLH-KTG/2026' },
      { key: 'penerbit', label: 'i. Penerbit', width: 28, example: 'Kepala DLH Kab. Katingan' },
      { key: 'statusAktif', label: 'j. Keterangan Aktif/Tidak Aktif', width: 24, example: 'Aktif' }
    ],
    sampleRows: [
      {
        namaPemrakarsa: 'PT. Borneo Hijau Mandiri',
        alamat: 'Jl. Soekarno Hatta No. 14, Kasongan Baru',
        rencanaUsaha: 'Pengembangan Perkebunan Sawit dan Fasilitas Pengolahan',
        lokasi: 'Kecamatan Katingan Tengah',
        besaranLuasan: '3.400 Ha',
        bidangUsahaKegiatan: 'Perkebunan & Industri Kelapa Sawit',
        jenisPerizinanLingkungan: 'AMDAL / SKKL',
        skDokumenIzin: '188.45/302/BUP-KTG/2026',
        penerbit: 'Bupati Katingan',
        statusAktif: 'Aktif'
      },
      {
        namaPemrakarsa: 'CV. Mandiri Karya Jasa',
        alamat: 'Jl. Katunen No. 7, Kasongan Lama',
        rencanaUsaha: 'Gudang Penyimpanan Material & Alat Berat',
        lokasi: 'Kelurahan Kasongan Lama, Kec. Katingan Hilir',
        besaranLuasan: '2.100 m²',
        bidangUsahaKegiatan: 'Pergudangan & Jasa Konstruksi',
        jenisPerizinanLingkungan: 'SPPL',
        skDokumenIzin: '660/088/SPPL/OSS-KTG/2026',
        penerbit: 'DPMPTSP Kab. Katingan (OSS-RBA)',
        statusAktif: 'Tidak Aktif'
      }
    ],
    transformRow: (raw, index) => {
      const pemrakarsa = String(
        raw.namaPemrakarsa || raw['a. nama pemrakarsa'] || raw['nama pemrakarsa'] || ''
      ).trim();
      if (!pemrakarsa) return null;

      const rawStatus = String(
        raw.statusAktif || raw['j. keterangan aktif/tidak aktif'] || raw['keterangan'] || 'Aktif'
      )
        .trim()
        .toLowerCase();

      const validatedStatus: 'Aktif' | 'Tidak Aktif' =
        rawStatus.includes('tidak') || rawStatus.includes('non') ? 'Tidak Aktif' : 'Aktif';

      return {
        id: `${idPrefix}-excel-${Date.now()}-${index}`,
        namaPemrakarsa: pemrakarsa,
        alamat: String(raw.alamat || 'Kabupaten Katingan').trim(),
        rencanaUsaha: String(raw.rencanaUsaha || '-').trim(),
        lokasi: String(raw.lokasi || 'Kabupaten Katingan').trim(),
        besaranLuasan: String(raw.besaranLuasan || '-').trim(),
        bidangUsahaKegiatan: String(raw.bidangUsahaKegiatan || '-').trim(),
        jenisPerizinanLingkungan: String(raw.jenisPerizinanLingkungan || 'UKL-UPL / PKPLH').trim(),
        skDokumenIzin: String(raw.skDokumenIzin || '-').trim(),
        penerbit: String(raw.penerbit || defaultPenerbit).trim(),
        statusAktif: validatedStatus
      };
    }
  };

  const handleUploadExcel = (parsedRows: DokumenTataLingkungan[], mode: 'append' | 'replace') => {
    if (mode === 'replace') {
      onUpdateItems(parsedRows);
    } else {
      onUpdateItems([...items, ...parsedRows]);
    }
  };

  // Summary metrics
  const totalDokumen = items.length;
  const totalAktif = items.filter((i) => i.statusAktif === 'Aktif').length;
  const totalTidakAktif = items.filter((i) => i.statusAktif === 'Tidak Aktif').length;
  const persentaseAktif = totalDokumen > 0 ? Number(((totalAktif / totalDokumen) * 100).toFixed(1)) : 0;

  const uniqueJenisList = useMemo(() => {
    const set = new Set<string>(items.map((i) => i.jenisPerizinanLingkungan).filter(Boolean));
    return ['Semua', ...Array.from(set)];
  }, [items]);

  const jenisBreakdown = useMemo(() => {
    let amdal = 0;
    let uklUpl = 0;
    let sppl = 0;
    let lainnya = 0;
    items.forEach((i) => {
      const j = i.jenisPerizinanLingkungan.toLowerCase();
      if (j.includes('amdal') || j.includes('skkl')) amdal++;
      else if (j.includes('ukl') || j.includes('pkplh')) uklUpl++;
      else if (j.includes('sppl')) sppl++;
      else lainnya++;
    });
    return { amdal, uklUpl, sppl, lainnya };
  }, [items]);

  const filteredItems = items.filter((item) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      item.namaPemrakarsa.toLowerCase().includes(q) ||
      item.alamat.toLowerCase().includes(q) ||
      item.rencanaUsaha.toLowerCase().includes(q) ||
      item.lokasi.toLowerCase().includes(q) ||
      item.bidangUsahaKegiatan.toLowerCase().includes(q) ||
      item.jenisPerizinanLingkungan.toLowerCase().includes(q) ||
      item.skDokumenIzin.toLowerCase().includes(q) ||
      item.penerbit.toLowerCase().includes(q);

    const matchesJenis = filterJenis === 'Semua' || item.jenisPerizinanLingkungan === filterJenis;
    const matchesStatus = filterStatus === 'Semua' || item.statusAktif === filterStatus;
    return matchesSearch && matchesJenis && matchesStatus;
  });

  const handleOpenAdd = () => {
    setEditingId(null);
    setNamaPemrakarsa('');
    setAlamat('');
    setRencanaUsaha('');
    setLokasi('');
    setBesaranLuasan('');
    setBidangUsahaKegiatan('');
    setJenisPerizinanLingkungan('');
    setSkDokumenIzin('');
    setPenerbit(defaultPenerbit);
    setStatusAktif('Aktif');
    setIsBidangOpen(false);
    setBidangSearchActive(false);
    setIsJenisOpen(false);
    setJenisSearchActive(false);
    setShowModal(true);
  };

  const handleOpenEdit = (item: DokumenTataLingkungan) => {
    setEditingId(item.id);
    setNamaPemrakarsa(item.namaPemrakarsa);
    setAlamat(item.alamat);
    setRencanaUsaha(item.rencanaUsaha);
    setLokasi(item.lokasi);
    setBesaranLuasan(item.besaranLuasan);
    setBidangUsahaKegiatan(item.bidangUsahaKegiatan);
    setJenisPerizinanLingkungan(item.jenisPerizinanLingkungan);
    setSkDokumenIzin(item.skDokumenIzin);
    setPenerbit(item.penerbit);
    setStatusAktif(item.statusAktif);
    setIsBidangOpen(false);
    setBidangSearchActive(false);
    setIsJenisOpen(false);
    setJenisSearchActive(false);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaPemrakarsa.trim() || !rencanaUsaha.trim() || !skDokumenIzin.trim()) return;

    const payload: Omit<DokumenTataLingkungan, 'id'> = {
      namaPemrakarsa: namaPemrakarsa.trim(),
      alamat: alamat.trim() || 'Kabupaten Katingan',
      rencanaUsaha: rencanaUsaha.trim(),
      lokasi: lokasi.trim() || 'Kabupaten Katingan',
      besaranLuasan: besaranLuasan.trim() || '-',
      bidangUsahaKegiatan: bidangUsahaKegiatan.trim() || '-',
      jenisPerizinanLingkungan: jenisPerizinanLingkungan.trim() || 'UKL-UPL / PKPLH',
      skDokumenIzin: skDokumenIzin.trim(),
      penerbit: penerbit.trim() || defaultPenerbit,
      statusAktif
    };

    if (editingId) {
      onUpdateItems(
        items.map((item) => (item.id === editingId ? { ...item, ...payload } : item))
      );
    } else {
      const newItem: DokumenTataLingkungan = {
        id: `${idPrefix}-${Date.now()}`,
        ...payload
      };
      onUpdateItems([...items, newItem]);
    }
    setShowModal(false);
  };

  const handleDelete = (id: string) => {
    if (confirm(`Hapus data ${modalTitlePrefix.toLowerCase()} ini?`)) {
      onUpdateItems(items.filter((i) => i.id !== id));
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'No',
      'a. Nama Pemrakarsa',
      'b. Alamat',
      'c. Rencana Usaha',
      'd. Lokasi',
      'e. Besaran / Luasan',
      'f. Bidang Usaha/Kegiatan',
      'g. Jenis Perizinan Lingkungan',
      'h. SK / Dokumen Izin Lingkungan',
      'i. Penerbit',
      'j. Keterangan Aktif/Tidak Aktif'
    ];
    const escapeCsv = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;
    const rows = items.map((i, idx) => [
      idx + 1,
      escapeCsv(i.namaPemrakarsa),
      escapeCsv(i.alamat),
      escapeCsv(i.rencanaUsaha),
      escapeCsv(i.lokasi),
      escapeCsv(i.besaranLuasan),
      escapeCsv(i.bidangUsahaKegiatan),
      escapeCsv(i.jenisPerizinanLingkungan),
      escapeCsv(i.skDokumenIzin),
      escapeCsv(i.penerbit),
      escapeCsv(i.statusAktif)
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${filePrefix}_Katingan_${year}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            {title || `Tata Lingkungan dan Kehutanan Tahun ${year}`}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {subtitle ||
              '1. Jumlah Dokumen yang Diterbitkan — Registrasi persetujuan lingkungan, pemrakarsa, besaran/luasan, SK izin, dan status keberlakuan.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <ExcelTemplateActions
            config={excelConfig}
            currentData={items}
            onDataUploaded={handleUploadExcel}
            isAdmin={isAdmin}
            onOpenLogin={onOpenLogin}
            formName={formName}
          />

          <button
            onClick={handleExportCsv}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ekspor CSV</span>
          </button>

          <button
            onClick={isAdmin ? handleOpenAdd : onOpenLogin}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 shadow-xs ${
              isAdmin
                ? 'text-white bg-emerald-600 hover:bg-emerald-700'
                : 'text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300'
            }`}
          >
            {isAdmin ? (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Dokumen Izin</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-amber-700" />
                <span>Login Admin untuk Input Dokumen</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs border-l-4 border-l-[#0d5c3a]">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-slate-600">
              1. Jumlah Dokumen yang Diterbitkan
            </span>
            <FileCheck className="w-4 h-4 text-[#0d5c3a]" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {totalDokumen} <span className="text-xs font-sans font-medium text-slate-500">Dokumen</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Total dokumen persetujuan lingkungan tahun {year}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-slate-500">Status Aktif</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-700 tabular-nums">
            {totalAktif}
          </div>
          <div className="text-[11px] text-emerald-600 mt-1 font-semibold">
            {persentaseAktif}% dari total dokumen diterbitkan
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-slate-500">Status Tidak Aktif</span>
            <XCircle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold font-mono text-rose-700 tabular-nums">
            {totalTidakAktif}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Dokumen berakhir / dicabut / perubahan izin
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-slate-500">Sebaran Jenis Perizinan</span>
            <Building2 className="w-4 h-4 text-sky-600" />
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] mt-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">AMDAL/SKKL:</span>
              <span className="font-mono font-bold text-slate-800">{jenisBreakdown.amdal}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">UKL-UPL:</span>
              <span className="font-mono font-bold text-slate-800">{jenisBreakdown.uklUpl}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">SPPL:</span>
              <span className="font-mono font-bold text-slate-800">{jenisBreakdown.sppl}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Pertek/SLO/Lain:</span>
              <span className="font-mono font-bold text-slate-800">{jenisBreakdown.lainnya}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {formTitle && (
          <div className="px-4 py-3 bg-emerald-50/70 border-b border-emerald-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-[#0d5c3a] shrink-0" />
              <h3 className="text-sm font-bold text-slate-900">
                {formTitle}
              </h3>
            </div>
            <span className="text-[11px] font-mono font-semibold text-[#0d5c3a] bg-white px-2 py-0.5 rounded border border-emerald-200">
              Tahun {year}
            </span>
          </div>
        )}
        {/* Search & Filters */}
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari pemrakarsa, rencana usaha, lokasi, nomor SK..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={filterJenis}
                onChange={(e) => setFilterJenis(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {uniqueJenisList.map((jenis) => (
                  <option key={jenis} value={jenis}>
                    {jenis === 'Semua' ? 'Semua Jenis Perizinan' : jenis}
                  </option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as 'Semua' | 'Aktif' | 'Tidak Aktif')}
                className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Semua">Semua Status</option>
                <option value="Aktif">Aktif</option>
                <option value="Tidak Aktif">Tidak Aktif</option>
              </select>
            </div>
          </div>

          <span className="text-xs text-slate-500 font-mono">
            {filteredItems.length} dari {items.length} Dokumen Ditampilkan
          </span>
        </div>

        {/* Responsive Data Table (a through j) */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                <th className="py-3 px-3 w-10 text-center">No</th>
                <th className="py-3 px-3 min-w-[170px]">a. Nama Pemrakarsa</th>
                <th className="py-3 px-3 min-w-[170px]">b. Alamat</th>
                <th className="py-3 px-3 min-w-[200px]">c. Rencana Usaha</th>
                <th className="py-3 px-3 min-w-[150px]">d. Lokasi</th>
                <th className="py-3 px-3 min-w-[130px]">e. Besaran / Luasan</th>
                <th className="py-3 px-3 min-w-[160px]">f. Bidang Usaha/Kegiatan</th>
                <th className="py-3 px-3 min-w-[140px]">g. Jenis Perizinan Lingkungan</th>
                <th className="py-3 px-3 min-w-[180px]">h. SK / Dokumen Izin Lingkungan</th>
                <th className="py-3 px-3 min-w-[140px]">i. Penerbit</th>
                <th className="py-3 px-3 text-center whitespace-nowrap">j. Keterangan</th>
                <th className="py-3 px-3 w-20 text-center no-print">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-slate-400">
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors align-top">
                    <td className="py-3 px-3 text-center font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-3 px-3 font-bold text-slate-900">{item.namaPemrakarsa}</td>
                    <td className="py-3 px-3 text-slate-600 leading-relaxed">{item.alamat}</td>
                    <td className="py-3 px-3 text-slate-800 leading-relaxed">{item.rencanaUsaha}</td>
                    <td className="py-3 px-3 text-slate-600">{item.lokasi}</td>
                    <td className="py-3 px-3 font-mono text-slate-700 whitespace-nowrap">
                      {item.besaranLuasan}
                    </td>
                    <td className="py-3 px-3 text-slate-700">{item.bidangUsahaKegiatan}</td>
                    <td className="py-3 px-3">
                      <span className="inline-block px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 font-semibold text-[11px] whitespace-nowrap">
                        {item.jenisPerizinanLingkungan}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-800 break-words">
                      {item.skDokumenIzin}
                    </td>
                    <td className="py-3 px-3 text-slate-700">{item.penerbit}</td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded font-semibold ${
                          item.statusAktif === 'Aktif'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {item.statusAktif}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center no-print">
                      <div className="flex items-center justify-center gap-1">
                        {isAdmin ? (
                          <>
                            <button
                              onClick={() => handleOpenEdit(item)}
                              title="Edit Dokumen"
                              className="p-1 text-slate-400 hover:text-emerald-600 rounded hover:bg-slate-100"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(item.id)}
                              title="Hapus Dokumen"
                              className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-slate-100"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={onOpenLogin}
                            title="Hanya Lihat (Login Admin untuk mengubah data)"
                            className="p-1 text-slate-400 hover:text-amber-800 hover:bg-amber-50 rounded"
                          >
                            <Lock className="w-3.5 h-3.5 text-slate-400" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Add / Edit */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingId
                    ? `Edit ${modalTitlePrefix}`
                    : `Tambah ${modalTitlePrefix}`}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Lengkapi rincian dokumen perizinan lingkungan yang diterbitkan (butir a s.d. j).
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-200/60"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    a. Nama Pemrakarsa *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: PT. Rimba Makmur Utama / RSUD Mas Amsyar"
                    value={namaPemrakarsa}
                    onChange={(e) => setNamaPemrakarsa(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    b. Alamat *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Jl. Tjilik Riwut Km. 12, Kasongan"
                    value={alamat}
                    onChange={(e) => setAlamat(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  c. Rencana Usaha *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Contoh: Pembangunan Pabrik Pengolahan CPO Kapasitas 45 Ton TBS/Jam dan IPAL Terpadu"
                  value={rencanaUsaha}
                  onChange={(e) => setRencanaUsaha(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    d. Lokasi *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Desa Hampalit, Kec. Katingan Hilir"
                    value={lokasi}
                    onChange={(e) => setLokasi(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    e. Besaran / Luasan *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 11.450 Ha / 60 Ton TBS/Jam"
                    value={besaranLuasan}
                    onChange={(e) => setBesaranLuasan(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div ref={bidangComboboxRef} className="relative">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    f. Bidang Usaha/Kegiatan *
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      required
                      placeholder="Pilih atau ketik Bidang Usaha/Kegiatan"
                      value={bidangUsahaKegiatan}
                      onFocus={() => {
                        setIsBidangOpen(true);
                        setBidangSearchActive(false);
                      }}
                      onChange={(e) => {
                        setBidangUsahaKegiatan(e.target.value);
                        setBidangSearchActive(true);
                        setIsBidangOpen(true);
                      }}
                      className="w-full pl-3 pr-9 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setIsBidangOpen((prev) => !prev);
                        setBidangSearchActive(false);
                      }}
                      aria-label="Tampilkan pilihan Bidang Usaha/Kegiatan"
                      className="absolute right-1.5 p-1 text-slate-400 hover:text-slate-700 rounded"
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${isBidangOpen ? 'rotate-180 text-emerald-600' : ''}`}
                      />
                    </button>
                  </div>

                  {isBidangOpen && (
                    <div className="absolute z-30 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-52 overflow-y-auto py-1">
                      {filteredBidangOptions.map((opt) => {
                        const isSelected = bidangUsahaKegiatan.trim().toLowerCase() === opt.toLowerCase();
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              setBidangUsahaKegiatan(opt);
                              setIsBidangOpen(false);
                              setBidangSearchActive(false);
                            }}
                            className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between transition-colors ${
                              isSelected
                                ? 'bg-emerald-50 text-emerald-800 font-semibold'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <span>{opt}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
                <div ref={jenisComboboxRef} className="relative">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    g. Jenis Perizinan Lingkungan *
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      required
                      placeholder="Pilih atau ketik Jenis Perizinan Lingkungan"
                      value={jenisPerizinanLingkungan}
                      onFocus={() => {
                        setIsJenisOpen(true);
                        setJenisSearchActive(false);
                      }}
                      onChange={(e) => {
                        setJenisPerizinanLingkungan(e.target.value);
                        setJenisSearchActive(true);
                        setIsJenisOpen(true);
                      }}
                      className="w-full pl-3 pr-9 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setIsJenisOpen((prev) => !prev);
                        setJenisSearchActive(false);
                      }}
                      aria-label="Tampilkan pilihan Jenis Perizinan Lingkungan"
                      className="absolute right-1.5 p-1 text-slate-400 hover:text-slate-700 rounded"
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${isJenisOpen ? 'rotate-180 text-emerald-600' : ''}`}
                      />
                    </button>
                  </div>

                  {isJenisOpen && (
                    <div className="absolute z-30 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-52 overflow-y-auto py-1">
                      {filteredJenisOptions.map((opt) => {
                        const isSelected = jenisPerizinanLingkungan.trim().toLowerCase() === opt.toLowerCase();
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              setJenisPerizinanLingkungan(opt);
                              setIsJenisOpen(false);
                              setJenisSearchActive(false);
                            }}
                            className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between transition-colors ${
                              isSelected
                                ? 'bg-emerald-50 text-emerald-800 font-semibold'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <span>{opt}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    h. SK / Dokumen Izin Lingkungan *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 660/108/PKPLH/DLH-KTG/2026"
                    value={skDokumenIzin}
                    onChange={(e) => setSkDokumenIzin(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    i. Penerbit *
                  </label>
                  <input
                    type="text"
                    list={`penerbit-options-${idPrefix}`}
                    required
                    placeholder={`Contoh: ${defaultPenerbit}`}
                    value={penerbit}
                    onChange={(e) => setPenerbit(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <datalist id={`penerbit-options-${idPrefix}`}>
                    {penerbitOptions.map((opt) => (
                      <option key={opt} value={opt} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  j. Keterangan Aktif / Tidak Aktif *
                </label>
                <select
                  value={statusAktif}
                  onChange={(e) => setStatusAktif(e.target.value as 'Aktif' | 'Tidak Aktif')}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Tidak Aktif">Tidak Aktif</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs"
                >
                  Simpan Dokumen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
