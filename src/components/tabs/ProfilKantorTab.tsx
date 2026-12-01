import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Network,
  MapPin,
  Phone,
  Mail,
  Globe,
  Clock,
  Scale,
  Edit2,
  Camera,
  Trash2,
  Upload,
  CheckCircle2,
  AlertCircle,
  Printer,
  RotateCcw,
  X,
  User,
  FileText,
  Lock,
  Plus
} from 'lucide-react';
import { JabatanStrukturNode, ProfilKantorData } from '../../types/dlh';
import {
  compressImageFileToDataUrl,
  getDefaultProfilKantorData,
  loadProfilKantorData,
  saveProfilKantorData
} from '../../services/officeProfileService';
import {
  fetchProfilKantorFromSupabase,
  syncProfilKantorToSupabase
} from '../../services/supabaseClient';
import { KatinganEmblem } from '../common/KatinganEmblem';

type SubTabId = 'instansi' | 'struktur';

function getInitials(name: string): string {
  const cleaned = name
    .replace(/\b(Drs?|Ir|H|Hj|M\.Si|S\.T|S\.KM|S\.Sos|S\.H|M\.M|M\.Sc|S\.Hut|S\.P)\b\.?/gi, '')
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'DLH';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

interface StrukturCardProps {
  node: JabatanStrukturNode;
  variant?: 'primary' | 'sekretariat' | 'kasubbag' | 'kabid' | 'jft';
  isAdmin: boolean;
  onOpenLogin?: () => void;
  onUploadPhoto: (nodeId: string, file: File) => void;
  onRemovePhoto: (nodeId: string) => void;
  onEditNode: (node: JabatanStrukturNode) => void;
  onDeleteNode?: (nodeId: string) => void;
  uploadingId: string | null;
}

const StrukturNodeCard: React.FC<StrukturCardProps> = ({
  node,
  variant = 'kabid',
  isAdmin,
  onOpenLogin,
  onUploadPhoto,
  onRemovePhoto,
  onEditNode,
  onDeleteNode,
  uploadingId
}) => {
  const isTop = variant === 'primary';
  const isSekretariat = variant === 'sekretariat';
  const isKasubbag = variant === 'kasubbag';
  const isJft = variant === 'jft';
  const inputId = `upload-foto-${node.id}`;
  const isUploading = uploadingId === node.id;

  const headerTone = isTop
    ? 'bg-[#0d5c3a] text-white border-[#09472d]'
    : isSekretariat
    ? 'bg-slate-800 text-white border-slate-700'
    : isKasubbag
    ? 'bg-slate-100 text-slate-800 border-slate-200'
    : isJft
    ? 'bg-teal-50 text-teal-950 border-teal-200'
    : 'bg-emerald-50 text-emerald-950 border-emerald-200';

  return (
    <div
      className={`bg-white rounded-xl border transition-shadow hover:shadow-sm overflow-hidden flex flex-col ${
        isTop
          ? 'border-[#0d5c3a]/50 shadow-xs w-full max-w-md mx-auto'
          : isSekretariat
          ? 'border-slate-300 shadow-2xs w-full'
          : 'border-slate-200 shadow-2xs w-full'
      }`}
    >
      {/* Jabatan Header Band */}
      <div className={`px-3.5 py-2 border-b text-center ${headerTone}`}>
        <div className="text-[10px] font-bold uppercase tracking-wider opacity-80 font-mono">
          {node.eselon}
        </div>
        <h4 className="text-xs font-bold leading-snug mt-0.5">
          {node.jabatan}
        </h4>
      </div>

      {/* Body: Photo + Pejabat Details */}
      <div className={`p-3.5 flex ${isTop ? 'flex-row items-center gap-4' : 'flex-col items-center text-center gap-2.5'} flex-1`}>
        {/* Portrait Photo Frame + Upload Overlay */}
        <div className="relative shrink-0 group">
          <div
            className={`${
              isTop ? 'w-24 h-28' : isKasubbag ? 'w-16 h-20' : 'w-20 h-24'
            } rounded-lg border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center`}
          >
            {node.fotoDataUrl ? (
              <img
                src={node.fotoDataUrl}
                alt={`Foto ${node.namaPejabat}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-400 p-1">
                <User className={`${isKasubbag ? 'w-6 h-6' : 'w-7 h-7'} text-slate-400`} />
                <span className="text-[10px] font-bold font-mono text-slate-500 mt-0.5">
                  {getInitials(node.namaPejabat)}
                </span>
              </div>
            )}
          </div>

          {isUploading && (
            <div className="absolute inset-0 bg-white/80 rounded-lg flex items-center justify-center text-[10px] font-bold text-emerald-700">
              Memproses...
            </div>
          )}
        </div>

        {/* Pejabat Identity */}
        <div className={`min-w-0 flex-1 ${isTop ? 'text-left' : 'text-center w-full'}`}>
          <div className="text-xs font-bold text-slate-900 leading-snug">
            {node.namaPejabat}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-600 mt-0.5">
            NIP. {node.nip || '-'}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {node.pangkatGolongan || '-'}
          </div>
          {node.tugasSingkat && (
            <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed line-clamp-2">
              {node.tugasSingkat}
            </p>
          )}
        </div>
      </div>

      {/* Action Footer: Hanya Admin yang dapat Upload/Ganti Foto dan Edit Data */}
      <div className="px-3 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-1.5 no-print">
        {isAdmin ? (
          <>
            <div className="flex items-center gap-1.5">
              <label
                htmlFor={inputId}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-3 h-3" />
                <span>{node.fotoDataUrl ? 'Ganti Foto' : 'Upload Foto'}</span>
              </label>
              <input
                id={inputId}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadPhoto(node.id, file);
                  e.currentTarget.value = '';
                }}
              />

              {node.fotoDataUrl && (
                <button
                  type="button"
                  onClick={() => onRemovePhoto(node.id)}
                  title="Hapus Foto Pejabat"
                  className="p-1 rounded-md text-slate-500 hover:text-rose-700 hover:bg-rose-50 border border-slate-200 bg-white transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onEditNode(node)}
                title="Edit Data Pejabat"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700 transition-colors cursor-pointer"
              >
                <Edit2 className="w-3 h-3 text-slate-500" />
                <span>Edit</span>
              </button>
              {onDeleteNode && (
                <button
                  type="button"
                  onClick={() => onDeleteNode(node.id)}
                  title="Hapus Pejabat JFT"
                  className="p-1 rounded-md text-slate-500 hover:text-rose-700 hover:bg-rose-50 border border-slate-200 bg-white transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="w-full flex items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 font-medium">
              <Lock className="w-3 h-3" />
              <span>Terkunci (Pengunjung)</span>
            </span>
            {onOpenLogin && (
              <button
                type="button"
                onClick={onOpenLogin}
                title="Login Admin DLH untuk Edit Data dan Ganti Foto"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-amber-200 bg-amber-50 hover:bg-amber-100 text-[11px] font-semibold text-amber-800 transition-colors cursor-pointer"
              >
                <Lock className="w-3 h-3" />
                <span>Admin</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface ProfilKantorTabProps {
  isAdmin?: boolean;
  onOpenLogin?: () => void;
}

export const ProfilKantorTab: React.FC<ProfilKantorTabProps> = ({
  isAdmin = false,
  onOpenLogin
}) => {
  const [subTab, setSubTab] = useState<SubTabId>('struktur');
  const [profileData, setProfileData] = useState<ProfilKantorData>(() => loadProfilKantorData());
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [uploadingKantorPhoto, setUploadingKantorPhoto] = useState(false);

  // Edit Pejabat Modal State
  const [editingNode, setEditingNode] = useState<JabatanStrukturNode | null>(null);
  const [editJabatan, setEditJabatan] = useState('');
  const [editEselon, setEditEselon] = useState('');
  const [editNamaPejabat, setEditNamaPejabat] = useState('');
  const [editNip, setEditNip] = useState('');
  const [editPangkat, setEditPangkat] = useState('');
  const [editTugas, setEditTugas] = useState('');
  const [editFotoPreview, setEditFotoPreview] = useState<string | undefined>(undefined);

  // Edit Instansi Modal State
  const [showEditInstansiModal, setShowEditInstansiModal] = useState(false);
  const [instansiDraft, setInstansiDraft] = useState(profileData.instansi);
  const [misiText, setMisiText] = useState(profileData.instansi.misi.join('\n'));
  const [fungsiText, setFungsiText] = useState(profileData.instansi.fungsiUtama.join('\n'));

  useEffect(() => {
    let active = true;
    fetchProfilKantorFromSupabase().then((res) => {
      if (active && res.success && res.data) {
        setProfileData((prev) => {
          // Preserve locally uploaded photos if cloud rows don't have photos yet
          const prevFotoMap = new Map(prev.struktur.map((n) => [n.id, n.fotoDataUrl]));
          return {
            instansi: {
              ...res.data!.instansi,
              fotoKantorDataUrl: res.data!.instansi.fotoKantorDataUrl || prev.instansi.fotoKantorDataUrl
            },
            struktur: res.data!.struktur.map((n) => ({
              ...n,
              fotoDataUrl: n.fotoDataUrl || prevFotoMap.get(n.id)
            }))
          };
        });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isAdmin) {
      setEditingNode(null);
      setShowEditInstansiModal(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    saveProfilKantorData(profileData);
    const timer = setTimeout(() => {
      syncProfilKantorToSupabase(profileData).catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [profileData]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  // Look up nodes by hierarchy
  const nodeMap = useMemo(() => {
    const map = new Map<string, JabatanStrukturNode>();
    for (const n of profileData.struktur) {
      map.set(n.id, n);
    }
    return map;
  }, [profileData.struktur]);

  const kepalaDinas = nodeMap.get('kepala-dinas');
  const sekretaris = nodeMap.get('sekretaris');
  const kasubbagUmum = nodeMap.get('kasubbag-umum');
  const kasubbagKeuangan = nodeMap.get('kasubbag-keuangan');
  const bidangNodes = useMemo(
    () => profileData.struktur.filter((n) => n.level === 'kabid'),
    [profileData.struktur]
  );
  const jftNodes = useMemo(
    () => profileData.struktur.filter((n) => n.level === 'jft'),
    [profileData.struktur]
  );

  const fotoUploadedCount = useMemo(
    () => profileData.struktur.filter((n) => Boolean(n.fotoDataUrl)).length,
    [profileData.struktur]
  );

  const requireAdminAccess = (): boolean => {
    if (isAdmin) return true;
    showToast('error', 'Akses terkunci: Hanya Admin DLH yang dapat mengedit data atau mengganti foto.');
    onOpenLogin?.();
    return false;
  };

  const handleUploadNodePhoto = async (nodeId: string, file: File) => {
    if (!requireAdminAccess()) return;
    if (!file.type.startsWith('image/')) {
      showToast('error', 'Berkas harus berupa gambar (JPG, PNG, atau WebP).');
      return;
    }
    setUploadingId(nodeId);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 480, 560, 0.86);
      setProfileData((prev) => ({
        ...prev,
        struktur: prev.struktur.map((n) => (n.id === nodeId ? { ...n, fotoDataUrl: dataUrl } : n))
      }));
      if (editingNode?.id === nodeId) {
        setEditFotoPreview(dataUrl);
      }
      showToast('success', 'Foto pejabat berhasil diunggah dan disimpan.');
    } catch (err: any) {
      showToast('error', err?.message || 'Gagal mengunggah foto.');
    } finally {
      setUploadingId(null);
    }
  };

  const handleRemoveNodePhoto = (nodeId: string) => {
    if (!requireAdminAccess()) return;
    setProfileData((prev) => ({
      ...prev,
      struktur: prev.struktur.map((n) => (n.id === nodeId ? { ...n, fotoDataUrl: undefined } : n))
    }));
    if (editingNode?.id === nodeId) {
      setEditFotoPreview(undefined);
    }
    showToast('success', 'Foto pejabat telah dihapus.');
  };

  const handleOpenEditNode = (node: JabatanStrukturNode) => {
    if (!requireAdminAccess()) return;
    setEditingNode(node);
    setEditJabatan(node.jabatan);
    setEditEselon(node.eselon);
    setEditNamaPejabat(node.namaPejabat);
    setEditNip(node.nip);
    setEditPangkat(node.pangkatGolongan);
    setEditTugas(node.tugasSingkat || '');
    setEditFotoPreview(node.fotoDataUrl);
  };

  const handleSaveNodeEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAdminAccess()) return;
    if (!editingNode || !editNamaPejabat.trim()) return;
    setProfileData((prev) => ({
      ...prev,
      struktur: prev.struktur.map((n) =>
        n.id === editingNode.id
          ? {
              ...n,
              jabatan: editJabatan.trim() || n.jabatan,
              eselon: editEselon.trim() || n.eselon,
              namaPejabat: editNamaPejabat.trim(),
              nip: editNip.trim(),
              pangkatGolongan: editPangkat.trim(),
              tugasSingkat: editTugas.trim(),
              fotoDataUrl: editFotoPreview
            }
          : n
      )
    }));
    setEditingNode(null);
    showToast('success', 'Data pejabat pada struktur organisasi berhasil diperbarui.');
  };

  const handleAddJftNode = () => {
    if (!requireAdminAccess()) return;
    const newNode: JabatanStrukturNode = {
      id: `jft-${Date.now()}`,
      jabatan: 'Pejabat Fungsional Tertentu',
      eselon: 'Jabatan Fungsional Tertentu',
      level: 'jft',
      parentId: 'kepala-dinas',
      namaPejabat: 'Nama Pejabat Fungsional',
      nip: '',
      pangkatGolongan: 'Penata (III/c)',
      tugasSingkat: 'Melaksanakan tugas jabatan fungsional teknis lingkungan hidup.'
    };
    setProfileData((prev) => ({
      ...prev,
      struktur: [...prev.struktur, newNode]
    }));
    handleOpenEditNode(newNode);
  };

  const handleDeleteJftNode = (nodeId: string) => {
    if (!requireAdminAccess()) return;
    setProfileData((prev) => ({
      ...prev,
      struktur: prev.struktur.filter((n) => n.id !== nodeId)
    }));
    showToast('success', 'Pejabat Jabatan Fungsional Tertentu telah dihapus.');
  };

  const handleUploadKantorPhoto = async (file: File) => {
    if (!requireAdminAccess()) return;
    if (!file.type.startsWith('image/')) {
      showToast('error', 'Berkas harus berupa gambar (JPG, PNG, atau WebP).');
      return;
    }
    setUploadingKantorPhoto(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 960, 640, 0.86);
      setProfileData((prev) => ({
        ...prev,
        instansi: {
          ...prev.instansi,
          fotoKantorDataUrl: dataUrl,
          updatedAt: new Date().toISOString()
        }
      }));
      showToast('success', 'Foto gedung kantor instansi berhasil diperbarui.');
    } catch (err: any) {
      showToast('error', err?.message || 'Gagal mengunggah foto gedung kantor.');
    } finally {
      setUploadingKantorPhoto(false);
    }
  };

  const handleOpenEditInstansi = () => {
    if (!requireAdminAccess()) return;
    setInstansiDraft(profileData.instansi);
    setMisiText(profileData.instansi.misi.join('\n'));
    setFungsiText(profileData.instansi.fungsiUtama.join('\n'));
    setShowEditInstansiModal(true);
  };

  const handleSaveInstansi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAdminAccess()) return;
    const misiLines = misiText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const fungsiLines = fungsiText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    setProfileData((prev) => ({
      ...prev,
      instansi: {
        ...instansiDraft,
        misi: misiLines.length > 0 ? misiLines : prev.instansi.misi,
        fungsiUtama: fungsiLines.length > 0 ? fungsiLines : prev.instansi.fungsiUtama,
        updatedAt: new Date().toISOString()
      }
    }));
    setShowEditInstansiModal(false);
    showToast('success', 'Profil Kantor Instansi berhasil diperbarui.');
  };

  const handleResetDefault = () => {
    if (!requireAdminAccess()) return;
    const fresh = getDefaultProfilKantorData();
    setProfileData(fresh);
    showToast('success', 'Profil Kantor dan Bagan Struktur Organisasi dikembalikan ke pengaturan awal.');
  };

  const { instansi } = profileData;

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <KatinganEmblem className="w-10 h-12 shrink-0" />
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Profil Perangkat Daerah · Kabupaten Katingan
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-0.5">
                Profil Kantor Dinas Lingkungan Hidup
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Informasi resmi Kantor Instansi dan Bagan Struktur Organisasi beserta foto pimpinan dan kepala bidang DLH Kabupaten Katingan.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>Cetak Profil</span>
            </button>
            {isAdmin ? (
              <button
                type="button"
                onClick={handleResetDefault}
                title="Kembalikan profil ke data standar"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                <span>Reset Default</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenLogin?.()}
                title="Login Admin DLH untuk mengedit profil, bagan struktur, atau foto"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-xs font-semibold text-amber-900 transition-colors cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-amber-700" />
                <span>Login Admin untuk Edit</span>
              </button>
            )}
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 no-print">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSubTab('instansi')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                subTab === 'instansi'
                  ? 'bg-[#0d5c3a] text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>1. Kantor Instansi</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('struktur')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                subTab === 'struktur'
                  ? 'bg-[#0d5c3a] text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Network className="w-4 h-4" />
              <span>2. Bagan Struktur Organisasi &amp; Upload Foto</span>
              <span
                className={`text-[11px] font-mono tabular-nums ${
                  subTab === 'struktur' ? 'text-emerald-200' : 'text-slate-500'
                }`}
              >
                ({fotoUploadedCount}/{profileData.struktur.length} Foto)
              </span>
            </button>
          </div>

          <div className="text-xs text-slate-500 font-mono tabular-nums">
            {profileData.struktur.length} Jabatan Struktural
          </div>
        </div>
      </div>

      {/* Inline Feedback Notification */}
      {notice && (
        <div
          className={`px-4 py-2.5 rounded-xl border flex items-center justify-between text-xs font-medium no-print ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* =========================================================
          1. KANTOR INSTANSI
         ========================================================= */}
      {subTab === 'instansi' && (
        <div className="space-y-5">
          {/* Top Grid: Identitas + Foto Gedung Kantor */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: Foto Gedung Kantor */}
            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Gedung Kantor Instansi
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Dokumentasi tampak depan kantor DLH Kab. Katingan
                  </p>
                </div>
                <div className="flex items-center gap-1.5 no-print">
                  {isAdmin ? (
                    <>
                      <label
                        htmlFor="upload-foto-gedung-kantor"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold cursor-pointer transition-colors"
                      >
                        <Upload className="w-3 h-3" />
                        <span>{instansi.fotoKantorDataUrl ? 'Ganti Foto' : 'Upload Foto'}</span>
                      </label>
                      <input
                        id="upload-foto-gedung-kantor"
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUploadKantorPhoto(f);
                          e.currentTarget.value = '';
                        }}
                      />
                      {instansi.fotoKantorDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setProfileData((prev) => ({
                              ...prev,
                              instansi: { ...prev.instansi, fotoKantorDataUrl: undefined }
                            }))
                          }
                          title="Hapus Foto Kantor"
                          className="p-1.5 rounded-md border border-slate-200 text-slate-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenLogin?.()}
                      title="Login Admin DLH untuk mengunggah atau mengganti foto gedung kantor"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-amber-200 bg-amber-50 hover:bg-amber-100 text-[11px] font-semibold text-amber-800 cursor-pointer"
                    >
                      <Lock className="w-3 h-3" />
                      <span>Admin</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="relative flex-1 min-h-[240px] bg-slate-100 flex items-center justify-center">
                {instansi.fotoKantorDataUrl ? (
                  <img
                    src={instansi.fotoKantorDataUrl}
                    alt={`Gedung ${instansi.namaInstansi}`}
                    className="w-full h-72 object-cover"
                  />
                ) : (
                  <div className="p-6 text-center space-y-2.5 max-w-xs">
                    <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <div className="text-xs font-bold text-slate-800">
                      Foto Gedung Kantor Belum Diunggah
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      {isAdmin
                        ? 'Klik tombol Upload Foto di kanan atas kartu ini untuk menampilkan foto resmi kantor Dinas Lingkungan Hidup Kabupaten Katingan.'
                        : 'Foto resmi gedung kantor Dinas Lingkungan Hidup Kabupaten Katingan dapat diunggah oleh Administrator DLH.'}
                    </p>
                  </div>
                )}
                {uploadingKantorPhoto && (
                  <div className="absolute inset-0 bg-white/80 flex items-center justify-center text-xs font-bold text-emerald-700">
                    Memproses gambar...
                  </div>
                )}
              </div>

              <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-600">
                Motto Pelayanan:{' '}
                <span className="font-semibold text-emerald-800">“{instansi.mottoPelayanan}”</span>
              </div>
            </div>

            {/* Right: Data Identitas & Kontak Kantor Instansi */}
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Identitas &amp; Alamat Kantor Instansi
                  </h3>
                  <p className="text-xs text-slate-500">
                    {instansi.pemerintahDaerah} · {instansi.tipePerangkatDaerah}
                  </p>
                </div>
                {isAdmin ? (
                  <button
                    type="button"
                    onClick={handleOpenEditInstansi}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer shrink-0 no-print"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-slate-500" />
                    <span>Edit Profil Kantor</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenLogin?.()}
                    title="Login Admin untuk mengedit profil kantor"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-xs font-semibold text-amber-800 transition-colors cursor-pointer shrink-0 no-print"
                  >
                    <Lock className="w-3.5 h-3.5 text-amber-700" />
                    <span>Terkunci (Admin)</span>
                  </button>
                )}
              </div>

              <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs flex-1">
                <div className="sm:col-span-2 pb-3 border-b border-slate-100">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Nama Resmi Instansi
                  </div>
                  <div className="text-base font-black text-slate-900 mt-0.5">
                    {instansi.namaInstansi}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Singkatan: <span className="font-semibold text-slate-800">{instansi.singkatan}</span> · Pemerintah Provinsi {instansi.provinsi}
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Alamat Lengkap
                    </div>
                    <div className="text-slate-800 font-medium mt-0.5 leading-relaxed">
                      {instansi.alamat}
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      {instansi.kecamatanKota}, {instansi.provinsi}{' '}
                      <span className="font-mono tabular-nums">{instansi.kodePos}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Jam Operasional Layanan
                    </div>
                    <div className="text-slate-800 font-medium font-mono tabular-nums mt-0.5 leading-relaxed">
                      {instansi.jamPelayanan}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Telepon Kantor
                    </div>
                    <div className="text-slate-800 font-semibold font-mono tabular-nums mt-0.5">
                      {instansi.telepon}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Surat Elektronik &amp; Website
                    </div>
                    <div className="text-slate-800 font-medium mt-0.5">
                      {instansi.email}
                    </div>
                    <div className="flex items-center gap-1 text-emerald-700 font-mono text-[11px] mt-0.5">
                      <Globe className="w-3 h-3" />
                      <span>{instansi.website}</span>
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-2 pt-3 border-t border-slate-100 flex items-start gap-2.5">
                  <Scale className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Dasar Hukum Pembentukan
                    </div>
                    <div className="text-slate-700 mt-0.5 leading-relaxed">
                      {instansi.dasarHukum}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Grid: Visi, Misi, Tugas Pokok & Fungsi */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Visi & Misi */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 space-y-4">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  Visi Pelayanan Lingkungan Hidup
                </h3>
                <p className="text-sm font-semibold text-slate-900 mt-1.5 leading-relaxed bg-emerald-50/60 border border-emerald-200 rounded-lg p-3.5">
                  “{instansi.visi}”
                </p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                  Misi Strategis
                </h3>
                <ol className="space-y-2 text-xs text-slate-700">
                  {instansi.misi.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded bg-slate-100 border border-slate-200 text-slate-700 font-mono tabular-nums font-bold flex items-center justify-center shrink-0 text-[11px]">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed pt-0.5">{item}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* Tugas Pokok & Fungsi */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 space-y-4">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Tugas Pokok Dinas</span>
                </h3>
                <p className="text-xs text-slate-700 mt-1.5 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                  {instansi.tugasPokok}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                  Fungsi Utama Penyelenggaraan
                </h3>
                <ul className="space-y-2 text-xs text-slate-700">
                  {instansi.fungsiUtama.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono tabular-nums font-bold flex items-center justify-center shrink-0 text-[11px]">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed pt-0.5">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          2. BAGAN STRUKTUR ORGANISASI BESERTA UPLOAD FOTO
         ========================================================= */}
      {subTab === 'struktur' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-4 sm:p-6 space-y-6">
          {/* Org Chart Title Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                Bagan Struktur Organisasi Dinas Lingkungan Hidup Kabupaten Katingan
              </h3>
            </div>
            <div className="text-xs font-mono tabular-nums text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg shrink-0">
              Foto Terunggah: {fotoUploadedCount} / {profileData.struktur.length}
            </div>
          </div>

          {/* Hierarchical Visual Organization Chart */}
          <div className="overflow-x-auto pb-2">
            <div className="min-w-[300px]">
              {/* LEVEL 1: KEPALA DINAS */}
              {kepalaDinas && (
                <div className="flex flex-col items-center">
                  <StrukturNodeCard
                    node={kepalaDinas}
                    variant="primary"
                    isAdmin={isAdmin}
                    onOpenLogin={onOpenLogin}
                    onUploadPhoto={handleUploadNodePhoto}
                    onRemovePhoto={handleRemoveNodePhoto}
                    onEditNode={handleOpenEditNode}
                    uploadingId={uploadingId}
                  />
                  {/* Vertical main trunk below Kepala Dinas */}
                  <div className="w-0.5 h-8 bg-slate-300" />
                </div>
              )}

              {/* LEVEL 2: SEKRETARIAT BRANCH (Right-side branch off the main vertical trunk on lg+) */}
              <div className="relative">
                {/* Main vertical spine running through Level 2 down to Level 3 (Desktop) */}
                <div className="hidden lg:block absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-0.5 bg-slate-300" />

                <div className="grid grid-cols-1 lg:grid-cols-12 items-start">
                  {/* Left placeholder on lg so Sekretaris sits neatly on the right side like standard Gov org charts */}
                  <div className="hidden lg:block lg:col-span-6" />

                  {/* Right Branch: Horizontal connector from spine to Sekretaris + Kasubbag children */}
                  <div className="lg:col-span-6 relative lg:pl-8 pb-6">
                    {/* Horizontal branch line from center trunk to Sekretaris box */}
                    <div className="hidden lg:block absolute left-0 top-12 w-8 h-0.5 bg-slate-300" />

                    <div className="bg-slate-50/70 rounded-xl border border-slate-200 p-4 space-y-4">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 text-center">
                        Sekretariat Dinas
                      </div>

                      {sekretaris && (
                        <div className="max-w-sm mx-auto">
                          <StrukturNodeCard
                            node={sekretaris}
                            variant="sekretariat"
                            isAdmin={isAdmin}
                            onOpenLogin={onOpenLogin}
                            onUploadPhoto={handleUploadNodePhoto}
                            onRemovePhoto={handleRemoveNodePhoto}
                            onEditNode={handleOpenEditNode}
                            uploadingId={uploadingId}
                          />
                        </div>
                      )}

                      {/* Vertical + Horizontal split from Sekretaris to the 2 Kasubbag */}
                      <div className="flex flex-col items-center">
                        <div className="w-0.5 h-5 bg-slate-300" />
                        <div className="hidden sm:block w-1/2 h-0.5 bg-slate-300" />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 relative">
                        {kasubbagUmum && (
                          <div className="flex flex-col items-center">
                            <div className="hidden sm:block w-0.5 h-3 bg-slate-300 -mt-4 mb-1" />
                            <StrukturNodeCard
                              node={kasubbagUmum}
                              variant="kasubbag"
                              isAdmin={isAdmin}
                              onOpenLogin={onOpenLogin}
                              onUploadPhoto={handleUploadNodePhoto}
                              onRemovePhoto={handleRemoveNodePhoto}
                              onEditNode={handleOpenEditNode}
                              uploadingId={uploadingId}
                            />
                          </div>
                        )}
                        {kasubbagKeuangan && (
                          <div className="flex flex-col items-center">
                            <div className="hidden sm:block w-0.5 h-3 bg-slate-300 -mt-4 mb-1" />
                            <StrukturNodeCard
                              node={kasubbagKeuangan}
                              variant="kasubbag"
                              isAdmin={isAdmin}
                              onOpenLogin={onOpenLogin}
                              onUploadPhoto={handleUploadNodePhoto}
                              onRemovePhoto={handleRemoveNodePhoto}
                              onEditNode={handleOpenEditNode}
                              uploadingId={uploadingId}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* LEVEL 3: 4 KEPALA BIDANG */}
              <div className="relative pt-2">
                {/* Horizontal Crossbar connecting the 4 Kepala Bidang on XL screens */}
                <div className="hidden xl:block mx-[12.5%] h-0.5 bg-slate-300" />

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 pt-3 xl:pt-0">
                  {bidangNodes.map((bidang) => (
                    <div key={bidang.id} className="flex flex-col items-center">
                      {/* Vertical tick down from crossbar to each Kabid card */}
                      <div className="hidden xl:block w-0.5 h-6 bg-slate-300" />
                      <StrukturNodeCard
                        node={bidang}
                        variant="kabid"
                        isAdmin={isAdmin}
                        onOpenLogin={onOpenLogin}
                        onUploadPhoto={handleUploadNodePhoto}
                        onRemovePhoto={handleRemoveNodePhoto}
                        onEditNode={handleOpenEditNode}
                        uploadingId={uploadingId}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* LEVEL 4: KELOMPOK JABATAN FUNGSIONAL TERTENTU (JFT) */}
              <div className="pt-6 mt-6 border-t border-dashed border-slate-300">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-800 uppercase tracking-wider">
                      Kelompok Jabatan Fungsional Tertentu (JFT)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Pejabat fungsional teknis yang dapat ditunjuk sebagai PPTK pada Program &amp; Kegiatan DLH.
                    </p>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={handleAddJftNode}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors cursor-pointer no-print"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Pejabat JFT</span>
                    </button>
                  )}
                </div>

                {jftNodes.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                    {jftNodes.map((jftNode) => (
                      <StrukturNodeCard
                        key={jftNode.id}
                        node={jftNode}
                        variant="jft"
                        isAdmin={isAdmin}
                        onOpenLogin={onOpenLogin}
                        onUploadPhoto={handleUploadNodePhoto}
                        onRemovePhoto={handleRemoveNodePhoto}
                        onEditNode={handleOpenEditNode}
                        onDeleteNode={
                          jftNode.id.startsWith('jft-') && jftNodes.length > 1
                            ? handleDeleteJftNode
                            : undefined
                        }
                        uploadingId={uploadingId}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-xs text-slate-500 bg-slate-50 rounded-lg border border-slate-200">
                    Belum ada data Pejabat Jabatan Fungsional Tertentu.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL EDIT DATA PEJABAT & UPLOAD FOTO
         ========================================================= */}
      {editingNode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto no-print">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Edit Data Pejabat &amp; Foto Struktur Organisasi
                </h3>
                <p className="text-xs text-slate-500">
                  Perubahan otomatis tersimpan pada Bagan Struktur Organisasi
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingNode(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNodeEdit} className="space-y-4">
              {/* Foto preview + Upload */}
              <div className="flex items-center gap-4 p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="w-20 h-24 rounded-lg border border-slate-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
                  {editFotoPreview ? (
                    <img
                      src={editFotoPreview}
                      alt="Preview Foto Pejabat"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-7 h-7 text-slate-400" />
                  )}
                </div>

                <div className="space-y-2 flex-1">
                  <div className="text-xs font-bold text-slate-800">
                    Foto Pejabat
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Format JPG, PNG, atau WebP. Gambar otomatis dioptimalkan agar tampilan cepat.
                  </p>
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="modal-upload-foto-pejabat"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{editFotoPreview ? 'Ganti Foto' : 'Pilih Foto'}</span>
                    </label>
                    <input
                      id="modal-upload-foto-pejabat"
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadNodePhoto(editingNode.id, f);
                        e.currentTarget.value = '';
                      }}
                    />
                    {editFotoPreview && (
                      <button
                        type="button"
                        onClick={() => handleRemoveNodePhoto(editingNode.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 text-xs font-semibold text-slate-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Jabatan
                  </label>
                  <input
                    type="text"
                    required
                    value={editJabatan}
                    onChange={(e) => setEditJabatan(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Eselon
                  </label>
                  <input
                    type="text"
                    value={editEselon}
                    onChange={(e) => setEditEselon(e.target.value)}
                    placeholder="Eselon III.b"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap &amp; Gelar Pejabat *
                </label>
                <input
                  type="text"
                  required
                  value={editNamaPejabat}
                  onChange={(e) => setEditNamaPejabat(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    NIP
                  </label>
                  <input
                    type="text"
                    value={editNip}
                    onChange={(e) => setEditNip(e.target.value)}
                    placeholder="19740512 199403 1 004"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Pangkat / Golongan
                  </label>
                  <input
                    type="text"
                    value={editPangkat}
                    onChange={(e) => setEditPangkat(e.target.value)}
                    placeholder="Pembina (IV/a)"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ringkasan Tugas Pokok
                </label>
                <textarea
                  rows={2}
                  value={editTugas}
                  onChange={(e) => setEditTugas(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingNode(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL EDIT PROFIL KANTOR INSTANSI
         ========================================================= */}
      {showEditInstansiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto no-print">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-2xl p-6 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Edit Profil Kantor Instansi DLH Kabupaten Katingan
                </h3>
                <p className="text-xs text-slate-500">
                  Perbarui identitas kantor, kontak layanan, visi/misi, dan tugas fungsi instansi
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEditInstansiModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveInstansi} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Instansi
                  </label>
                  <input
                    type="text"
                    required
                    value={instansiDraft.namaInstansi}
                    onChange={(e) => setInstansiDraft({ ...instansiDraft, namaInstansi: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tipe Perangkat Daerah
                  </label>
                  <input
                    type="text"
                    value={instansiDraft.tipePerangkatDaerah}
                    onChange={(e) => setInstansiDraft({ ...instansiDraft, tipePerangkatDaerah: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Alamat Kantor
                  </label>
                  <input
                    type="text"
                    required
                    value={instansiDraft.alamat}
                    onChange={(e) => setInstansiDraft({ ...instansiDraft, alamat: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kode Pos
                  </label>
                  <input
                    type="text"
                    value={instansiDraft.kodePos}
                    onChange={(e) => setInstansiDraft({ ...instansiDraft, kodePos: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Telepon
                  </label>
                  <input
                    type="text"
                    value={instansiDraft.telepon}
                    onChange={(e) => setInstansiDraft({ ...instansiDraft, telepon: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Resmi
                  </label>
                  <input
                    type="email"
                    value={instansiDraft.email}
                    onChange={(e) => setInstansiDraft({ ...instansiDraft, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Website
                  </label>
                  <input
                    type="text"
                    value={instansiDraft.website}
                    onChange={(e) => setInstansiDraft({ ...instansiDraft, website: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jam Pelayanan
                  </label>
                  <input
                    type="text"
                    value={instansiDraft.jamPelayanan}
                    onChange={(e) => setInstansiDraft({ ...instansiDraft, jamPelayanan: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Motto Pelayanan
                  </label>
                  <input
                    type="text"
                    value={instansiDraft.mottoPelayanan}
                    onChange={(e) => setInstansiDraft({ ...instansiDraft, mottoPelayanan: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Visi Pelayanan
                </label>
                <textarea
                  rows={2}
                  value={instansiDraft.visi}
                  onChange={(e) => setInstansiDraft({ ...instansiDraft, visi: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Misi Strategis (1 poin per baris)
                  </label>
                  <textarea
                    rows={4}
                    value={misiText}
                    onChange={(e) => setMisiText(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fungsi Utama (1 poin per baris)
                  </label>
                  <textarea
                    rows={4}
                    value={fungsiText}
                    onChange={(e) => setFungsiText(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tugas Pokok Dinas
                </label>
                <textarea
                  rows={2}
                  value={instansiDraft.tugasPokok}
                  onChange={(e) => setInstansiDraft({ ...instansiDraft, tugasPokok: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditInstansiModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                >
                  Simpan Profil Kantor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
