import React, { useState, useEffect } from 'react';
import {
  Users,
  UserCheck,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Search,
  Filter,
  Key,
  Mail,
  Phone,
  Briefcase,
  FileText,
  Trash2,
  Edit2,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  RefreshCw,
  Eye,
  EyeOff,
  X,
  ExternalLink,
  Shield,
  Lock,
  Unlock,
  SlidersHorizontal,
  Building2,
  CheckSquare,
  Square
} from 'lucide-react';
import { DLHUser, UserRole } from '../../types/dlh';
import {
  fetchUsersFromSupabase,
  saveUserToSupabase,
  deleteUserFromSupabase
} from '../../services/supabaseClient';
import {
  BIDANG_DLH_LIST,
  FORM_BIDANG_GROUPS,
  buildAllOpenPermissions,
  buildAllClosedPermissions,
  buildPermissionsForBidang,
  normalizeFormPermissions,
  countOpenForms
} from '../../constants/formPermissions';

interface UserManagementTabProps {
  isAdmin: boolean;
  isSuperAdmin?: boolean;
  userRole?: UserRole;
  canManageUsers?: boolean;
  onOpenLogin: () => void;
}

export const UserManagementTab: React.FC<UserManagementTabProps> = ({
  isAdmin,
  isSuperAdmin = false,
  userRole = 'user',
  canManageUsers,
  onOpenLogin
}) => {
  const hasUserManageAccess =
    canManageUsers !== undefined
      ? canManageUsers
      : isAdmin && (userRole === 'admin' || userRole === 'superadmin');
  const [users, setUsers] = useState<DLHUser[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isCloud, setIsCloud] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterBidang, setFilterBidang] = useState<string>('all');
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Modal State for Add / Edit
  const [showModal, setShowModal] = useState<boolean>(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [formData, setFormData] = useState<Partial<DLHUser>>({
    username: '',
    email: '',
    namaLengkap: '',
    nip: '',
    jabatan: '',
    namaBidang: BIDANG_DLH_LIST[0],
    role: 'operator',
    formPermissions: buildAllOpenPermissions(),
    password: '',
    status: 'aktif',
    telepon: ''
  });
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isCopiedSql, setIsCopiedSql] = useState<boolean>(false);

  // Quick Authority Checklist Modal State (Buka/Tutup per Bidang & Form)
  const [authorityTargetUser, setAuthorityTargetUser] = useState<DLHUser | null>(null);
  const [authorityDraft, setAuthorityDraft] = useState<Record<string, boolean>>({});
  const [authorityBidangDraft, setAuthorityBidangDraft] = useState<string>('');
  const [isSavingAuthority, setIsSavingAuthority] = useState<boolean>(false);

  const loadUsers = async () => {
    if (!hasUserManageAccess) {
      setUsers([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const res = await fetchUsersFromSupabase();
    setUsers(res.users);
    setIsCloud(res.isFromCloud);
    setLoading(false);
  };

  useEffect(() => {
    loadUsers();
  }, [hasUserManageAccess]);

  const handleOpenAdd = () => {
    if (!hasUserManageAccess) {
      onOpenLogin();
      return;
    }
    const defaultBidang = BIDANG_DLH_LIST[3]; // Pengendalian Pencemaran
    setModalMode('add');
    setFormData({
      id: `user-${Date.now()}`,
      username: '',
      email: '',
      namaLengkap: '',
      nip: '',
      jabatan: '',
      namaBidang: defaultBidang,
      role: 'operator',
      formPermissions: buildPermissionsForBidang(defaultBidang),
      password: '',
      status: 'aktif',
      telepon: ''
    });
    setShowPassword(false);
    setShowModal(true);
  };

  const handleOpenEdit = (user: DLHUser) => {
    if (!hasUserManageAccess) {
      onOpenLogin();
      return;
    }
    if (user.role === 'superadmin' && !isSuperAdmin) {
      setStatusMessage({
        text: 'Akun Super Administrator hanya dapat diubah oleh Super Administrator.',
        type: 'error'
      });
      setTimeout(() => setStatusMessage(null), 4000);
      return;
    }
    setModalMode('edit');
    setFormData({
      ...user,
      namaBidang: user.namaBidang || '',
      formPermissions: normalizeFormPermissions(user.formPermissions)
    });
    setShowPassword(false);
    setShowModal(true);
  };

  const handleOpenAuthorityModal = (user: DLHUser) => {
    if (!hasUserManageAccess) {
      onOpenLogin();
      return;
    }
    if (user.role === 'superadmin' || user.role === 'admin') {
      setStatusMessage({
        text: 'Akun Administrator dan Super Administrator memiliki otoritas penuh pada seluruh form.',
        type: 'info'
      });
      setTimeout(() => setStatusMessage(null), 4000);
      return;
    }
    setAuthorityTargetUser(user);
    setAuthorityBidangDraft(user.namaBidang || '');
    setAuthorityDraft(normalizeFormPermissions(user.formPermissions));
  };

  const handleSaveAuthorityModal = async () => {
    if (!authorityTargetUser || !hasUserManageAccess) return;
    setIsSavingAuthority(true);
    const updatedUser: DLHUser = {
      ...authorityTargetUser,
      namaBidang: authorityBidangDraft.trim() || undefined,
      formPermissions: normalizeFormPermissions(authorityDraft),
      updatedAt: new Date().toISOString()
    };
    const res = await saveUserToSupabase(updatedUser);
    setIsSavingAuthority(false);
    setAuthorityTargetUser(null);
    setStatusMessage({
      text: `Otoritas form (buka/tutup) untuk ${updatedUser.namaLengkap} diperbarui. ${res.message}`,
      type: 'success'
    });
    await loadUsers();
    setTimeout(() => setStatusMessage(null), 4500);
  };

  const handleDelete = async (user: DLHUser) => {
    if (!hasUserManageAccess) {
      onOpenLogin();
      return;
    }
    if (user.username === 'admin' || user.role === 'superadmin') {
      setStatusMessage({
        text: 'Akun Super Administrator utama tidak dapat dihapus demi keamanan sistem.',
        type: 'error'
      });
      setTimeout(() => setStatusMessage(null), 4000);
      return;
    }
    if (!confirm(`Hapus akun pengguna "${user.namaLengkap}" (${user.username})?`)) {
      return;
    }
    const res = await deleteUserFromSupabase(user.id);
    setStatusMessage({ text: res.message, type: 'info' });
    await loadUsers();
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleToggleStatus = async (user: DLHUser) => {
    if (!hasUserManageAccess) {
      onOpenLogin();
      return;
    }
    if (user.username === 'admin' || (user.role === 'superadmin' && !isSuperAdmin)) {
      setStatusMessage({
        text: 'Status akun Super Administrator tidak dapat diubah.',
        type: 'error'
      });
      setTimeout(() => setStatusMessage(null), 4000);
      return;
    }
    const newStatus = user.status === 'aktif' ? 'nonaktif' : 'aktif';
    const updated: DLHUser = { ...user, status: newStatus };
    const res = await saveUserToSupabase(updated);
    setStatusMessage({
      text: `Status ${user.namaLengkap} diubah menjadi ${newStatus.toUpperCase()}. (${res.message})`,
      type: 'success'
    });
    await loadUsers();
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasUserManageAccess) {
      onOpenLogin();
      return;
    }
    if (!formData.username || !formData.email || !formData.namaLengkap) {
      setStatusMessage({
        text: 'Mohon lengkapi username, email, dan nama lengkap.',
        type: 'error'
      });
      setTimeout(() => setStatusMessage(null), 4000);
      return;
    }

    const targetRole = (formData.role as UserRole) || 'operator';
    if (targetRole === 'superadmin' && !isSuperAdmin) {
      setStatusMessage({
        text: 'Hanya Super Administrator yang dapat membuat atau menetapkan peran Super Admin.',
        type: 'error'
      });
      setTimeout(() => setStatusMessage(null), 4000);
      return;
    }

    const payload: DLHUser = {
      id: formData.id || `user-${Date.now()}`,
      username: formData.username.trim().toLowerCase(),
      email: formData.email.trim().toLowerCase(),
      namaLengkap: formData.namaLengkap.trim(),
      nip: formData.nip?.trim() || undefined,
      jabatan: formData.jabatan?.trim() || undefined,
      namaBidang: formData.namaBidang?.trim() || undefined,
      role: targetRole,
      formPermissions:
        targetRole === 'superadmin' || targetRole === 'admin'
          ? buildAllOpenPermissions()
          : normalizeFormPermissions(formData.formPermissions),
      password: formData.password || 'admin123',
      status: (formData.status as 'aktif' | 'nonaktif') || 'aktif',
      telepon: formData.telepon?.trim() || undefined,
      updatedAt: new Date().toISOString()
    };

    const res = await saveUserToSupabase(payload);
    setShowModal(false);
    setStatusMessage({ text: res.message, type: 'success' });
    await loadUsers();
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const copyUserTableSql = () => {
    const sql = `-- Script Pembuatan / Migrasi Tabel dlh_users di Supabase SQL Editor
CREATE TABLE IF NOT EXISTS dlh_users (
    id VARCHAR(100) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    nama_lengkap VARCHAR(200) NOT NULL,
    nip VARCHAR(50),
    jabatan VARCHAR(150),
    nama_bidang VARCHAR(200),
    role VARCHAR(50) NOT NULL DEFAULT 'operator',
    form_permissions JSONB DEFAULT '{}'::jsonb,
    password_hash VARCHAR(255) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'aktif',
    telepon VARCHAR(50),
    last_login TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_users ADD COLUMN IF NOT EXISTS nama_bidang VARCHAR(200);
ALTER TABLE dlh_users ADD COLUMN IF NOT EXISTS form_permissions JSONB DEFAULT '{}'::jsonb;

-- RLS & Policy
ALTER TABLE dlh_users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public Read Users" ON dlh_users;
DROP POLICY IF EXISTS "Allow All Users" ON dlh_users;
CREATE POLICY "Allow All Users" ON dlh_users FOR ALL USING (true) WITH CHECK (true);

-- Seed Data Awal
INSERT INTO dlh_users (id, username, email, nama_lengkap, nip, jabatan, nama_bidang, role, form_permissions, password_hash, status, telepon)
VALUES
    ('user-admin-1', 'admin', 'indrah1981@gmail.com', 'Indra (Super Administrator)', '19810815 200501 1 003', 'Pranata Komputer / Super Admin DLH', 'Sekretariat (Umum, Kepegawaian, Keuangan & Pelaporan)', 'superadmin', '{}'::jsonb, '123indrairfan123', 'aktif', '0812-3456-7890'),
    ('user-admin-2', 'dlh_admin', 'admin@dlhkatingan.go.id', 'Administrator Kinerja DLH', '19790412 200604 1 008', 'Staff Perencanaan & Evaluasi Kinerja', 'Sekretariat (Umum, Kepegawaian, Keuangan & Pelaporan)', 'admin', '{}'::jsonb, 'admin123', 'aktif', '0852-9876-5432'),
    ('user-op-1', 'operator_lingkungan', 'operator@dlhkatingan.go.id', 'Operator Pengendalian Pencemaran', '19851120 201001 2 005', 'Pengawas Lingkungan Hidup Ahli Pertama', 'Bidang Pengendalian Pencemaran dan Kerusakan Lingkungan', 'operator', '{"iklh":true,"ika":true,"iku":true,"peta":true,"profil-kantor":false,"program":false,"realisasi-anggaran":false,"evaluasi":false,"iktl":false,"tata-lingkungan":false,"dokumen-pemkab":false,"ikps":false,"lb3":false,"pengawasan":false,"pengaduan":false}'::jsonb, 'operator123', 'aktif', '0813-1122-3344'),
    ('user-guest-1', 'tamu_katingan', 'tamu@katingankab.go.id', 'Pengunjung Publik & OPD Terkait', NULL, 'Masyarakat / Tamu Pemantau', 'Umum / Publik', 'user', '{}'::jsonb, 'tamu123', 'aktif', NULL)
ON CONFLICT (username) DO NOTHING;
`;
    navigator.clipboard.writeText(sql);
    setIsCopiedSql(true);
    setTimeout(() => setIsCopiedSql(false), 2500);
  };

  // Filtered list
  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.namaLengkap.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.namaBidang && u.namaBidang.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (u.nip && u.nip.includes(searchQuery));
    const matchesRole = filterRole === 'all' || u.role === filterRole;
    const matchesStatus = filterStatus === 'all' || u.status === filterStatus;
    const matchesBidang =
      filterBidang === 'all' ||
      (u.namaBidang || '').toLowerCase() === filterBidang.toLowerCase();
    return matchesSearch && matchesRole && matchesStatus && matchesBidang;
  });

  const countSuperAdmin = users.filter((u) => u.role === 'superadmin').length;
  const countAdmin = users.filter((u) => u.role === 'admin').length;
  const countOperator = users.filter((u) => u.role === 'operator').length;
  const countUser = users.filter((u) => u.role === 'user').length;

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'superadmin':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-200">
            <Shield className="w-3 h-3 text-purple-600" />
            Super Admin
          </span>
        );
      case 'admin':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <ShieldCheck className="w-3 h-3 text-emerald-600" />
            Administrator
          </span>
        );
      case 'operator':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
            <Briefcase className="w-3 h-3 text-blue-600" />
            Operator Form
          </span>
        );
      case 'user':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            <UserCheck className="w-3 h-3 text-slate-500" />
            Pengunjung (Read-Only)
          </span>
        );
    }
  };

  if (!hasUserManageAccess) {
    return (
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-8 sm:p-10 text-center max-w-xl mx-auto my-8">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto mb-4">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">
          Akses Terbatas — Khusus Admin & Super Admin
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
          Akun dengan peran <strong>User / Pengunjung</strong> maupun <strong>Operator</strong> tidak dapat melihat daftar akun lain, menambah akun, atau mengubah akun pengguna. Silakan login menggunakan akun <strong>Administrator</strong> atau <strong>Super Administrator</strong> untuk mengelola pengguna.
        </p>
        <div className="mt-6">
          <button
            onClick={onOpenLogin}
            className="px-5 py-2.5 text-xs font-bold text-white bg-[#0d5c3a] hover:bg-[#09472d] rounded-xl transition-colors inline-flex items-center gap-2 shadow-sm"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Login Admin / Super Admin</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                  Manajemen Pengguna & Administrator
                </h2>
                <span
                  className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full border ${
                    isCloud
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      : 'bg-amber-50 text-amber-700 border-amber-300'
                  }`}
                >
                  {isCloud ? 'Supabase Cloud' : 'Lokal / Cache'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Kelola hak akses operator, administrator, dan peran pengguna sistem DLH Kabupaten Katingan (Tabel <code>dlh_users</code>).
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={copyUserTableSql}
            title="Salin SQL khusus tabel dlh_users untuk dijalankan di Supabase SQL Editor"
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-xl transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            {isCopiedSql ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-600" />}
            <span>{isCopiedSql ? 'SQL Tersalin!' : 'Salin SQL dlh_users'}</span>
          </button>

          <button
            onClick={loadUsers}
            disabled={loading}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-300 rounded-xl transition-colors disabled:opacity-50"
            title="Muat ulang dari Supabase"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleOpenAdd}
            className="px-4 py-2 text-xs font-bold text-white bg-[#0d5c3a] hover:bg-[#09472d] rounded-xl transition-colors flex items-center gap-2 shadow-xs"
          >
            <UserPlus className="w-4 h-4" />
            <span>Tambah Pengguna</span>
          </button>
        </div>
      </div>

      {/* Status Message Notification */}
      {statusMessage && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs animate-in fade-in ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : statusMessage.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-blue-50 border-blue-200 text-blue-900'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Pengguna</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 mt-1">{users.length}</div>
          <span className="text-[11px] text-slate-400">Terdaftar di sistem</span>
        </div>

        <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-purple-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-purple-700 font-semibold">
            <span>Super Administrator</span>
            <Shield className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-purple-900 mt-1">{countSuperAdmin}</div>
          <span className="text-[11px] text-purple-600/80">Akses penuh sistem</span>
        </div>

        <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-emerald-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-emerald-700 font-semibold">
            <span>Administrator Kinerja</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-emerald-900 mt-1">{countAdmin}</div>
          <span className="text-[11px] text-emerald-600/80">Input target & laporan DPA</span>
        </div>

        <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-blue-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-blue-700 font-semibold">
            <span>Operator & Pengunjung</span>
            <UserCheck className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-blue-900 mt-1">{countOperator + countUser}</div>
          <span className="text-[11px] text-blue-600/80">Operator lapangan & publik</span>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nama pengguna, username, email, bidang, atau NIP..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterBidang}
            onChange={(e) => setFilterBidang(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:ring-2 focus:ring-emerald-500 outline-none max-w-[230px]"
          >
            <option value="all">Semua Bidang DLH</option>
            {BIDANG_DLH_LIST.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
            <option value="Umum / Publik">Umum / Publik</option>
          </select>

          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:ring-2 focus:ring-emerald-500 outline-none"
          >
            <option value="all">Semua Peran (Role)</option>
            <option value="superadmin">Super Administrator</option>
            <option value="admin">Administrator</option>
            <option value="operator">Operator Form</option>
            <option value="user">Pengunjung (User)</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:ring-2 focus:ring-emerald-500 outline-none"
          >
            <option value="all">Semua Status</option>
            <option value="aktif">Aktif</option>
            <option value="nonaktif">Nonaktif</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <th className="py-3 px-4">Pengguna & Akun</th>
                <th className="py-3 px-4">Nama Bidang, Jabatan & NIP</th>
                <th className="py-3 px-4">Peran (Role)</th>
                <th className="py-3 px-4">Otoritas Form (Buka/Tutup)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Kontak</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-emerald-600 mb-2" />
                    <span>Memuat data pengguna dari Supabase...</span>
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Tidak ditemukan pengguna yang sesuai dengan kriteria pencarian.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const summary = countOpenForms(u.formPermissions);
                  const isFullAdmin = u.role === 'superadmin' || u.role === 'admin';
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700 text-sm shrink-0">
                            {u.namaLengkap.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-1.5">
                              <span>{u.namaLengkap}</span>
                              {u.username === 'admin' && (
                                <span className="text-[10px] bg-purple-100 text-purple-800 font-semibold px-1.5 py-0.2 rounded">
                                  Utama
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono mt-0.5 flex items-center gap-2">
                              <span>@{u.username}</span>
                              <span>•</span>
                              <span className="text-slate-400 truncate max-w-[150px]">{u.email}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-slate-600 max-w-[260px]">
                        {u.namaBidang && (
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 mb-1 rounded-md text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                            <Building2 className="w-3 h-3 text-teal-600 shrink-0" />
                            <span className="truncate max-w-[220px]" title={u.namaBidang}>
                              {u.namaBidang}
                            </span>
                          </div>
                        )}
                        <div className="font-medium text-slate-800">{u.jabatan || '-'}</div>
                        <div className="text-[11px] font-mono text-slate-400">{u.nip || 'Non-PNS'}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        {getRoleBadge(u.role)}
                      </td>

                      <td className="py-3.5 px-4">
                        {isFullAdmin ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <Unlock className="w-3 h-3 text-emerald-600" />
                            <span>Semua Form Terbuka</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenAuthorityModal(u)}
                            title="Klik untuk membuka checklist otoritas aktif (buka/tutup) per bidang & form"
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                              summary.open === 0
                                ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                : summary.open === summary.total
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100'
                            }`}
                          >
                            <SlidersHorizontal className="w-3 h-3" />
                            <span>
                              {summary.open} / {summary.total} Form Buka
                            </span>
                          </button>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => handleToggleStatus(u)}
                          title="Klik untuk mengubah status aktif/nonaktif"
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-colors ${
                            u.status === 'aktif'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                              : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${u.status === 'aktif' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                          <span>{u.status === 'aktif' ? 'Aktif' : 'Nonaktif'}</span>
                        </button>
                      </td>

                      <td className="py-3.5 px-4 text-slate-600 text-[11px]">
                        <div>{u.telepon || '-'}</div>
                        {u.lastLogin && (
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Login: {new Date(u.lastLogin).toLocaleDateString('id-ID')}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {!isFullAdmin && (
                            <button
                              onClick={() => handleOpenAuthorityModal(u)}
                              className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Atur Checklist Otoritas Form (Buka/Tutup)"
                            >
                              <SlidersHorizontal className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleOpenEdit(u)}
                            className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Edit Pengguna"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(u)}
                            disabled={u.username === 'admin' || u.role === 'superadmin'}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400"
                            title="Hapus Pengguna"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit User Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-gradient-to-r from-[#0d5c3a] to-[#084229] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                  <UserPlus className="w-4 h-4 text-emerald-300" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base">
                    {modalMode === 'add' ? 'Tambah Pengguna Baru' : 'Perbarui Data Pengguna'}
                  </h3>
                  <p className="text-[11px] text-emerald-100">
                    Simpan Nama Bidang & Checklist Otoritas Form ke <code>dlh_users</code>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmitForm} className="p-5 space-y-3.5 text-xs overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Username Akun *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="contoh: budi_dlh"
                    value={formData.username || ''}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Email Pengguna *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="budi@dlhkatingan.go.id"
                    value={formData.email || ''}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nama Lengkap & Gelar *
                </label>
                <input
                  type="text"
                  required
                  placeholder="contoh: Budi Setiawan, S.T."
                  value={formData.namaLengkap || ''}
                  onChange={(e) => setFormData({ ...formData, namaLengkap: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    NIP (Jika PNS)
                  </label>
                  <input
                    type="text"
                    placeholder="19850101 201001 1 005"
                    value={formData.nip || ''}
                    onChange={(e) => setFormData({ ...formData, nip: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Jabatan / Instansi
                  </label>
                  <input
                    type="text"
                    placeholder="contoh: Pengawas Lingkungan Hidup"
                    value={formData.jabatan || ''}
                    onChange={(e) => setFormData({ ...formData, jabatan: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>

              {/* Nama Bidang DLH */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-semibold text-slate-800 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-emerald-700" />
                    <span>
                      Nama Bidang {formData.role === 'operator' ? 'Operator *' : '/ Unit Kerja'}
                    </span>
                  </label>
                  {formData.namaBidang &&
                    BIDANG_DLH_LIST.includes(formData.namaBidang) &&
                    (formData.role === 'operator' || formData.role === 'user') && (
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            formPermissions: buildPermissionsForBidang(formData.namaBidang || '')
                          })
                        }
                        className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-100 hover:bg-emerald-200 px-2 py-0.5 rounded-md transition-colors"
                      >
                        Sesuaikan Form Bidang Ini
                      </button>
                    )}
                </div>
                <select
                  value={
                    !formData.namaBidang
                      ? ''
                      : BIDANG_DLH_LIST.includes(formData.namaBidang) ||
                        formData.namaBidang === 'Umum / Publik'
                      ? formData.namaBidang
                      : '__custom__'
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '__custom__') {
                      setFormData({ ...formData, namaBidang: 'Bidang Khusus / UPTD' });
                    } else {
                      const nextPerms =
                        modalMode === 'add' && formData.role === 'operator' && BIDANG_DLH_LIST.includes(val)
                          ? buildPermissionsForBidang(val)
                          : formData.formPermissions;
                      setFormData({
                        ...formData,
                        namaBidang: val,
                        formPermissions: nextPerms
                      });
                    }
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none bg-white font-medium"
                >
                  <option value="">-- Pilih Nama Bidang DLH Kab. Katingan --</option>
                  {BIDANG_DLH_LIST.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                  <option value="Umum / Publik">Umum / Publik</option>
                  <option value="__custom__">Lainnya (Ketik Nama Bidang Sendiri)</option>
                </select>
                {formData.namaBidang &&
                  !BIDANG_DLH_LIST.includes(formData.namaBidang) &&
                  formData.namaBidang !== 'Umum / Publik' && (
                    <input
                      type="text"
                      placeholder="Ketik nama bidang atau unit kerja..."
                      value={formData.namaBidang}
                      onChange={(e) => setFormData({ ...formData, namaBidang: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
                    />
                  )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Peran / Hak Akses (Role) *
                  </label>
                  <select
                    value={formData.role || 'operator'}
                    onChange={(e) => {
                      const nextRole = e.target.value as UserRole;
                      setFormData({
                        ...formData,
                        role: nextRole,
                        formPermissions:
                          nextRole === 'superadmin' || nextRole === 'admin'
                            ? buildAllOpenPermissions()
                            : normalizeFormPermissions(formData.formPermissions)
                      });
                    }}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none bg-white font-medium"
                  >
                    {isSuperAdmin && (
                      <option value="superadmin">Super Administrator (Akses Penuh)</option>
                    )}
                    <option value="admin">Administrator (Input & Kelola Akun)</option>
                    <option value="operator">Operator Form (Sesuai Bidang)</option>
                    <option value="user">User / Pengunjung (Read-Only)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Status Akun
                  </label>
                  <select
                    value={formData.status || 'aktif'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as 'aktif' | 'nonaktif' })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none bg-white font-medium"
                  >
                    <option value="aktif">Aktif (Dapat Login)</option>
                    <option value="nonaktif">Nonaktif (Dibekukan)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Kata Sandi (Password) *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Minimal 6 karakter"
                      value={formData.password || ''}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full px-3 py-2 pr-10 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nomor Telepon / WhatsApp
                  </label>
                  <input
                    type="text"
                    placeholder="contoh: 0812-3456-7890"
                    value={formData.telepon || ''}
                    onChange={(e) => setFormData({ ...formData, telepon: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>

              {/* Checklist Otoritas Aktif (Buka / Tutup) Form per Bidang */}
              {(formData.role === 'operator' || formData.role === 'user') && (
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/70">
                  <div className="px-3.5 py-2.5 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-800 flex items-center gap-1.5">
                        <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Checklist Otoritas Aktif Form (Buka / Tutup) per Bidang</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Centang <strong>Buka</strong> untuk mengaktifkan akses form, atau hilangkan centang (<strong>Tutup</strong>) untuk mengunci form.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({ ...formData, formPermissions: buildAllOpenPermissions() })
                        }
                        className="px-2 py-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 rounded-lg transition-colors"
                      >
                        Buka Semua
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({ ...formData, formPermissions: buildAllClosedPermissions() })
                        }
                        className="px-2 py-1 text-[10px] font-bold text-rose-800 bg-rose-100 hover:bg-rose-200 rounded-lg transition-colors"
                      >
                        Tutup Semua
                      </button>
                    </div>
                  </div>

                  <div className="p-3 space-y-2.5 max-h-64 overflow-y-auto">
                    {FORM_BIDANG_GROUPS.map((group) => {
                      const currentPerms = normalizeFormPermissions(formData.formPermissions);
                      const openCount = group.forms.filter((f) => currentPerms[f.id]).length;
                      const allGroupOpen = openCount === group.forms.length;
                      return (
                        <div
                          key={group.bidang}
                          className="bg-white border border-slate-200 rounded-lg overflow-hidden"
                        >
                          <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-2">
                            <span className="font-bold text-[11px] text-slate-800">
                              {group.bidang}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const nextPerms = { ...currentPerms };
                                for (const f of group.forms) {
                                  nextPerms[f.id] = !allGroupOpen;
                                }
                                setFormData({ ...formData, formPermissions: nextPerms });
                              }}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                                allGroupOpen
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                              }`}
                            >
                              {allGroupOpen ? 'Tutup Bidang' : 'Buka Bidang'} ({openCount}/{group.forms.length})
                            </button>
                          </div>
                          <div className="divide-y divide-slate-100">
                            {group.forms.map((formItem) => {
                              const isOpenForm = Boolean(currentPerms[formItem.id]);
                              return (
                                <label
                                  key={formItem.id}
                                  className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-slate-50 cursor-pointer select-none"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <input
                                      type="checkbox"
                                      checked={isOpenForm}
                                      onChange={(e) => {
                                        const nextPerms = {
                                          ...currentPerms,
                                          [formItem.id]: e.target.checked
                                        };
                                        setFormData({ ...formData, formPermissions: nextPerms });
                                      }}
                                      className="rounded text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5 shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <div className="font-semibold text-slate-800 text-[11px] truncate">
                                        {formItem.label}
                                      </div>
                                      <div className="text-[10px] text-slate-400 truncate">
                                        {formItem.description}
                                      </div>
                                    </div>
                                  </div>
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 border ${
                                      isOpenForm
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : 'bg-rose-50 text-rose-700 border-rose-200'
                                    }`}
                                  >
                                    {isOpenForm ? (
                                      <>
                                        <Unlock className="w-2.5 h-2.5" />
                                        <span>Buka</span>
                                      </>
                                    ) : (
                                      <>
                                        <Lock className="w-2.5 h-2.5" />
                                        <span>Tutup</span>
                                      </>
                                    )}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#0d5c3a] hover:bg-[#09472d] rounded-xl shadow-xs"
                >
                  {modalMode === 'add' ? 'Simpan Pengguna' : 'Perbarui Pengguna'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Checklist Otoritas Aktif (Buka / Tutup) Modal */}
      {authorityTargetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            {/* Header */}
            <div className="p-4 sm:p-5 bg-gradient-to-r from-[#0d5c3a] to-[#084229] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
                  <SlidersHorizontal className="w-4 h-4 text-emerald-300" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base">
                    Checklist Otoritas Form (Buka / Tutup)
                  </h3>
                  <p className="text-[11px] text-emerald-100">
                    {authorityTargetUser.namaLengkap} (@{authorityTargetUser.username}) ·{' '}
                    {authorityTargetUser.role === 'operator' ? 'Operator Form' : 'User / Pengunjung'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAuthorityTargetUser(null)}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
              {/* Nama Bidang */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Nama Bidang {authorityTargetUser.role === 'operator' ? 'Operator' : 'Pengguna'}</span>
                  </label>
                  {authorityBidangDraft && BIDANG_DLH_LIST.includes(authorityBidangDraft) && (
                    <button
                      type="button"
                      onClick={() => setAuthorityDraft(buildPermissionsForBidang(authorityBidangDraft))}
                      className="px-2.5 py-1 text-[11px] font-bold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 rounded-lg transition-colors"
                    >
                      Buka Form Sesuai Bidang Ini
                    </button>
                  )}
                </div>
                <select
                  value={
                    !authorityBidangDraft
                      ? ''
                      : BIDANG_DLH_LIST.includes(authorityBidangDraft) ||
                        authorityBidangDraft === 'Umum / Publik'
                      ? authorityBidangDraft
                      : '__custom__'
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    setAuthorityBidangDraft(val === '__custom__' ? 'Bidang Khusus / UPTD' : val);
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none bg-white font-medium"
                >
                  <option value="">-- Pilih Nama Bidang DLH Kab. Katingan --</option>
                  {BIDANG_DLH_LIST.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                  <option value="Umum / Publik">Umum / Publik</option>
                  <option value="__custom__">Lainnya (Ketik Nama Bidang Sendiri)</option>
                </select>
                {authorityBidangDraft &&
                  !BIDANG_DLH_LIST.includes(authorityBidangDraft) &&
                  authorityBidangDraft !== 'Umum / Publik' && (
                    <input
                      type="text"
                      value={authorityBidangDraft}
                      onChange={(e) => setAuthorityBidangDraft(e.target.value)}
                      placeholder="Ketik nama bidang..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
                    />
                  )}
              </div>

              {/* Bulk Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50/70 border border-emerald-200 rounded-xl p-3">
                <div className="text-[11px] text-emerald-900">
                  <strong>Status Saat Ini:</strong>{' '}
                  {countOpenForms(authorityDraft).open} dari {countOpenForms(authorityDraft).total} Form Terbuka (Aktif)
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAuthorityDraft(buildAllOpenPermissions())}
                    className="px-2.5 py-1 text-[11px] font-bold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 rounded-lg transition-colors flex items-center gap-1"
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>Buka Semua</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthorityDraft(buildAllClosedPermissions())}
                    className="px-2.5 py-1 text-[11px] font-bold text-rose-800 bg-rose-100 hover:bg-rose-200 rounded-lg transition-colors flex items-center gap-1"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>Tutup Semua</span>
                  </button>
                </div>
              </div>

              {/* Checklist Groups by Bidang */}
              <div className="space-y-3">
                {FORM_BIDANG_GROUPS.map((group) => {
                  const openCount = group.forms.filter((f) => authorityDraft[f.id]).length;
                  const allGroupOpen = openCount === group.forms.length;
                  return (
                    <div
                      key={group.bidang}
                      className="border border-slate-200 rounded-xl overflow-hidden bg-white"
                    >
                      <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                        <div className="font-bold text-slate-800 flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-slate-500" />
                          <span>{group.bidang}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const next = { ...authorityDraft };
                            for (const f of group.forms) {
                              next[f.id] = !allGroupOpen;
                            }
                            setAuthorityDraft(next);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                            allGroupOpen
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          {allGroupOpen ? 'Tutup Semua Bidang Ini' : 'Buka Semua Bidang Ini'} ({openCount}/{group.forms.length})
                        </button>
                      </div>

                      <div className="divide-y divide-slate-100">
                        {group.forms.map((formItem) => {
                          const isOpenForm = Boolean(authorityDraft[formItem.id]);
                          return (
                            <label
                              key={formItem.id}
                              className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-slate-50 cursor-pointer select-none"
                            >
                              <div className="flex items-start gap-2.5">
                                <input
                                  type="checkbox"
                                  checked={isOpenForm}
                                  onChange={(e) =>
                                    setAuthorityDraft({
                                      ...authorityDraft,
                                      [formItem.id]: e.target.checked
                                    })
                                  }
                                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                                />
                                <div>
                                  <div className="font-semibold text-slate-900">{formItem.label}</div>
                                  <div className="text-[11px] text-slate-500">{formItem.description}</div>
                                </div>
                              </div>

                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 border ${
                                  isOpenForm
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : 'bg-rose-50 text-rose-700 border-rose-200'
                                }`}
                              >
                                {isOpenForm ? (
                                  <>
                                    <Unlock className="w-3 h-3" />
                                    <span>BUKA (Aktif)</span>
                                  </>
                                ) : (
                                  <>
                                    <Lock className="w-3 h-3" />
                                    <span>TUTUP (Kunci)</span>
                                  </>
                                )}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setAuthorityTargetUser(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSavingAuthority}
                onClick={handleSaveAuthorityModal}
                className="px-4 py-2 text-xs font-bold text-white bg-[#0d5c3a] hover:bg-[#09472d] rounded-xl shadow-xs disabled:opacity-60"
              >
                {isSavingAuthority ? 'Menyimpan...' : 'Simpan Otoritas Form'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
