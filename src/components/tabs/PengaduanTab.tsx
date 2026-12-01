import React, { useState } from 'react';
import { Pengaduan } from '../../types/dlh';
import { Plus, Trash2, Edit2, Download, Search, CheckCircle, Clock, AlertTriangle, X, Lock } from 'lucide-react';
import { VisitorModeBanner } from '../common/VisitorModeBanner';
import { ExcelTemplateActions } from '../common/ExcelTemplateActions';
import { ExcelTemplateConfig } from '../../utils/excelTemplateHelpers';

interface PengaduanTabProps {
  items: Pengaduan[];
  year: number;
  onUpdateItems: (newItems: Pengaduan[]) => void;
  isAdmin?: boolean;
  onOpenLogin?: () => void;
}

export const PengaduanTab: React.FC<PengaduanTabProps> = ({
  items,
  year,
  onUpdateItems,
  isAdmin = false,
  onOpenLogin
}) => {
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states
  const [tanggalPengaduan, setTanggalPengaduan] = useState('');
  const [namaPengaduan, setNamaPengaduan] = useState('');
  const [pelapor, setPelapor] = useState('');
  const [lokasi, setLokasi] = useState('');
  const [tanggalDitanggapi, setTanggalDitanggapi] = useState('');
  const [tanggapanTindaklanjut, setTanggapanTindaklanjut] = useState('');
  const [status, setStatus] = useState<Pengaduan['status']>('Selesai');

  const excelPengaduanConfig: ExcelTemplateConfig<Pengaduan> = {
    sheetName: `Pengaduan_${year}`,
    filenamePrefix: `Template_Excel_Pengaduan_Masyarakat_${year}`,
    columns: [
      { key: 'tanggalPengaduan', label: 'Tanggal Pengaduan (YYYY-MM-DD)', width: 25, required: true, example: '2024-05-12' },
      { key: 'namaPengaduan', label: 'Nama Pengaduan / Perihal Kasus', width: 40, required: true, example: 'Dugaan Pencemaran Limbah Cair ke Parit' },
      { key: 'pelapor', label: 'Nama Pelapor', width: 28, example: 'Masyarakat RT 04 Desa Hampalit' },
      { key: 'lokasi', label: 'Lokasi Kasus / Titik Kejadian', width: 32, example: 'Jl. Tjilik Riwut Km 14, Katingan Hilir' },
      { key: 'tanggalDitanggapi', label: 'Tanggal Ditanggapi (YYYY-MM-DD)', width: 25, example: '2024-05-15' },
      { key: 'tanggapanTindaklanjut', label: 'Tindak Lanjut & Tanggapan DLH', width: 48, example: 'Verifikasi lapangan bersama tim PPLH, pengambilan sampel, dan berita acara klarifikasi' },
      { key: 'status', label: 'Status (Selesai / Tindak Lanjut / Pemeriksaan Lapangan / Diterima)', width: 32, example: 'Selesai' },
    ],
    sampleRows: [
      {
        tanggalPengaduan: `${year}-03-10`,
        namaPengaduan: 'Penumpukan Sampah Liar di Pinggir Jalan Negara',
        pelapor: 'Forum Pemuda Peduli Kebersihan',
        lokasi: 'Kelurahan Kasongan Lama',
        tanggalDitanggapi: `${year}-03-12`,
        tanggapanTindaklanjut: 'Pengangkutan sampah liar dengan armada DLH ke TPA Telangkah dan pemasangan papan larangan',
        status: 'Selesai'
      },
      {
        tanggalPengaduan: `${year}-06-20`,
        namaPengaduan: 'Asap Pembakaran Sekam Padi Penggilingan',
        pelapor: 'Warga Sekitar Pabrik',
        lokasi: 'Kecamatan Pulau Malan',
        tanggalDitanggapi: `${year}-06-22`,
        tanggapanTindaklanjut: 'Pembinaan teknis cerobong asap dan teguran tertulis kepada penanggung jawab usaha',
        status: 'Tindak Lanjut'
      }
    ],
    transformRow: (raw, index) => {
      const namaPengaduan = String(raw.namaPengaduan || raw['nama pengaduan'] || raw['perihal'] || '').trim();
      if (!namaPengaduan) return null;
      const tanggalPengaduan = String(raw.tanggalPengaduan || raw['tanggal pengaduan'] || '').trim() || new Date().toISOString().split('T')[0];
      const pelapor = String(raw.pelapor || raw['nama pelapor'] || 'Masyarakat Katingan').trim();
      const lokasi = String(raw.lokasi || raw['lokasi kasus'] || 'Kabupaten Katingan').trim();
      const tanggalDitanggapi = String(raw.tanggalDitanggapi || raw['tanggal ditanggapi'] || '').trim();
      const tanggapanTindaklanjut = String(raw.tanggapanTindaklanjut || raw['tindak lanjut'] || raw['tanggapan'] || '').trim();
      const rawStatus = String(raw.status || '').trim().toLowerCase();

      let validatedStatus: Pengaduan['status'] = 'Selesai';
      if (rawStatus.includes('tindak')) validatedStatus = 'Tindak Lanjut';
      else if (rawStatus.includes('periksa') || rawStatus.includes('lapangan')) validatedStatus = 'Pemeriksaan Lapangan';
      else if (rawStatus.includes('terima')) validatedStatus = 'Diterima';

      return {
        id: `aduan-excel-${Date.now()}-${index}`,
        tanggalPengaduan,
        namaPengaduan,
        pelapor,
        lokasi,
        tanggalDitanggapi,
        tanggapanTindaklanjut,
        status: validatedStatus
      };
    }
  };

  const handleUploadExcel = (parsedRows: Pengaduan[], mode: 'append' | 'replace') => {
    if (mode === 'replace') {
      onUpdateItems(parsedRows);
    } else {
      onUpdateItems([...items, ...parsedRows]);
    }
  };

  const totalSelesai = items.filter((i) => i.status === 'Selesai').length;
  const totalProses = items.length - totalSelesai;
  const persentasePenyelesaian = items.length > 0 ? Number(((totalSelesai / items.length) * 100).toFixed(1)) : 100;

  const filteredItems = items.filter((i) =>
    i.namaPengaduan.toLowerCase().includes(search.toLowerCase()) ||
    i.pelapor.toLowerCase().includes(search.toLowerCase()) ||
    i.lokasi.toLowerCase().includes(search.toLowerCase()) ||
    i.tanggapanTindaklanjut.toLowerCase().includes(search.toLowerCase())
  );

  const handleOpenAdd = () => {
    setEditingId(null);
    setTanggalPengaduan(new Date().toISOString().split('T')[0]);
    setNamaPengaduan('');
    setPelapor('');
    setLokasi('Kecamatan Katingan Hilir');
    setTanggalDitanggapi(new Date().toISOString().split('T')[0]);
    setTanggapanTindaklanjut('');
    setStatus('Selesai');
    setShowModal(true);
  };

  const handleOpenEdit = (item: Pengaduan) => {
    setEditingId(item.id);
    setTanggalPengaduan(item.tanggalPengaduan);
    setNamaPengaduan(item.namaPengaduan);
    setPelapor(item.pelapor);
    setLokasi(item.lokasi);
    setTanggalDitanggapi(item.tanggalDitanggapi);
    setTanggapanTindaklanjut(item.tanggapanTindaklanjut);
    setStatus(item.status);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaPengaduan.trim() || !tanggalPengaduan) return;

    if (editingId) {
      onUpdateItems(
        items.map((i) =>
          i.id === editingId
            ? { ...i, tanggalPengaduan, namaPengaduan, pelapor, lokasi, tanggalDitanggapi, tanggapanTindaklanjut, status }
            : i
        )
      );
    } else {
      const newItem: Pengaduan = {
        id: `aduan-${Date.now()}`,
        tanggalPengaduan,
        namaPengaduan,
        pelapor: pelapor || 'Masyarakat Katingan',
        lokasi: lokasi || 'Kabupaten Katingan',
        tanggalDitanggapi,
        tanggapanTindaklanjut,
        status
      };
      onUpdateItems([...items, newItem]);
    }
    setShowModal(false);
  };

  const handleDelete = (id: string) => {
    if (confirm('Hapus data pengaduan ini?')) {
      onUpdateItems(items.filter((i) => i.id !== id));
    }
  };

  const handleExportCsv = () => {
    const headers = ['No', 'Tanggal Pengaduan', 'Nama Pengaduan', 'Pelapor', 'Lokasi', 'Tanggal Ditanggapi', 'Tanggapan / Tindak Lanjut', 'Status'];
    const rows = items.map((i, idx) => [
      idx + 1,
      i.tanggalPengaduan,
      `"${i.namaPengaduan.replace(/"/g, '""')}"`,
      `"${i.pelapor.replace(/"/g, '""')}"`,
      `"${i.lokasi.replace(/"/g, '""')}"`,
      i.tanggalDitanggapi,
      `"${i.tanggapanTindaklanjut.replace(/"/g, '""')}"`,
      i.status
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Pengaduan_Lingkungan_Katingan_${year}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            4. Pengaduan Masyarakat Bidang Lingkungan Hidup Tahun {year}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Pencatatan tanggal pengaduan, verifikasi lapangan, dan tindak lanjut penanganan aduan masyarakat.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Excel Template Actions */}
          <ExcelTemplateActions
            config={excelPengaduanConfig}
            currentData={items}
            onDataUploaded={handleUploadExcel}
            isAdmin={isAdmin}
            onOpenLogin={onOpenLogin}
            formName="Pengaduan Masyarakat"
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
                <span>Catat Pengaduan Baru</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-amber-700" />
                <span>Login Admin untuk Catat Pengaduan</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Visitor / Admin Status Banner */}
      <VisitorModeBanner isAdmin={isAdmin} onOpenLogin={onOpenLogin} formName="Pengaduan Masyarakat" />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 mb-1">Total Aduan Masuk</div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{items.length}</div>
          <div className="text-xs text-slate-400 mt-1">Pengaduan tercatat tahun {year}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 mb-1">Telah Ditanggapi & Selesai</div>
          <div className="text-2xl font-bold font-mono text-emerald-700 tabular-nums">{totalSelesai}</div>
          <div className="text-xs text-emerald-600 mt-1 font-semibold">{persentasePenyelesaian}% Tingkat Penyelesaian</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 mb-1">Dalam Proses Verifikasi</div>
          <div className="text-2xl font-bold font-mono text-amber-700 tabular-nums">{totalProses}</div>
          <div className="text-xs text-slate-400 mt-1">Pemeriksaan lapangan / koordinasi</div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari perihal pengaduan, pelapor, lokasi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {filteredItems.length} Aduan Ditampilkan
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                <th className="py-3 px-4 w-12 text-center">No</th>
                <th className="py-3 px-4 w-32">Tanggal Aduan</th>
                <th className="py-3 px-4">Nama Pengaduan / Perihal</th>
                <th className="py-3 px-4">Pelapor & Lokasi</th>
                <th className="py-3 px-4 w-32">Tanggal Ditanggapi</th>
                <th className="py-3 px-4">Tanggapan / Tindak Lanjut DLH</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 w-20 text-center no-print">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    Tidak ada catatan pengaduan yang cocok.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 text-center font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">{item.tanggalPengaduan}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{item.namaPengaduan}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{item.pelapor}</div>
                      <div className="text-slate-400 text-xs">{item.lokasi}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {item.tanggalDitanggapi || '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-sm leading-relaxed">
                      {item.tanggapanTindaklanjut || '-'}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span
                        className={`text-xs px-2 py-0.5 rounded font-semibold ${
                          item.status === 'Selesai'
                            ? 'bg-emerald-50 text-emerald-700'
                            : item.status === 'Tindak Lanjut'
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center no-print">
                      <div className="flex items-center justify-center gap-1">
                        {isAdmin ? (
                          <>
                            <button
                              onClick={() => handleOpenEdit(item)}
                              title="Tindak Lanjut & Edit Aduan"
                              className="p-1 text-slate-400 hover:text-emerald-600 rounded hover:bg-slate-100"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(item.id)}
                              title="Hapus Aduan"
                              className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-slate-100"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={onOpenLogin}
                            title="Hanya Lihat (Login Admin untuk menindaklanjuti atau mengubah status)"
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
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-xl p-6 animate-in fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {editingId ? 'Edit Data Pengaduan' : 'Form Pengaduan Lingkungan Hidup'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal Pengaduan *</label>
                  <input
                    type="date"
                    required
                    value={tanggalPengaduan}
                    onChange={(e) => setTanggalPengaduan(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal Ditanggapi</label>
                  <input
                    type="date"
                    value={tanggalDitanggapi}
                    onChange={(e) => setTanggalDitanggapi(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Pengaduan / Perihal Kasus *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Dugaan Pencemaran Air Limbah / Penumpukan Sampah"
                  value={namaPengaduan}
                  onChange={(e) => setNamaPengaduan(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Pelapor / Masyarakat</label>
                  <input
                    type="text"
                    placeholder="Contoh: Warga RT 02 / Forum Masyarakat"
                    value={pelapor}
                    onChange={(e) => setPelapor(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Lokasi Kejadian</label>
                  <input
                    type="text"
                    placeholder="Contoh: Kasongan Hilir / Km 4"
                    value={lokasi}
                    onChange={(e) => setLokasi(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tanggapan / Tindak Lanjut Dinas Lingkungan Hidup *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Jelaskan tindakan teknis, hasil kunjungan lapangan, atau surat rekomendasi yang diberikan..."
                  value={tanggapanTindaklanjut}
                  onChange={(e) => setTanggapanTindaklanjut(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status Penanganan</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="Diterima">Diterima</option>
                  <option value="Pemeriksaan Lapangan">Pemeriksaan Lapangan</option>
                  <option value="Tindak Lanjut">Tindak Lanjut</option>
                  <option value="Selesai">Selesai</option>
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
                  Simpan Pengaduan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
