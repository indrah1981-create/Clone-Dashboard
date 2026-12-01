import React, { useMemo, useState } from 'react';
import { RealisasiPendapatanBulanan, RealisasiPendapatanItem } from '../../types/dlh';
import {
  MONTH_NAMES,
  calcPendapatanPersen,
  computePendapatanItemTotals,
  formatAngka,
  formatRupiah,
  normalizePendapatanBulanan,
  summarizePendapatanList
} from '../../utils/calculations';
import {
  Coins,
  Plus,
  Edit2,
  Trash2,
  Search,
  Download,
  Printer,
  Lock,
  X,
  TrendingUp,
  Wallet,
  Percent,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Calendar,
  Copy
} from 'lucide-react';
import { VisitorModeBanner } from '../common/VisitorModeBanner';
import { ExcelTemplateActions } from '../common/ExcelTemplateActions';
import { ExcelTemplateConfig } from '../../utils/excelTemplateHelpers';

interface RealisasiPendapatanTabProps {
  items: RealisasiPendapatanItem[];
  year: number;
  onUpdateItems: (newItems: RealisasiPendapatanItem[]) => void;
  isAdmin?: boolean;
  onOpenLogin?: () => void;
}

interface PendapatanExcelRow {
  namaJenisPendapatan: string;
  bulan: string;
  targetPerbulan: number;
  realisasiPerbulan: number;
  keuanganPersen: number;
  catatan: string;
  keterangan: string;
}

const parseNumericInput = (val: string | number | undefined): number => {
  if (typeof val === 'number') return Number.isFinite(val) ? Math.max(0, val) : 0;
  if (!val) return 0;
  const cleaned = String(val)
    .replace(/Rp/gi, '')
    .replace(/%/g, '')
    .replace(/\s+/g, '')
    .replace(/\./g, '')
    .replace(/,/g, '.');
  const num = Number(cleaned);
  return Number.isFinite(num) ? Math.max(0, num) : 0;
};

export const RealisasiPendapatanTab: React.FC<RealisasiPendapatanTabProps> = ({
  items,
  year,
  onUpdateItems,
  isAdmin = false,
  onOpenLogin
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RealisasiPendapatanItem | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Modal form states
  const [namaJenisPendapatan, setNamaJenisPendapatan] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [monthlyDraft, setMonthlyDraft] = useState<RealisasiPendapatanBulanan[]>(() =>
    normalizePendapatanBulanan()
  );

  // Live totals auto-calculated from monthlyDraft
  const draftTotals = useMemo(() => {
    const anggaran = monthlyDraft.reduce(
      (acc, m) => acc + Math.max(0, Number(m.targetPerbulan) || 0),
      0
    );
    const realisasiKeuangan = monthlyDraft.reduce(
      (acc, m) => acc + Math.max(0, Number(m.realisasiPerbulan) || 0),
      0
    );
    return {
      anggaran,
      realisasiKeuangan,
      persentaseKeuangan: calcPendapatanPersen(anggaran, realisasiKeuangan)
    };
  }, [monthlyDraft]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const matchName = item.namaJenisPendapatan.toLowerCase().includes(q);
      const matchKet = (item.keterangan || '').toLowerCase().includes(q);
      const matchMonthNote = (item.realisasiBulanan || []).some(
        (m) => (m.catatan || '').toLowerCase().includes(q) || m.bulan.toLowerCase().includes(q)
      );
      return matchName || matchKet || matchMonthNote;
    });
  }, [items, searchQuery]);

  const summary = useMemo(() => summarizePendapatanList(items), [items]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    filteredItems.forEach((it) => {
      next[it.id] = true;
    });
    setExpandedIds(next);
  };

  const collapseAll = () => {
    setExpandedIds({});
  };

  const anyExpanded = filteredItems.some((it) => expandedIds[it.id]);

  // Inline update for an expanded monthly cell (Admin only)
  const handleInlineMonthChange = (
    itemId: string,
    bulan: string,
    field: 'targetPerbulan' | 'realisasiPerbulan' | 'catatan',
    rawValue: string
  ) => {
    if (!isAdmin) {
      if (onOpenLogin) onOpenLogin();
      return;
    }

    const nextItems = items.map((item) => {
      if (item.id !== itemId) return item;
      const baseMonths = normalizePendapatanBulanan(
        item.realisasiBulanan,
        item.anggaran,
        item.realisasiKeuangan
      );
      const updatedMonths = baseMonths.map((m) => {
        if (m.bulan.toLowerCase() !== bulan.toLowerCase()) return m;
        const targetPerbulan =
          field === 'targetPerbulan' ? Math.max(0, Number(rawValue) || 0) : m.targetPerbulan;
        const realisasiPerbulan =
          field === 'realisasiPerbulan' ? Math.max(0, Number(rawValue) || 0) : m.realisasiPerbulan;
        const catatan = field === 'catatan' ? rawValue : m.catatan || '';
        return {
          ...m,
          targetPerbulan,
          realisasiPerbulan,
          keuanganPersen: calcPendapatanPersen(targetPerbulan, realisasiPerbulan),
          catatan
        };
      });

      const anggaran = updatedMonths.reduce((acc, m) => acc + m.targetPerbulan, 0);
      const realisasiKeuangan = updatedMonths.reduce((acc, m) => acc + m.realisasiPerbulan, 0);
      return {
        ...item,
        realisasiBulanan: updatedMonths,
        anggaran,
        realisasiKeuangan,
        persentaseKeuangan: calcPendapatanPersen(anggaran, realisasiKeuangan)
      };
    });

    onUpdateItems(nextItems);
  };

  // Excel import/export supporting 12-month rows grouped by Nama Jenis Pendapatan
  const excelConfig: ExcelTemplateConfig<PendapatanExcelRow> = useMemo(() => {
    const sampleRows: PendapatanExcelRow[] = [];
    if (items.length > 0) {
      items.forEach((item) => {
        const months = normalizePendapatanBulanan(
          item.realisasiBulanan,
          item.anggaran,
          item.realisasiKeuangan
        );
        months.forEach((m) => {
          sampleRows.push({
            namaJenisPendapatan: item.namaJenisPendapatan,
            bulan: m.bulan,
            targetPerbulan: m.targetPerbulan,
            realisasiPerbulan: m.realisasiPerbulan,
            keuanganPersen: calcPendapatanPersen(m.targetPerbulan, m.realisasiPerbulan),
            catatan: m.catatan || '',
            keterangan: item.keterangan || ''
          });
        });
      });
    } else {
      MONTH_NAMES.forEach((bulan) => {
        sampleRows.push({
          namaJenisPendapatan: 'Retribusi Pelayanan Persampahan / Kebersihan',
          bulan,
          targetPerbulan: 25000000,
          realisasiPerbulan: 24000000,
          keuanganPersen: 96,
          catatan: `Setoran retribusi bulan ${bulan}`,
          keterangan: 'Retribusi pelayanan kebersihan Kab. Katingan'
        });
      });
    }

    return {
      templateName: `Template_Rincian_Bulanan_Pendapatan_PAD_${year}`,
      sheetName: 'Rincian_Bulanan_PAD',
      columns: [
        {
          header: 'Nama Jenis Pendapatan',
          key: 'namaJenisPendapatan',
          example: 'Retribusi Pelayanan Persampahan / Kebersihan',
          type: 'string',
          required: true,
          width: 40
        },
        {
          header: 'Bulan',
          key: 'bulan',
          example: 'Januari',
          type: 'string',
          required: true,
          width: 14
        },
        {
          header: 'Target Perbulan',
          key: 'targetPerbulan',
          example: 25000000,
          type: 'number',
          required: true,
          width: 20
        },
        {
          header: 'Realisasi Pendapatan perbulan',
          key: 'realisasiPerbulan',
          example: 24000000,
          type: 'number',
          required: true,
          width: 26
        },
        {
          header: 'Keuangan % Perbulan',
          key: 'keuanganPersen',
          example: 96,
          type: 'number',
          width: 18
        },
        {
          header: 'Catatan',
          key: 'catatan',
          example: 'Setoran bulan Januari',
          type: 'string',
          width: 34
        },
        {
          header: 'Keterangan',
          key: 'keterangan',
          example: 'Pemungutan retribusi pelayanan kebersihan',
          type: 'string',
          width: 36
        }
      ],
      sampleRows,
      mapRowToItem: (row) => {
        const nama = String(row.namaJenisPendapatan || '').trim();
        if (!nama) return null;
        const bulanRaw = String(row.bulan || 'Januari').trim();
        const matchedBulan =
          MONTH_NAMES.find((m) => m.toLowerCase() === bulanRaw.toLowerCase()) || 'Januari';
        const targetPerbulan = parseNumericInput(row.targetPerbulan);
        const realisasiPerbulan = parseNumericInput(row.realisasiPerbulan);
        return {
          namaJenisPendapatan: nama,
          bulan: matchedBulan,
          targetPerbulan,
          realisasiPerbulan,
          keuanganPersen: calcPendapatanPersen(targetPerbulan, realisasiPerbulan),
          catatan: String(row.catatan || '').trim(),
          keterangan: String(row.keterangan || '').trim()
        };
      }
    };
  }, [items, year]);

  const handleExcelDataLoaded = (rows: PendapatanExcelRow[], mode: 'replace' | 'append') => {
    const grouped = new Map<
      string,
      {
        namaJenisPendapatan: string;
        keterangan: string;
        monthsMap: Map<string, RealisasiPendapatanBulanan>;
      }
    >();

    rows.forEach((r) => {
      const key = r.namaJenisPendapatan.trim().toLowerCase();
      if (!grouped.has(key)) {
        grouped.set(key, {
          namaJenisPendapatan: r.namaJenisPendapatan.trim(),
          keterangan: r.keterangan || '',
          monthsMap: new Map()
        });
      }
      const entry = grouped.get(key)!;
      if (!entry.keterangan && r.keterangan) {
        entry.keterangan = r.keterangan;
      }
      entry.monthsMap.set(r.bulan.toLowerCase(), {
        bulan: r.bulan,
        targetPerbulan: r.targetPerbulan,
        realisasiPerbulan: r.realisasiPerbulan,
        keuanganPersen: calcPendapatanPersen(r.targetPerbulan, r.realisasiPerbulan),
        catatan: r.catatan
      });
    });

    const parsedItems: RealisasiPendapatanItem[] = Array.from(grouped.values()).map((g, idx) => {
      const realisasiBulanan = MONTH_NAMES.map((bulan) => {
        const m = g.monthsMap.get(bulan.toLowerCase());
        const targetPerbulan = m ? m.targetPerbulan : 0;
        const realisasiPerbulan = m ? m.realisasiPerbulan : 0;
        return {
          bulan,
          targetPerbulan,
          realisasiPerbulan,
          keuanganPersen: calcPendapatanPersen(targetPerbulan, realisasiPerbulan),
          catatan: m?.catatan || ''
        };
      });
      const anggaran = realisasiBulanan.reduce((acc, m) => acc + m.targetPerbulan, 0);
      const realisasiKeuangan = realisasiBulanan.reduce((acc, m) => acc + m.realisasiPerbulan, 0);
      return {
        id: `pad-${year}-${Date.now()}-${idx}`,
        namaJenisPendapatan: g.namaJenisPendapatan,
        anggaran,
        realisasiKeuangan,
        persentaseKeuangan: calcPendapatanPersen(anggaran, realisasiKeuangan),
        keterangan: g.keterangan,
        realisasiBulanan
      };
    });

    if (mode === 'replace') {
      onUpdateItems(parsedItems);
    } else {
      onUpdateItems([...items, ...parsedItems]);
    }
  };

  const openAddModal = () => {
    if (!isAdmin) {
      if (onOpenLogin) onOpenLogin();
      return;
    }
    setEditingItem(null);
    setNamaJenisPendapatan('');
    setKeterangan('');
    setMonthlyDraft(normalizePendapatanBulanan());
    setIsModalOpen(true);
  };

  const openEditModal = (item: RealisasiPendapatanItem) => {
    if (!isAdmin) {
      if (onOpenLogin) onOpenLogin();
      return;
    }
    setEditingItem(item);
    setNamaJenisPendapatan(item.namaJenisPendapatan);
    setKeterangan(item.keterangan || '');
    setMonthlyDraft(
      normalizePendapatanBulanan(item.realisasiBulanan, item.anggaran, item.realisasiKeuangan)
    );
    setIsModalOpen(true);
  };

  const handleDraftMonthChange = (
    idx: number,
    field: 'targetPerbulan' | 'realisasiPerbulan' | 'catatan',
    rawValue: string
  ) => {
    setMonthlyDraft((prev) =>
      prev.map((m, i) => {
        if (i !== idx) return m;
        const targetPerbulan =
          field === 'targetPerbulan' ? Math.max(0, Number(rawValue) || 0) : m.targetPerbulan;
        const realisasiPerbulan =
          field === 'realisasiPerbulan' ? Math.max(0, Number(rawValue) || 0) : m.realisasiPerbulan;
        const catatan = field === 'catatan' ? rawValue : m.catatan || '';
        return {
          ...m,
          targetPerbulan,
          realisasiPerbulan,
          keuanganPersen: calcPendapatanPersen(targetPerbulan, realisasiPerbulan),
          catatan
        };
      })
    );
  };

  const handleCopyJanTargetToAll = () => {
    const janTarget = monthlyDraft[0]?.targetPerbulan || 0;
    if (janTarget <= 0) return;
    setMonthlyDraft((prev) =>
      prev.map((m) => ({
        ...m,
        targetPerbulan: janTarget,
        keuanganPersen: calcPendapatanPersen(janTarget, m.realisasiPerbulan)
      }))
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      if (onOpenLogin) onOpenLogin();
      return;
    }
    const trimmedNama = namaJenisPendapatan.trim();
    if (!trimmedNama) return;

    const cleanBulanan = monthlyDraft.map((m) => ({
      bulan: m.bulan,
      targetPerbulan: Math.max(0, Number(m.targetPerbulan) || 0),
      realisasiPerbulan: Math.max(0, Number(m.realisasiPerbulan) || 0),
      keuanganPersen: calcPendapatanPersen(m.targetPerbulan, m.realisasiPerbulan),
      catatan: (m.catatan || '').trim()
    }));

    const anggaran = cleanBulanan.reduce((acc, m) => acc + m.targetPerbulan, 0);
    const realisasiKeuangan = cleanBulanan.reduce((acc, m) => acc + m.realisasiPerbulan, 0);
    const persentaseKeuangan = calcPendapatanPersen(anggaran, realisasiKeuangan);

    if (editingItem) {
      const next = items.map((it) =>
        it.id === editingItem.id
          ? {
              ...it,
              namaJenisPendapatan: trimmedNama,
              anggaran,
              realisasiKeuangan,
              persentaseKeuangan,
              keterangan: keterangan.trim(),
              realisasiBulanan: cleanBulanan
            }
          : it
      );
      onUpdateItems(next);
      setExpandedIds((prev) => ({ ...prev, [editingItem.id]: true }));
    } else {
      const newId = `pad-${year}-${Date.now()}`;
      const newItem: RealisasiPendapatanItem = {
        id: newId,
        namaJenisPendapatan: trimmedNama,
        anggaran,
        realisasiKeuangan,
        persentaseKeuangan,
        keterangan: keterangan.trim(),
        realisasiBulanan: cleanBulanan
      };
      onUpdateItems([...items, newItem]);
      setExpandedIds((prev) => ({ ...prev, [newId]: true }));
    }

    setIsModalOpen(false);
  };

  const handleDeleteConfirm = (id: string) => {
    if (!isAdmin) {
      if (onOpenLogin) onOpenLogin();
      return;
    }
    onUpdateItems(items.filter((it) => it.id !== id));
    setDeleteConfirmId(null);
  };

  const handleExportCSV = () => {
    const headers = [
      'No',
      'Nama Jenis Pendapatan',
      'Bulan',
      'Target Perbulan (Rp)',
      'Realisasi Pendapatan perbulan (Rp)',
      'Keuangan % Perbulan',
      'Catatan',
      'Total Anggaran Jenis (Rp)',
      'Total Realisasi Jenis (Rp)',
      'Total Keuangan %',
      'Keterangan'
    ];

    const rows: Array<Array<string | number>> = [];
    items.forEach((item, idx) => {
      const totals = computePendapatanItemTotals(item);
      const months = normalizePendapatanBulanan(
        item.realisasiBulanan,
        item.anggaran,
        item.realisasiKeuangan
      );
      months.forEach((m) => {
        rows.push([
          idx + 1,
          `"${item.namaJenisPendapatan.replace(/"/g, '""')}"`,
          m.bulan,
          m.targetPerbulan,
          m.realisasiPerbulan,
          calcPendapatanPersen(m.targetPerbulan, m.realisasiPerbulan),
          `"${(m.catatan || '').replace(/"/g, '""')}"`,
          totals.anggaran,
          totals.realisasiKeuangan,
          totals.persentaseKeuangan,
          `"${(item.keterangan || '').replace(/"/g, '""')}"`
        ]);
      });
    });

    const csvContent = [
      `REALISASI ANGGARAN PENDAPATAN (PAD) PERBULAN DLH KABUPATEN KATINGAN TAHUN ${year}`,
      '',
      headers.join(','),
      ...rows.map((r) => r.join(',')),
      '',
      `TOTAL PAD TAHUN ${year},,,,,,,${summary.totalAnggaran},${summary.totalRealisasi},${summary.persentaseTotal}%,`
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Realisasi_Pendapatan_PAD_Perbulan_DLH_${year}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const itemPendingDelete = items.find((i) => i.id === deleteConfirmId) || null;

  return (
    <div className="space-y-5">
      {/* Header & Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-amber-100 text-amber-800 rounded-lg border border-amber-200">
              <Coins className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Realisasi Anggaran Pendapatan (PAD) Tahun {year}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Anggaran &amp; Realisasi Pendapatan per jenis dihitung otomatis dari penjumlahan{' '}
                <strong>Rincian Realisasi Perbulan</strong> (Januari–Desember) dan tersinkron ke Kartu PAD Beranda.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <ExcelTemplateActions
            config={excelConfig}
            onDataLoaded={handleExcelDataLoaded}
            currentData={items}
            formName="Realisasi Anggaran Pendapatan"
            isAdmin={isAdmin}
            onOpenLogin={onOpenLogin}
          />

          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            title="Ekspor rincian bulanan ke CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            title="Cetak laporan PAD"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Cetak</span>
          </button>

          {isAdmin ? (
            <button
              type="button"
              onClick={openAddModal}
              className="px-3.5 py-1.5 text-xs font-bold text-white bg-[#0d5c3a] hover:bg-[#09472d] rounded-lg transition-colors flex items-center gap-1.5 shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Jenis Pendapatan</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="px-3.5 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 text-amber-700" />
              <span>Login Admin untuk Input</span>
            </button>
          )}
        </div>
      </div>

      {/* Visitor / Admin Mode Banner */}
      <VisitorModeBanner
        isAdmin={isAdmin}
        onOpenLogin={onOpenLogin}
        formName="Realisasi Anggaran Pendapatan (PAD)"
      />

      {/* Top 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span className="font-semibold">Total Anggaran PAD (Auto Bulanan)</span>
            <Wallet className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 tracking-tight">
            {formatRupiah(summary.totalAnggaran)}
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between">
            <span>Jenis Pendapatan:</span>
            <span className="font-mono tabular-nums font-bold text-slate-800">{items.length} jenis</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span className="font-semibold">Total Realisasi Pendapatan (Auto)</span>
            <Coins className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-extrabold font-mono tabular-nums text-emerald-800 tracking-tight">
            {formatRupiah(summary.totalRealisasi)}
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between">
            <span>Sinkron Beranda PAD:</span>
            <span className="font-mono tabular-nums font-bold text-amber-800">
              Rp {formatAngka(Number((summary.totalRealisasi / 1000000).toFixed(2)))} jt
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span className="font-semibold">Capaian Keuangan (%)</span>
            <Percent className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-extrabold font-mono tabular-nums text-slate-900 tracking-tight">
            {formatAngka(summary.persentaseTotal)}%
          </div>
          <div className="mt-2.5 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                summary.persentaseTotal >= 90
                  ? 'bg-emerald-600'
                  : summary.persentaseTotal >= 70
                  ? 'bg-amber-500'
                  : 'bg-rose-600'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, summary.persentaseTotal))}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span className="font-semibold">
              {summary.selisih >= 0 ? 'Sisa Target Belum Terealisasi' : 'Surplus Melampaui Target'}
            </span>
            <TrendingUp className="w-4 h-4 text-sky-600" />
          </div>
          <div
            className={`text-xl font-extrabold font-mono tabular-nums tracking-tight ${
              summary.selisih <= 0 ? 'text-emerald-700' : 'text-amber-800'
            }`}
          >
            {formatRupiah(Math.abs(summary.selisih))}
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between">
            <span>Status Tahun {year}:</span>
            <span
              className={`font-semibold ${
                summary.persentaseTotal >= 90
                  ? 'text-emerald-700'
                  : summary.persentaseTotal >= 70
                  ? 'text-amber-700'
                  : 'text-rose-700'
              }`}
            >
              {summary.persentaseTotal >= 100
                ? 'Melampaui Target'
                : summary.persentaseTotal >= 90
                ? 'Sangat Baik'
                : summary.persentaseTotal >= 70
                ? 'Dalam Progres'
                : 'Perlu Optimalisasi'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Data Grid Card */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {/* Table Filter Bar */}
        <div className="p-4 bg-slate-50/70 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Daftar Jenis Pendapatan &amp; Rincian Realisasi Perbulan Tahun {year}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik <strong>Rincian Bulanan</strong> pada tiap baris untuk melihat atau mengisi Target Perbulan, Realisasi Pendapatan perbulan, Keuangan % Perbulan, dan Catatan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            {filteredItems.length > 0 && (
              <button
                type="button"
                onClick={anyExpanded ? collapseAll : expandAll}
                className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap"
              >
                <Calendar className="w-3.5 h-3.5 text-emerald-700" />
                <span>{anyExpanded ? 'Tutup Semua Rincian' : 'Buka Semua Rincian'}</span>
              </button>
            )}

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari jenis pendapatan..."
                className="w-full pl-8 pr-8 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  title="Bersihkan pencarian"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-semibold">
                <th className="py-3 px-3.5 w-12 text-center border-r border-slate-200">No</th>
                <th className="py-3 px-4 border-r border-slate-200 min-w-[230px]">
                  Nama Jenis Pendapatan
                </th>
                <th className="py-3 px-4 text-right border-r border-slate-200 whitespace-nowrap">
                  Anggaran (Auto)
                </th>
                <th className="py-3 px-4 text-right border-r border-slate-200 whitespace-nowrap bg-emerald-50/60 text-emerald-950">
                  Realisasi Keuangan (Auto)
                </th>
                <th className="py-3 px-4 text-right border-r border-slate-200 whitespace-nowrap w-32 bg-emerald-50/60 text-emerald-950">
                  Keuangan %
                </th>
                <th className="py-3 px-4 border-r border-slate-200 min-w-[200px]">
                  Keterangan
                </th>
                <th className="py-3 px-3.5 text-center w-36 no-print">Rincian &amp; Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-4 text-center">
                    <div className="max-w-sm mx-auto space-y-2.5">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                        <Coins className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-semibold text-slate-700">
                        {items.length === 0
                          ? `Belum ada data Realisasi Anggaran Pendapatan untuk tahun ${year}.`
                          : 'Tidak ada jenis pendapatan yang cocok dengan kata kunci pencarian.'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {items.length === 0
                          ? 'Tambahkan jenis pendapatan beserta rincian target & realisasi per bulan agar total PAD terhitung otomatis.'
                          : 'Coba ubah atau hapus kata kunci pencarian untuk menampilkan seluruh baris.'}
                      </p>
                      {items.length === 0 && (
                        <div className="pt-1 no-print">
                          {isAdmin ? (
                            <button
                              type="button"
                              onClick={openAddModal}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-[#0d5c3a] hover:bg-[#09472d] rounded-lg cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Input Pendapatan Pertama</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={onOpenLogin}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg cursor-pointer"
                            >
                              <Lock className="w-3.5 h-3.5" />
                              <span>Login Admin untuk Menambah Data</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => {
                  const totals = computePendapatanItemTotals(item);
                  const pct = totals.persentaseKeuangan;
                  const pctColorClass =
                    pct >= 90
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : pct >= 70
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-rose-50 text-rose-800 border-rose-200';
                  const isExpanded = Boolean(expandedIds[item.id]);
                  const months = normalizePendapatanBulanan(
                    item.realisasiBulanan,
                    item.anggaran,
                    item.realisasiKeuangan
                  );
                  const activeMonthsCount = months.filter(
                    (m) => m.targetPerbulan > 0 || m.realisasiPerbulan > 0
                  ).length;

                  return (
                    <React.Fragment key={item.id}>
                      <tr
                        className={`hover:bg-slate-50/80 transition-colors ${
                          isExpanded ? 'bg-slate-50/90' : ''
                        }`}
                      >
                        <td className="py-3 px-3.5 text-center font-mono tabular-nums text-slate-400 border-r border-slate-100">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-4 border-r border-slate-100">
                          <div className="font-semibold text-slate-900">{item.namaJenisPendapatan}</div>
                          <div className="text-[10px] text-slate-500 mt-0.5 font-mono tabular-nums">
                            {activeMonthsCount} / 12 bulan terisi rincian
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800 font-semibold border-r border-slate-100 whitespace-nowrap">
                          {formatRupiah(totals.anggaran)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-950 border-r border-slate-100 whitespace-nowrap bg-emerald-50/20">
                          {formatRupiah(totals.realisasiKeuangan)}
                        </td>
                        <td className="py-3 px-4 text-right border-r border-slate-100 bg-emerald-50/20">
                          <span
                            className={`inline-block px-2 py-0.5 rounded border font-mono tabular-nums font-bold text-[11px] ${pctColorClass}`}
                          >
                            {formatAngka(pct)}%
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-600 border-r border-slate-100 leading-relaxed">
                          {item.keterangan ? item.keterangan : <span className="text-slate-400 italic">-</span>}
                        </td>
                        <td className="py-2.5 px-3 text-center no-print">
                          <div className="inline-flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => toggleExpand(item.id)}
                              title="Lihat atau Edit Rincian Realisasi Perbulan"
                              className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors inline-flex items-center gap-1 cursor-pointer ${
                                isExpanded
                                  ? 'bg-[#0d5c3a] text-white border-[#0d5c3a]'
                                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                              <span>Bulanan</span>
                            </button>

                            {isAdmin ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(item)}
                                  title="Edit Jenis Pendapatan & Rincian 12 Bulan"
                                  className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors cursor-pointer"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteConfirmId(item.id)}
                                  title="Hapus Jenis Pendapatan"
                                  className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={onOpenLogin}
                                title="Login Admin untuk mengubah data"
                                className="p-1.5 text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-md transition-colors cursor-pointer"
                              >
                                <Lock className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Monthly Breakdown Sub-table */}
                      {isExpanded && (
                        <tr className="bg-slate-50/70">
                          <td colSpan={7} className="p-3 sm:p-4 border-b border-slate-200">
                            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                              <div className="px-4 py-2.5 bg-slate-100/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <Calendar className="w-4 h-4 text-emerald-700" />
                                  <span className="text-xs font-bold text-slate-900">
                                    Rincian Realisasi Perbulan — {item.namaJenisPendapatan}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-600 font-mono tabular-nums">
                                  Total Target:{' '}
                                  <strong className="text-slate-900">{formatRupiah(totals.anggaran)}</strong> ·
                                  Total Realisasi:{' '}
                                  <strong className="text-emerald-800">{formatRupiah(totals.realisasiKeuangan)}</strong>{' '}
                                  ({formatAngka(totals.persentaseKeuangan)}%)
                                </div>
                              </div>

                              <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs border-collapse">
                                  <thead>
                                    <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                                      <th className="py-2 px-3 w-10 text-center border-r border-slate-200">No</th>
                                      <th className="py-2 px-3 border-r border-slate-200 w-32">Bulan</th>
                                      <th className="py-2 px-3 text-right border-r border-slate-200 min-w-[160px]">
                                        Target Perbulan (Rp)
                                      </th>
                                      <th className="py-2 px-3 text-right border-r border-slate-200 min-w-[180px] bg-emerald-50/40 text-emerald-950">
                                        Realisasi Pendapatan perbulan (Rp)
                                      </th>
                                      <th className="py-2 px-3 text-right border-r border-slate-200 w-36 bg-emerald-50/40 text-emerald-950">
                                        Keuangan % Perbulan
                                      </th>
                                      <th className="py-2 px-3 min-w-[220px]">Catatan</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {months.map((m, mIdx) => {
                                      const rowPct = calcPendapatanPersen(
                                        m.targetPerbulan,
                                        m.realisasiPerbulan
                                      );
                                      const hasVal = m.targetPerbulan > 0 || m.realisasiPerbulan > 0;
                                      const rowPctClass = !hasVal
                                        ? 'text-slate-400 bg-slate-50 border-slate-200'
                                        : rowPct >= 90
                                        ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                                        : rowPct >= 70
                                        ? 'text-amber-800 bg-amber-50 border-amber-200'
                                        : 'text-rose-800 bg-rose-50 border-rose-200';

                                      return (
                                        <tr key={m.bulan} className="hover:bg-slate-50/60">
                                          <td className="py-2 px-3 text-center font-mono tabular-nums text-slate-400 border-r border-slate-100">
                                            {mIdx + 1}
                                          </td>
                                          <td className="py-2 px-3 font-semibold text-slate-800 border-r border-slate-100">
                                            {m.bulan}
                                          </td>
                                          <td className="py-1.5 px-3 text-right border-r border-slate-100">
                                            {isAdmin ? (
                                              <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                value={m.targetPerbulan || ''}
                                                placeholder="0"
                                                onChange={(e) =>
                                                  handleInlineMonthChange(
                                                    item.id,
                                                    m.bulan,
                                                    'targetPerbulan',
                                                    e.target.value
                                                  )
                                                }
                                                className="w-full text-right px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                                              />
                                            ) : (
                                              <span className="font-mono tabular-nums text-slate-700">
                                                {formatRupiah(m.targetPerbulan)}
                                              </span>
                                            )}
                                          </td>
                                          <td className="py-1.5 px-3 text-right border-r border-slate-100 bg-emerald-50/20">
                                            {isAdmin ? (
                                              <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                value={m.realisasiPerbulan || ''}
                                                placeholder="0"
                                                onChange={(e) =>
                                                  handleInlineMonthChange(
                                                    item.id,
                                                    m.bulan,
                                                    'realisasiPerbulan',
                                                    e.target.value
                                                  )
                                                }
                                                className="w-full text-right px-2 py-1 text-xs font-mono tabular-nums font-bold text-emerald-950 bg-white border border-slate-200 rounded focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                                              />
                                            ) : (
                                              <span className="font-mono tabular-nums font-bold text-emerald-950">
                                                {formatRupiah(m.realisasiPerbulan)}
                                              </span>
                                            )}
                                          </td>
                                          <td className="py-2 px-3 text-right border-r border-slate-100 bg-emerald-50/20">
                                            <span
                                              className={`inline-block px-2 py-0.5 rounded border font-mono tabular-nums font-bold text-[11px] ${rowPctClass}`}
                                            >
                                              {hasVal ? `${formatAngka(rowPct)}%` : '0%'}
                                            </span>
                                          </td>
                                          <td className="py-1.5 px-3">
                                            {isAdmin ? (
                                              <input
                                                type="text"
                                                value={m.catatan || ''}
                                                placeholder={`Catatan bulan ${m.bulan}...`}
                                                onChange={(e) =>
                                                  handleInlineMonthChange(
                                                    item.id,
                                                    m.bulan,
                                                    'catatan',
                                                    e.target.value
                                                  )
                                                }
                                                className="w-full px-2 py-1 text-xs bg-white border border-slate-200 rounded focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                                              />
                                            ) : (
                                              <span className="text-slate-600">
                                                {m.catatan ? (
                                                  m.catatan
                                                ) : (
                                                  <span className="text-slate-400 italic">-</span>
                                                )}
                                              </span>
                                            )}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                  <tfoot>
                                    <tr className="bg-slate-100 font-bold text-slate-900 border-t border-slate-300">
                                      <td colSpan={2} className="py-2.5 px-3 text-right border-r border-slate-200">
                                        TOTAL (OTOMATIS KE ANGGARAN &amp; REALISASI)
                                      </td>
                                      <td className="py-2.5 px-3 text-right font-mono tabular-nums border-r border-slate-200">
                                        {formatRupiah(totals.anggaran)}
                                      </td>
                                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-900 bg-emerald-50/70 border-r border-slate-200">
                                        {formatRupiah(totals.realisasiKeuangan)}
                                      </td>
                                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-900 bg-emerald-50/70 border-r border-slate-200">
                                        {formatAngka(totals.persentaseKeuangan)}%
                                      </td>
                                      <td className="py-2.5 px-3 text-[11px] font-medium text-slate-500">
                                        {activeMonthsCount} bulan tercatat
                                      </td>
                                    </tr>
                                  </tfoot>
                                </table>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
            {items.length > 0 && (
              <tfoot>
                <tr className="bg-slate-100/90 font-bold text-slate-900 border-t-2 border-slate-300">
                  <td
                    colSpan={2}
                    className="py-3.5 px-4 text-right border-r border-slate-300 uppercase tracking-wide text-xs"
                  >
                    TOTAL REALISASI PENDAPATAN (PAD) TAHUN {year}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs border-r border-slate-200 whitespace-nowrap">
                    {formatRupiah(summary.totalAnggaran)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-emerald-900 bg-emerald-50/70 border-r border-slate-200 whitespace-nowrap">
                    {formatRupiah(summary.totalRealisasi)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-emerald-900 bg-emerald-50/70 border-r border-slate-200 whitespace-nowrap">
                    {formatAngka(summary.persentaseTotal)}%
                  </td>
                  <td colSpan={2} className="py-3.5 px-4 text-[11px] font-medium text-slate-600">
                    Total otomatis tersinkron ke Kartu PAD Beranda Dashboard
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Add / Edit Modal with 12-Month Breakdown */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4 no-print">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-5 py-4 bg-[#0d5c3a] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <Coins className="w-5 h-5 text-amber-300" />
                <div>
                  <h3 className="text-sm font-bold">
                    {editingItem
                      ? 'Edit Jenis Pendapatan & Rincian Perbulan'
                      : 'Tambah Jenis Pendapatan & Rincian Perbulan'}
                  </h3>
                  <p className="text-[11px] text-emerald-200">
                    Tahun Anggaran {year} · Anggaran &amp; Realisasi Keuangan total dihitung otomatis dari rincian Januari–Desember
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-white/80 hover:text-white rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Jenis Pendapatan Name */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Jenis Pendapatan <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={namaJenisPendapatan}
                    onChange={(e) => setNamaJenisPendapatan(e.target.value)}
                    placeholder="Contoh: Retribusi Pelayanan Persampahan / Kebersihan"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Keterangan Umum
                  </label>
                  <input
                    type="text"
                    value={keterangan}
                    onChange={(e) => setKeterangan(e.target.value)}
                    placeholder="Deskripsi singkat sumber retribusi / PAD..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Auto-Calculated Totals Bar (Read-only) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl">
                <div>
                  <div className="text-[11px] font-semibold text-emerald-900 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Anggaran Total (Otomatis)</span>
                  </div>
                  <div className="text-base font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
                    {formatRupiah(draftTotals.anggaran)}
                  </div>
                  <div className="text-[10px] text-emerald-800/80">
                    Akumulasi Target Perbulan (Jan–Des)
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-semibold text-emerald-900 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Realisasi Keuangan Total (Otomatis)</span>
                  </div>
                  <div className="text-base font-extrabold font-mono tabular-nums text-emerald-900 mt-0.5">
                    {formatRupiah(draftTotals.realisasiKeuangan)}
                  </div>
                  <div className="text-[10px] text-emerald-800/80">
                    Akumulasi Realisasi Pendapatan perbulan
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-semibold text-emerald-900">
                    Keuangan % Total (Otomatis)
                  </div>
                  <div className="text-base font-extrabold font-mono tabular-nums text-emerald-800 mt-0.5">
                    {formatAngka(draftTotals.persentaseKeuangan)}%
                  </div>
                  <div className="text-[10px] text-emerald-800/80">
                    Realisasi Keuangan ÷ Anggaran × 100%
                  </div>
                </div>
              </div>

              {/* Monthly Inputs Grid */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-emerald-700" />
                    <span className="text-xs font-bold text-slate-900">
                      Input Rincian Realisasi Perbulan (Januari – Desember {year})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyJanTargetToAll}
                    disabled={(monthlyDraft[0]?.targetPerbulan || 0) <= 0}
                    className="px-2.5 py-1 text-[11px] font-semibold text-emerald-800 bg-white hover:bg-emerald-50 border border-emerald-300 rounded-md transition-colors inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    title="Salin nominal Target Bulan Januari ke seluruh bulan Februari–Desember"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Samakan Target Jan ke Jan–Des</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-semibold">
                        <th className="py-2 px-3 w-10 text-center border-r border-slate-200">No</th>
                        <th className="py-2 px-3 border-r border-slate-200 w-28">Bulan</th>
                        <th className="py-2 px-3 text-right border-r border-slate-200 min-w-[150px]">
                          Target Perbulan (Rp)
                        </th>
                        <th className="py-2 px-3 text-right border-r border-slate-200 min-w-[165px] bg-emerald-50/50 text-emerald-950">
                          Realisasi Pendapatan perbulan (Rp)
                        </th>
                        <th className="py-2 px-3 text-right border-r border-slate-200 w-32 bg-emerald-50/50 text-emerald-950">
                          Keuangan % Perbulan
                        </th>
                        <th className="py-2 px-3 min-w-[200px]">Catatan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {monthlyDraft.map((m, idx) => {
                        const rowPct = calcPendapatanPersen(m.targetPerbulan, m.realisasiPerbulan);
                        const hasVal = m.targetPerbulan > 0 || m.realisasiPerbulan > 0;
                        return (
                          <tr key={m.bulan} className="hover:bg-slate-50/60">
                            <td className="py-1.5 px-3 text-center font-mono tabular-nums text-slate-400 border-r border-slate-100">
                              {idx + 1}
                            </td>
                            <td className="py-1.5 px-3 font-semibold text-slate-800 border-r border-slate-100">
                              {m.bulan}
                            </td>
                            <td className="py-1.5 px-2.5 border-r border-slate-100">
                              <input
                                type="number"
                                min="0"
                                step="1"
                                value={m.targetPerbulan || ''}
                                placeholder="0"
                                onChange={(e) =>
                                  handleDraftMonthChange(idx, 'targetPerbulan', e.target.value)
                                }
                                className="w-full text-right px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
                              />
                            </td>
                            <td className="py-1.5 px-2.5 border-r border-slate-100 bg-emerald-50/20">
                              <input
                                type="number"
                                min="0"
                                step="1"
                                value={m.realisasiPerbulan || ''}
                                placeholder="0"
                                onChange={(e) =>
                                  handleDraftMonthChange(idx, 'realisasiPerbulan', e.target.value)
                                }
                                className="w-full text-right px-2 py-1.5 text-xs font-mono tabular-nums font-semibold text-emerald-950 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
                              />
                            </td>
                            <td className="py-1.5 px-3 text-right border-r border-slate-100 bg-emerald-50/20">
                              <span
                                className={`inline-block px-2 py-0.5 rounded border font-mono tabular-nums font-bold text-[11px] ${
                                  !hasVal
                                    ? 'text-slate-400 bg-slate-50 border-slate-200'
                                    : rowPct >= 90
                                    ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                                    : rowPct >= 70
                                    ? 'text-amber-800 bg-amber-50 border-amber-200'
                                    : 'text-rose-800 bg-rose-50 border-rose-200'
                                }`}
                              >
                                {hasVal ? `${formatAngka(rowPct)}%` : '0%'}
                              </span>
                            </td>
                            <td className="py-1.5 px-2.5">
                              <input
                                type="text"
                                value={m.catatan || ''}
                                placeholder={`Catatan ${m.bulan}...`}
                                onChange={(e) =>
                                  handleDraftMonthChange(idx, 'catatan', e.target.value)
                                }
                                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#0d5c3a] hover:bg-[#09472d] rounded-lg transition-colors shadow-xs cursor-pointer"
                >
                  {editingItem ? 'Simpan Perubahan' : 'Simpan Data Pendapatan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {itemPendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 no-print">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-5 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-rose-100 text-rose-700 rounded-lg shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Hapus Jenis Pendapatan?</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Anda yakin ingin menghapus <strong>{itemPendingDelete.namaJenisPendapatan}</strong>? Total PAD pada Beranda Dashboard akan otomatis diperbarui.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleDeleteConfirm(itemPendingDelete.id)}
                className="px-3.5 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
              >
                Hapus Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
