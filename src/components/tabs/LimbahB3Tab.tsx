import React, { useState } from 'react';
import { UsahaLB3, LaporanTriwulanLB3, PengawasanLB3, TriwulanStatus } from '../../types/dlh';
import { formatAngka } from '../../utils/calculations';
import { ShieldAlert, CheckCircle, AlertTriangle, Plus, Trash2, Edit2, Download, Building2, FileSpreadsheet, X, Check, Lock } from 'lucide-react';
import { VisitorModeBanner } from '../common/VisitorModeBanner';
import { ExcelTemplateActions } from '../common/ExcelTemplateActions';
import { ExcelTemplateConfig } from '../../utils/excelTemplateHelpers';

interface LimbahB3TabProps {
  daftarUsaha: UsahaLB3[];
  laporanTriwulan: LaporanTriwulanLB3[];
  pengawasan: PengawasanLB3[];
  year: number;
  onUpdateDaftarUsaha: (items: UsahaLB3[]) => void;
  onUpdateLaporanTriwulan: (items: LaporanTriwulanLB3[]) => void;
  onUpdatePengawasan: (items: PengawasanLB3[]) => void;
  isAdmin?: boolean;
  onOpenLogin?: () => void;
}

export const LimbahB3Tab: React.FC<LimbahB3TabProps> = ({
  daftarUsaha,
  laporanTriwulan,
  pengawasan,
  year,
  onUpdateDaftarUsaha,
  onUpdateLaporanTriwulan,
  onUpdatePengawasan,
  isAdmin = false,
  onOpenLogin
}) => {
  const [activeSub, setActiveSub] = useState<'daftar' | 'laporan' | 'pengawasan'>('pengawasan');

  // Active pengawasan object (first item or default)
  const currentPengawasan = pengawasan[0] || {
    indikatorNegatif: { jumlahMelanggar: 0, jumlahPemeriksaan: 0, persentaseKetidaktaatan: 0 },
    indikatorPositif: { jumlahTaat: 0, jumlahPemeriksaan: 0, persentaseKetaatan: 0 }
  };

  // Form states for Daftar Usaha
  const [showUsahaModal, setShowUsahaModal] = useState(false);
  const [editingUsahaId, setEditingUsahaId] = useState<string | null>(null);
  const [namaUsaha, setNamaUsaha] = useState('');
  const [jenisUsaha, setJenisUsaha] = useState('');
  const [nomorIzin, setNomorIzin] = useState('');
  const [jenisLimbah, setJenisLimbah] = useState('');
  const [kapasitasTps, setKapasitasTps] = useState('');
  const [alamatKecamatan, setAlamatKecamatan] = useState('Katingan Hilir');
  const [statusIzin, setStatusIzin] = useState<'Aktif' | 'Perpanjangan' | 'Habis'>('Aktif');

  // Form states for Laporan Triwulan
  const [showLaporanModal, setShowLaporanModal] = useState(false);
  const [editingLaporanId, setEditingLaporanId] = useState<string | null>(null);
  const [lapNamaUsaha, setLapNamaUsaha] = useState('');
  const [triwulan1, setTriwulan1] = useState<TriwulanStatus>('Sudah');
  const [triwulan2, setTriwulan2] = useState<TriwulanStatus>('Sudah');
  const [triwulan3, setTriwulan3] = useState<TriwulanStatus>('Belum');
  const [triwulan4, setTriwulan4] = useState<TriwulanStatus>('Belum');
  const [volumeTon, setVolumeTon] = useState<number | ''>('');
  const [manifest, setManifest] = useState('');
  const [catatan, setCatatan] = useState('');

  // Update Pengawasan Indikator Negatif
  const handleUpdateNegatif = (field: 'jumlahMelanggar' | 'jumlahPemeriksaan', val: number) => {
    if (!isAdmin) {
      onOpenLogin?.();
      return;
    }
    const updated = { ...currentPengawasan };
    const melanggar = field === 'jumlahMelanggar' ? val : updated.indikatorNegatif.jumlahMelanggar;
    const periksa = field === 'jumlahPemeriksaan' ? val : updated.indikatorNegatif.jumlahPemeriksaan;
    const persentase = periksa > 0 ? Number(((melanggar / periksa) * 100).toFixed(2)) : 0;

    updated.indikatorNegatif = {
      jumlahMelanggar: melanggar,
      jumlahPemeriksaan: periksa,
      persentaseKetidaktaatan: persentase
    };
    onUpdatePengawasan([updated]);
  };

  // Update Pengawasan Indikator Positif
  const handleUpdatePositif = (field: 'jumlahTaat' | 'jumlahPemeriksaan', val: number) => {
    if (!isAdmin) {
      onOpenLogin?.();
      return;
    }
    const updated = { ...currentPengawasan };
    const taat = field === 'jumlahTaat' ? val : updated.indikatorPositif.jumlahTaat;
    const periksa = field === 'jumlahPemeriksaan' ? val : updated.indikatorPositif.jumlahPemeriksaan;
    const persentase = periksa > 0 ? Number(((taat / periksa) * 100).toFixed(2)) : 0;

    updated.indikatorPositif = {
      jumlahTaat: taat,
      jumlahPemeriksaan: periksa,
      persentaseKetaatan: persentase
    };
    onUpdatePengawasan([updated]);
  };

  // Handle Save Daftar Usaha
  const handleSaveUsaha = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      onOpenLogin?.();
      return;
    }
    if (!namaUsaha.trim()) return;

    if (editingUsahaId) {
      onUpdateDaftarUsaha(
        daftarUsaha.map((u) =>
          u.id === editingUsahaId
            ? { ...u, namaUsaha, jenisUsaha, nomorIzin, jenisLimbah, kapasitasTps, alamatKecamatan, statusIzin }
            : u
        )
      );
    } else {
      const newU: UsahaLB3 = {
        id: `lb3-${Date.now()}`,
        namaUsaha,
        jenisUsaha,
        nomorIzin: nomorIzin || `503/${Math.floor(Math.random() * 900) + 100}/PPLH-LB3/DLH-KTG/${year}`,
        jenisLimbah,
        kapasitasTps: kapasitasTps || '10 m3',
        alamatKecamatan,
        statusIzin
      };
      onUpdateDaftarUsaha([...daftarUsaha, newU]);
    }
    setShowUsahaModal(false);
  };

  // Handle Save Laporan Triwulan
  const handleSaveLaporan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      onOpenLogin?.();
      return;
    }
    if (!lapNamaUsaha.trim()) return;

    if (editingLaporanId) {
      onUpdateLaporanTriwulan(
        laporanTriwulan.map((l) =>
          l.id === editingLaporanId
            ? {
                ...l,
                namaUsaha: lapNamaUsaha,
                triwulan1,
                triwulan2,
                triwulan3,
                triwulan4,
                totalVolumeTon: Number(volumeTon) || 0,
                nomorManifest: manifest,
                catatan
              }
            : l
        )
      );
    } else {
      const newL: LaporanTriwulanLB3 = {
        id: `rpt-${Date.now()}`,
        namaUsaha: lapNamaUsaha,
        triwulan1,
        triwulan2,
        triwulan3,
        triwulan4,
        totalVolumeTon: Number(volumeTon) || 0,
        nomorManifest: manifest || `KLHK-FEST-${year}-KTG-${Math.floor(Math.random() * 900) + 100}`,
        catatan
      };
      onUpdateLaporanTriwulan([...laporanTriwulan, newL]);
    }
    setShowLaporanModal(false);
  };

  // Excel template config for Daftar Usaha LB3
  const excelUsahaConfig: ExcelTemplateConfig<UsahaLB3> = {
    templateName: `Template_Daftar_Usaha_LB3_${year}`,
    sheetName: 'Daftar_Usaha_LB3',
    columns: [
      { header: 'Nama Perusahaan / Usaha', key: 'namaUsaha', example: 'RSUD Mas Amsyar Kasongan' },
      { header: 'Jenis Usaha / Sektor', key: 'jenisUsaha', example: 'Fasilitas Pelayanan Kesehatan / Rumah Sakit' },
      { header: 'Nomor Izin PPLH LB3', key: 'nomorIzin', example: '503/014/PPLH-LB3/DLH-KTG/2023' },
      { header: 'Jenis Limbah B3', key: 'jenisLimbah', example: 'Limbah Medis Infeksius & Spuit' },
      { header: 'Kapasitas TPS (M3)', key: 'kapasitasTps', example: '15.5 m3' },
      { header: 'Kecamatan', key: 'alamatKecamatan', example: 'Katingan Hilir' },
      { header: 'Status Izin (Aktif / Perpanjangan / Habis)', key: 'statusIzin', example: 'Aktif' }
    ],
    sampleRows: daftarUsaha.slice(0, 3).map((u) => ({
      namaUsaha: u.namaUsaha,
      jenisUsaha: u.jenisUsaha,
      nomorIzin: u.nomorIzin,
      jenisLimbah: u.jenisLimbah,
      kapasitasTps: u.kapasitasTps,
      alamatKecamatan: u.alamatKecamatan,
      statusIzin: u.statusIzin
    })),
    mapRowToItem: (row) => {
      const nama = String(row.namaUsaha || '').trim();
      if (!nama) return null;
      const statusRaw = String(row.statusIzin || 'Aktif').trim().toLowerCase();
      const statusIzin: 'Aktif' | 'Perpanjangan' | 'Habis' =
        statusRaw.includes('panjang') ? 'Perpanjangan' : statusRaw.includes('habis') ? 'Habis' : 'Aktif';
      return {
        id: `lb3-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        namaUsaha: nama,
        jenisUsaha: String(row.jenisUsaha || '-').trim(),
        nomorIzin: String(row.nomorIzin || `503/PPLH-LB3/DLH-KTG/${year}`).trim(),
        jenisLimbah: String(row.jenisLimbah || '-').trim(),
        kapasitasTps: String(row.kapasitasTps || '-').trim(),
        alamatKecamatan: String(row.alamatKecamatan || 'Katingan Hilir').trim(),
        statusIzin
      };
    }
  };

  const handleUsahaLoadedFromExcel = (newItems: UsahaLB3[], mode: 'replace' | 'append') => {
    if (!isAdmin) {
      onOpenLogin?.();
      return;
    }
    if (mode === 'replace') {
      onUpdateDaftarUsaha(newItems);
    } else {
      onUpdateDaftarUsaha([...daftarUsaha, ...newItems]);
    }
  };

  // Excel template config for Laporan Triwulan LB3
  const excelLaporanConfig: ExcelTemplateConfig<LaporanTriwulanLB3> = {
    templateName: `Template_Laporan_Triwulan_LB3_${year}`,
    sheetName: 'Laporan_Triwulan_LB3',
    columns: [
      { header: 'Nama Usaha / Perusahaan', key: 'namaUsaha', example: 'RSUD Mas Amsyar Kasongan' },
      { header: 'Triwulan 1 (Sudah / Belum)', key: 'triwulan1', example: 'Sudah' },
      { header: 'Triwulan 2 (Sudah / Belum)', key: 'triwulan2', example: 'Sudah' },
      { header: 'Triwulan 3 (Sudah / Belum)', key: 'triwulan3', example: 'Sudah' },
      { header: 'Triwulan 4 (Sudah / Belum)', key: 'triwulan4', example: 'Belum' },
      { header: 'Total Volume (Ton)', key: 'totalVolumeTon', example: 12.8, type: 'number' },
      { header: 'Nomor Manifest Festronik', key: 'nomorManifest', example: 'KLHK-FEST-2026-KTG-0812' },
      { header: 'Catatan / Tindak Lanjut', key: 'catatan', example: 'Terkirim rutin ke pihak ketiga berizin' }
    ],
    sampleRows: laporanTriwulan.slice(0, 3).map((l) => ({
      namaUsaha: l.namaUsaha,
      triwulan1: l.triwulan1,
      triwulan2: l.triwulan2,
      triwulan3: l.triwulan3,
      triwulan4: l.triwulan4,
      totalVolumeTon: l.totalVolumeTon,
      nomorManifest: l.nomorManifest,
      catatan: l.catatan || ''
    })),
    mapRowToItem: (row) => {
      const nama = String(row.namaUsaha || '').trim();
      if (!nama) return null;
      const parseStatus = (v: any): TriwulanStatus =>
        String(v || '').toLowerCase().includes('sudah') ? 'Sudah' : 'Belum';
      return {
        id: `lap-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        namaUsaha: nama,
        triwulan1: parseStatus(row.triwulan1),
        triwulan2: parseStatus(row.triwulan2),
        triwulan3: parseStatus(row.triwulan3),
        triwulan4: parseStatus(row.triwulan4),
        totalVolumeTon: parseFloat(row.totalVolumeTon) || 0,
        nomorManifest: String(row.nomorManifest || `KLHK-FEST-${year}-KTG-${Math.floor(Math.random() * 900) + 100}`).trim(),
        catatan: String(row.catatan || '').trim()
      };
    }
  };

  const handleLaporanLoadedFromExcel = (newItems: LaporanTriwulanLB3[], mode: 'replace' | 'append') => {
    if (!isAdmin) {
      onOpenLogin?.();
      return;
    }
    if (mode === 'replace') {
      onUpdateLaporanTriwulan(newItems);
    } else {
      onUpdateLaporanTriwulan([...laporanTriwulan, ...newItems]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            VI. Pengelolaan Limbah Bahan Berbahaya dan Beracun (B3) Tahun {year}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Daftar usaha berizin LB3, rekapitulasi laporan triwulan, dan persentase ketaatan pengawasan izin lingkungan.
          </p>
        </div>
      </div>

      {/* Visitor / Admin Status Banner */}
      <VisitorModeBanner isAdmin={isAdmin} onOpenLogin={onOpenLogin} formName="Pengawasan Limbah B3" />

      {/* Segmented Sub Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg w-fit border border-slate-200 flex-wrap">
        <button
          onClick={() => setActiveSub('pengawasan')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 ${
            activeSub === 'pengawasan'
              ? 'bg-white text-emerald-800 shadow-xs border border-slate-200/80 font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>3. Pengawasan Ketaatan (Positif & Negatif)</span>
        </button>
        <button
          onClick={() => setActiveSub('daftar')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 ${
            activeSub === 'daftar'
              ? 'bg-white text-emerald-800 shadow-xs border border-slate-200/80 font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>1. Daftar Usaha / Kegiatan Pengelola LB3</span>
        </button>
        <button
          onClick={() => setActiveSub('laporan')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 ${
            activeSub === 'laporan'
              ? 'bg-white text-emerald-800 shadow-xs border border-slate-200/80 font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>2. Laporan Triwulan Pengelolaan LB3</span>
        </button>
      </div>

      {/* 3. Pengawasan Usaha / Kegiatan: Indikator Positif & Negatif */}
      {activeSub === 'pengawasan' && (
        <div className="space-y-6">
          {!isAdmin && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0 text-amber-600" />
              <span>Form Pengawasan Usaha terkunci dalam mode lihat saja (read-only). Login sebagai Administrator untuk mengubah data.</span>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Indikator Positif */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-700">
                    <CheckCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      2. Indikator Positif Ketaatan
                    </h3>
                    <span className="text-xs text-slate-500">
                      Ketaatan terhadap Izin Lingkungan & PPLH Pemkab Katingan
                    </span>
                  </div>
                </div>

                <div className="mt-4 p-4 bg-emerald-50/60 border border-emerald-200/80 rounded-xl mb-4">
                  <div className="text-xs font-semibold text-emerald-800 mb-1">
                    Persentase Ketaatan Usaha / Kegiatan
                  </div>
                  <div className="text-3xl font-extrabold font-mono text-emerald-700 tabular-nums">
                    {formatAngka(currentPengawasan.indikatorPositif.persentaseKetaatan)}%
                  </div>
                  <div className="text-xs text-slate-500 mt-1 font-mono">
                    Formula: (Jumlah Taat / Jumlah Diperiksa) × 100%
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      a. Jumlah Ketaatan Penanggung Jawab Usaha / Kegiatan yang Taat:
                    </label>
                    <input
                      type="number"
                      min="0"
                      disabled={!isAdmin}
                      value={currentPengawasan.indikatorPositif.jumlahTaat}
                      onChange={(e) => handleUpdatePositif('jumlahTaat', parseInt(e.target.value) || 0)}
                      className={`w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white tabular-nums font-bold text-slate-900 ${!isAdmin ? 'bg-slate-100 cursor-not-allowed text-slate-500' : ''}`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      b. Jumlah Usaha dan atau kegiatan dilakukan pemeriksaan:
                    </label>
                    <input
                      type="number"
                      min="1"
                      disabled={!isAdmin}
                      value={currentPengawasan.indikatorPositif.jumlahPemeriksaan}
                      onChange={(e) => handleUpdatePositif('jumlahPemeriksaan', parseInt(e.target.value) || 0)}
                      className={`w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white tabular-nums ${!isAdmin ? 'bg-slate-100 cursor-not-allowed text-slate-500' : ''}`}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 text-xs text-slate-500">
                Pemeriksaan kepatuhan meliputi SOP limbah B3, kelayakan TPS, manifest, dan pelaporan berkala.
              </div>
            </div>

            {/* Indikator Negatif */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-rose-50 flex items-center justify-center text-rose-700">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      1. Indikator Negatif Ketidaktaatan
                    </h3>
                    <span className="text-xs text-slate-500">
                      Pelanggaran terhadap Izin Lingkungan & PUU LH
                    </span>
                  </div>
                </div>

                <div className="mt-4 p-4 bg-rose-50/60 border border-rose-200/80 rounded-xl mb-4">
                  <div className="text-xs font-semibold text-rose-800 mb-1">
                    Persentase Ketidaktaatan Usaha / Kegiatan
                  </div>
                  <div className="text-3xl font-extrabold font-mono text-rose-700 tabular-nums">
                    {formatAngka(currentPengawasan.indikatorNegatif.persentaseKetidaktaatan)}%
                  </div>
                  <div className="text-xs text-slate-500 mt-1 font-mono">
                    Formula: (Jumlah Melanggar / Jumlah Diperiksa) × 100%
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      a. Jumlah Penanggung Jawab Usaha / Kegiatan yang Melanggar:
                    </label>
                    <input
                      type="number"
                      min="0"
                      disabled={!isAdmin}
                      value={currentPengawasan.indikatorNegatif.jumlahMelanggar}
                      onChange={(e) => handleUpdateNegatif('jumlahMelanggar', parseInt(e.target.value) || 0)}
                      className={`w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500 bg-white tabular-nums font-bold text-rose-900 ${!isAdmin ? 'bg-slate-100 cursor-not-allowed text-slate-500' : ''}`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      b. Jumlah Usaha dan atau kegiatan dilakukan pemeriksaan:
                    </label>
                    <input
                      type="number"
                      min="1"
                      disabled={!isAdmin}
                      value={currentPengawasan.indikatorNegatif.jumlahPemeriksaan}
                      onChange={(e) => handleUpdateNegatif('jumlahPemeriksaan', parseInt(e.target.value) || 0)}
                      className={`w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500 bg-white tabular-nums ${!isAdmin ? 'bg-slate-100 cursor-not-allowed text-slate-500' : ''}`}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 text-xs text-slate-500">
                Usaha yang melanggar diberikan sanksi administratif bertingkat (Teguran tertulis, paksaan pemerintah, pembekuan izin).
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 1. Daftar Usaha / Kegiatan yang Mengelola LB3 */}
      {activeSub === 'daftar' && (
        <div className="space-y-4">
          {!isAdmin && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0 text-amber-600" />
              <span>Tab Daftar Usaha / Kegiatan LB3 terkunci dalam mode lihat saja (read-only) bagi pengunjung. Login sebagai Administrator untuk menambah, mengubah, atau menghapus data.</span>
            </div>
          )}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  1. Daftar Usaha / Kegiatan yang Mengelola LB3 (Tahun {year})
                </h3>
                <p className="text-xs text-slate-500">
                  Data inventarisasi fasilitas penghasil limbah B3 berizin di Kabupaten Katingan.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <ExcelTemplateActions
                  config={excelUsahaConfig}
                  onDataLoaded={handleUsahaLoadedFromExcel}
                  isAdmin={isAdmin}
                  onOpenLogin={onOpenLogin}
                />
                {isAdmin ? (
                  <button
                    onClick={() => {
                      setEditingUsahaId(null);
                      setNamaUsaha('');
                      setJenisUsaha('');
                      setNomorIzin('');
                      setJenisLimbah('');
                      setKapasitasTps('');
                      setAlamatKecamatan('Katingan Hilir');
                      setStatusIzin('Aktif');
                      setShowUsahaModal(true);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-1.5 self-start shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Usaha / Kegiatan</span>
                  </button>
                ) : (
                  <button
                    onClick={onOpenLogin}
                    className="px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-colors flex items-center gap-1.5 self-start shadow-xs"
                  >
                    <Lock className="w-3.5 h-3.5 text-amber-700" />
                    <span>Login Admin untuk Tambah Usaha</span>
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                    <th className="py-3 px-4 w-12 text-center">No</th>
                    <th className="py-3 px-4">Nama Usaha / Kegiatan</th>
                    <th className="py-3 px-4">Jenis Usaha</th>
                    <th className="py-3 px-4">Nomor Izin PPLH</th>
                    <th className="py-3 px-4">Jenis Limbah B3 Dikelola</th>
                    <th className="py-3 px-4">Kapasitas TPS</th>
                    <th className="py-3 px-4">Kecamatan</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center no-print">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {daftarUsaha.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400">
                        Belum ada data usaha LB3 terdaftar.
                      </td>
                    </tr>
                  ) : (
                    daftarUsaha.map((u, idx) => (
                      <tr key={u.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4 text-center font-mono text-slate-400">{idx + 1}</td>
                        <td className="py-3 px-4 font-bold text-slate-900">{u.namaUsaha}</td>
                        <td className="py-3 px-4 text-slate-600">{u.jenisUsaha}</td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-500">{u.nomorIzin}</td>
                        <td className="py-3 px-4 text-slate-600 max-w-xs">{u.jenisLimbah}</td>
                        <td className="py-3 px-4 font-mono">{u.kapasitasTps}</td>
                        <td className="py-3 px-4">{u.alamatKecamatan}</td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`text-xs px-2 py-0.5 rounded font-medium ${
                              u.statusIzin === 'Aktif'
                                ? 'bg-emerald-50 text-emerald-700'
                                : u.statusIzin === 'Perpanjangan'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {u.statusIzin}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center no-print">
                          <div className="flex items-center justify-center gap-1">
                            {isAdmin ? (
                              <>
                                <button
                                  onClick={() => {
                                    setEditingUsahaId(u.id);
                                    setNamaUsaha(u.namaUsaha);
                                    setJenisUsaha(u.jenisUsaha);
                                    setNomorIzin(u.nomorIzin);
                                    setJenisLimbah(u.jenisLimbah);
                                    setKapasitasTps(u.kapasitasTps);
                                    setAlamatKecamatan(u.alamatKecamatan);
                                    setStatusIzin(u.statusIzin);
                                    setShowUsahaModal(true);
                                  }}
                                  title="Edit Data Usaha"
                                  className="p-1 text-slate-400 hover:text-emerald-600 rounded hover:bg-slate-100"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => {
                                    if (confirm(`Hapus ${u.namaUsaha} dari daftar?`)) {
                                      onUpdateDaftarUsaha(daftarUsaha.filter((item) => item.id !== u.id));
                                    }
                                  }}
                                  title="Hapus Data Usaha"
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-slate-100"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={onOpenLogin}
                                title="Hanya Lihat (Login Admin untuk mengubah atau menghapus data)"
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
        </div>
      )}

      {/* 2. Laporan Triwulan Pengelolaan LB3 */}
      {activeSub === 'laporan' && (
        <div className="space-y-4">
          {!isAdmin && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0 text-amber-600" />
              <span>Tab Laporan Triwulan Pengelolaan LB3 terkunci dalam mode lihat saja (read-only) bagi pengunjung. Login sebagai Administrator untuk menambah, mengubah, atau menghapus data.</span>
            </div>
          )}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  2. Laporan Triwulan Pengelolaan LB3 (Tahun {year})
                </h3>
                <p className="text-xs text-slate-500">
                  Status kepatuhan penyampaian laporan triwulan (I, II, III, IV) dan nomor manifest logbook limbah B3.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <ExcelTemplateActions
                  config={excelLaporanConfig}
                  onDataLoaded={handleLaporanLoadedFromExcel}
                  isAdmin={isAdmin}
                  onOpenLogin={onOpenLogin}
                />
                {isAdmin ? (
                  <button
                    onClick={() => {
                      setEditingLaporanId(null);
                      setLapNamaUsaha('');
                      setTriwulan1('Sudah');
                      setTriwulan2('Sudah');
                      setTriwulan3('Belum');
                      setTriwulan4('Belum');
                      setVolumeTon('');
                      setManifest('');
                      setCatatan('');
                      setShowLaporanModal(true);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-1.5 self-start shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Laporan Triwulan</span>
                  </button>
                ) : (
                  <button
                    onClick={onOpenLogin}
                    className="px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-colors flex items-center gap-1.5 self-start shadow-xs"
                  >
                    <Lock className="w-3.5 h-3.5 text-amber-700" />
                    <span>Login Admin untuk Tambah Laporan</span>
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                    <th className="py-3 px-4 w-12 text-center">No</th>
                    <th className="py-3 px-4">Nama Usaha / Kegiatan</th>
                    <th className="py-3 px-3 text-center">Triwulan I</th>
                    <th className="py-3 px-3 text-center">Triwulan II</th>
                    <th className="py-3 px-3 text-center">Triwulan III</th>
                    <th className="py-3 px-3 text-center">Triwulan IV</th>
                    <th className="py-3 px-4 text-right">Volume (Ton)</th>
                    <th className="py-3 px-4">No. Manifest Festronik</th>
                    <th className="py-3 px-4">Catatan Verifikasi</th>
                    <th className="py-3 px-4 text-center no-print">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {laporanTriwulan.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-slate-400">
                        Belum ada data laporan triwulan.
                      </td>
                    </tr>
                  ) : (
                    laporanTriwulan.map((r, idx) => (
                      <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4 text-center font-mono text-slate-400">{idx + 1}</td>
                        <td className="py-3 px-4 font-bold text-slate-900">{r.namaUsaha}</td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-semibold ${
                              r.triwulan1 === 'Sudah' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            {r.triwulan1}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-semibold ${
                              r.triwulan2 === 'Sudah' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            {r.triwulan2}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-semibold ${
                              r.triwulan3 === 'Sudah' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            {r.triwulan3}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-semibold ${
                              r.triwulan4 === 'Sudah' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            {r.triwulan4}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums">
                          {formatAngka(r.totalVolumeTon)}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-500">{r.nomorManifest}</td>
                        <td className="py-3 px-4 text-slate-500 text-xs">{r.catatan || '-'}</td>
                        <td className="py-3 px-4 text-center no-print">
                          <div className="flex items-center justify-center gap-1">
                            {isAdmin ? (
                              <>
                                <button
                                  onClick={() => {
                                    setEditingLaporanId(r.id);
                                    setLapNamaUsaha(r.namaUsaha);
                                    setTriwulan1(r.triwulan1);
                                    setTriwulan2(r.triwulan2);
                                    setTriwulan3(r.triwulan3);
                                    setTriwulan4(r.triwulan4);
                                    setVolumeTon(r.totalVolumeTon);
                                    setManifest(r.nomorManifest);
                                    setCatatan(r.catatan || '');
                                    setShowLaporanModal(true);
                                  }}
                                  title="Edit Laporan Triwulan"
                                  className="p-1 text-slate-400 hover:text-emerald-600 rounded hover:bg-slate-100"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => {
                                    if (confirm(`Hapus laporan ${r.namaUsaha}?`)) {
                                      onUpdateLaporanTriwulan(laporanTriwulan.filter((item) => item.id !== r.id));
                                    }
                                  }}
                                  title="Hapus Laporan Triwulan"
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-slate-100"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={onOpenLogin}
                                title="Hanya Lihat (Login Admin untuk mengubah atau menghapus data)"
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
        </div>
      )}

      {/* Modal Daftar Usaha */}
      {showUsahaModal && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg p-6 animate-in fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {editingUsahaId ? 'Edit Usaha / Kegiatan LB3' : 'Tambah Usaha / Kegiatan Pengelola LB3'}
              </h3>
              <button onClick={() => setShowUsahaModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveUsaha} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Usaha / Kegiatan *</label>
                <input
                  type="text"
                  required
                  disabled={!isAdmin}
                  placeholder="Contoh: PT. Katingan Sejahtera / RSUD Mas Amsyar"
                  value={namaUsaha}
                  onChange={(e) => setNamaUsaha(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-100 disabled:cursor-not-allowed"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Usaha</label>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    placeholder="Contoh: PKS / Rumah Sakit / Bengkel"
                    value={jenisUsaha}
                    onChange={(e) => setJenisUsaha(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kecamatan</label>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    placeholder="Katingan Hilir / Tengah"
                    value={alamatKecamatan}
                    onChange={(e) => setAlamatKecamatan(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:cursor-not-allowed"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Limbah B3</label>
                <input
                  type="text"
                  disabled={!isAdmin}
                  placeholder="Contoh: Oli Bekas, Limbah Medis Infeksius, Filter Bekas"
                  value={jenisLimbah}
                  onChange={(e) => setJenisLimbah(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:cursor-not-allowed"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kapasitas TPS (M3)</label>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    placeholder="Contoh: 20 m3"
                    value={kapasitasTps}
                    onChange={(e) => setKapasitasTps(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status Izin</label>
                  <select
                    disabled={!isAdmin}
                    value={statusIzin}
                    onChange={(e) => setStatusIzin(e.target.value as any)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:cursor-not-allowed"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Perpanjangan">Perpanjangan</option>
                    <option value="Habis">Habis</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowUsahaModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!isAdmin}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Simpan Data Usaha
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Laporan Triwulan */}
      {showLaporanModal && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg p-6 animate-in fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {editingLaporanId ? 'Edit Laporan Triwulan' : 'Tambah Laporan Triwulan Pengelolaan LB3'}
              </h3>
              <button onClick={() => setShowLaporanModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveLaporan} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Usaha / Kegiatan *</label>
                <input
                  type="text"
                  required
                  disabled={!isAdmin}
                  placeholder="Nama perusahaan / fasilitas"
                  value={lapNamaUsaha}
                  onChange={(e) => setLapNamaUsaha(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Status Pelaporan Triwulan (I - IV):
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['triwulan1', 'triwulan2', 'triwulan3', 'triwulan4'] as const).map((tw, idx) => {
                    const currentVal = tw === 'triwulan1' ? triwulan1 : tw === 'triwulan2' ? triwulan2 : tw === 'triwulan3' ? triwulan3 : triwulan4;
                    const setter = tw === 'triwulan1' ? setTriwulan1 : tw === 'triwulan2' ? setTriwulan2 : tw === 'triwulan3' ? setTriwulan3 : setTriwulan4;
                    return (
                      <button
                        type="button"
                        key={tw}
                        disabled={!isAdmin}
                        onClick={() => setter(currentVal === 'Sudah' ? 'Belum' : 'Sudah')}
                        className={`py-2 px-1 text-xs font-bold rounded-lg border text-center transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
                          currentVal === 'Sudah'
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-slate-50 border-slate-200 text-slate-400'
                        }`}
                      >
                        TW {idx + 1}: {currentVal}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Total Volume (Ton)</label>
                  <input
                    type="number"
                    step="0.01"
                    disabled={!isAdmin}
                    placeholder="Contoh: 18.5"
                    value={volumeTon}
                    onChange={(e) => setVolumeTon(e.target.value === '' ? '' : parseFloat(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">No. Manifest Festronik</label>
                  <input
                    type="text"
                    disabled={!isAdmin}
                    placeholder="KLHK-FEST-..."
                    value={manifest}
                    onChange={(e) => setManifest(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan Verifikasi</label>
                <input
                  type="text"
                  disabled={!isAdmin}
                  placeholder="Catatan tindak lanjut / rekomendasi"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:cursor-not-allowed"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowLaporanModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!isAdmin}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Simpan Laporan Triwulan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
