import React, { useState } from 'react';
import { IndicatorRow } from '../../types/dlh';
import { Plus, Trash2, Edit2, Download, Search, Check, X, Lock, MapPin, FileSpreadsheet } from 'lucide-react';
import { formatAngka } from '../../utils/calculations';
import { VisitorModeBanner } from './VisitorModeBanner';
import { ExcelTemplateActions } from './ExcelTemplateActions';
import { ExcelTemplateConfig } from '../../utils/excelTemplateHelpers';

interface IndicatorTableFormProps {
  sectionTitle: string;
  sectionSubtitle: string;
  items: IndicatorRow[];
  year: number;
  onUpdateItems: (newItems: IndicatorRow[]) => void;
  nameLabel?: string;
  namePlaceholder?: string;
  showCoordinates?: boolean;
  isAdmin?: boolean;
  onOpenLogin?: () => void;
}

export const IndicatorTableForm: React.FC<IndicatorTableFormProps> = ({
  sectionTitle,
  sectionSubtitle,
  items,
  year,
  onUpdateItems,
  nameLabel = 'Nama Titik / Lokasi Pantau',
  namePlaceholder = 'Contoh: Sungai Katingan Hilir / Kawasan Perkantoran',
  showCoordinates = false,
  isAdmin = false,
  onOpenLogin
}) => {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Form states
  const [nama, setNama] = useState('');
  const [koordinat, setKoordinat] = useState('');
  const [target, setTarget] = useState<number | ''>('');
  const [realisasi, setRealisasi] = useState<number | ''>('');
  const [keterangan, setKeterangan] = useState('');

  // Calculations
  const totalTarget = items.reduce((acc, c) => acc + (c.target || 0), 0);
  const totalRealisasi = items.reduce((acc, c) => acc + (c.realisasi || 0), 0);
  const avgTarget = items.length > 0 ? Number((totalTarget / items.length).toFixed(2)) : 0;
  const avgRealisasi = items.length > 0 ? Number((totalRealisasi / items.length).toFixed(2)) : 0;
  const overallPercentage = avgTarget > 0 ? Number(((avgRealisasi / avgTarget) * 100).toFixed(2)) : 0;

  const filteredItems = items.filter((item) =>
    item.nama.toLowerCase().includes(search.toLowerCase()) ||
    (item.koordinat || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.keterangan || '').toLowerCase().includes(search.toLowerCase())
  );

  const handleOpenAdd = () => {
    setEditingId(null);
    setNama('');
    setKoordinat('');
    setTarget('');
    setRealisasi('');
    setKeterangan('');
    setShowAddForm(true);
  };

  const handleOpenEdit = (item: IndicatorRow) => {
    setEditingId(item.id);
    setNama(item.nama);
    setKoordinat(item.koordinat || '');
    setTarget(item.target);
    setRealisasi(item.realisasi);
    setKeterangan(item.keterangan || '');
    setShowAddForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim() || target === '' || realisasi === '') return;

    const numTarget = Number(target);
    const numRealisasi = Number(realisasi);
    const persentase = numTarget > 0 ? Number(((numRealisasi / numTarget) * 100).toFixed(2)) : 0;

    if (editingId) {
      const updated = items.map((it) =>
        it.id === editingId
          ? {
              ...it,
              nama,
              ...(showCoordinates ? { koordinat: koordinat.trim() || undefined } : {}),
              target: numTarget,
              realisasi: numRealisasi,
              persentase,
              keterangan
            }
          : it
      );
      onUpdateItems(updated);
    } else {
      const newItem: IndicatorRow = {
        id: `ind-${Date.now()}`,
        nama,
        ...(showCoordinates && koordinat.trim() ? { koordinat: koordinat.trim() } : {}),
        target: numTarget,
        realisasi: numRealisasi,
        persentase,
        keterangan,
        satuan: 'Indeks'
      };
      onUpdateItems([...items, newItem]);
    }

    setShowAddForm(false);
    setEditingId(null);
  };

  const handleDelete = (id: string) => {
    if (confirm('Yakin ingin menghapus data baris indikator ini?')) {
      onUpdateItems(items.filter((it) => it.id !== id));
    }
  };

  const handleExportCsv = () => {
    const headers = showCoordinates
      ? ['No', 'Nama Titik / Lokasi', 'Titik Koordinat', 'Target', 'Realisasi', 'Persentase (%)', 'Keterangan']
      : ['No', 'Nama Titik / Lokasi', 'Target', 'Realisasi', 'Persentase (%)', 'Keterangan'];
    const rows = items.map((it, idx) => {
      if (showCoordinates) {
        return [
          idx + 1,
          `"${it.nama.replace(/"/g, '""')}"`,
          `"${(it.koordinat || '').replace(/"/g, '""')}"`,
          it.target,
          it.realisasi,
          it.persentase,
          `"${(it.keterangan || '').replace(/"/g, '""')}"`
        ];
      }
      return [
        idx + 1,
        `"${it.nama.replace(/"/g, '""')}"`,
        it.target,
        it.realisasi,
        it.persentase,
        `"${(it.keterangan || '').replace(/"/g, '""')}"`
      ];
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${sectionTitle.replace(/[^a-zA-Z0-9]/g, '_')}_${year}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Excel Template configuration
  const excelConfig: ExcelTemplateConfig<IndicatorRow> = {
    templateName: `Template_Input_${sectionTitle.replace(/[^a-zA-Z0-9]/g, '_')}_${year}`,
    sheetName: sectionTitle.slice(0, 30),
    columns: showCoordinates
      ? [
          { header: 'Nama Titik Pantau / Lokasi', key: 'nama', example: 'Sungai Katingan Hilir Jembatan Kasongan' },
          { header: 'Titik Koordinat', key: 'koordinat', example: '-1.9023, 113.3820' },
          { header: 'Target', key: 'target', example: 60.00, type: 'number' },
          { header: 'Realisasi', key: 'realisasi', example: 62.45, type: 'number' },
          { header: 'Keterangan', key: 'keterangan', example: 'Memenuhi Baku Mutu Kategori Baik' }
        ]
      : [
          { header: 'Nama Titik / Lokasi Kawasan', key: 'nama', example: 'Kawasan Perkantoran Pemkab Katingan' },
          { header: 'Target', key: 'target', example: 85.00, type: 'number' },
          { header: 'Realisasi', key: 'realisasi', example: 88.20, type: 'number' },
          { header: 'Keterangan', key: 'keterangan', example: 'Kondisi Mutu Lingkungan Terjaga' }
        ],
    sampleRows: items.slice(0, 3).map((it) => ({
      nama: it.nama,
      ...(showCoordinates ? { koordinat: it.koordinat || '' } : {}),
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
        id: `ind-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        nama: namaVal,
        ...(showCoordinates && row.koordinat ? { koordinat: String(row.koordinat).trim() } : {}),
        target: targetVal,
        realisasi: realisasiVal,
        persentase,
        keterangan: String(row.keterangan || '').trim(),
        satuan: 'Indeks'
      };
    }
  };

  const handleDataLoadedFromExcel = (newItems: IndicatorRow[], mode: 'replace' | 'append') => {
    if (mode === 'replace') {
      onUpdateItems(newItems);
    } else {
      onUpdateItems([...items, ...newItems]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            {sectionTitle} Tahun {year}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {sectionSubtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Download & Upload Template Excel Actions */}
          <ExcelTemplateActions
            config={excelConfig}
            onDataLoaded={handleDataLoadedFromExcel}
            isAdmin={isAdmin}
            onOpenLogin={onOpenLogin}
          />

          <button
            onClick={handleExportCsv}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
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
                <span>Tambah Data</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-amber-700" />
                <span>Login Admin untuk Tambah Data</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Visitor / Admin Status Banner */}
      <VisitorModeBanner isAdmin={isAdmin} onOpenLogin={onOpenLogin} formName={sectionTitle} />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 mb-1">Rata-rata Target {year}</div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{formatAngka(avgTarget)}</div>
          <div className="text-xs text-slate-400 mt-1 font-mono">{items.length} lokasi titik pengukuran</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 mb-1">Rata-rata Realisasi {year}</div>
          <div className="text-2xl font-bold font-mono text-emerald-700 tabular-nums">{formatAngka(avgRealisasi)}</div>
          <div className="text-xs text-slate-400 mt-1 font-mono">Nilai indeks agregat dinas</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 mb-1">Capaian Persentase</div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {formatAngka(overallPercentage)}%
          </div>
          <div className="text-xs text-emerald-600 mt-1 font-semibold">
            {overallPercentage >= 100 ? 'Memenuhi Target Sasaran (≥100%)' : 'Belum Memenuhi Target (<100%)'}
          </div>
        </div>
      </div>

      {/* Form Drawer / Modal for Add / Edit */}
      {showAddForm && (
        <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-5 animate-in fade-in">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900">
              {editingId ? 'Edit Data Indikator' : 'Form Tambah Data Baru'}
            </h3>
            <button
              onClick={() => setShowAddForm(false)}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className={showCoordinates ? 'md:col-span-2' : 'md:col-span-3'}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {nameLabel} *
                </label>
                <input
                  type="text"
                  required
                  placeholder={namePlaceholder}
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                />
              </div>

              {showCoordinates && (
                <div className="md:col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Titik Koordinat</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: -1.9023, 113.3820"
                    value={koordinat}
                    onChange={(e) => setKoordinat(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Format: Lat, Lng</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Target (Indeks / Angka) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="Contoh: 60.00"
                  value={target}
                  onChange={(e) => setTarget(e.target.value === '' ? '' : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Realisasi (Indeks / Angka) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="Contoh: 62.45"
                  value={realisasi}
                  onChange={(e) => setRealisasi(e.target.value === '' ? '' : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kalkulasi Persentase Otomatis
                </label>
                <div className="w-full px-3 py-2 text-sm font-mono bg-slate-100 border border-slate-200 rounded-lg text-slate-700 font-bold">
                  {target && realisasi && Number(target) > 0
                    ? `${((Number(realisasi) / Number(target)) * 100).toFixed(2)} %`
                    : '0.00 %'}
                </div>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keterangan / Parameter Tambahan (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Memenuhi Baku Mutu / Parameter Uji TSS, BOD, COD / Rekomendasi"
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-emerald-200/60">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors shadow-xs flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{editingId ? 'Simpan Perubahan' : 'Tambahkan Data'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table & Search */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama lokasi atau keterangan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div className="text-xs text-slate-500 font-mono">
            Total Data: <span className="font-bold text-slate-800">{filteredItems.length}</span> baris
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/80 text-slate-600 border-b border-slate-200 font-semibold">
                <th className="py-3 px-4 w-12 text-center">No</th>
                <th className="py-3 px-4">{nameLabel}</th>
                {showCoordinates && (
                  <th className="py-3 px-4 w-44">Titik Koordinat</th>
                )}
                <th className="py-3 px-4 text-right">Target</th>
                <th className="py-3 px-4 text-right">Realisasi</th>
                <th className="py-3 px-4 text-right">Persentase (%)</th>
                <th className="py-3 px-4">Keterangan</th>
                <th className="py-3 px-4 w-24 text-center no-print">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={showCoordinates ? 8 : 7} className="py-8 text-center text-slate-400">
                    Belum ada data untuk tahun {year}. Klik tombol &quot;Tambah Data&quot; di atas.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 text-center font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{item.nama}</td>
                    {showCoordinates && (
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                        {item.koordinat ? (
                          <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-200 font-mono">
                            <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span>{item.koordinat}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">-</span>
                        )}
                      </td>
                    )}
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{formatAngka(item.target)}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-800 tabular-nums">
                      {formatAngka(item.realisasi)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                      <span className={item.persentase >= 100 ? 'text-emerald-700' : 'text-amber-700'}>
                        {formatAngka(item.persentase)}%
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 max-w-xs truncate">{item.keterangan || '-'}</td>
                    <td className="py-3 px-4 text-center no-print">
                      <div className="flex items-center justify-center gap-1">
                        {isAdmin ? (
                          <>
                            <button
                              onClick={() => handleOpenEdit(item)}
                              title="Edit baris ini"
                              className="p-1 text-slate-400 hover:text-emerald-600 rounded hover:bg-slate-100 transition-colors"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(item.id)}
                              title="Hapus baris ini"
                              className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-slate-100 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={onOpenLogin}
                            title="Hanya Lihat (Login Admin untuk ubah data)"
                            className="p-1 text-slate-400 hover:text-amber-800 hover:bg-amber-50 rounded transition-colors"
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
            {filteredItems.length > 0 && (
              <tfoot>
                <tr className="bg-slate-50 font-bold border-t border-slate-200 text-slate-900">
                  <td colSpan={showCoordinates ? 3 : 2} className="py-3 px-4 text-right font-semibold">
                    RATA-RATA KINERJA KABUPATEN:
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{formatAngka(avgTarget)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-800">{formatAngka(avgRealisasi)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                    {formatAngka(overallPercentage)}%
                  </td>
                  <td colSpan={2} className="py-3 px-4 text-xs text-slate-500 font-normal">
                    {overallPercentage >= 100 ? 'Mencapai target kinerja' : 'Perlu percepatan'}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};
