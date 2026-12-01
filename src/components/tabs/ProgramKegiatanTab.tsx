import React, { useEffect, useState } from 'react';
import { ProgramKegiatan, ProgramKegiatanBulanan, DokumenPDF, ProfilKantorData } from '../../types/dlh';
import { formatRupiah, formatAngka, formatFileSize, MONTH_NAMES } from '../../utils/calculations';
import {
  Plus,
  Trash2,
  Edit2,
  FileText,
  Download,
  X,
  Eye,
  Lock,
  Calendar,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Package,
  Printer,
  Layers,
  ListChecks,
  Target,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { VisitorModeBanner } from '../common/VisitorModeBanner';
import { ExcelTemplateActions } from '../common/ExcelTemplateActions';
import { ExcelTemplateConfig } from '../../utils/excelTemplateHelpers';
import { KatinganEmblem } from '../common/KatinganEmblem';
import { loadProfilKantorData, getPptkCandidatesFromProfil } from '../../services/officeProfileService';
import {
  fetchProfilKantorFromSupabase,
  fetchProgramMasterCatalogFromSupabase,
  syncProgramMasterCatalogToSupabase
} from '../../services/supabaseClient';
import {
  ProgramMasterCatalog,
  ProgramMasterItem,
  KegiatanMasterItem,
  SubKegiatanMasterItem,
  loadProgramMasterCatalog,
  saveProgramMasterCatalog,
  buildCatalogFromItems
} from '../../services/programMasterService';

interface ProgramKegiatanTabProps {
  items: ProgramKegiatan[];
  year: number;
  onUpdateItems: (newItems: ProgramKegiatan[]) => void;
  isAdmin?: boolean;
  onOpenLogin?: () => void;
}

const createEmptyBulanan = (): ProgramKegiatanBulanan[] =>
  MONTH_NAMES.map((bulan) => ({
    bulan,
    targetKeuangan: 0,
    targetBelanjaOperasi: 0,
    targetBelanjaModal: 0,
    jumlahPaket: 0,
    jumlahPaketOperasi: 0,
    jumlahPaketModal: 0,
    realisasiPaket: 0,
    realisasiPaketOperasi: 0,
    realisasiPaketModal: 0,
    belanjaOperasi: 0,
    belanjaModal: 0,
    realisasiKeuangan: 0,
    capaianFisik: 0,
    capaianFisikOperasi: 0,
    capaianFisikModal: 0
  }));

const normalizeBulanan = (rows?: ProgramKegiatanBulanan[]): ProgramKegiatanBulanan[] => {
  const existingMap = new Map<string, ProgramKegiatanBulanan>();
  (rows || []).forEach((r) => {
    if (r && r.bulan) {
      existingMap.set(r.bulan.toLowerCase(), r);
    }
  });
  return MONTH_NAMES.map((bulan) => {
    const match = existingMap.get(bulan.toLowerCase());
    const targetBelanjaOperasi = Number(match?.targetBelanjaOperasi) || 0;
    const targetBelanjaModal = Number(match?.targetBelanjaModal) || 0;
    const sumTargetJenis = targetBelanjaOperasi + targetBelanjaModal;

    const jumlahPaketOperasi = Number(match?.jumlahPaketOperasi) || 0;
    const jumlahPaketModal = Number(match?.jumlahPaketModal) || 0;
    const sumJmlPaketJenis = jumlahPaketOperasi + jumlahPaketModal;

    const realisasiPaketOperasi = Number(match?.realisasiPaketOperasi) || 0;
    const realisasiPaketModal = Number(match?.realisasiPaketModal) || 0;
    const sumRealPaketJenis = realisasiPaketOperasi + realisasiPaketModal;

    const belanjaOperasi = Number(match?.belanjaOperasi) || 0;
    const belanjaModal = Number(match?.belanjaModal) || 0;
    const sumRealJenis = belanjaOperasi + belanjaModal;

    return {
      bulan,
      targetKeuangan: sumTargetJenis > 0 ? sumTargetJenis : Number(match?.targetKeuangan) || 0,
      targetBelanjaOperasi,
      targetBelanjaModal,
      jumlahPaket: sumJmlPaketJenis > 0 ? sumJmlPaketJenis : Number(match?.jumlahPaket) || 0,
      jumlahPaketOperasi,
      jumlahPaketModal,
      realisasiPaket: sumRealPaketJenis > 0 ? sumRealPaketJenis : Number(match?.realisasiPaket) || 0,
      realisasiPaketOperasi,
      realisasiPaketModal,
      belanjaOperasi,
      belanjaModal,
      realisasiKeuangan: sumRealJenis > 0 ? sumRealJenis : Number(match?.realisasiKeuangan) || 0,
      capaianFisik: Number(match?.capaianFisik) || 0,
      capaianFisikOperasi: Number(match?.capaianFisikOperasi) || 0,
      capaianFisikModal: Number(match?.capaianFisikModal) || 0
    };
  });
};

const hasMonthlyEntries = (rows?: ProgramKegiatanBulanan[]): boolean =>
  Boolean(
    rows &&
      rows.some(
        (r) =>
          (Number(r.targetKeuangan) || 0) > 0 ||
          (Number(r.targetBelanjaOperasi) || 0) > 0 ||
          (Number(r.targetBelanjaModal) || 0) > 0 ||
          (Number(r.jumlahPaket) || 0) > 0 ||
          (Number(r.jumlahPaketOperasi) || 0) > 0 ||
          (Number(r.jumlahPaketModal) || 0) > 0 ||
          (Number(r.realisasiPaket) || 0) > 0 ||
          (Number(r.realisasiPaketOperasi) || 0) > 0 ||
          (Number(r.realisasiPaketModal) || 0) > 0 ||
          (Number(r.belanjaOperasi) || 0) > 0 ||
          (Number(r.belanjaModal) || 0) > 0 ||
          (Number(r.realisasiKeuangan) || 0) > 0 ||
          (Number(r.capaianFisik) || 0) > 0 ||
          (Number(r.capaianFisikOperasi) || 0) > 0 ||
          (Number(r.capaianFisikModal) || 0) > 0
      )
  );

const computeRowMonthlyFisik = (row: ProgramKegiatanBulanan): number => {
  const fOps = Number(row.capaianFisikOperasi) || 0;
  const fMod = Number(row.capaianFisikModal) || 0;
  const tOps = Number(row.targetBelanjaOperasi) || 0;
  const tMod = Number(row.targetBelanjaModal) || 0;
  const sumTarget = tOps + tMod;
  if (sumTarget > 0) {
    return Number(((tOps * fOps + tMod * fMod) / sumTarget).toFixed(2));
  }
  const rOps = Number(row.belanjaOperasi) || 0;
  const rMod = Number(row.belanjaModal) || 0;
  const sumReal = rOps + rMod;
  if (sumReal > 0) {
    return Number(((rOps * fOps + rMod * fMod) / sumReal).toFixed(2));
  }
  const active = [fOps, fMod].filter((v) => v > 0);
  if (active.length === 0) return 0;
  return Number((active.reduce((a, b) => a + b, 0) / active.length).toFixed(2));
};

const computeFisikFromMonthly = (
  rows: ProgramKegiatanBulanan[],
  mode: 'terakhir' | 'akumulasi'
): number => {
  if (mode === 'akumulasi') {
    const sum = rows.reduce((acc, r) => acc + (Number(r.capaianFisik) || 0), 0);
    return Number(sum.toFixed(2));
  }
  for (let i = rows.length - 1; i >= 0; i--) {
    const val = Number(rows[i].capaianFisik) || 0;
    if (val > 0) return Number(val.toFixed(2));
  }
  return 0;
};

export const ProgramKegiatanTab: React.FC<ProgramKegiatanTabProps> = ({
  items,
  year,
  onUpdateItems,
  isAdmin = false,
  onOpenLogin
}) => {
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states
  const [namaProgram, setNamaProgram] = useState('');
  const [inputProgram, setInputProgram] = useState('');
  const [namaKegiatan, setNamaKegiatan] = useState('');
  const [outputKegiatan, setOutputKegiatan] = useState('');
  const [subKegiatan, setSubKegiatan] = useState('');
  const [outcomeSubKegiatan, setOutcomeSubKegiatan] = useState('');
  const [paguAnggaran, setPaguAnggaran] = useState<number | ''>('');
  const [realisasiAnggaran, setRealisasiAnggaran] = useState<number | ''>('');
  const [persentaseFisik, setPersentaseFisik] = useState<number | ''>(100);
  const [pptk, setPptk] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [realisasiBulanan, setRealisasiBulanan] = useState<ProgramKegiatanBulanan[]>(createEmptyBulanan);
  const [fisikCalcMode, setFisikCalcMode] = useState<'terakhir' | 'akumulasi'>('terakhir');
  const [expandedMonthlyIds, setExpandedMonthlyIds] = useState<Record<string, boolean>>({});
  const [selectedPdfPreview, setSelectedPdfPreview] = useState<DokumenPDF | null>(null);

  // Report Modal States
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportStartDate, setReportStartDate] = useState(`${year}-01-01`);
  const [reportEndDate, setReportEndDate] = useState(`${year}-12-31`);
  const [reportSelectedMonth, setReportSelectedMonth] = useState<string>('ALL');
  const [reportSelectedPptk, setReportSelectedPptk] = useState<string>('ALL');
  const [profilKantor, setProfilKantor] = useState<ProfilKantorData>(() => loadProfilKantorData());

  // Sub-tabs & Master Catalog (1. Program & Input, 2. Kegiatan & Output, 3. Sub Kegiatan & Outcome)
  const [activeSubTab, setActiveSubTab] = useState<'data' | 'program' | 'kegiatan' | 'sub-kegiatan'>('data');
  const [masterCatalog, setMasterCatalog] = useState<ProgramMasterCatalog>(() =>
    loadProgramMasterCatalog(year, items)
  );

  // Master Tab 1 Form States (Program & Input)
  const [editingProgMasterId, setEditingProgMasterId] = useState<string | null>(null);
  const [progMasterName, setProgMasterName] = useState('');
  const [progMasterInput, setProgMasterInput] = useState('');

  // Master Tab 2 Form States (Kegiatan & Output)
  const [editingKegMasterId, setEditingKegMasterId] = useState<string | null>(null);
  const [kegMasterProgram, setKegMasterProgram] = useState('');
  const [kegMasterName, setKegMasterName] = useState('');
  const [kegMasterOutput, setKegMasterOutput] = useState('');

  // Master Tab 3 Form States (Sub Kegiatan & Outcome)
  const [editingSubMasterId, setEditingSubMasterId] = useState<string | null>(null);
  const [subMasterProgram, setSubMasterProgram] = useState('');
  const [subMasterKegiatan, setSubMasterKegiatan] = useState('');
  const [subMasterName, setSubMasterName] = useState('');
  const [subMasterOutcome, setSubMasterOutcome] = useState('');

  useEffect(() => {
    setMasterCatalog(loadProgramMasterCatalog(year, items));
    let active = true;
    fetchProgramMasterCatalogFromSupabase(year)
      .then((res) => {
        if (active && res.success && res.data) {
          setMasterCatalog(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [year]);

  const updateMasterCatalog = (nextCatalog: ProgramMasterCatalog) => {
    setMasterCatalog(nextCatalog);
    saveProgramMasterCatalog(year, nextCatalog);
    syncProgramMasterCatalogToSupabase(year, nextCatalog).catch(() => {});
  };

  // Normalizer & real-time duplicate validation helpers
  const normUnique = (v?: string | null) => (v || '').trim().replace(/\s+/g, ' ').toLowerCase();

  const isDuplicateProgMaster =
    Boolean(progMasterName.trim()) &&
    masterCatalog.programs.some(
      (p) => p.id !== editingProgMasterId && normUnique(p.namaProgram) === normUnique(progMasterName)
    );

  const isDuplicateKegMaster =
    Boolean(kegMasterName.trim()) &&
    masterCatalog.kegiatan.some(
      (k) => k.id !== editingKegMasterId && normUnique(k.namaKegiatan) === normUnique(kegMasterName)
    );

  const isDuplicateSubMaster =
    Boolean(subMasterName.trim()) &&
    masterCatalog.subKegiatan.some(
      (s) => s.id !== editingSubMasterId && normUnique(s.subKegiatan) === normUnique(subMasterName)
    );

  const isDuplicateDpaEntry =
    Boolean(namaProgram.trim()) &&
    Boolean(namaKegiatan.trim()) &&
    items.some(
      (it) =>
        it.id !== editingId &&
        normUnique(it.namaProgram) === normUnique(namaProgram) &&
        normUnique(it.namaKegiatan) === normUnique(namaKegiatan) &&
        normUnique(it.subKegiatan) === normUnique(subKegiatan)
    );

  useEffect(() => {
    setProfilKantor(loadProfilKantorData());
    let active = true;
    fetchProfilKantorFromSupabase()
      .then((res) => {
        if (active && res.success && res.data) {
          setProfilKantor(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [showReportModal, showModal]);

  const pptkCandidates = getPptkCandidatesFromProfil(profilKantor);
  const pptkCandidateNames = new Set(pptkCandidates.map((n) => n.namaPejabat));
  const pptkEselonIII = pptkCandidates.filter(
    (n) => n.level === 'sekretaris' || n.level === 'kabid' || (/eselon\s*iii\b/i.test(n.eselon || '') && n.level !== 'jft')
  );
  const pptkEselonIVUmum = pptkCandidates.filter(
    (n) => n.id === 'kasubbag-umum' || (n.level === 'kasubbag' && /umum/i.test(n.jabatan || ''))
  );
  const pptkJft = pptkCandidates.filter(
    (n) => !pptkEselonIII.includes(n) && !pptkEselonIVUmum.includes(n)
  );

  const selectedPptkProfileNode =
    reportSelectedPptk !== 'ALL'
      ? profilKantor.struktur.find((n) => n.namaPejabat === reportSelectedPptk)
      : undefined;

  const kepalaDinasNode =
    profilKantor.struktur.find((n) => n.id === 'kepala-dinas' || n.level === 'kepala_dinas') ||
    profilKantor.struktur[0];
  const kepalaDinasJabatan = kepalaDinasNode?.jabatan
    ? kepalaDinasNode.jabatan.toLowerCase().includes('lingkungan hidup')
      ? kepalaDinasNode.jabatan
      : `${kepalaDinasNode.jabatan} ${profilKantor.instansi.namaInstansi}`
    : `Kepala ${profilKantor.instansi.namaInstansi}`;
  const kepalaDinasNama = kepalaDinasNode?.namaPejabat || '-';
  const kepalaDinasPangkat = kepalaDinasNode?.pangkatGolongan || '-';
  const kepalaDinasNip = kepalaDinasNode?.nip || '-';

  const getEffectivePagu = (item: ProgramKegiatan): number => {
    const sumMonthlyTarget = (item.realisasiBulanan || []).reduce((s, b) => {
      const sumJenis =
        (Number(b.targetBelanjaOperasi) || 0) +
        (Number(b.targetBelanjaModal) || 0);
      return s + (sumJenis > 0 ? sumJenis : Number(b.targetKeuangan) || 0);
    }, 0);
    return sumMonthlyTarget > 0 ? sumMonthlyTarget : Number(item.paguAnggaran) || 0;
  };

  interface GroupedKegiatan<T> {
    key: string;
    namaKegiatan: string;
    outputKegiatan: string;
    items: T[];
  }

  interface GroupedProgram<T> {
    key: string;
    namaProgram: string;
    inputProgram: string;
    kegiatanList: GroupedKegiatan<T>[];
  }

  const groupAndSortByProgramKegiatan = <
    T extends {
      namaProgram: string;
      namaKegiatan: string;
      subKegiatan?: string;
      inputProgram?: string;
      outputKegiatan?: string;
    }
  >(
    sourceItems: T[]
  ): GroupedProgram<T>[] => {
    const progMap = new Map<
      string,
      {
        namaProgram: string;
        inputProgram: string;
        kegMap: Map<
          string,
          {
            namaKegiatan: string;
            outputKegiatan: string;
            items: T[];
          }
        >;
      }
    >();

    for (const item of sourceItems) {
      const progLabel = (item.namaProgram || '').trim() || 'Program Dinas Lingkungan Hidup';
      const progKey = normUnique(progLabel);
      const kegLabel = (item.namaKegiatan || '').trim() || 'Kegiatan Dinas Lingkungan Hidup';
      const kegKey = normUnique(kegLabel);

      let progEntry = progMap.get(progKey);
      if (!progEntry) {
        const masterProg = masterCatalog.programs.find((p) => normUnique(p.namaProgram) === progKey);
        progEntry = {
          namaProgram: progLabel,
          inputProgram: (item.inputProgram || '').trim() || masterProg?.inputProgram || '',
          kegMap: new Map()
        };
        progMap.set(progKey, progEntry);
      } else if (!progEntry.inputProgram && item.inputProgram) {
        progEntry.inputProgram = item.inputProgram.trim();
      }

      let kegEntry = progEntry.kegMap.get(kegKey);
      if (!kegEntry) {
        const masterKeg = masterCatalog.kegiatan.find(
          (k) => normUnique(k.namaProgram) === progKey && normUnique(k.namaKegiatan) === kegKey
        );
        kegEntry = {
          namaKegiatan: kegLabel,
          outputKegiatan: (item.outputKegiatan || '').trim() || masterKeg?.outputKegiatan || '',
          items: []
        };
        progEntry.kegMap.set(kegKey, kegEntry);
      } else if (!kegEntry.outputKegiatan && item.outputKegiatan) {
        kegEntry.outputKegiatan = item.outputKegiatan.trim();
      }

      kegEntry.items.push(item);
    }

    return Array.from(progMap.entries())
      .sort((a, b) => a[1].namaProgram.localeCompare(b[1].namaProgram, 'id', { sensitivity: 'base' }))
      .map(([progKey, progVal]) => ({
        key: progKey,
        namaProgram: progVal.namaProgram,
        inputProgram: progVal.inputProgram,
        kegiatanList: Array.from(progVal.kegMap.entries())
          .sort((a, b) => a[1].namaKegiatan.localeCompare(b[1].namaKegiatan, 'id', { sensitivity: 'base' }))
          .map(([kegKey, kegVal]) => ({
            key: `${progKey}::${kegKey}`,
            namaKegiatan: kegVal.namaKegiatan,
            outputKegiatan: kegVal.outputKegiatan,
            items: [...kegVal.items].sort((a, b) =>
              (a.subKegiatan || '').localeCompare(b.subKegiatan || '', 'id', { sensitivity: 'base' })
            )
          }))
      }));
  };

  const groupedDpaPrograms = groupAndSortByProgramKegiatan(items);

  // Financial & package aggregates
  const totalPagu = items.reduce((acc, c) => acc + getEffectivePagu(c), 0);
  const totalRealisasi = items.reduce((acc, c) => acc + (c.realisasiAnggaran || 0), 0);
  const totalSaldo = totalPagu - totalRealisasi;
  const avgKeuangan = totalPagu > 0 ? Number(((totalRealisasi / totalPagu) * 100).toFixed(2)) : 0;
  const avgFisik = items.length > 0 ? Number((items.reduce((acc, c) => acc + (c.persentaseFisik || 0), 0) / items.length).toFixed(2)) : 0;
  const totalPaketAll = items.reduce(
    (acc, c) => acc + (c.realisasiBulanan || []).reduce((s, b) => s + (Number(b.jumlahPaket) || 0), 0),
    0
  );
  const totalRealisasiPaketAll = items.reduce(
    (acc, c) => acc + (c.realisasiBulanan || []).reduce((s, b) => s + (Number(b.realisasiPaket) || 0), 0),
    0
  );

  const handleOpenAdd = () => {
    setEditingId(null);
    setNamaProgram('');
    setInputProgram('');
    setNamaKegiatan('');
    setOutputKegiatan('');
    setSubKegiatan('');
    setOutcomeSubKegiatan('');
    setPaguAnggaran('');
    setRealisasiAnggaran('');
    setPersentaseFisik(0);
    setPptk('');
    setKeterangan('');
    setRealisasiBulanan(createEmptyBulanan());
    setFisikCalcMode('terakhir');
    setShowModal(true);
  };

  const handleOpenEdit = (item: ProgramKegiatan) => {
    const normalized = normalizeBulanan(item.realisasiBulanan);
    const sumFisik = computeFisikFromMonthly(normalized, 'akumulasi');
    const lastFisik = computeFisikFromMonthly(normalized, 'terakhir');
    const detectedMode: 'terakhir' | 'akumulasi' =
      hasMonthlyEntries(normalized) &&
      Math.abs(sumFisik - item.persentaseFisik) < Math.abs(lastFisik - item.persentaseFisik)
        ? 'akumulasi'
        : 'terakhir';

    const normalizedSumTarget = normalized.reduce((acc, r) => acc + (Number(r.targetKeuangan) || 0), 0);
    const normalizedSumReal = normalized.reduce((acc, r) => acc + (Number(r.realisasiKeuangan) || 0), 0);

    const norm = (v?: string) => (v || '').trim().toLowerCase();
    const matchedProg = masterCatalog.programs.find((p) => norm(p.namaProgram) === norm(item.namaProgram));
    const matchedKeg = masterCatalog.kegiatan.find(
      (k) => norm(k.namaProgram) === norm(item.namaProgram) && norm(k.namaKegiatan) === norm(item.namaKegiatan)
    );
    const matchedSub = masterCatalog.subKegiatan.find(
      (s) =>
        norm(s.namaProgram) === norm(item.namaProgram) &&
        norm(s.namaKegiatan) === norm(item.namaKegiatan) &&
        norm(s.subKegiatan) === norm(item.subKegiatan)
    );

    setEditingId(item.id);
    setNamaProgram(item.namaProgram);
    setInputProgram(item.inputProgram || matchedProg?.inputProgram || '');
    setNamaKegiatan(item.namaKegiatan);
    setOutputKegiatan(item.outputKegiatan || matchedKeg?.outputKegiatan || '');
    setSubKegiatan(item.subKegiatan || '');
    setOutcomeSubKegiatan(item.outcomeSubKegiatan || matchedSub?.outcomeSubKegiatan || '');
    setPaguAnggaran(normalizedSumTarget > 0 ? normalizedSumTarget : item.paguAnggaran);
    setRealisasiAnggaran(normalizedSumReal > 0 ? normalizedSumReal : item.realisasiAnggaran);
    setPersentaseFisik(item.persentaseFisik);
    setPptk(item.pptk);
    setKeterangan(item.keterangan || '');
    setRealisasiBulanan(normalized);
    setFisikCalcMode(detectedMode);
    setShowModal(true);
  };

  // Cascading Combobox Handlers for Modal Form
  const handleSelectProgramCombobox = (selectedProgramName: string) => {
    setNamaProgram(selectedProgramName);
    const normSelected = selectedProgramName.trim().toLowerCase();
    const matchedProg = masterCatalog.programs.find(
      (p) => p.namaProgram.trim().toLowerCase() === normSelected
    );
    setInputProgram(matchedProg?.inputProgram || '');

    // Reset Kegiatan & Sub Kegiatan if current Kegiatan does not belong to newly chosen Program
    if (namaKegiatan) {
      const stillValidKeg = masterCatalog.kegiatan.some(
        (k) =>
          k.namaProgram.trim().toLowerCase() === normSelected &&
          k.namaKegiatan.trim().toLowerCase() === namaKegiatan.trim().toLowerCase()
      );
      if (!stillValidKeg) {
        setNamaKegiatan('');
        setOutputKegiatan('');
        setSubKegiatan('');
        setOutcomeSubKegiatan('');
      }
    }
  };

  const handleSelectKegiatanCombobox = (selectedKegiatanName: string) => {
    setNamaKegiatan(selectedKegiatanName);
    const normProg = namaProgram.trim().toLowerCase();
    const normKeg = selectedKegiatanName.trim().toLowerCase();
    const matchedKeg =
      masterCatalog.kegiatan.find(
        (k) =>
          k.namaProgram.trim().toLowerCase() === normProg &&
          k.namaKegiatan.trim().toLowerCase() === normKeg
      ) ||
      masterCatalog.kegiatan.find((k) => k.namaKegiatan.trim().toLowerCase() === normKeg);

    setOutputKegiatan(matchedKeg?.outputKegiatan || '');

    // Auto-fill parent Program if user hadn't chosen one yet
    if (!namaProgram && matchedKeg?.namaProgram) {
      setNamaProgram(matchedKeg.namaProgram);
      const matchedProg = masterCatalog.programs.find(
        (p) => p.namaProgram.trim().toLowerCase() === matchedKeg.namaProgram.trim().toLowerCase()
      );
      setInputProgram(matchedProg?.inputProgram || '');
    }

    // Reset Sub Kegiatan if it doesn't belong to newly selected Kegiatan
    if (subKegiatan) {
      const stillValidSub = masterCatalog.subKegiatan.some(
        (s) =>
          s.namaKegiatan.trim().toLowerCase() === normKeg &&
          s.subKegiatan.trim().toLowerCase() === subKegiatan.trim().toLowerCase()
      );
      if (!stillValidSub) {
        setSubKegiatan('');
        setOutcomeSubKegiatan('');
      }
    }
  };

  const handleSelectSubKegiatanCombobox = (selectedSubName: string) => {
    setSubKegiatan(selectedSubName);
    const normProg = namaProgram.trim().toLowerCase();
    const normKeg = namaKegiatan.trim().toLowerCase();
    const normSub = selectedSubName.trim().toLowerCase();
    const matchedSub =
      masterCatalog.subKegiatan.find(
        (s) =>
          s.namaProgram.trim().toLowerCase() === normProg &&
          s.namaKegiatan.trim().toLowerCase() === normKeg &&
          s.subKegiatan.trim().toLowerCase() === normSub
      ) ||
      masterCatalog.subKegiatan.find(
        (s) =>
          s.namaKegiatan.trim().toLowerCase() === normKeg &&
          s.subKegiatan.trim().toLowerCase() === normSub
      ) ||
      masterCatalog.subKegiatan.find((s) => s.subKegiatan.trim().toLowerCase() === normSub);

    setOutcomeSubKegiatan(matchedSub?.outcomeSubKegiatan || '');
  };

  // Master Tab 1 CRUD: Program & Input (Masukan)
  const handleSaveProgMaster = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      onOpenLogin?.();
      return;
    }
    const cleanName = progMasterName.trim().replace(/\s+/g, ' ');
    const cleanInput = progMasterInput.trim();
    if (!cleanName) return;

    const duplicate = masterCatalog.programs.find(
      (p) => p.id !== editingProgMasterId && normUnique(p.namaProgram) === normUnique(cleanName)
    );
    if (duplicate) {
      return;
    }

    if (editingProgMasterId) {
      const prev = masterCatalog.programs.find((p) => p.id === editingProgMasterId);
      const oldName = prev?.namaProgram || '';
      const nextPrograms = masterCatalog.programs.map((p) =>
        p.id === editingProgMasterId ? { ...p, namaProgram: cleanName, inputProgram: cleanInput } : p
      );
      const nextKegiatan = masterCatalog.kegiatan.map((k) =>
        k.programId === editingProgMasterId ||
        k.namaProgram.trim().toLowerCase() === oldName.trim().toLowerCase()
          ? { ...k, programId: editingProgMasterId, namaProgram: cleanName }
          : k
      );
      const nextSub = masterCatalog.subKegiatan.map((s) =>
        s.programId === editingProgMasterId ||
        s.namaProgram.trim().toLowerCase() === oldName.trim().toLowerCase()
          ? { ...s, programId: editingProgMasterId, namaProgram: cleanName }
          : s
      );
      updateMasterCatalog({ programs: nextPrograms, kegiatan: nextKegiatan, subKegiatan: nextSub });

      // Propagate updated Program & Input to matching DPA items
      const hasMatchingDpa = items.some(
        (it) => it.namaProgram.trim().toLowerCase() === oldName.trim().toLowerCase()
      );
      if (hasMatchingDpa) {
        onUpdateItems(
          items.map((it) =>
            it.namaProgram.trim().toLowerCase() === oldName.trim().toLowerCase()
              ? { ...it, namaProgram: cleanName, inputProgram: cleanInput || undefined }
              : it
          )
        );
      }
    } else {
      const newProg: ProgramMasterItem = {
        id: `mprog-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        namaProgram: cleanName,
        inputProgram: cleanInput
      };
      updateMasterCatalog({
        ...masterCatalog,
        programs: [...masterCatalog.programs, newProg]
      });
    }

    setEditingProgMasterId(null);
    setProgMasterName('');
    setProgMasterInput('');
  };

  const handleEditProgMaster = (prog: ProgramMasterItem) => {
    setEditingProgMasterId(prog.id);
    setProgMasterName(prog.namaProgram);
    setProgMasterInput(prog.inputProgram);
  };

  const handleDeleteProgMaster = (id: string) => {
    if (!isAdmin) {
      onOpenLogin?.();
      return;
    }
    const target = masterCatalog.programs.find((p) => p.id === id);
    if (!confirm(`Hapus master Program "${target?.namaProgram || ''}" beserta relasi di daftar master?`)) return;
    updateMasterCatalog({
      programs: masterCatalog.programs.filter((p) => p.id !== id),
      kegiatan: masterCatalog.kegiatan.filter(
        (k) =>
          k.programId !== id &&
          k.namaProgram.trim().toLowerCase() !== (target?.namaProgram || '').trim().toLowerCase()
      ),
      subKegiatan: masterCatalog.subKegiatan.filter(
        (s) =>
          s.programId !== id &&
          s.namaProgram.trim().toLowerCase() !== (target?.namaProgram || '').trim().toLowerCase()
      )
    });
    if (editingProgMasterId === id) {
      setEditingProgMasterId(null);
      setProgMasterName('');
      setProgMasterInput('');
    }
  };

  // Master Tab 2 CRUD: Kegiatan & Output (Keluaran Kegiatan)
  const handleSaveKegMaster = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      onOpenLogin?.();
      return;
    }
    const cleanProg = kegMasterProgram.trim();
    const cleanName = kegMasterName.trim().replace(/\s+/g, ' ');
    const cleanOutput = kegMasterOutput.trim();
    if (!cleanProg || !cleanName) return;

    const duplicate = masterCatalog.kegiatan.find(
      (k) => k.id !== editingKegMasterId && normUnique(k.namaKegiatan) === normUnique(cleanName)
    );
    if (duplicate) {
      return;
    }

    const parentProg = masterCatalog.programs.find(
      (p) => p.namaProgram.trim().toLowerCase() === cleanProg.toLowerCase()
    );
    const parentProgId = parentProg?.id || `mprog-${Date.now()}`;

    if (editingKegMasterId) {
      const prev = masterCatalog.kegiatan.find((k) => k.id === editingKegMasterId);
      const oldProg = prev?.namaProgram || '';
      const oldName = prev?.namaKegiatan || '';

      const nextKegiatan = masterCatalog.kegiatan.map((k) =>
        k.id === editingKegMasterId
          ? {
              ...k,
              programId: parentProgId,
              namaProgram: parentProg?.namaProgram || cleanProg,
              namaKegiatan: cleanName,
              outputKegiatan: cleanOutput
            }
          : k
      );
      const nextSub = masterCatalog.subKegiatan.map((s) =>
        s.kegiatanId === editingKegMasterId ||
        (s.namaProgram.trim().toLowerCase() === oldProg.trim().toLowerCase() &&
          s.namaKegiatan.trim().toLowerCase() === oldName.trim().toLowerCase())
          ? {
              ...s,
              programId: parentProgId,
              namaProgram: parentProg?.namaProgram || cleanProg,
              kegiatanId: editingKegMasterId,
              namaKegiatan: cleanName
            }
          : s
      );
      updateMasterCatalog({ ...masterCatalog, kegiatan: nextKegiatan, subKegiatan: nextSub });

      const hasMatchingDpa = items.some(
        (it) =>
          it.namaProgram.trim().toLowerCase() === oldProg.trim().toLowerCase() &&
          it.namaKegiatan.trim().toLowerCase() === oldName.trim().toLowerCase()
      );
      if (hasMatchingDpa) {
        onUpdateItems(
          items.map((it) =>
            it.namaProgram.trim().toLowerCase() === oldProg.trim().toLowerCase() &&
            it.namaKegiatan.trim().toLowerCase() === oldName.trim().toLowerCase()
              ? {
                  ...it,
                  namaProgram: parentProg?.namaProgram || cleanProg,
                  namaKegiatan: cleanName,
                  outputKegiatan: cleanOutput || undefined
                }
              : it
          )
        );
      }
    } else {
      const newKeg: KegiatanMasterItem = {
        id: `mkeg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        programId: parentProgId,
        namaProgram: parentProg?.namaProgram || cleanProg,
        namaKegiatan: cleanName,
        outputKegiatan: cleanOutput
      };
      updateMasterCatalog({
        ...masterCatalog,
        kegiatan: [...masterCatalog.kegiatan, newKeg]
      });
    }

    setEditingKegMasterId(null);
    setKegMasterProgram('');
    setKegMasterName('');
    setKegMasterOutput('');
  };

  const handleEditKegMaster = (keg: KegiatanMasterItem) => {
    setEditingKegMasterId(keg.id);
    setKegMasterProgram(keg.namaProgram);
    setKegMasterName(keg.namaKegiatan);
    setKegMasterOutput(keg.outputKegiatan);
  };

  const handleDeleteKegMaster = (id: string) => {
    if (!isAdmin) {
      onOpenLogin?.();
      return;
    }
    const target = masterCatalog.kegiatan.find((k) => k.id === id);
    if (!confirm(`Hapus master Kegiatan "${target?.namaKegiatan || ''}"?`)) return;
    updateMasterCatalog({
      ...masterCatalog,
      kegiatan: masterCatalog.kegiatan.filter((k) => k.id !== id),
      subKegiatan: masterCatalog.subKegiatan.filter(
        (s) =>
          s.kegiatanId !== id &&
          !(
            s.namaProgram.trim().toLowerCase() === (target?.namaProgram || '').trim().toLowerCase() &&
            s.namaKegiatan.trim().toLowerCase() === (target?.namaKegiatan || '').trim().toLowerCase()
          )
      )
    });
    if (editingKegMasterId === id) {
      setEditingKegMasterId(null);
      setKegMasterProgram('');
      setKegMasterName('');
      setKegMasterOutput('');
    }
  };

  // Master Tab 3 CRUD: Sub Kegiatan & Outcome (Hasil / Dampak Sub Kegiatan)
  const handleSaveSubMaster = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      onOpenLogin?.();
      return;
    }
    const cleanProg = subMasterProgram.trim();
    const cleanKeg = subMasterKegiatan.trim();
    const cleanSub = subMasterName.trim().replace(/\s+/g, ' ');
    const cleanOutcome = subMasterOutcome.trim();
    if (!cleanProg || !cleanKeg || !cleanSub) return;

    const duplicate = masterCatalog.subKegiatan.find(
      (s) => s.id !== editingSubMasterId && normUnique(s.subKegiatan) === normUnique(cleanSub)
    );
    if (duplicate) {
      return;
    }

    const parentProg = masterCatalog.programs.find(
      (p) => p.namaProgram.trim().toLowerCase() === cleanProg.toLowerCase()
    );
    const parentKeg = masterCatalog.kegiatan.find(
      (k) =>
        k.namaProgram.trim().toLowerCase() === cleanProg.toLowerCase() &&
        k.namaKegiatan.trim().toLowerCase() === cleanKeg.toLowerCase()
    );
    const parentProgId = parentProg?.id || parentKeg?.programId || `mprog-${Date.now()}`;
    const parentKegId = parentKeg?.id || `mkeg-${Date.now()}`;

    if (editingSubMasterId) {
      const prev = masterCatalog.subKegiatan.find((s) => s.id === editingSubMasterId);
      const oldProg = prev?.namaProgram || '';
      const oldKeg = prev?.namaKegiatan || '';
      const oldSub = prev?.subKegiatan || '';

      const nextSub = masterCatalog.subKegiatan.map((s) =>
        s.id === editingSubMasterId
          ? {
              ...s,
              programId: parentProgId,
              namaProgram: parentProg?.namaProgram || cleanProg,
              kegiatanId: parentKegId,
              namaKegiatan: parentKeg?.namaKegiatan || cleanKeg,
              subKegiatan: cleanSub,
              outcomeSubKegiatan: cleanOutcome
            }
          : s
      );
      updateMasterCatalog({ ...masterCatalog, subKegiatan: nextSub });

      const hasMatchingDpa = items.some(
        (it) =>
          it.namaProgram.trim().toLowerCase() === oldProg.trim().toLowerCase() &&
          it.namaKegiatan.trim().toLowerCase() === oldKeg.trim().toLowerCase() &&
          (it.subKegiatan || '').trim().toLowerCase() === oldSub.trim().toLowerCase()
      );
      if (hasMatchingDpa) {
        onUpdateItems(
          items.map((it) =>
            it.namaProgram.trim().toLowerCase() === oldProg.trim().toLowerCase() &&
            it.namaKegiatan.trim().toLowerCase() === oldKeg.trim().toLowerCase() &&
            (it.subKegiatan || '').trim().toLowerCase() === oldSub.trim().toLowerCase()
              ? {
                  ...it,
                  namaProgram: parentProg?.namaProgram || cleanProg,
                  namaKegiatan: parentKeg?.namaKegiatan || cleanKeg,
                  subKegiatan: cleanSub,
                  outcomeSubKegiatan: cleanOutcome || undefined
                }
              : it
          )
        );
      }
    } else {
      const newSub: SubKegiatanMasterItem = {
        id: `msub-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        programId: parentProgId,
        namaProgram: parentProg?.namaProgram || cleanProg,
        kegiatanId: parentKegId,
        namaKegiatan: parentKeg?.namaKegiatan || cleanKeg,
        subKegiatan: cleanSub,
        outcomeSubKegiatan: cleanOutcome
      };
      updateMasterCatalog({
        ...masterCatalog,
        subKegiatan: [...masterCatalog.subKegiatan, newSub]
      });
    }

    setEditingSubMasterId(null);
    setSubMasterProgram('');
    setSubMasterKegiatan('');
    setSubMasterName('');
    setSubMasterOutcome('');
  };

  const handleEditSubMaster = (sub: SubKegiatanMasterItem) => {
    setEditingSubMasterId(sub.id);
    setSubMasterProgram(sub.namaProgram);
    setSubMasterKegiatan(sub.namaKegiatan);
    setSubMasterName(sub.subKegiatan);
    setSubMasterOutcome(sub.outcomeSubKegiatan);
  };

  const handleDeleteSubMaster = (id: string) => {
    if (!isAdmin) {
      onOpenLogin?.();
      return;
    }
    const target = masterCatalog.subKegiatan.find((s) => s.id === id);
    if (!confirm(`Hapus master Sub Kegiatan "${target?.subKegiatan || ''}"?`)) return;
    updateMasterCatalog({
      ...masterCatalog,
      subKegiatan: masterCatalog.subKegiatan.filter((s) => s.id !== id)
    });
    if (editingSubMasterId === id) {
      setEditingSubMasterId(null);
      setSubMasterProgram('');
      setSubMasterKegiatan('');
      setSubMasterName('');
      setSubMasterOutcome('');
    }
  };

  const handleSyncCatalogFromDpa = () => {
    const merged = buildCatalogFromItems(items, masterCatalog);
    updateMasterCatalog(merged);
  };

  const handleBulananChange = (
    monthIndex: number,
    field:
      | 'targetKeuangan'
      | 'targetBelanjaOperasi'
      | 'targetBelanjaModal'
      | 'jumlahPaket'
      | 'jumlahPaketOperasi'
      | 'jumlahPaketModal'
      | 'realisasiPaket'
      | 'realisasiPaketOperasi'
      | 'realisasiPaketModal'
      | 'belanjaOperasi'
      | 'belanjaModal'
      | 'realisasiKeuangan'
      | 'capaianFisik'
      | 'capaianFisikOperasi'
      | 'capaianFisikModal',
    rawValue: string
  ) => {
    const parsed = rawValue === '' ? 0 : Math.max(0, parseFloat(rawValue) || 0);
    const isJenisBelanja =
      field === 'belanjaOperasi' || field === 'belanjaModal';
    const isTargetJenisBelanja =
      field === 'targetBelanjaOperasi' ||
      field === 'targetBelanjaModal';
    const isJmlPaketJenis =
      field === 'jumlahPaketOperasi' ||
      field === 'jumlahPaketModal';
    const isRealPaketJenis =
      field === 'realisasiPaketOperasi' ||
      field === 'realisasiPaketModal';
    const isFisikJenis =
      field === 'capaianFisikOperasi' ||
      field === 'capaianFisikModal';

    let shouldRecalcFisik = field === 'capaianFisik' || isFisikJenis;

    const updated = realisasiBulanan.map((row, idx) => {
      if (idx !== monthIndex) return row;
      const nextRow = { ...row, [field]: parsed };
      if (isJenisBelanja) {
        nextRow.realisasiKeuangan =
          (Number(nextRow.belanjaOperasi) || 0) +
          (Number(nextRow.belanjaModal) || 0);
      }
      if (isTargetJenisBelanja) {
        nextRow.targetKeuangan =
          (Number(nextRow.targetBelanjaOperasi) || 0) +
          (Number(nextRow.targetBelanjaModal) || 0);
      }
      if (isJmlPaketJenis) {
        nextRow.jumlahPaket =
          (Number(nextRow.jumlahPaketOperasi) || 0) +
          (Number(nextRow.jumlahPaketModal) || 0);
      }
      if (isRealPaketJenis) {
        nextRow.realisasiPaket =
          (Number(nextRow.realisasiPaketOperasi) || 0) +
          (Number(nextRow.realisasiPaketModal) || 0);
      }
      const hasAnyRowFisikBreakdown =
        (Number(nextRow.capaianFisikOperasi) || 0) > 0 ||
        (Number(nextRow.capaianFisikModal) || 0) > 0;
      if (isFisikJenis || ((isTargetJenisBelanja || isJenisBelanja) && hasAnyRowFisikBreakdown)) {
        nextRow.capaianFisik = computeRowMonthlyFisik(nextRow);
        shouldRecalcFisik = true;
      }
      return nextRow;
    });
    setRealisasiBulanan(updated);

    if (field === 'targetKeuangan' || isTargetJenisBelanja) {
      const totalTarget = updated.reduce((acc, r) => acc + (Number(r.targetKeuangan) || 0), 0);
      setPaguAnggaran(totalTarget);
    }
    if (field === 'realisasiKeuangan' || isJenisBelanja) {
      const totalReal = updated.reduce((acc, r) => acc + (Number(r.realisasiKeuangan) || 0), 0);
      setRealisasiAnggaran(totalReal);
    }
    if (shouldRecalcFisik) {
      const nextFisik = computeFisikFromMonthly(updated, fisikCalcMode);
      setPersentaseFisik(nextFisik);
    }
  };

  const handleChangeFisikMode = (mode: 'terakhir' | 'akumulasi') => {
    setFisikCalcMode(mode);
    const hasFisik = realisasiBulanan.some((r) => (Number(r.capaianFisik) || 0) > 0);
    if (hasFisik) {
      setPersentaseFisik(computeFisikFromMonthly(realisasiBulanan, mode));
    }
  };



  const toggleCardMonthly = (id: string) => {
    setExpandedMonthlyIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const monthlyTargetSum = realisasiBulanan.reduce((acc, r) => {
      const sumJenis =
        (Number(r.targetBelanjaOperasi) || 0) +
        (Number(r.targetBelanjaModal) || 0);
      return acc + (sumJenis > 0 ? sumJenis : Number(r.targetKeuangan) || 0);
    }, 0);
    const monthlyRealSum = realisasiBulanan.reduce((acc, r) => {
      const sumJenis =
        (Number(r.belanjaOperasi) || 0) +
        (Number(r.belanjaModal) || 0);
      return acc + (sumJenis > 0 ? sumJenis : Number(r.realisasiKeuangan) || 0);
    }, 0);

    if (!namaProgram.trim() || !namaKegiatan.trim() || (paguAnggaran === '' && monthlyTargetSum <= 0)) return;
    if (isDuplicateDpaEntry) return;

    const numPagu = monthlyTargetSum > 0 ? monthlyTargetSum : Number(paguAnggaran);
    const numRealisasi = monthlyRealSum > 0 ? monthlyRealSum : Number(realisasiAnggaran) || 0;
    const persentaseKeuangan = numPagu > 0 ? Number(((numRealisasi / numPagu) * 100).toFixed(2)) : 0;
    const numFisik = Number(persentaseFisik) || 0;
    const cleanedBulanan = hasMonthlyEntries(realisasiBulanan) ? normalizeBulanan(realisasiBulanan) : [];

    let savedRecord: ProgramKegiatan;
    if (editingId) {
      const updatedItems = items.map((i) => {
        if (i.id !== editingId) return i;
        savedRecord = {
          ...i,
          namaProgram,
          inputProgram: inputProgram.trim() || undefined,
          namaKegiatan,
          outputKegiatan: outputKegiatan.trim() || undefined,
          subKegiatan: subKegiatan.trim() || undefined,
          outcomeSubKegiatan: outcomeSubKegiatan.trim() || undefined,
          paguAnggaran: numPagu,
          realisasiAnggaran: numRealisasi,
          persentaseKeuangan,
          persentaseFisik: numFisik,
          pptk,
          keterangan,
          dokumenPdf: i.dokumenPdf || [],
          realisasiBulanan: cleanedBulanan
        };
        return savedRecord;
      });
      onUpdateItems(updatedItems);
      updateMasterCatalog(buildCatalogFromItems(updatedItems, masterCatalog));
    } else {
      savedRecord = {
        id: `prog-${Date.now()}`,
        namaProgram,
        inputProgram: inputProgram.trim() || undefined,
        namaKegiatan,
        outputKegiatan: outputKegiatan.trim() || undefined,
        subKegiatan: subKegiatan.trim() || undefined,
        outcomeSubKegiatan: outcomeSubKegiatan.trim() || undefined,
        paguAnggaran: numPagu,
        realisasiAnggaran: numRealisasi,
        persentaseKeuangan,
        persentaseFisik: numFisik,
        pptk: pptk || 'Pejabat Pelaksana Teknis Kegiatan (PPTK)',
        keterangan,
        dokumenPdf: [],
        realisasiBulanan: cleanedBulanan
      };
      onUpdateItems([...items, savedRecord]);
      updateMasterCatalog(buildCatalogFromItems([savedRecord], masterCatalog));
    }
    setShowModal(false);
  };

  const handleDelete = (id: string) => {
    if (confirm('Hapus program & kegiatan ini?')) {
      onUpdateItems(items.filter((i) => i.id !== id));
    }
  };

  // Excel template config for Program & Kegiatan
  const excelProgramConfig: ExcelTemplateConfig<ProgramKegiatan> = {
    templateName: `Template_Program_Kegiatan_DLH_${year}`,
    sheetName: 'Program_Kegiatan',
    columns: [
      { header: 'Nama Program', key: 'namaProgram', example: 'Program Pengendalian Pencemaran dan Kerusakan Lingkungan Hidup' },
      { header: 'Input Program', key: 'inputProgram', example: 'Anggaran DPA & Sumber Daya Laboratorium Lingkungan' },
      { header: 'Nama Kegiatan', key: 'namaKegiatan', example: 'Pemantauan Kualitas Air Sungai Katingan dan Uji Laboratorium' },
      { header: 'Output Kegiatan', key: 'outputKegiatan', example: '12 Lokasi Titik Pantau Teruji per Tahun' },
      { header: 'Sub Kegiatan DPA', key: 'subKegiatan', example: 'Pengambilan Sampel dan Pengujian Mutu Air Sungai' },
      { header: 'Outcome Sub Kegiatan', key: 'outcomeSubKegiatan', example: 'Terpantaunya Indeks Kualitas Air Sungai Katingan' },
      { header: 'Pagu Anggaran (Rp)', key: 'paguAnggaran', example: 285000000, type: 'number' },
      { header: 'Realisasi Anggaran (Rp)', key: 'realisasiAnggaran', example: 271500000, type: 'number' },
      { header: 'Persentase Fisik (%)', key: 'persentaseFisik', example: 100, type: 'number' },
      { header: 'Pejabat Pelaksana Teknis (PPTK)', key: 'pptk', example: 'Agus Sunardi, S.T., M.Env.' },
      { header: 'Keterangan', key: 'keterangan', example: 'Terlaksana optimal 4 triwulan pemantauan' }
    ],
    sampleRows: items.slice(0, 3).map((it) => ({
      namaProgram: it.namaProgram,
      inputProgram: it.inputProgram || '',
      namaKegiatan: it.namaKegiatan,
      outputKegiatan: it.outputKegiatan || '',
      subKegiatan: it.subKegiatan || '',
      outcomeSubKegiatan: it.outcomeSubKegiatan || '',
      paguAnggaran: it.paguAnggaran,
      realisasiAnggaran: it.realisasiAnggaran,
      persentaseFisik: it.persentaseFisik,
      pptk: it.pptk,
      keterangan: it.keterangan || ''
    })),
    mapRowToItem: (row) => {
      const namaProgram = String(row.namaProgram || '').trim();
      const namaKegiatan = String(row.namaKegiatan || '').trim();
      if (!namaProgram && !namaKegiatan) return null;
      const paguAnggaran = parseFloat(row.paguAnggaran) || 0;
      const realisasiAnggaran = parseFloat(row.realisasiAnggaran) || 0;
      const persentaseKeuangan = paguAnggaran > 0 ? Number(((realisasiAnggaran / paguAnggaran) * 100).toFixed(2)) : 0;
      const persentaseFisik = parseFloat(row.persentaseFisik) || 0;
      return {
        id: `prog-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        namaProgram: namaProgram || 'Program Dinas Lingkungan Hidup',
        inputProgram: String(row.inputProgram || '').trim() || undefined,
        namaKegiatan: namaKegiatan || 'Kegiatan Operasional Lingkungan',
        outputKegiatan: String(row.outputKegiatan || '').trim() || undefined,
        subKegiatan: String(row.subKegiatan || '').trim(),
        outcomeSubKegiatan: String(row.outcomeSubKegiatan || '').trim() || undefined,
        paguAnggaran,
        realisasiAnggaran,
        persentaseKeuangan,
        persentaseFisik,
        pptk: String(row.pptk || 'PPTK Bidang DLH').trim(),
        keterangan: String(row.keterangan || '').trim(),
        dokumenPdf: []
      };
    }
  };

  const handleProgramLoadedFromExcel = (newItems: ProgramKegiatan[], mode: 'replace' | 'append') => {
    if (mode === 'replace') {
      onUpdateItems(newItems);
      updateMasterCatalog(buildCatalogFromItems(newItems, masterCatalog));
    } else {
      onUpdateItems([...items, ...newItems]);
      updateMasterCatalog(buildCatalogFromItems(newItems, masterCatalog));
    }
  };

  const filteredReportItems = items.filter(
    (item) => reportSelectedPptk === 'ALL' || (item.pptk || 'PPTK Bidang DLH') === reportSelectedPptk
  );
  const groupedReportPrograms = groupAndSortByProgramKegiatan(filteredReportItems);

  const reportTotalPagu = filteredReportItems.reduce((acc, item) => {
    const effPagu = getEffectivePagu(item);
    const targetBulan = reportSelectedMonth === 'ALL' ? null : (item.realisasiBulanan || []).find((b) => b.bulan === reportSelectedMonth);
    const displayPagu = targetBulan ? (Number(targetBulan.targetBelanjaOperasi || 0) + Number(targetBulan.targetBelanjaModal || 0) || targetBulan.targetKeuangan || effPagu) : effPagu;
    return acc + displayPagu;
  }, 0);

  const reportTotalReal = filteredReportItems.reduce((acc, item) => {
    const real = item.realisasiAnggaran || 0;
    const targetBulan = reportSelectedMonth === 'ALL' ? null : (item.realisasiBulanan || []).find((b) => b.bulan === reportSelectedMonth);
    const displayReal = targetBulan ? (Number(targetBulan.belanjaOperasi || 0) + Number(targetBulan.belanjaModal || 0) || targetBulan.realisasiKeuangan || real) : real;
    return acc + displayReal;
  }, 0);

  const reportTotalSaldo = reportTotalPagu - reportTotalReal;

  const getReportRowJmlPaket = (b: ProgramKegiatanBulanan) => {
    const sumJenis =
      (Number(b.jumlahPaketOperasi) || 0) +
      (Number(b.jumlahPaketModal) || 0);
    return sumJenis > 0 ? sumJenis : Number(b.jumlahPaket) || 0;
  };

  const getReportRowRealPaket = (b: ProgramKegiatanBulanan) => {
    const sumJenis =
      (Number(b.realisasiPaketOperasi) || 0) +
      (Number(b.realisasiPaketModal) || 0);
    return sumJenis > 0 ? sumJenis : Number(b.realisasiPaket) || 0;
  };

  const reportTotalJmlPaket = filteredReportItems.reduce((acc, item) => {
    const targetBulan = reportSelectedMonth === 'ALL' ? null : (item.realisasiBulanan || []).find((b) => b.bulan === reportSelectedMonth);
    const displayJmlPaket = targetBulan
      ? getReportRowJmlPaket(targetBulan)
      : (item.realisasiBulanan || []).reduce((s, b) => s + getReportRowJmlPaket(b), 0);
    return acc + displayJmlPaket;
  }, 0);

  const reportTotalRealPaket = filteredReportItems.reduce((acc, item) => {
    const targetBulan = reportSelectedMonth === 'ALL' ? null : (item.realisasiBulanan || []).find((b) => b.bulan === reportSelectedMonth);
    const displayRealPaket = targetBulan
      ? getReportRowRealPaket(targetBulan)
      : (item.realisasiBulanan || []).reduce((s, b) => s + getReportRowRealPaket(b), 0);
    return acc + displayRealPaket;
  }, 0);

  const reportAvgKeuangan = reportTotalPagu > 0 ? Number(((reportTotalReal / reportTotalPagu) * 100).toFixed(2)) : 0;

  const reportAvgFisik = filteredReportItems.length > 0
    ? Number((filteredReportItems.reduce((acc, item) => {
        const targetBulan = reportSelectedMonth === 'ALL' ? null : (item.realisasiBulanan || []).find((b) => b.bulan === reportSelectedMonth);
        const displayFisik = targetBulan ? (targetBulan.capaianFisik || 0) : (item.persentaseFisik || 0);
        return acc + displayFisik;
      }, 0) / filteredReportItems.length).toFixed(2))
    : 0;

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            5. Program & Kegiatan Dinas Lingkungan Hidup Tahun {year}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Pengelolaan DPA serta realisasi anggaran fisik & keuangan Program dan Kegiatan Dinas Lingkungan Hidup.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Button Cetak Laporan Resmi per Rentang Tanggal & Bulan dengan Tanda Tangan PPTK */}
          <button
            onClick={() => setShowReportModal(true)}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white transition-colors flex items-center gap-1.5 shadow-xs"
            title="Cetak Laporan Per Rentang Tanggal & Bulan dengan Tanda Tangan PPTK"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Laporan Resmi</span>
          </button>

          {/* Download & Upload Template Excel for Program & Kegiatan */}
          <ExcelTemplateActions
            config={excelProgramConfig}
            currentData={items}
            onDataUploaded={handleProgramLoadedFromExcel}
            isAdmin={isAdmin}
            onOpenLogin={onOpenLogin}
            formName="Program & Kegiatan"
          />

          <button
            onClick={isAdmin ? handleOpenAdd : onOpenLogin}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 self-start shadow-xs ${
              isAdmin
                ? 'text-white bg-emerald-600 hover:bg-emerald-700'
                : 'text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300'
            }`}
          >
            {isAdmin ? (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Kegiatan</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-amber-700" />
                <span>Login Admin untuk Tambah Kegiatan</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Visitor / Admin Status Banner */}
      <VisitorModeBanner isAdmin={isAdmin} onOpenLogin={onOpenLogin} formName="Program & Kegiatan" />

      {/* Sub-Tabs Navigation for Master Program/Kegiatan/Sub-Kegiatan & DPA Data */}
      <div className="bg-slate-100/80 border border-slate-200 rounded-xl p-1.5 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setActiveSubTab('data')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeSubTab === 'data'
              ? 'bg-white text-emerald-800 shadow-xs border border-slate-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>Data Program &amp; Anggaran</span>
          <span className="font-mono text-[11px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
            {items.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('program')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeSubTab === 'program'
              ? 'bg-white text-emerald-800 shadow-xs border border-slate-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>1. Program dan Input (Masukan)</span>
          <span className="font-mono text-[11px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded">
            {masterCatalog.programs.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('kegiatan')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeSubTab === 'kegiatan'
              ? 'bg-white text-emerald-800 shadow-xs border border-slate-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          }`}
        >
          <ListChecks className="w-3.5 h-3.5" />
          <span>2. Kegiatan dan Output (Keluaran Kegiatan)</span>
          <span className="font-mono text-[11px] bg-sky-50 text-sky-700 px-1.5 py-0.5 rounded">
            {masterCatalog.kegiatan.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('sub-kegiatan')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeSubTab === 'sub-kegiatan'
              ? 'bg-white text-emerald-800 shadow-xs border border-slate-200'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          }`}
        >
          <Target className="w-3.5 h-3.5" />
          <span>3. Sub Kegiatan dan Outcome (Hasil / Dampak Sub Kegiatan)</span>
          <span className="font-mono text-[11px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded">
            {masterCatalog.subKegiatan.length}
          </span>
        </button>
      </div>

      {activeSubTab === 'data' && (
        <>

      {/* Financial Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 mb-1">Total Pagu DPA {year}</div>
          <div className="text-xl font-bold font-mono text-slate-900 tabular-nums">{formatRupiah(totalPagu)}</div>
          <div className="text-xs text-slate-400 mt-1">
            {items.length} sub-kegiatan aktif
            {totalPaketAll > 0 && (
              <span className="text-emerald-700 font-semibold ml-1">
                · {formatAngka(totalRealisasiPaketAll)}/{formatAngka(totalPaketAll)} paket
              </span>
            )}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 mb-1">Total Realisasi Keuangan</div>
          <div className="text-xl font-bold font-mono text-emerald-700 tabular-nums">{formatRupiah(totalRealisasi)}</div>
          <div className="text-xs text-slate-400 mt-1 font-mono tabular-nums">{avgKeuangan}% terserap</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 mb-1">Saldo Anggaran</div>
          <div className={`text-xl font-bold font-mono tabular-nums ${totalSaldo < 0 ? 'text-rose-700' : 'text-sky-700'}`}>
            {formatRupiah(totalSaldo)}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {totalSaldo < 0 ? 'Melebihi pagu anggaran' : 'Sisa pagu anggaran'}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 mb-1">Capaian Kinerja Keuangan</div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{formatAngka(avgKeuangan)}%</div>
          <div className="text-xs text-emerald-600 mt-1 font-semibold">Realisasi SP2D Kas Daerah</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500 mb-1">Rata-rata Fisik Kegiatan</div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{formatAngka(avgFisik)}%</div>
          <div className="text-xs text-slate-400 mt-1">Output keluaran lapangan</div>
        </div>
      </div>

      {/* Program List Cards (Grouped by Program -> Kegiatan -> Sorted Sub Kegiatan) */}
      <div className="space-y-5">
        {items.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400">
            Belum ada kegiatan yang didaftarkan untuk tahun {year}.
          </div>
        ) : (
          groupedDpaPrograms.map((progGroup, progIdx) => {
            const progAllItems = progGroup.kegiatanList.flatMap((kg) => kg.items);
            const progPagu = progAllItems.reduce((acc, it) => acc + getEffectivePagu(it), 0);
            const progReal = progAllItems.reduce((acc, it) => acc + (it.realisasiAnggaran || 0), 0);
            const progKeuPct = progPagu > 0 ? Number(((progReal / progPagu) * 100).toFixed(2)) : 0;

            return (
              <div
                key={progGroup.key}
                className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
              >
                {/* Program Header (Displayed Once) */}
                <div className="bg-emerald-950/[0.03] border-b border-slate-200 px-5 py-4 space-y-2">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200 shrink-0">
                        Program #{progIdx + 1}
                      </span>
                      <h3 className="text-base sm:text-lg font-extrabold text-slate-950 tracking-tight">
                        {progGroup.namaProgram}
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 shrink-0">
                      <span className="font-medium">
                        {progGroup.kegiatanList.length} Kegiatan · {progAllItems.length} Sub Kegiatan
                      </span>
                      <span>
                        Pagu: <strong className="text-slate-900 font-mono">{formatRupiah(progPagu)}</strong>
                      </span>
                      <span>
                        Realisasi: <strong className="text-emerald-700 font-mono tabular-nums">{formatRupiah(progReal)}</strong>{' '}
                        <span className="font-mono text-slate-500">({progKeuPct}%)</span>
                      </span>
                      <span>
                        Saldo:{' '}
                        <strong className={`font-mono tabular-nums ${progPagu - progReal < 0 ? 'text-rose-700' : 'text-sky-700'}`}>
                          {formatRupiah(progPagu - progReal)}
                        </strong>
                      </span>
                    </div>
                  </div>
                  {progGroup.inputProgram && (
                    <div className="text-xs bg-white border border-slate-200 rounded-md px-3 py-1.5 text-slate-700">
                      <span className="font-bold text-slate-800">Input Program:</span> {progGroup.inputProgram}
                    </div>
                  )}
                </div>

                {/* Kegiatan Groups Inside Program (Each Kegiatan Displayed Once) */}
                <div className="p-4 space-y-4 bg-slate-50/40">
                  {progGroup.kegiatanList.map((kegGroup, kegIdx) => {
                    const kegPagu = kegGroup.items.reduce((acc, it) => acc + getEffectivePagu(it), 0);
                    const kegReal = kegGroup.items.reduce((acc, it) => acc + (it.realisasiAnggaran || 0), 0);
                    const kegKeuPct = kegPagu > 0 ? Number(((kegReal / kegPagu) * 100).toFixed(2)) : 0;

                    return (
                      <div
                        key={kegGroup.key}
                        className="bg-white rounded-xl border border-slate-200 overflow-hidden"
                      >
                        {/* Kegiatan Header (Displayed Once) */}
                        <div className="bg-sky-50/40 border-b border-slate-200 px-4 py-3 space-y-1.5">
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-bold text-sky-900 bg-sky-100/80 px-2 py-0.5 rounded border border-sky-200 shrink-0">
                                Kegiatan {progIdx + 1}.{kegIdx + 1}
                              </span>
                              <h4 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                                {kegGroup.namaKegiatan}
                              </h4>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 shrink-0">
                              <span className="font-medium">{kegGroup.items.length} Sub Kegiatan</span>
                              <span>
                                Pagu: <strong className="text-slate-800 font-mono">{formatRupiah(kegPagu)}</strong>
                              </span>
                              <span>
                                Realisasi: <strong className="text-emerald-700 font-mono tabular-nums">{formatRupiah(kegReal)}</strong>{' '}
                                <span className="font-mono text-slate-500">({kegKeuPct}%)</span>
                              </span>
                              <span>
                                Saldo:{' '}
                                <strong className={`font-mono tabular-nums ${kegPagu - kegReal < 0 ? 'text-rose-700' : 'text-sky-700'}`}>
                                  {formatRupiah(kegPagu - kegReal)}
                                </strong>
                              </span>
                            </div>
                          </div>
                          {kegGroup.outputKegiatan && (
                            <div className="text-xs bg-white/80 border border-sky-200/80 rounded-md px-2.5 py-1 text-sky-900">
                              <span className="font-bold text-sky-950">Output Kegiatan:</span> {kegGroup.outputKegiatan}
                            </div>
                          )}
                        </div>

                        {/* Sorted Sub Kegiatan List (Only Sub Kegiatan Displayed Here) */}
                        <div className="divide-y divide-slate-200">
                          {kegGroup.items.map((keg, subIdx) => {
                            const hasMonthly = hasMonthlyEntries(keg.realisasiBulanan);
                            const isExpanded = Boolean(expandedMonthlyIds[keg.id]);
                            const monthlyRows = hasMonthly ? normalizeBulanan(keg.realisasiBulanan) : [];
                            const sumTargetMonthly = monthlyRows.reduce((acc, r) => acc + (r.targetKeuangan || 0), 0);
                            const sumTargetOperasiMonthly = monthlyRows.reduce((acc, r) => acc + (Number(r.targetBelanjaOperasi) || 0), 0);
                            const sumTargetModalMonthly = monthlyRows.reduce((acc, r) => acc + (Number(r.targetBelanjaModal) || 0), 0);
                            const sumJumlahPaketMonthly = monthlyRows.reduce((acc, r) => acc + (Number(r.jumlahPaket) || 0), 0);
                            const sumJumlahPaketOpsMonthly = monthlyRows.reduce((acc, r) => acc + (Number(r.jumlahPaketOperasi) || 0), 0);
                            const sumJumlahPaketModMonthly = monthlyRows.reduce((acc, r) => acc + (Number(r.jumlahPaketModal) || 0), 0);
                            const sumRealisasiPaketMonthly = monthlyRows.reduce((acc, r) => acc + (Number(r.realisasiPaket) || 0), 0);
                            const sumRealisasiPaketOpsMonthly = monthlyRows.reduce((acc, r) => acc + (Number(r.realisasiPaketOperasi) || 0), 0);
                            const sumRealisasiPaketModMonthly = monthlyRows.reduce((acc, r) => acc + (Number(r.realisasiPaketModal) || 0), 0);
                            const sumOperasiMonthly = monthlyRows.reduce((acc, r) => acc + (Number(r.belanjaOperasi) || 0), 0);
                            const sumModalMonthly = monthlyRows.reduce((acc, r) => acc + (Number(r.belanjaModal) || 0), 0);
                            const hasJenisBelanjaMonthly =
                              sumOperasiMonthly > 0 ||
                              sumModalMonthly > 0 ||
                              sumTargetOperasiMonthly > 0 ||
                              sumTargetModalMonthly > 0;
                            const sumRealMonthly = monthlyRows.reduce((acc, r) => acc + (r.realisasiKeuangan || 0), 0);
                            const lastNonZero = (getter: (r: ProgramKegiatanBulanan) => number): number => {
                              for (let i = monthlyRows.length - 1; i >= 0; i--) {
                                const v = getter(monthlyRows[i]);
                                if (v > 0) return v;
                              }
                              return 0;
                            };
                            const endFisikOpsMonthly = lastNonZero((r) => Number(r.capaianFisikOperasi) || 0);
                            const endFisikModMonthly = lastNonZero((r) => Number(r.capaianFisikModal) || 0);

                            return (
                              <div key={keg.id} className="p-4 hover:bg-slate-50/60 transition-colors">
                                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                  <div className="space-y-1.5 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="text-[11px] font-bold font-mono text-emerald-900 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 shrink-0">
                                        Sub {subIdx + 1}
                                      </span>
                                      <h5 className="text-sm font-bold text-slate-900">
                                        {keg.subKegiatan || 'Sub Kegiatan (Belum Dinamai)'}
                                      </h5>
                                    </div>
                                    {keg.outcomeSubKegiatan && (
                                      <div className="text-xs bg-emerald-50/70 border border-emerald-200 rounded-md px-2.5 py-1.5 text-emerald-900">
                                        <span className="font-bold text-emerald-950">Outcome:</span> {keg.outcomeSubKegiatan}
                                      </div>
                                    )}
                                    <div className="text-xs text-slate-500 flex flex-wrap gap-4 pt-0.5">
                                      <span>PPTK: <strong className="text-slate-800">{keg.pptk}</strong></span>
                                      <span>Pagu: <strong className="text-slate-800 font-mono tabular-nums">{formatRupiah(getEffectivePagu(keg))}</strong></span>
                                      <span>Realisasi: <strong className="text-emerald-700 font-mono tabular-nums">{formatRupiah(keg.realisasiAnggaran)}</strong></span>
                                      <span>
                                        Saldo Anggaran:{' '}
                                        <strong
                                          className={`font-mono tabular-nums ${
                                            getEffectivePagu(keg) - (keg.realisasiAnggaran || 0) < 0 ? 'text-rose-700' : 'text-sky-700'
                                          }`}
                                        >
                                          {formatRupiah(getEffectivePagu(keg) - (keg.realisasiAnggaran || 0))}
                                        </strong>
                                      </span>
                                      <span>Keuangan: <strong className="text-slate-800 font-mono tabular-nums">{keg.persentaseKeuangan}%</strong></span>
                                      <span>Fisik: <strong className="text-emerald-700 font-mono tabular-nums">{keg.persentaseFisik}%</strong></span>
                                      {(sumJumlahPaketMonthly > 0 || sumRealisasiPaketMonthly > 0) && (
                                        <span>
                                          Total Paket:{' '}
                                          <strong className="text-emerald-700 font-mono">
                                            {formatAngka(sumRealisasiPaketMonthly)} / {formatAngka(sumJumlahPaketMonthly)} pkt
                                          </strong>
                                        </span>
                                      )}
                                      {hasJenisBelanjaMonthly && (
                                        <span className="text-slate-600">
                                          Jenis Belanja:{' '}
                                          <strong className="text-slate-800 font-mono">
                                            Peg {formatRupiah(0 > 0 ? 0 : 0)}
                                          </strong>
                                          {' · '}
                                          <strong className="text-slate-800 font-mono">
                                            Ops {formatRupiah(sumOperasiMonthly > 0 ? sumOperasiMonthly : sumTargetOperasiMonthly)}
                                          </strong>
                                          {' · '}
                                          <strong className="text-slate-800 font-mono">
                                            Mod {formatRupiah(sumModalMonthly > 0 ? sumModalMonthly : sumTargetModalMonthly)}
                                          </strong>
                                        </span>
                                      )}
                                    </div>
                                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {hasMonthly && (
                      <button
                        type="button"
                        onClick={() => toggleCardMonthly(keg.id)}
                        className="px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors flex items-center gap-1.5"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Rincian Bulanan</span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    )}

                    {isAdmin ? (
                      <>
                        <button
                          onClick={() => handleOpenEdit(keg)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit Data</span>
                        </button>
                        <button
                          onClick={() => handleDelete(keg.id)}
                          title="Hapus Kegiatan"
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={onOpenLogin}
                        className="px-3 py-1.5 text-xs font-medium text-slate-500 bg-slate-50 hover:bg-amber-50 hover:text-amber-800 border border-slate-200 hover:border-amber-200 rounded-lg transition-colors flex items-center gap-1.5"
                        title="Masuk sebagai admin untuk mengedit data kegiatan"
                      >
                        <Lock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Hanya Lihat (Login untuk Ubah)</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Expandable Monthly Breakdown Table on Card */}
                {hasMonthly && isExpanded && (
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                      <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                        Rincian Target, Paket, Jenis Belanja, Realisasi Keuangan & Capaian Fisik per Bulan
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                        Target: {formatRupiah(sumTargetMonthly)} · Paket: {formatAngka(sumRealisasiPaketMonthly)}/{formatAngka(sumJumlahPaketMonthly)} · Realisasi: {formatRupiah(sumRealMonthly)} · Saldo: {formatRupiah(sumTargetMonthly - sumRealMonthly)}
                      </span>
                    </div>
                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                          <tr>
                            <th className="px-3 py-2 font-semibold">Bulan</th>
                            <th className="px-3 py-2 font-semibold bg-emerald-50/70 text-emerald-900 border-x border-emerald-100">
                              Rincian Jenis Belanja
                            </th>
                            <th className="px-3 py-2 font-semibold text-right">Target Keuangan</th>
                            <th className="px-3 py-2 font-semibold text-right">Jml Paket</th>
                            <th className="px-3 py-2 font-semibold text-right">Real Paket</th>
                            <th className="px-3 py-2 font-semibold text-right">Kum. Paket</th>
                            <th className="px-3 py-2 font-semibold text-right">Realisasi Keuangan</th>
                            <th className="px-3 py-2 font-semibold text-right">Saldo Anggaran</th>
                            <th className="px-3 py-2 font-semibold text-right">% Keuangan</th>
                            <th className="px-3 py-2 font-semibold text-right">Capaian Fisik</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {monthlyRows.map((row, rowIdx) => {
                            const targetOps = Number(row.targetBelanjaOperasi) || 0;
                            const targetMod = Number(row.targetBelanjaModal) || 0;
                            const realOps = Number(row.belanjaOperasi) || 0;
                            const realMod = Number(row.belanjaModal) || 0;
                            const jmlOps = Number(row.jumlahPaketOperasi) || 0;
                            const jmlMod = Number(row.jumlahPaketModal) || 0;
                            const rPktOps = Number(row.realisasiPaketOperasi) || 0;
                            const rPktMod = Number(row.realisasiPaketModal) || 0;
                            const fisikOps = Number(row.capaianFisikOperasi) || 0;
                            const fisikMod = Number(row.capaianFisikModal) || 0;
                            const pctOps = targetOps > 0 ? Number(((realOps / targetOps) * 100).toFixed(2)) : 0;
                            const pctMod = targetMod > 0 ? Number(((realMod / targetMod) * 100).toFixed(2)) : 0;
                            const pct =
                              row.targetKeuangan > 0
                                ? Number(((row.realisasiKeuangan / row.targetKeuangan) * 100).toFixed(2))
                                : 0;
                            const slice = monthlyRows.slice(0, rowIdx + 1);
                            const kumTargetPaketOps = slice.reduce((s, r) => s + (Number(r.jumlahPaketOperasi) || 0), 0);
                            const kumRealPaketOps = slice.reduce((s, r) => s + (Number(r.realisasiPaketOperasi) || 0), 0);
                            const kumTargetPaketMod = slice.reduce((s, r) => s + (Number(r.jumlahPaketModal) || 0), 0);
                            const kumRealPaketMod = slice.reduce((s, r) => s + (Number(r.realisasiPaketModal) || 0), 0);
                            const kumTargetPaket = slice.reduce((s, r) => s + (Number(r.jumlahPaket) || 0), 0);
                            const kumRealPaket = slice.reduce((s, r) => s + (Number(r.realisasiPaket) || 0), 0);
                            return (
                              <React.Fragment key={row.bulan}>
                                <tr className="hover:bg-slate-50/70">
                                  <td rowSpan={3} className="px-3 py-2 font-medium text-slate-800 whitespace-nowrap align-middle border-b border-slate-200">
                                    {row.bulan}
                                  </td>
                                  <td className="px-3 py-1 bg-emerald-50/20 border-x border-emerald-100 whitespace-nowrap">
                                    <span className="text-[11px] text-slate-700">Belanja Operasi</span>
                                  </td>
                                  <td className="px-3 py-1 text-right font-mono text-[11px] text-slate-700 whitespace-nowrap">
                                    {formatRupiah(targetOps)}
                                  </td>
                                  <td className="px-3 py-1 text-right font-mono text-[11px] text-slate-700">
                                    {formatAngka(jmlOps)}
                                  </td>
                                  <td className="px-3 py-1 text-right font-mono text-[11px] text-emerald-700">
                                    {formatAngka(rPktOps)}
                                  </td>
                                  <td className="px-3 py-1 text-right font-mono text-[11px] text-slate-600 whitespace-nowrap">
                                    {formatAngka(kumRealPaketOps)} / {formatAngka(kumTargetPaketOps)}
                                  </td>
                                  <td className="px-3 py-1 text-right font-mono text-[11px] text-slate-700 whitespace-nowrap tabular-nums">
                                    {formatRupiah(realOps)}
                                  </td>
                                  <td className={`px-3 py-1 text-right font-mono text-[11px] whitespace-nowrap tabular-nums ${targetOps - realOps < 0 ? 'text-rose-700' : 'text-sky-700'}`}>
                                    {formatRupiah(targetOps - realOps)}
                                  </td>
                                  <td className="px-3 py-1 text-right font-mono text-[11px] text-slate-500">
                                    {targetOps > 0 ? `${formatAngka(pctOps)}%` : '-'}
                                  </td>
                                  <td className="px-3 py-1 text-right font-mono text-[11px] text-slate-700">
                                    {formatAngka(fisikOps)}%
                                  </td>
                                </tr>
                                <tr className="hover:bg-slate-50/70">
                                  <td className="px-3 py-1 bg-emerald-50/20 border-x border-emerald-100 whitespace-nowrap">
                                    <span className="text-[11px] text-slate-700">Belanja Modal</span>
                                  </td>
                                  <td className="px-3 py-1 text-right font-mono text-[11px] text-slate-700 whitespace-nowrap">
                                    {formatRupiah(targetMod)}
                                  </td>
                                  <td className="px-3 py-1 text-right font-mono text-[11px] text-slate-700">
                                    {formatAngka(jmlMod)}
                                  </td>
                                  <td className="px-3 py-1 text-right font-mono text-[11px] text-emerald-700">
                                    {formatAngka(rPktMod)}
                                  </td>
                                  <td className="px-3 py-1 text-right font-mono text-[11px] text-slate-600 whitespace-nowrap">
                                    {formatAngka(kumRealPaketMod)} / {formatAngka(kumTargetPaketMod)}
                                  </td>
                                  <td className="px-3 py-1 text-right font-mono text-[11px] text-slate-700 whitespace-nowrap tabular-nums">
                                    {formatRupiah(realMod)}
                                  </td>
                                  <td className={`px-3 py-1 text-right font-mono text-[11px] whitespace-nowrap tabular-nums ${targetMod - realMod < 0 ? 'text-rose-700' : 'text-sky-700'}`}>
                                    {formatRupiah(targetMod - realMod)}
                                  </td>
                                  <td className="px-3 py-1 text-right font-mono text-[11px] text-slate-500">
                                    {targetMod > 0 ? `${formatAngka(pctMod)}%` : '-'}
                                  </td>
                                  <td className="px-3 py-1 text-right font-mono text-[11px] text-slate-700">
                                    {formatAngka(fisikMod)}%
                                  </td>
                                </tr>
                                <tr className="bg-slate-100/80 border-b border-slate-200 font-bold">
                                  <td className="px-3 py-1.5 bg-emerald-50/70 border-x border-emerald-100 whitespace-nowrap">
                                    <span className="text-[11px] font-bold text-emerald-950">Total {row.bulan}</span>
                                  </td>
                                  <td className="px-3 py-1.5 text-right font-mono text-slate-800 whitespace-nowrap tabular-nums">
                                    {formatRupiah(row.targetKeuangan)}
                                  </td>
                                  <td className="px-3 py-1.5 text-right font-mono text-slate-800">
                                    {formatAngka(Number(row.jumlahPaket) || 0)}
                                  </td>
                                  <td className="px-3 py-1.5 text-right font-mono text-emerald-700">
                                    {formatAngka(Number(row.realisasiPaket) || 0)}
                                  </td>
                                  <td className="px-3 py-1.5 text-right font-mono text-slate-700 whitespace-nowrap">
                                    {formatAngka(kumRealPaket)} / {formatAngka(kumTargetPaket)}
                                  </td>
                                  <td className="px-3 py-1.5 text-right font-mono text-emerald-700 whitespace-nowrap tabular-nums">
                                    {formatRupiah(row.realisasiKeuangan)}
                                  </td>
                                  <td className={`px-3 py-1.5 text-right font-mono whitespace-nowrap tabular-nums ${(row.targetKeuangan || 0) - (row.realisasiKeuangan || 0) < 0 ? 'text-rose-700' : 'text-sky-700'}`}>
                                    {formatRupiah((row.targetKeuangan || 0) - (row.realisasiKeuangan || 0))}
                                  </td>
                                  <td className="px-3 py-1.5 text-right font-mono text-slate-700">
                                    {formatAngka(pct)}%
                                  </td>
                                  <td className="px-3 py-1.5 text-right font-mono text-slate-900">
                                    {formatAngka(row.capaianFisik)}%
                                  </td>
                                </tr>
                              </React.Fragment>
                            );
                          })}
                        </tbody>
                        <tfoot className="bg-emerald-50/60 border-t border-slate-200 font-semibold text-slate-800">
                          <tr>
                            <td className="px-3 py-2 whitespace-nowrap align-middle">Total / Akhir</td>
                            <td className="px-3 py-1.5 bg-emerald-50 border-x border-emerald-200 whitespace-nowrap align-middle">
                              <div className="space-y-0.5 text-[11px]">
                                <div className="text-emerald-900">Belanja Pegawai</div>
                                <div className="text-emerald-900">Belanja Operasi</div>
                                <div className="text-emerald-900">Belanja Modal</div>
                                <div className="font-bold text-emerald-950 border-t border-slate-200 pt-0.5">Total</div>
                              </div>
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono whitespace-nowrap align-middle">
                              <div className="space-y-0.5 text-[11px] font-normal text-slate-600">
                                <div>{formatRupiah(0)}</div>
                                <div>{formatRupiah(sumTargetOperasiMonthly)}</div>
                                <div>{formatRupiah(sumTargetModalMonthly)}</div>
                                <div className="font-bold text-slate-900 border-t border-slate-200 pt-0.5">{formatRupiah(sumTargetMonthly)}</div>
                              </div>
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono align-middle">
                              <div className="space-y-0.5 text-[11px] font-normal text-slate-600">
                                <div>{formatAngka(0)}</div>
                                <div>{formatAngka(sumJumlahPaketOpsMonthly)}</div>
                                <div>{formatAngka(sumJumlahPaketModMonthly)}</div>
                                <div className="font-bold text-slate-900 border-t border-slate-200 pt-0.5">{formatAngka(sumJumlahPaketMonthly)}</div>
                              </div>
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono align-middle">
                              <div className="space-y-0.5 text-[11px] font-normal text-emerald-700">
                                <div>{formatAngka(0)}</div>
                                <div>{formatAngka(sumRealisasiPaketOpsMonthly)}</div>
                                <div>{formatAngka(sumRealisasiPaketModMonthly)}</div>
                                <div className="font-bold text-emerald-800 border-t border-slate-200 pt-0.5">{formatAngka(sumRealisasiPaketMonthly)}</div>
                              </div>
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono whitespace-nowrap align-middle">
                              <div className="space-y-0.5 text-[11px] font-normal text-slate-600">
                                <div>{formatAngka(0)} / {formatAngka(0)}</div>
                                <div>{formatAngka(sumRealisasiPaketOpsMonthly)} / {formatAngka(sumJumlahPaketOpsMonthly)}</div>
                                <div>{formatAngka(sumRealisasiPaketModMonthly)} / {formatAngka(sumJumlahPaketModMonthly)}</div>
                                <div className="font-bold text-emerald-800 border-t border-slate-200 pt-0.5">
                                  {formatAngka(sumRealisasiPaketMonthly)} / {formatAngka(sumJumlahPaketMonthly)}
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono whitespace-nowrap align-middle tabular-nums">
                              <div className="space-y-0.5 text-[11px] font-normal text-slate-600">
                                <div>{formatRupiah(0)}</div>
                                <div>{formatRupiah(sumOperasiMonthly)}</div>
                                <div>{formatRupiah(sumModalMonthly)}</div>
                                <div className="font-bold text-emerald-700 border-t border-slate-200 pt-0.5">{formatRupiah(sumRealMonthly)}</div>
                              </div>
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono whitespace-nowrap align-middle tabular-nums">
                              <div className="space-y-0.5 text-[11px] font-normal text-slate-600">
                                <div>{formatRupiah(0)}</div>
                                <div className={sumTargetOperasiMonthly - sumOperasiMonthly < 0 ? 'text-rose-700' : 'text-sky-700'}>
                                  {formatRupiah(sumTargetOperasiMonthly - sumOperasiMonthly)}
                                </div>
                                <div className={sumTargetModalMonthly - sumModalMonthly < 0 ? 'text-rose-700' : 'text-sky-700'}>
                                  {formatRupiah(sumTargetModalMonthly - sumModalMonthly)}
                                </div>
                                <div
                                  className={`font-bold border-t border-slate-200 pt-0.5 ${
                                    sumTargetMonthly - sumRealMonthly < 0 ? 'text-rose-700' : 'text-sky-700'
                                  }`}
                                >
                                  {formatRupiah(sumTargetMonthly - sumRealMonthly)}
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono align-middle">
                              <div className="space-y-0.5 text-[11px] font-normal text-slate-500">
                                <div>{0 > 0 ? `${formatAngka(Number(((0 / 0) * 100).toFixed(2)))}%` : '-'}</div>
                                <div>{sumTargetOperasiMonthly > 0 ? `${formatAngka(Number(((sumOperasiMonthly / sumTargetOperasiMonthly) * 100).toFixed(2)))}%` : '-'}</div>
                                <div>{sumTargetModalMonthly > 0 ? `${formatAngka(Number(((sumModalMonthly / sumTargetModalMonthly) * 100).toFixed(2)))}%` : '-'}</div>
                                <div className="font-bold text-slate-900 border-t border-slate-200 pt-0.5">
                                  {sumTargetMonthly > 0
                                    ? `${formatAngka(Number(((sumRealMonthly / sumTargetMonthly) * 100).toFixed(2)))}%`
                                    : `${keg.persentaseKeuangan}%`}
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono align-middle">
                              <div className="space-y-0.5 text-[11px] font-normal text-slate-600">
                                <div>{formatAngka(0)}%</div>
                                <div>{formatAngka(endFisikOpsMonthly)}%</div>
                                <div>{formatAngka(endFisikModMonthly)}%</div>
                                <div className="font-bold text-emerald-700 border-t border-slate-200 pt-0.5">{formatAngka(keg.persentaseFisik)}%</div>
                              </div>
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
        </>
      )}

      {/* TAB 1: 1. Program dan Input (Masukan) */}
      {activeSubTab === 'program' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-600" />
                  1. Master Program dan Input (Masukan)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Daftar Program beserta Input/Masukan sumber daya. Data ini otomatis muncul pada Combobox Program di Form Tambah/Edit Data Program &amp; Kegiatan.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSyncCatalogFromDpa}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5 self-start"
                title="Sinkronkan daftar master dari Data Program & Anggaran yang sudah ada"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Tarik dari Data DPA</span>
              </button>
            </div>

            {isAdmin ? (
              <form onSubmit={handleSaveProgMaster} className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="md:col-span-5">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Program *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Program Pengendalian Pencemaran dan Kerusakan Lingkungan Hidup"
                    value={progMasterName}
                    onChange={(e) => setProgMasterName(e.target.value)}
                    className={`w-full px-3 py-2 text-sm bg-white border rounded-lg focus:outline-none ${
                      isDuplicateProgMaster
                        ? 'border-rose-500 ring-1 ring-rose-500 text-rose-900'
                        : 'border-slate-300 focus:border-emerald-500'
                    }`}
                  />
                  {isDuplicateProgMaster && (
                    <p className="mt-1.5 text-xs font-semibold text-rose-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Data tersebut sudah ada, tidak boleh double.</span>
                    </p>
                  )}
                </div>
                <div className="md:col-span-5">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Input <span className="text-slate-400 font-normal">(Masukan / Sumber Daya Program)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Dana DPA APBD, SDM Tim Uji Lab, Peralatan Sampling"
                    value={progMasterInput}
                    onChange={(e) => setProgMasterInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="md:col-span-2 flex items-start sm:items-end gap-1.5 pt-1 md:pt-0">
                  <button
                    type="submit"
                    disabled={isDuplicateProgMaster}
                    className={`flex-1 px-3 py-2 text-xs font-semibold text-white rounded-lg transition-colors ${
                      isDuplicateProgMaster
                        ? 'bg-slate-400 cursor-not-allowed'
                        : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    {editingProgMasterId ? 'Update' : '+ Tambah'}
                  </button>
                  {editingProgMasterId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProgMasterId(null);
                        setProgMasterName('');
                        setProgMasterInput('');
                      }}
                      className="px-2.5 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5 flex items-center justify-between">
                <span>Masuk sebagai Admin untuk menambah atau mengubah Master Program dan Input.</span>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="px-3 py-1 bg-amber-600 text-white font-semibold rounded-md hover:bg-amber-700"
                >
                  Login Admin
                </button>
              </div>
            )}

            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold w-12 text-center">No</th>
                    <th className="px-3 py-2.5 font-semibold">Nama Program</th>
                    <th className="px-3 py-2.5 font-semibold">Input (Masukan / Sumber Daya)</th>
                    <th className="px-3 py-2.5 font-semibold text-center w-28">Kegiatan</th>
                    {isAdmin && <th className="px-3 py-2.5 font-semibold text-center w-24">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {masterCatalog.programs.length === 0 ? (
                    <tr>
                      <td colSpan={isAdmin ? 5 : 4} className="px-4 py-8 text-center text-slate-400">
                        Belum ada data Master Program dan Input.
                      </td>
                    </tr>
                  ) : (
                    masterCatalog.programs.map((prog, idx) => {
                      const relatedKegCount = masterCatalog.kegiatan.filter(
                        (k) => k.namaProgram.trim().toLowerCase() === prog.namaProgram.trim().toLowerCase()
                      ).length;
                      return (
                        <tr key={prog.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-2.5 text-center font-mono text-slate-500">{idx + 1}</td>
                          <td className="px-3 py-2.5 font-semibold text-slate-900">{prog.namaProgram}</td>
                          <td className="px-3 py-2.5 text-slate-700">
                            {prog.inputProgram || <span className="text-slate-400 italic">Belum diisi</span>}
                          </td>
                          <td className="px-3 py-2.5 text-center font-mono text-slate-600">
                            {relatedKegCount} kegiatan
                          </td>
                          {isAdmin && (
                            <td className="px-3 py-2.5">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleEditProgMaster(prog)}
                                  title="Edit Program"
                                  className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProgMaster(prog.id)}
                                  title="Hapus Program"
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 2. Kegiatan dan Output (Keluaran Kegiatan) */}
      {activeSubTab === 'kegiatan' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <ListChecks className="w-4 h-4 text-sky-600" />
                  2. Master Kegiatan dan Output (Keluaran Kegiatan)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Daftar Kegiatan beserta Output/Keluaran di bawah setiap Program. Data ini otomatis mengisi Combobox Kegiatan pada Form Tambah/Edit Program &amp; Kegiatan.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSyncCatalogFromDpa}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5 self-start"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Tarik dari Data DPA</span>
              </button>
            </div>

            {isAdmin ? (
              <form onSubmit={handleSaveKegMaster} className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="md:col-span-4">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Program Induk *
                  </label>
                  <select
                    required
                    value={kegMasterProgram}
                    onChange={(e) => setKegMasterProgram(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="">-- Pilih Program (Tab 1) --</option>
                    {masterCatalog.programs.map((p) => (
                      <option key={p.id} value={p.namaProgram}>
                        {p.namaProgram}
                      </option>
                    ))}
                    {kegMasterProgram &&
                      !masterCatalog.programs.some(
                        (p) => p.namaProgram.trim().toLowerCase() === kegMasterProgram.trim().toLowerCase()
                      ) && <option value={kegMasterProgram}>{kegMasterProgram}</option>}
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Kegiatan *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Pemantauan Kualitas Air..."
                    value={kegMasterName}
                    onChange={(e) => setKegMasterName(e.target.value)}
                    className={`w-full px-3 py-2 text-sm bg-white border rounded-lg focus:outline-none ${
                      isDuplicateKegMaster
                        ? 'border-rose-500 ring-1 ring-rose-500 text-rose-900'
                        : 'border-slate-300 focus:border-emerald-500'
                    }`}
                  />
                  {isDuplicateKegMaster && (
                    <p className="mt-1.5 text-xs font-semibold text-rose-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Data tersebut sudah ada, tidak boleh double.</span>
                    </p>
                  )}
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Output <span className="text-slate-400 font-normal">(Keluaran Kegiatan)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: 12 Lokasi Titik Pantau & 4 Laporan"
                    value={kegMasterOutput}
                    onChange={(e) => setKegMasterOutput(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="md:col-span-2 flex items-start sm:items-end gap-1.5 pt-1 md:pt-0">
                  <button
                    type="submit"
                    disabled={isDuplicateKegMaster}
                    className={`flex-1 px-3 py-2 text-xs font-semibold text-white rounded-lg transition-colors ${
                      isDuplicateKegMaster
                        ? 'bg-slate-400 cursor-not-allowed'
                        : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    {editingKegMasterId ? 'Update' : '+ Tambah'}
                  </button>
                  {editingKegMasterId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingKegMasterId(null);
                        setKegMasterProgram('');
                        setKegMasterName('');
                        setKegMasterOutput('');
                      }}
                      className="px-2.5 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5 flex items-center justify-between">
                <span>Masuk sebagai Admin untuk menambah atau mengubah Master Kegiatan dan Output.</span>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="px-3 py-1 bg-amber-600 text-white font-semibold rounded-md hover:bg-amber-700"
                >
                  Login Admin
                </button>
              </div>
            )}

            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold w-12 text-center">No</th>
                    <th className="px-3 py-2.5 font-semibold">Program Induk</th>
                    <th className="px-3 py-2.5 font-semibold">Nama Kegiatan</th>
                    <th className="px-3 py-2.5 font-semibold">Output (Keluaran Kegiatan)</th>
                    <th className="px-3 py-2.5 font-semibold text-center w-28">Sub Kegiatan</th>
                    {isAdmin && <th className="px-3 py-2.5 font-semibold text-center w-24">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {masterCatalog.kegiatan.length === 0 ? (
                    <tr>
                      <td colSpan={isAdmin ? 6 : 5} className="px-4 py-8 text-center text-slate-400">
                        Belum ada data Master Kegiatan dan Output.
                      </td>
                    </tr>
                  ) : (
                    masterCatalog.kegiatan.map((keg, idx) => {
                      const relatedSubCount = masterCatalog.subKegiatan.filter(
                        (s) =>
                          s.namaProgram.trim().toLowerCase() === keg.namaProgram.trim().toLowerCase() &&
                          s.namaKegiatan.trim().toLowerCase() === keg.namaKegiatan.trim().toLowerCase()
                      ).length;
                      return (
                        <tr key={keg.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-2.5 text-center font-mono text-slate-500">{idx + 1}</td>
                          <td className="px-3 py-2.5 text-slate-600">{keg.namaProgram}</td>
                          <td className="px-3 py-2.5 font-semibold text-slate-900">{keg.namaKegiatan}</td>
                          <td className="px-3 py-2.5 text-slate-700">
                            {keg.outputKegiatan || <span className="text-slate-400 italic">Belum diisi</span>}
                          </td>
                          <td className="px-3 py-2.5 text-center font-mono text-slate-600">
                            {relatedSubCount} sub
                          </td>
                          {isAdmin && (
                            <td className="px-3 py-2.5">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleEditKegMaster(keg)}
                                  title="Edit Kegiatan"
                                  className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteKegMaster(keg.id)}
                                  title="Hapus Kegiatan"
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: 3. Sub Kegiatan dan Outcome (Hasil / Dampak Sub Kegiatan) */}
      {activeSubTab === 'sub-kegiatan' && (() => {
        const subFormKegiatanOptions = subMasterProgram
          ? masterCatalog.kegiatan.filter(
              (k) => k.namaProgram.trim().toLowerCase() === subMasterProgram.trim().toLowerCase()
            )
          : masterCatalog.kegiatan;

        return (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Target className="w-4 h-4 text-emerald-600" />
                    3. Master Sub Kegiatan dan Outcome (Hasil / Dampak Sub Kegiatan)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Daftar Sub Kegiatan beserta Outcome (Hasil / Dampak) yang otomatis mengisi Combobox Sub Kegiatan pada Form Tambah/Edit Program &amp; Kegiatan.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSyncCatalogFromDpa}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5 self-start"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Tarik dari Data DPA</span>
                </button>
              </div>

              {isAdmin ? (
                <form onSubmit={handleSaveSubMaster} className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="md:col-span-3">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Program Induk *
                    </label>
                    <select
                      required
                      value={subMasterProgram}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSubMasterProgram(val);
                        if (
                          subMasterKegiatan &&
                          !masterCatalog.kegiatan.some(
                            (k) =>
                              k.namaProgram.trim().toLowerCase() === val.trim().toLowerCase() &&
                              k.namaKegiatan.trim().toLowerCase() === subMasterKegiatan.trim().toLowerCase()
                          )
                        ) {
                          setSubMasterKegiatan('');
                        }
                      }}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="">-- Pilih Program (Tab 1) --</option>
                      {masterCatalog.programs.map((p) => (
                        <option key={p.id} value={p.namaProgram}>
                          {p.namaProgram}
                        </option>
                      ))}
                      {subMasterProgram &&
                        !masterCatalog.programs.some(
                          (p) => p.namaProgram.trim().toLowerCase() === subMasterProgram.trim().toLowerCase()
                        ) && <option value={subMasterProgram}>{subMasterProgram}</option>}
                    </select>
                  </div>

                  <div className="md:col-span-3">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Kegiatan Induk *
                    </label>
                    <select
                      required
                      value={subMasterKegiatan}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSubMasterKegiatan(val);
                        if (!subMasterProgram) {
                          const found = masterCatalog.kegiatan.find(
                            (k) => k.namaKegiatan.trim().toLowerCase() === val.trim().toLowerCase()
                          );
                          if (found) setSubMasterProgram(found.namaProgram);
                        }
                      }}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="">-- Pilih Kegiatan (Tab 2) --</option>
                      {subFormKegiatanOptions.map((k) => (
                        <option key={k.id} value={k.namaKegiatan}>
                          {k.namaKegiatan}
                        </option>
                      ))}
                      {subMasterKegiatan &&
                        !subFormKegiatanOptions.some(
                          (k) => k.namaKegiatan.trim().toLowerCase() === subMasterKegiatan.trim().toLowerCase()
                        ) && <option value={subMasterKegiatan}>{subMasterKegiatan}</option>}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama Sub Kegiatan *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Pengambilan Sampel..."
                      value={subMasterName}
                      onChange={(e) => setSubMasterName(e.target.value)}
                      className={`w-full px-3 py-2 text-sm bg-white border rounded-lg focus:outline-none ${
                        isDuplicateSubMaster
                          ? 'border-rose-500 ring-1 ring-rose-500 text-rose-900'
                          : 'border-slate-300 focus:border-emerald-500'
                      }`}
                    />
                    {isDuplicateSubMaster && (
                      <p className="mt-1.5 text-xs font-semibold text-rose-600 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>Data tersebut sudah ada, tidak boleh double.</span>
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Outcome <span className="text-slate-400 font-normal">(Hasil/Dampak)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Meningkatnya Indeks Kualitas Air"
                      value={subMasterOutcome}
                      onChange={(e) => setSubMasterOutcome(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="md:col-span-2 flex items-start sm:items-end gap-1.5 pt-1 md:pt-0">
                    <button
                      type="submit"
                      disabled={isDuplicateSubMaster}
                      className={`flex-1 px-3 py-2 text-xs font-semibold text-white rounded-lg transition-colors ${
                        isDuplicateSubMaster
                          ? 'bg-slate-400 cursor-not-allowed'
                          : 'bg-emerald-600 hover:bg-emerald-700'
                      }`}
                    >
                      {editingSubMasterId ? 'Update' : '+ Tambah'}
                    </button>
                    {editingSubMasterId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSubMasterId(null);
                          setSubMasterProgram('');
                          setSubMasterKegiatan('');
                          setSubMasterName('');
                          setSubMasterOutcome('');
                        }}
                        className="px-2.5 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg"
                      >
                        Batal
                      </button>
                    )}
                  </div>
                </form>
              ) : (
                <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5 flex items-center justify-between">
                  <span>Masuk sebagai Admin untuk menambah atau mengubah Master Sub Kegiatan dan Outcome.</span>
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="px-3 py-1 bg-amber-600 text-white font-semibold rounded-md hover:bg-amber-700"
                  >
                    Login Admin
                  </button>
                </div>
              )}

              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold w-12 text-center">No</th>
                      <th className="px-3 py-2.5 font-semibold">Nama Sub Kegiatan</th>
                      <th className="px-3 py-2.5 font-semibold">Outcome (Hasil / Dampak Sub Kegiatan)</th>
                      {isAdmin && <th className="px-3 py-2.5 font-semibold text-center w-24">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {masterCatalog.subKegiatan.length === 0 ? (
                      <tr>
                        <td colSpan={isAdmin ? 4 : 3} className="px-4 py-8 text-center text-slate-400">
                          Belum ada data Master Sub Kegiatan dan Outcome.
                        </td>
                      </tr>
                    ) : (
                      (() => {
                        const groupedSubs = groupAndSortByProgramKegiatan(masterCatalog.subKegiatan);
                        let subCounter = 0;
                        return groupedSubs.map((progGroup) => (
                          <React.Fragment key={progGroup.key}>
                            <tr className="bg-emerald-50/70 border-t border-slate-200">
                              <td
                                colSpan={isAdmin ? 4 : 3}
                                className="px-3 py-2 font-extrabold text-slate-950"
                              >
                                Program: {progGroup.namaProgram}
                              </td>
                            </tr>
                            {progGroup.kegiatanList.map((kegGroup) => (
                              <React.Fragment key={kegGroup.key}>
                                <tr className="bg-sky-50/50 border-t border-slate-200">
                                  <td
                                    colSpan={isAdmin ? 4 : 3}
                                    className="px-3 py-1.5 pl-6 font-bold text-slate-800"
                                  >
                                    ↳ Kegiatan: {kegGroup.namaKegiatan}
                                  </td>
                                </tr>
                                {kegGroup.items.map((sub) => {
                                  subCounter += 1;
                                  return (
                                    <tr key={sub.id} className="hover:bg-slate-50/70">
                                      <td className="px-3 py-2.5 text-center font-mono text-slate-500">
                                        {subCounter}
                                      </td>
                                      <td className="px-3 py-2.5 pl-8 font-semibold text-slate-900">
                                        {sub.subKegiatan}
                                      </td>
                                      <td className="px-3 py-2.5 text-slate-700">
                                        {sub.outcomeSubKegiatan || (
                                          <span className="text-slate-400 italic">Belum diisi</span>
                                        )}
                                      </td>
                                      {isAdmin && (
                                        <td className="px-3 py-2.5">
                                          <div className="flex items-center justify-center gap-1">
                                            <button
                                              type="button"
                                              onClick={() => handleEditSubMaster(sub)}
                                              title="Edit Sub Kegiatan"
                                              className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded"
                                            >
                                              <Edit2 className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteSubMaster(sub.id)}
                                              title="Hapus Sub Kegiatan"
                                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        </td>
                                      )}
                                    </tr>
                                  );
                                })}
                              </React.Fragment>
                            ))}
                          </React.Fragment>
                        ));
                      })()
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal Add / Edit */}
      {showModal && (() => {
        const totalTargetOperasiBulanan = realisasiBulanan.reduce((acc, r) => acc + (Number(r.targetBelanjaOperasi) || 0), 0);
        const totalTargetModalBulanan = realisasiBulanan.reduce((acc, r) => acc + (Number(r.targetBelanjaModal) || 0), 0);
        const totalTargetBulanan = realisasiBulanan.reduce((acc, r) => {
          const sumJenis =
            (Number(r.targetBelanjaOperasi) || 0) +
            (Number(r.targetBelanjaModal) || 0);
          return acc + (sumJenis > 0 ? sumJenis : Number(r.targetKeuangan) || 0);
        }, 0);
        const totalJumlahPaketBulanan = realisasiBulanan.reduce((acc, r) => acc + (Number(r.jumlahPaket) || 0), 0);
        const totalJumlahPaketModBulanan = realisasiBulanan.reduce((acc, r) => acc + (Number(r.jumlahPaketModal) || 0), 0);
        const totalRealisasiPaketBulanan = realisasiBulanan.reduce((acc, r) => acc + (Number(r.realisasiPaket) || 0), 0);
        const totalRealisasiPaketModBulanan = realisasiBulanan.reduce((acc, r) => acc + (Number(r.realisasiPaketModal) || 0), 0);
        const totalOperasiBulanan = realisasiBulanan.reduce((acc, r) => acc + (Number(r.belanjaOperasi) || 0), 0);
        const totalModalBulanan = realisasiBulanan.reduce((acc, r) => acc + (Number(r.belanjaModal) || 0), 0);
        const totalRealisasiBulanan = realisasiBulanan.reduce((acc, r) => {
          const sumJenis =
            (Number(r.belanjaOperasi) || 0) +
            (Number(r.belanjaModal) || 0);
          return acc + (sumJenis > 0 ? sumJenis : Number(r.realisasiKeuangan) || 0);
        }, 0);
        const endFisikModBulanan = computeFisikFromMonthly(
          realisasiBulanan.map((r) => ({ ...r, capaianFisik: Number(r.capaianFisikModal) || 0 })),
          fisikCalcMode
        );
        const hasTargetBulananInput = totalTargetBulanan > 0;
        const hasRealBulananInput = totalRealisasiBulanan > 0;
        const hasPaketBulananInput = realisasiBulanan.some(
          (r) => (Number(r.jumlahPaket) || 0) > 0 || (Number(r.realisasiPaket) || 0) > 0
        );
        const hasFisikBulananInput = realisasiBulanan.some((r) => (Number(r.capaianFisik) || 0) > 0);
        const pctPaketKumulatif =
          totalJumlahPaketBulanan > 0
            ? Number(((totalRealisasiPaketBulanan / totalJumlahPaketBulanan) * 100).toFixed(1))
            : 0;
        const pctTotalKeuanganBulanan =
          totalTargetBulanan > 0
            ? Number(((totalRealisasiBulanan / totalTargetBulanan) * 100).toFixed(2))
            : Number(paguAnggaran) > 0
            ? Number((((Number(realisasiAnggaran) || 0) / Number(paguAnggaran)) * 100).toFixed(2))
            : 0;
        const effectiveModalPagu = hasTargetBulananInput ? totalTargetBulanan : Number(paguAnggaran) || 0;
        const effectiveModalRealisasi = hasRealBulananInput ? totalRealisasiBulanan : Number(realisasiAnggaran) || 0;
        const saldoAnggaranModal = effectiveModalPagu - effectiveModalRealisasi;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-3 sm:p-4">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-7xl max-h-[94vh] flex flex-col animate-in fade-in">
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {editingId ? 'Edit Data Program & Kegiatan' : 'Tambah Program & Kegiatan Baru'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Input target keuangan, paket, rincian jenis belanja (Pegawai, Operasi, Modal), realisasi keuangan, dan capaian fisik per bulan otomatis terakumulasi.
                  </p>
                </div>
                <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
                {(() => {
                  const norm = (v?: string) => (v || '').trim().toLowerCase();
                  const hasSelectedProgram = norm(namaProgram) !== '';
                  const matchingKegiatanList = hasSelectedProgram
                    ? masterCatalog.kegiatan.filter((k) => norm(k.namaProgram) === norm(namaProgram))
                    : masterCatalog.kegiatan;
                  const otherKegiatanList = hasSelectedProgram
                    ? masterCatalog.kegiatan.filter((k) => norm(k.namaProgram) !== norm(namaProgram))
                    : [];

                  const hasSelectedKegiatan = norm(namaKegiatan) !== '';
                  const matchingSubList = hasSelectedKegiatan
                    ? masterCatalog.subKegiatan.filter(
                        (s) =>
                          norm(s.namaKegiatan) === norm(namaKegiatan) &&
                          (!hasSelectedProgram || norm(s.namaProgram) === norm(namaProgram))
                      )
                    : hasSelectedProgram
                    ? masterCatalog.subKegiatan.filter((s) => norm(s.namaProgram) === norm(namaProgram))
                    : masterCatalog.subKegiatan;
                  const otherSubList = masterCatalog.subKegiatan.filter(
                    (s) => !matchingSubList.some((m) => m.id === s.id)
                  );

                  const isLegacyProgram =
                    Boolean(namaProgram.trim()) &&
                    !masterCatalog.programs.some((p) => norm(p.namaProgram) === norm(namaProgram));
                  const isLegacyKegiatan =
                    Boolean(namaKegiatan.trim()) &&
                    !masterCatalog.kegiatan.some((k) => norm(k.namaKegiatan) === norm(namaKegiatan));
                  const isLegacySub =
                    Boolean(subKegiatan.trim()) &&
                    !masterCatalog.subKegiatan.some((s) => norm(s.subKegiatan) === norm(subKegiatan));

                  return (
                    <>
                      {isDuplicateDpaEntry && (
                        <div className="bg-rose-50 border border-rose-300 text-rose-800 rounded-xl px-4 py-3 text-xs font-semibold flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                          <span>
                            Data tersebut sudah ada, tidak boleh double (kombinasi Nama Program, Kegiatan, dan Sub Kegiatan telah terdaftar pada DPA Tahun {year}).
                          </span>
                        </div>
                      )}

                      {/* Row 1: Nama Program (Combobox dari Tab 1) + Input */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="block text-xs font-semibold text-slate-700">
                              Nama Program * <span className="text-[11px] font-normal text-emerald-700">(Otomatis Tab 1)</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                setShowModal(false);
                                setActiveSubTab('program');
                              }}
                              className="text-[11px] font-medium text-emerald-700 hover:underline"
                            >
                              Kelola Tab 1
                            </button>
                          </div>
                          <select
                            required
                            value={namaProgram}
                            onChange={(e) => handleSelectProgramCombobox(e.target.value)}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-emerald-500 focus:outline-none"
                          >
                            <option value="">-- Pilih Program dari Master Tab 1 --</option>
                            {isLegacyProgram && (
                              <option value={namaProgram}>{namaProgram} (Data tersimpan)</option>
                            )}
                            {masterCatalog.programs.map((prog) => (
                              <option key={prog.id} value={prog.namaProgram}>
                                {prog.namaProgram}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Input <span className="text-slate-400 font-normal">(Masukan / Sumber Daya Program)</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Otomatis terisi saat memilih Program dari Tab 1"
                            value={inputProgram}
                            onChange={(e) => setInputProgram(e.target.value)}
                            className="w-full px-3 py-2 text-sm bg-emerald-50/40 border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>

                      {/* Row 2: Nama Kegiatan (Combobox dari Tab 2) + Output */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="block text-xs font-semibold text-slate-700">
                              Nama Kegiatan * <span className="text-[11px] font-normal text-sky-700">(Otomatis Tab 2)</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                setShowModal(false);
                                setActiveSubTab('kegiatan');
                              }}
                              className="text-[11px] font-medium text-sky-700 hover:underline"
                            >
                              Kelola Tab 2
                            </button>
                          </div>
                          <select
                            required
                            value={namaKegiatan}
                            onChange={(e) => handleSelectKegiatanCombobox(e.target.value)}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-emerald-500 focus:outline-none"
                          >
                            <option value="">-- Pilih Kegiatan dari Master Tab 2 --</option>
                            {isLegacyKegiatan && (
                              <option value={namaKegiatan}>{namaKegiatan} (Data tersimpan)</option>
                            )}
                            {matchingKegiatanList.length > 0 && (
                              <optgroup label={hasSelectedProgram ? 'Kegiatan Sesuai Program Terpilih' : 'Daftar Kegiatan'}>
                                {matchingKegiatanList.map((keg) => (
                                  <option key={keg.id} value={keg.namaKegiatan}>
                                    {keg.namaKegiatan}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            {otherKegiatanList.length > 0 && (
                              <optgroup label="Kegiatan Program Lainnya">
                                {otherKegiatanList.map((keg) => (
                                  <option key={keg.id} value={keg.namaKegiatan}>
                                    {keg.namaKegiatan}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Output <span className="text-slate-400 font-normal">(Keluaran Kegiatan)</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Otomatis terisi saat memilih Kegiatan dari Tab 2"
                            value={outputKegiatan}
                            onChange={(e) => setOutputKegiatan(e.target.value)}
                            className="w-full px-3 py-2 text-sm bg-sky-50/40 border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>

                      {/* Row 3: Nama Sub Kegiatan (Combobox dari Tab 3) + Outcome */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="block text-xs font-semibold text-slate-700">
                              Nama Sub Kegiatan <span className="text-[11px] font-normal text-emerald-700">(Otomatis Tab 3)</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                setShowModal(false);
                                setActiveSubTab('sub-kegiatan');
                              }}
                              className="text-[11px] font-medium text-emerald-700 hover:underline"
                            >
                              Kelola Tab 3
                            </button>
                          </div>
                          <select
                            value={subKegiatan}
                            onChange={(e) => handleSelectSubKegiatanCombobox(e.target.value)}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-emerald-500 focus:outline-none"
                          >
                            <option value="">-- Pilih Sub Kegiatan dari Master Tab 3 --</option>
                            {isLegacySub && (
                              <option value={subKegiatan}>{subKegiatan} (Data tersimpan)</option>
                            )}
                            {matchingSubList.length > 0 && (
                              <optgroup label={hasSelectedKegiatan ? 'Sub Kegiatan Sesuai Kegiatan Terpilih' : 'Daftar Sub Kegiatan'}>
                                {matchingSubList.map((sub) => (
                                  <option key={sub.id} value={sub.subKegiatan}>
                                    {sub.subKegiatan}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            {otherSubList.length > 0 && (
                              <optgroup label="Sub Kegiatan Lainnya">
                                {otherSubList.map((sub) => (
                                  <option key={sub.id} value={sub.subKegiatan}>
                                    {sub.subKegiatan}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Outcome <span className="text-slate-400 font-normal">(Hasil / Dampak Sub Kegiatan)</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Otomatis terisi saat memilih Sub Kegiatan dari Tab 3"
                            value={outcomeSubKegiatan}
                            onChange={(e) => setOutcomeSubKegiatan(e.target.value)}
                            className="w-full px-3 py-2 text-sm bg-emerald-50/40 border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>
                    </>
                  );
                })()}

                {/* Summary / Direct Input Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-slate-700">Pagu Anggaran (Rp) *</label>
                      {hasTargetBulananInput && (
                        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                          Auto Bulanan
                        </span>
                      )}
                    </div>
                    <input
                      type="number"
                      required
                      min="0"
                      placeholder="Otomatis dari target bulanan"
                      value={paguAnggaran}
                      onChange={(e) => setPaguAnggaran(e.target.value === '' ? '' : parseFloat(e.target.value))}
                      className={`w-full px-3 py-2 text-sm font-mono tabular-nums border rounded-lg ${
                        hasTargetBulananInput
                          ? 'bg-emerald-50/70 border-emerald-300 text-emerald-900 font-semibold'
                          : 'bg-white border-slate-300'
                      }`}
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-slate-700">
                        Realisasi Keuangan (Rp)
                      </label>
                      {hasRealBulananInput && (
                        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                          Auto Bulanan
                        </span>
                      )}
                    </div>
                    <input
                      type="number"
                      min="0"
                      placeholder="Otomatis dari input bulanan"
                      value={realisasiAnggaran}
                      onChange={(e) => setRealisasiAnggaran(e.target.value === '' ? '' : parseFloat(e.target.value))}
                      className={`w-full px-3 py-2 text-sm font-mono tabular-nums border rounded-lg ${
                        hasRealBulananInput
                          ? 'bg-emerald-50/70 border-emerald-300 text-emerald-900 font-semibold'
                          : 'bg-white border-slate-300'
                      }`}
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-slate-700">
                        Saldo Anggaran (Rp)
                      </label>
                      <span className="text-[10px] font-semibold text-sky-700 bg-sky-100 px-1.5 py-0.5 rounded">
                        Otomatis
                      </span>
                    </div>
                    <input
                      type="text"
                      readOnly
                      aria-label="Saldo Anggaran Otomatis"
                      value={formatRupiah(saldoAnggaranModal)}
                      className={`w-full px-3 py-2 text-sm font-mono font-semibold tabular-nums border rounded-lg cursor-default focus:outline-none ${
                        saldoAnggaranModal < 0
                          ? 'bg-rose-50/80 border-rose-300 text-rose-800'
                          : 'bg-sky-50/70 border-sky-300 text-sky-900'
                      }`}
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      Pagu − Realisasi ({formatAngka(pctTotalKeuanganBulanan)}% terserap)
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-slate-700">
                        Total Paket (Kumulatif)
                      </label>
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                        Auto Bulanan
                      </span>
                    </div>
                    <div
                      className={`px-3 py-2 text-sm font-mono border rounded-lg flex items-center justify-between ${
                        hasPaketBulananInput
                          ? 'bg-emerald-50/70 border-emerald-300 text-emerald-900 font-semibold'
                          : 'bg-white border-slate-300 text-slate-500'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <Package className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>
                          {formatAngka(totalRealisasiPaketBulanan)} / {formatAngka(totalJumlahPaketBulanan)} pkt
                        </span>
                      </span>
                      {totalJumlahPaketBulanan > 0 && (
                        <span className="text-[11px] font-semibold text-emerald-700">
                          {formatAngka(pctPaketKumulatif)}%
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Realisasi {formatAngka(totalRealisasiPaketBulanan)} dari {formatAngka(totalJumlahPaketBulanan)} paket (Jan–Des)
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-slate-700">Capaian Fisik (%)</label>
                      {hasFisikBulananInput && (
                        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                          Auto Bulanan
                        </span>
                      )}
                    </div>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="Contoh: 100"
                      value={persentaseFisik}
                      onChange={(e) => setPersentaseFisik(e.target.value === '' ? '' : parseFloat(e.target.value))}
                      className={`w-full px-3 py-2 text-sm font-mono border rounded-lg ${
                        hasFisikBulananInput
                          ? 'bg-emerald-50/70 border-emerald-300 text-emerald-900 font-semibold'
                          : 'bg-white border-slate-300'
                      }`}
                    />
                  </div>
                </div>

                {/* Monthly Target, Paket, Jenis Belanja, Realisasi Keuangan & Capaian Fisik Table */}
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                  <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                        Input Target, Paket, Jenis Belanja (Pegawai, Operasi, Modal), Realisasi Keuangan & Fisik per Bulan
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Mengisi rincian <strong>Belanja Pegawai / Operasi / Modal</strong> otomatis menjumlahkan ke total <strong>Target</strong>, <strong>Paket</strong>, <strong>Realisasi Keuangan</strong>, dan <strong>Capaian Fisik</strong> per bulan serta tahunan.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={fisikCalcMode}
                        onChange={(e) => handleChangeFisikMode(e.target.value as 'terakhir' | 'akumulasi')}
                        title="Cara hitung Capaian Fisik total dari input per bulan"
                        className="text-[11px] font-medium text-slate-700 bg-white border border-slate-300 rounded-md px-2 py-1"
                      >
                        <option value="terakhir">Fisik: Bulan Terakhir Terisi (Kumulatif)</option>
                        <option value="akumulasi">Fisik: Jumlahkan 12 Bulan</option>
                      </select>

                    </div>
                  </div>

                  {/* Live Jenis Belanja Totals Bar (Otomatis dari input Target & Realisasi per Jenis Belanja) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 px-4 py-2.5 bg-emerald-50/40 border-b border-slate-200 text-xs">
                    <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 space-y-1">
                      <div className="text-slate-700 font-bold">Total Belanja Pegawai</div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Target:</span>
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">{formatRupiah(0)}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Realisasi:</span>
                        <span className="font-mono font-bold text-emerald-700 tabular-nums">{formatRupiah(0)}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] border-t border-slate-100 pt-1">
                        <span className="text-slate-500">Saldo:</span>
                        <span className="font-mono font-bold text-sky-700 tabular-nums">{formatRupiah(0)}</span>
                      </div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 space-y-1">
                      <div className="text-slate-700 font-bold">Total Belanja Operasi</div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Target:</span>
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">{formatRupiah(totalTargetOperasiBulanan)}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Realisasi:</span>
                        <span className="font-mono font-bold text-emerald-700 tabular-nums">{formatRupiah(totalOperasiBulanan)}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] border-t border-slate-100 pt-1">
                        <span className="text-slate-500">Saldo:</span>
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            totalTargetOperasiBulanan - totalOperasiBulanan < 0 ? 'text-rose-700' : 'text-sky-700'
                          }`}
                        >
                          {formatRupiah(totalTargetOperasiBulanan - totalOperasiBulanan)}
                        </span>
                      </div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 space-y-1">
                      <div className="text-slate-700 font-bold">Total Belanja Modal</div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Target:</span>
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">{formatRupiah(totalTargetModalBulanan)}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Realisasi:</span>
                        <span className="font-mono font-bold text-emerald-700 tabular-nums">{formatRupiah(totalModalBulanan)}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] border-t border-slate-100 pt-1">
                        <span className="text-slate-500">Saldo:</span>
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            totalTargetModalBulanan - totalModalBulanan < 0 ? 'text-rose-700' : 'text-sky-700'
                          }`}
                        >
                          {formatRupiah(totalTargetModalBulanan - totalModalBulanan)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="overflow-x-auto max-h-[26rem] overflow-y-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-100/95 text-slate-700 sticky top-0 z-10 border-b border-slate-200">
                        <tr className="border-b border-slate-200">
                          <th rowSpan={2} className="px-3 py-2 font-semibold w-24 align-middle bg-slate-100">
                            Bulan
                          </th>
                          <th rowSpan={2} className="px-3 py-2 font-semibold min-w-[140px] align-middle bg-emerald-50 text-emerald-900 border-x border-emerald-200">
                            Rincian Jenis Belanja
                          </th>
                          <th rowSpan={2} className="px-2.5 py-2 font-semibold min-w-[165px] align-middle bg-slate-100">
                            Target Keuangan / Bln (Rp)
                          </th>
                          <th colSpan={3} className="px-2 py-1 font-semibold text-center bg-slate-100 border-l border-slate-200">
                            Paket
                          </th>
                          <th colSpan={4} className="px-2 py-1 font-semibold text-center bg-slate-100 border-l border-slate-200">
                            Realisasi &amp; Capaian
                          </th>
                        </tr>
                        <tr>
                          <th className="px-2 py-1.5 font-semibold w-20 bg-slate-100 border-l border-slate-200">Jml Paket</th>
                          <th className="px-2 py-1.5 font-semibold w-20 bg-slate-100">Real Paket</th>
                          <th className="px-2 py-1.5 font-semibold text-right w-24 bg-slate-100">Kum. Paket</th>
                          <th className="px-2 py-1.5 font-semibold min-w-[135px] bg-slate-100 border-l border-slate-200">
                            Realisasi Keuangan (Rp)
                          </th>
                          <th className="px-2 py-1.5 font-semibold text-right min-w-[130px] bg-slate-100">
                            Saldo Anggaran (Rp)
                          </th>
                          <th className="px-2 py-1.5 font-semibold text-right w-16 bg-slate-100">% Keu</th>
                          <th className="px-2 py-1.5 font-semibold w-24 bg-slate-100">Fisik (%)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {realisasiBulanan.map((row, mIdx) => {
                          const targetOps = Number(row.targetBelanjaOperasi) || 0;
                          const targetMod = Number(row.targetBelanjaModal) || 0;
                          const realOps = Number(row.belanjaOperasi) || 0;
                          const realMod = Number(row.belanjaModal) || 0;
                          const jmlOps = Number(row.jumlahPaketOperasi) || 0;
                          const jmlMod = Number(row.jumlahPaketModal) || 0;
                          const rPktOps = Number(row.realisasiPaketOperasi) || 0;
                          const rPktMod = Number(row.realisasiPaketModal) || 0;
                          const pctOps = targetOps > 0 ? Number(((realOps / targetOps) * 100).toFixed(2)) : 0;
                          const pctMod = targetMod > 0 ? Number(((realMod / targetMod) * 100).toFixed(2)) : 0;
                          const pctBulan =
                            row.targetKeuangan > 0
                              ? Number(((row.realisasiKeuangan / row.targetKeuangan) * 100).toFixed(2))
                              : 0;
                          const slice = realisasiBulanan.slice(0, mIdx + 1);
                          const kumTargetPaketOps = slice.reduce((s, r) => s + (Number(r.jumlahPaketOperasi) || 0), 0);
                          const kumRealPaketOps = slice.reduce((s, r) => s + (Number(r.realisasiPaketOperasi) || 0), 0);
                          const kumTargetPaketMod = slice.reduce((s, r) => s + (Number(r.jumlahPaketModal) || 0), 0);
                          const kumRealPaketMod = slice.reduce((s, r) => s + (Number(r.realisasiPaketModal) || 0), 0);
                          const kumTargetPaket = slice.reduce((s, r) => s + (Number(r.jumlahPaket) || 0), 0);
                          const kumRealPaket = slice.reduce((s, r) => s + (Number(r.realisasiPaket) || 0), 0);

                          return (
                            <React.Fragment key={row.bulan}>
                              {/* Baris 1: Belanja Operasi */}
                              <tr className="hover:bg-emerald-50/20">
                                <td rowSpan={3} className="px-3 py-2 font-semibold text-slate-800 whitespace-nowrap align-middle border-b-2 border-slate-200 bg-white">
                                  {row.bulan}
                                </td>
                                <td className="px-2.5 py-1.5 bg-emerald-50/20 border-x border-emerald-100 whitespace-nowrap">
                                  <span className="text-[11px] font-medium text-slate-700">
                                    Belanja Operasi
                                  </span>
                                </td>
                                <td className="px-2 py-1">
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder="Target Operasi"
                                    value={row.targetBelanjaOperasi || ''}
                                    onChange={(e) => handleBulananChange(mIdx, 'targetBelanjaOperasi', e.target.value)}
                                    className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded focus:border-emerald-500 focus:outline-none"
                                  />
                                </td>
                                <td className="px-1.5 py-1 border-l border-slate-100">
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    value={row.jumlahPaketOperasi || ''}
                                    onChange={(e) => handleBulananChange(mIdx, 'jumlahPaketOperasi', e.target.value)}
                                    className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded focus:border-emerald-500 focus:outline-none"
                                  />
                                </td>
                                <td className="px-1.5 py-1">
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    value={row.realisasiPaketOperasi || ''}
                                    onChange={(e) => handleBulananChange(mIdx, 'realisasiPaketOperasi', e.target.value)}
                                    className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded focus:border-emerald-500 focus:outline-none"
                                  />
                                </td>
                                <td className="px-2 py-1 text-right font-mono text-[11px] text-slate-600 bg-slate-50/60 whitespace-nowrap">
                                  {kumTargetPaketOps > 0 || kumRealPaketOps > 0
                                    ? `${formatAngka(kumRealPaketOps)} / ${formatAngka(kumTargetPaketOps)}`
                                    : '-'}
                                </td>
                                <td className="px-2 py-1 border-l border-slate-100">
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    value={row.belanjaOperasi || ''}
                                    onChange={(e) => handleBulananChange(mIdx, 'belanjaOperasi', e.target.value)}
                                    className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded focus:border-emerald-500 focus:outline-none"
                                  />
                                </td>
                                <td
                                  className={`px-2 py-1 text-right font-mono text-[11px] whitespace-nowrap tabular-nums bg-slate-50/50 ${
                                    targetOps - realOps < 0 ? 'text-rose-700' : 'text-sky-700'
                                  }`}
                                >
                                  {formatRupiah(targetOps - realOps)}
                                </td>
                                <td className="px-2 py-1 text-right font-mono text-[11px] text-slate-500 whitespace-nowrap">
                                  {targetOps > 0 ? `${formatAngka(pctOps)}%` : '-'}
                                </td>
                                <td className="px-1.5 py-1">
                                  <input
                                    type="number"
                                    step="0.1"
                                    min="0"
                                    max="100"
                                    placeholder="0"
                                    value={row.capaianFisikOperasi || ''}
                                    onChange={(e) => handleBulananChange(mIdx, 'capaianFisikOperasi', e.target.value)}
                                    className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded focus:border-emerald-500 focus:outline-none"
                                  />
                                </td>
                              </tr>
                              {/* Baris 3: Belanja Modal */}
                              <tr className="hover:bg-emerald-50/20">
                                <td className="px-2.5 py-1.5 bg-emerald-50/20 border-x border-emerald-100 whitespace-nowrap">
                                  <span className="text-[11px] font-medium text-slate-700">
                                    Belanja Modal
                                  </span>
                                </td>
                                <td className="px-2 py-1">
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder="Target Modal"
                                    value={row.targetBelanjaModal || ''}
                                    onChange={(e) => handleBulananChange(mIdx, 'targetBelanjaModal', e.target.value)}
                                    className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded focus:border-emerald-500 focus:outline-none"
                                  />
                                </td>
                                <td className="px-1.5 py-1 border-l border-slate-100">
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    value={row.jumlahPaketModal || ''}
                                    onChange={(e) => handleBulananChange(mIdx, 'jumlahPaketModal', e.target.value)}
                                    className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded focus:border-emerald-500 focus:outline-none"
                                  />
                                </td>
                                <td className="px-1.5 py-1">
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    value={row.realisasiPaketModal || ''}
                                    onChange={(e) => handleBulananChange(mIdx, 'realisasiPaketModal', e.target.value)}
                                    className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded focus:border-emerald-500 focus:outline-none"
                                  />
                                </td>
                                <td className="px-2 py-1 text-right font-mono text-[11px] text-slate-600 bg-slate-50/60 whitespace-nowrap">
                                  {kumTargetPaketMod > 0 || kumRealPaketMod > 0
                                    ? `${formatAngka(kumRealPaketMod)} / ${formatAngka(kumTargetPaketMod)}`
                                    : '-'}
                                </td>
                                <td className="px-2 py-1 border-l border-slate-100">
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    value={row.belanjaModal || ''}
                                    onChange={(e) => handleBulananChange(mIdx, 'belanjaModal', e.target.value)}
                                    className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded focus:border-emerald-500 focus:outline-none"
                                  />
                                </td>
                                <td
                                  className={`px-2 py-1 text-right font-mono text-[11px] whitespace-nowrap tabular-nums bg-slate-50/50 ${
                                    targetMod - realMod < 0 ? 'text-rose-700' : 'text-sky-700'
                                  }`}
                                >
                                  {formatRupiah(targetMod - realMod)}
                                </td>
                                <td className="px-2 py-1 text-right font-mono text-[11px] text-slate-500 whitespace-nowrap">
                                  {targetMod > 0 ? `${formatAngka(pctMod)}%` : '-'}
                                </td>
                                <td className="px-1.5 py-1">
                                  <input
                                    type="number"
                                    step="0.1"
                                    min="0"
                                    max="100"
                                    placeholder="0"
                                    value={row.capaianFisikModal || ''}
                                    onChange={(e) => handleBulananChange(mIdx, 'capaianFisikModal', e.target.value)}
                                    className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded focus:border-emerald-500 focus:outline-none"
                                  />
                                </td>
                              </tr>
                              {/* Baris 4: Subtotal Bulan (Terkunci / Otomatis) */}
                              <tr className="bg-slate-100/90 border-b-2 border-slate-200 font-bold text-slate-900 select-none">
                                <td className="px-2.5 py-2 bg-emerald-50/80 border-x border-emerald-100 whitespace-nowrap">
                                  <span className="text-[11px] font-bold text-emerald-950">
                                    Total {row.bulan}
                                  </span>
                                </td>
                                <td className="px-2.5 py-2 text-right font-mono text-xs text-slate-800 whitespace-nowrap tabular-nums">
                                  {formatRupiah(row.targetKeuangan || 0)}
                                </td>
                                <td className="px-2.5 py-2 border-l border-slate-200 text-right font-mono text-xs text-slate-800 whitespace-nowrap">
                                  {formatAngka(Number(row.jumlahPaket) || 0)}
                                </td>
                                <td className="px-2.5 py-2 text-right font-mono text-xs text-emerald-700 whitespace-nowrap">
                                  {formatAngka(Number(row.realisasiPaket) || 0)}
                                </td>
                                <td className="px-2 py-2 text-right font-mono text-xs text-slate-700 whitespace-nowrap">
                                  {kumTargetPaket > 0 || kumRealPaket > 0
                                    ? `${formatAngka(kumRealPaket)} / ${formatAngka(kumTargetPaket)}`
                                    : '-'}
                                </td>
                                <td className="px-2.5 py-2 border-l border-slate-200 text-right font-mono text-xs text-emerald-700 whitespace-nowrap tabular-nums">
                                  {formatRupiah(row.realisasiKeuangan || 0)}
                                </td>
                                <td
                                  className={`px-2.5 py-2 text-right font-mono text-xs whitespace-nowrap tabular-nums ${
                                    (row.targetKeuangan || 0) - (row.realisasiKeuangan || 0) < 0 ? 'text-rose-700' : 'text-sky-700'
                                  }`}
                                >
                                  {formatRupiah((row.targetKeuangan || 0) - (row.realisasiKeuangan || 0))}
                                </td>
                                <td className="px-2 py-2 text-right font-mono text-xs text-slate-700 whitespace-nowrap">
                                  {row.targetKeuangan > 0 ? `${formatAngka(pctBulan)}%` : '-'}
                                </td>
                                <td className="px-2.5 py-2 text-right font-mono text-xs text-emerald-700 whitespace-nowrap">
                                  {formatAngka(Number(row.capaianFisik) || 0)}%
                                </td>
                              </tr>
                            </React.Fragment>
                          );
                        })}
                      </tbody>
                      <tfoot className="bg-emerald-50/95 border-t border-slate-200 sticky bottom-0 font-bold text-slate-800">
                        <tr>
                          <td className="px-3 py-2 whitespace-nowrap align-middle">Total / Akhir</td>
                          <td className="px-2.5 py-1.5 bg-emerald-100/70 border-x border-emerald-200 align-middle whitespace-nowrap">
                            <div className="space-y-0.5 text-[11px] font-semibold text-emerald-900">
                              <div>Belanja Pegawai</div>
                              <div>Belanja Modal</div>
                              <div className="font-bold text-emerald-950 border-t border-emerald-200 pt-0.5">Total</div>
                            </div>
                          </td>
                          <td className="px-2.5 py-1.5 font-mono text-slate-800 whitespace-nowrap align-middle">
                            <div className="space-y-0.5 text-[11px] font-normal text-slate-600">
                              <div className="flex justify-between gap-2">
                                <span>Peg:</span>
                                <span>{formatRupiah(0)}</span>
                              </div>
                              <div className="flex justify-between gap-2">
                                <span>Mod:</span>
                                <span>{formatRupiah(totalTargetModalBulanan)}</span>
                              </div>
                              <div className="flex justify-between gap-2 font-bold text-slate-900 border-t border-emerald-200 pt-0.5">
                                <span>Total:</span>
                                <span>{formatRupiah(totalTargetBulanan)}</span>
                              </div>
                            </div>
                          </td>
                          <td className="px-2 py-1.5 font-mono text-slate-800 whitespace-nowrap border-l border-slate-200 align-middle">
                            <div className="space-y-0.5 text-[11px] font-normal text-slate-600 text-right">
                              <div>{formatAngka(0)}</div>
                              <div>{formatAngka(totalJumlahPaketModBulanan)}</div>
                              <div className="font-bold text-slate-900 border-t border-emerald-200 pt-0.5">{formatAngka(totalJumlahPaketBulanan)} pkt</div>
                            </div>
                          </td>
                          <td className="px-2 py-1.5 font-mono text-emerald-700 whitespace-nowrap align-middle">
                            <div className="space-y-0.5 text-[11px] font-normal text-emerald-700 text-right">
                              <div>{formatAngka(0)}</div>
                              <div>{formatAngka(totalRealisasiPaketModBulanan)}</div>
                              <div className="font-bold text-emerald-800 border-t border-emerald-200 pt-0.5">{formatAngka(totalRealisasiPaketBulanan)} pkt</div>
                            </div>
                          </td>
                          <td className="px-2 py-1.5 text-right font-mono text-emerald-800 whitespace-nowrap align-middle">
                            <div className="space-y-0.5 text-[11px] font-normal text-slate-600">
                              <div>{formatAngka(0)} / {formatAngka(0)}</div>
                              <div>{formatAngka(totalRealisasiPaketModBulanan)} / {formatAngka(totalJumlahPaketModBulanan)}</div>
                              <div className="font-bold text-emerald-800 border-t border-emerald-200 pt-0.5">
                                {formatAngka(totalRealisasiPaketBulanan)} / {formatAngka(totalJumlahPaketBulanan)}
                              </div>
                            </div>
                          </td>
                          <td className="px-2 py-1.5 font-mono text-emerald-700 whitespace-nowrap border-l border-slate-200 align-middle tabular-nums">
                            <div className="space-y-0.5 text-[11px] font-normal text-slate-600 text-right">
                              <div>{formatRupiah(0)}</div>
                              <div>{formatRupiah(totalModalBulanan)}</div>
                              <div className="font-bold text-emerald-700 border-t border-emerald-200 pt-0.5">{formatRupiah(totalRealisasiBulanan)}</div>
                            </div>
                          </td>
                          <td className="px-2 py-1.5 font-mono whitespace-nowrap align-middle tabular-nums">
                            <div className="space-y-0.5 text-[11px] font-normal text-slate-600 text-right">
                              <div>{formatRupiah(0)}</div>
                              <div className={totalTargetModalBulanan - totalModalBulanan < 0 ? 'text-rose-700' : 'text-sky-700'}>
                                {formatRupiah(totalTargetModalBulanan - totalModalBulanan)}
                              </div>
                              <div
                                className={`font-bold border-t border-emerald-200 pt-0.5 ${
                                  totalTargetBulanan - totalRealisasiBulanan < 0 ? 'text-rose-700' : 'text-sky-700'
                                }`}
                              >
                                {formatRupiah(totalTargetBulanan - totalRealisasiBulanan)}
                              </div>
                            </div>
                          </td>
                          <td className="px-2 py-1.5 text-right font-mono text-slate-700 whitespace-nowrap align-middle">
                            <div className="space-y-0.5 text-[11px] font-normal text-slate-500">
                              <div>{0 > 0 ? `${formatAngka(Number(((0 / 0) * 100).toFixed(2)))}%` : '-'}</div>
                              <div>{totalTargetModalBulanan > 0 ? `${formatAngka(Number(((totalModalBulanan / totalTargetModalBulanan) * 100).toFixed(2)))}%` : '-'}</div>
                              <div className="font-bold text-slate-900 border-t border-emerald-200 pt-0.5">{formatAngka(pctTotalKeuanganBulanan)}%</div>
                            </div>
                          </td>
                          <td className="px-2 py-1.5 font-mono text-emerald-700 whitespace-nowrap align-middle">
                            <div className="space-y-0.5 text-[11px] font-normal text-slate-600 text-right">
                              <div>{formatAngka(0)}%</div>
                              <div>{formatAngka(endFisikModBulanan)}%</div>
                              <div className="font-bold text-emerald-700 border-t border-emerald-200 pt-0.5">{formatAngka(Number(persentaseFisik) || 0)}%</div>
                            </div>
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama PPTK <span className="text-slate-400 font-normal">(Otomatis dari Profil Bagan Struktur)</span>
                    </label>
                    <select
                      value={pptk}
                      onChange={(e) => setPptk(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800"
                    >
                      <option value="">-- Pilih Nama PPTK --</option>
                      {pptk && !pptkCandidateNames.has(pptk) && (
                        <option value={pptk}>{pptk} (Data Tersimpan Sebelumnya)</option>
                      )}
                      {pptkEselonIII.length > 0 && (
                        <optgroup label="Eselon III (Sekretaris & Kepala Bidang)">
                          {pptkEselonIII.map((node) => (
                            <option key={node.id} value={node.namaPejabat}>
                              {node.namaPejabat} — {node.jabatan} ({node.eselon})
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {pptkEselonIVUmum.length > 0 && (
                        <optgroup label="Eselon IV (Kasubbag. Umum & Kepegawaian)">
                          {pptkEselonIVUmum.map((node) => (
                            <option key={node.id} value={node.namaPejabat}>
                              {node.namaPejabat} — {node.jabatan} ({node.eselon})
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {pptkJft.length > 0 && (
                        <optgroup label="Jabatan Fungsional Tertentu (JFT)">
                          {pptkJft.map((node) => (
                            <option key={node.id} value={node.namaPejabat}>
                              {node.namaPejabat} — {node.jabatan}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Keterangan Tambahan</label>
                    <input
                      type="text"
                      placeholder="Catatan pelaksanaan"
                      value={keterangan}
                      onChange={(e) => setKeterangan(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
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
                    disabled={isDuplicateDpaEntry}
                    className={`px-4 py-2 text-xs font-semibold text-white rounded-lg shadow-xs transition-colors ${
                      isDuplicateDpaEntry
                        ? 'bg-slate-400 cursor-not-allowed'
                        : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    Simpan Kegiatan
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* PDF Document Preview Modal */}
      {selectedPdfPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg p-6 animate-in fade-in">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-rose-600" />
                <h3 className="text-sm font-bold text-slate-900 truncate max-w-sm">
                  {selectedPdfPreview.name}
                </h3>
              </div>
              <button onClick={() => setSelectedPdfPreview(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600 mb-6">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Ukuran File:</span>
                <span className="font-mono font-bold text-slate-800">{formatFileSize(selectedPdfPreview.sizeBytes)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Tanggal Pengunggahan:</span>
                <span className="font-mono text-slate-800">{selectedPdfPreview.uploadedAt}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Verifikasi Standar Minimal 10 MB:</span>
                <span className={`font-semibold ${selectedPdfPreview.sizeBytes >= 10 * 1024 * 1024 ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {selectedPdfPreview.sizeBytes >= 10 * 1024 * 1024 ? 'Memenuhi Standar Lengkap (≥10 MB)' : 'Di Bawah 10 MB (Standar Ringkas)'}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              {selectedPdfPreview.dataUrl ? (
                <a
                  href={selectedPdfPreview.dataUrl}
                  download={selectedPdfPreview.name}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Dokumen PDF</span>
                </a>
              ) : (
                <button
                  onClick={() => setSelectedPdfPreview(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Tutup
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Official Report Print Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in">
            {/* Modal Header & Filters (No Print) */}
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between no-print">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-emerald-400" />
                <h3 className="text-sm font-bold">Cetak Laporan Per Rentang Tanggal & Bulan (Program, Kegiatan, Sub Kegiatan & PPTK)</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak / Print PDF</span>
                </button>
                <button
                  onClick={() => setShowReportModal(false)}
                  className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Filter Controls Bar (No Print) */}
            <div className="p-4 bg-slate-100 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs no-print">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Tanggal Mulai</label>
                <input
                  type="date"
                  value={reportStartDate}
                  onChange={(e) => setReportStartDate(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono text-slate-800"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Tanggal Selesai</label>
                <input
                  type="date"
                  value={reportEndDate}
                  onChange={(e) => setReportEndDate(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono text-slate-800"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Bulan Laporan</label>
                <select
                  value={reportSelectedMonth}
                  onChange={(e) => setReportSelectedMonth(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800 font-medium"
                >
                  <option value="ALL">Semua Bulan (Tahunan)</option>
                  {MONTH_NAMES.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Filter PPTK</label>
                <select
                  value={reportSelectedPptk}
                  onChange={(e) => setReportSelectedPptk(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800 font-medium"
                >
                  <option value="ALL">Semua PPTK (Pejabat Pelaksana)</option>
                  {Array.from(new Set(items.map((i) => i.pptk || 'PPTK Bidang DLH'))).map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Printable Report Document Body */}
            <div className="p-6 sm:p-10 overflow-y-auto bg-white text-slate-900 space-y-6 print:p-0 print:m-0">
              {/* Kop Surat Resmi */}
              <div className="border-b-4 border-double border-slate-900 pb-4 mb-6 text-center relative flex items-center justify-center">
                <KatinganEmblem className="w-16 h-20 absolute left-2 top-0 hidden sm:block print:block" />
                <div className="max-w-2xl mx-auto space-y-1">
                  <h4 className="text-xs sm:text-sm font-bold tracking-widest uppercase text-slate-800">
                    Pemerintah Kabupaten Katingan
                  </h4>
                  <h2 className="text-lg sm:text-xl font-extrabold uppercase tracking-tight text-slate-950">
                    Dinas Lingkungan Hidup
                  </h2>
                  <p className="text-[11px] text-slate-600">
                    Komplek Perkantoran Pemerintah Daerah Jalan MT. Haryono, Kasongan 74411, Kalimantan Tengah
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Email: dlh@katingankab.go.id | Website: dlh.katingankab.go.id
                  </p>
                </div>
              </div>

              {/* Title & Periode Info */}
              <div className="text-center space-y-1 mb-6">
                <h3 className="text-sm sm:text-base font-bold uppercase tracking-wide text-slate-950 underline decoration-slate-400 underline-offset-4">
                  Laporan Realisasi Kinerja Program, Kegiatan dan Sub Kegiatan
                </h3>
                <p className="text-xs font-semibold text-slate-700">
                  Tahun Anggaran {year} {reportSelectedMonth !== 'ALL' ? `• Periode Bulan: ${reportSelectedMonth}` : ''}
                </p>
                <p className="text-[11px] text-slate-500 font-mono">
                  Rentang Tanggal Cetak: {reportStartDate} s.d. {reportEndDate}
                </p>
              </div>

              {/* Table of Program -> Kegiatan -> Sub Kegiatan */}
              <div className="border border-slate-300 rounded-lg overflow-hidden">
                <table className="w-full text-left text-[11px] border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 border-b border-slate-300 font-bold">
                      <th className="py-2.5 px-2.5 w-10 text-center">No</th>
                      <th className="py-2.5 px-2.5">Program / Kegiatan / Sub Kegiatan</th>
                      <th className="py-2.5 px-2.5 text-right">Pagu Anggaran</th>
                      <th className="py-2.5 px-2.5 text-right">Realisasi Keuangan</th>
                      <th className="py-2.5 px-2.5 text-right">Saldo Anggaran</th>
                      <th className="py-2.5 px-2.5 text-right">Jumlah Paket</th>
                      <th className="py-2.5 px-2.5 text-right">Realisasi Paket</th>
                      <th className="py-2.5 px-2.5 text-right">Keu (%)</th>
                      <th className="py-2.5 px-2.5 text-right">Fisik (%)</th>
                      <th className="py-2.5 px-2.5 text-center">Keterangan / Kendala</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {(() => {
                      let reportRowNo = 0;
                      return groupedReportPrograms.map((progGroup) => (
                        <React.Fragment key={progGroup.key}>
                          <tr className="bg-emerald-50/80 border-t border-slate-300">
                            <td colSpan={10} className="py-2 px-2.5 font-extrabold text-slate-950">
                              PROGRAM: {progGroup.namaProgram}
                            </td>
                          </tr>
                          {progGroup.kegiatanList.map((kegGroup) => (
                            <React.Fragment key={kegGroup.key}>
                              <tr className="bg-slate-100/90 border-t border-slate-200">
                                <td colSpan={10} className="py-1.5 px-2.5 pl-5 font-bold text-slate-800">
                                  ↳ KEGIATAN: {kegGroup.namaKegiatan}
                                </td>
                              </tr>
                              {kegGroup.items.map((item) => {
                                reportRowNo += 1;
                                const effPagu = getEffectivePagu(item);
                                const real = item.realisasiAnggaran || 0;
                                const targetBulan =
                                  reportSelectedMonth === 'ALL'
                                    ? null
                                    : (item.realisasiBulanan || []).find((b) => b.bulan === reportSelectedMonth);
                                const displayPagu = targetBulan
                                  ? 
                                      Number(targetBulan.targetBelanjaOperasi || 0) +
                                      Number(targetBulan.targetBelanjaModal || 0) ||
                                    targetBulan.targetKeuangan ||
                                    effPagu
                                  : effPagu;
                                const displayReal = targetBulan
                                  ? 
                                      Number(targetBulan.belanjaOperasi || 0) +
                                      Number(targetBulan.belanjaModal || 0) ||
                                    targetBulan.realisasiKeuangan ||
                                    real
                                  : real;
                                const displaySaldo = displayPagu - displayReal;
                                const displayJmlPaket = targetBulan
                                  ? getReportRowJmlPaket(targetBulan)
                                  : (item.realisasiBulanan || []).reduce((s, b) => s + getReportRowJmlPaket(b), 0);
                                const displayRealPaket = targetBulan
                                  ? getReportRowRealPaket(targetBulan)
                                  : (item.realisasiBulanan || []).reduce((s, b) => s + getReportRowRealPaket(b), 0);
                                const displayKeuPct =
                                  displayPagu > 0 ? Number(((displayReal / displayPagu) * 100).toFixed(2)) : 0;
                                const displayFisik = targetBulan
                                  ? targetBulan.capaianFisik || 0
                                  : item.persentaseFisik || 0;

                                return (
                                  <tr key={item.id} className="hover:bg-slate-50/60">
                                    <td className="py-2.5 px-2.5 text-center font-mono text-slate-500">
                                      {reportRowNo}
                                    </td>
                                    <td className="py-2.5 px-2.5 pl-7 font-medium text-slate-900">
                                      {item.subKegiatan || item.namaKegiatan}
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right font-mono text-slate-800 tabular-nums">
                                      {formatRupiah(displayPagu)}
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right font-mono font-semibold text-emerald-800 tabular-nums">
                                      {formatRupiah(displayReal)}
                                    </td>
                                    <td
                                      className={`py-2.5 px-2.5 text-right font-mono font-semibold tabular-nums ${
                                        displaySaldo < 0 ? 'text-rose-700' : 'text-sky-800'
                                      }`}
                                    >
                                      {formatRupiah(displaySaldo)}
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right font-mono text-slate-800">
                                      {formatAngka(displayJmlPaket)}
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right font-mono font-semibold text-emerald-700">
                                      {formatAngka(displayRealPaket)}
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right font-mono font-semibold text-emerald-700">
                                      {displayKeuPct}%
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right font-mono text-slate-900">
                                      {displayFisik}%
                                    </td>
                                    <td className="py-2.5 px-2.5 text-center text-slate-600">
                                      {item.keterangan || '-'}
                                    </td>
                                  </tr>
                                );
                              })}
                            </React.Fragment>
                          ))}
                        </React.Fragment>
                      ));
                    })()}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300">
                      <td colSpan={2} className="py-3 px-2.5 text-right uppercase">TOTAL & RATA-RATA KESELURUHAN:</td>
                      <td className="py-3 px-2.5 text-right font-mono tabular-nums">{formatRupiah(reportTotalPagu)}</td>
                      <td className="py-3 px-2.5 text-right font-mono text-emerald-800 tabular-nums">{formatRupiah(reportTotalReal)}</td>
                      <td className={`py-3 px-2.5 text-right font-mono tabular-nums ${reportTotalSaldo < 0 ? 'text-rose-700' : 'text-sky-800'}`}>
                        {formatRupiah(reportTotalSaldo)}
                      </td>
                      <td className="py-3 px-2.5 text-right font-mono text-slate-900">{formatAngka(reportTotalJmlPaket)}</td>
                      <td className="py-3 px-2.5 text-right font-mono text-emerald-800">{formatAngka(reportTotalRealPaket)}</td>
                      <td className="py-3 px-2.5 text-right font-mono text-emerald-800">{reportAvgKeuangan}%</td>
                      <td className="py-3 px-2.5 text-right font-mono">{reportAvgFisik}%</td>
                      <td className="py-3 px-2.5 text-center">-</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Signature Blocks for PPTK & Kepala Dinas */}
              <div className="pt-8 grid grid-cols-1 sm:grid-cols-2 gap-8 text-xs page-break-inside-avoid">
                {/* PPTK Signatures */}
                <div className="space-y-16 text-center">
                  <div>
                    <p className="font-semibold text-slate-700">Disiapkan Oleh,</p>
                    <p className="font-bold text-slate-900">Pejabat Pelaksana Teknis Kegiatan (PPTK)</p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900 underline underline-offset-2">
                      {reportSelectedPptk !== 'ALL' ? reportSelectedPptk : '( Para PPTK Masing-Masing Bidang )'}
                    </p>
                    {selectedPptkProfileNode?.pangkatGolongan && (
                      <p className="text-slate-700 font-medium">{selectedPptkProfileNode.pangkatGolongan}</p>
                    )}
                    <p className="text-slate-600 font-mono">
                      NIP. {selectedPptkProfileNode?.nip || '............................................'}
                    </p>
                  </div>
                </div>

                {/* Kepala Dinas Signature */}
                <div className="space-y-16 text-center">
                  <div>
                    <p className="font-semibold text-slate-700">Kasongan, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    <p className="font-bold text-slate-900">Mengetahui,</p>
                    <p className="font-bold text-slate-900 uppercase">{kepalaDinasJabatan}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900 underline underline-offset-2">{kepalaDinasNama}</p>
                    <p className="text-slate-700 font-medium">{kepalaDinasPangkat}</p>
                    <p className="text-slate-600 font-mono">NIP. {kepalaDinasNip}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
