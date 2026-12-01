import React from 'react';
import {
  Home,
  Activity,
  Droplets,
  Wind,
  Trees,
  Trash2,
  AlertTriangle,
  Building2,
  Calendar,
  TrendingUp,
  MessageSquare,
  MapPin,
  FileText,
  X,
  Lock,
  ShieldCheck,
  LogOut,
  Database,
  Users,
  FileCheck,
  Landmark,
  Network,
  Coins
} from 'lucide-react';
import { YearlyDLHData, UserRole } from '../types/dlh';
import { canUserAccessForm } from '../constants/formPermissions';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentData: YearlyDLHData;
  activeYear: number;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  isAdmin?: boolean;
  isSuperAdmin?: boolean;
  isLoggedIn?: boolean;
  userRole?: UserRole;
  userBidang?: string;
  formPermissions?: Record<string, boolean> | null;
  canManageUsers?: boolean;
  onOpenLogin: () => void;
  onLogout: () => void;
  onOpenSupabase?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isOpenMobile,
  onCloseMobile,
  isAdmin = false,
  isSuperAdmin = false,
  isLoggedIn,
  userRole = 'user',
  userBidang,
  formPermissions,
  canManageUsers,
  onOpenLogin,
  onLogout,
  onOpenSupabase
}) => {
  const loggedIn = isLoggedIn ?? isAdmin;
  const allowManageUsers = canManageUsers ?? (loggedIn && (userRole === 'admin' || userRole === 'superadmin'));

  const loginMenuLabel = !loggedIn
    ? 'Login Admin'
    : userRole === 'superadmin'
    ? 'Super Admin DLH'
    : userRole === 'admin'
    ? 'Admin DLH (Aktif)'
    : userRole === 'operator'
    ? 'Operator DLH (Aktif)'
    : 'Akun User (Aktif)';

  // Menu items filtered by per-user/operator form authority (Buka/Tutup)
  const rawMenuList = [
    { id: 'home', label: 'Seranda', icon: Home },
    { id: 'profil-kantor', label: 'Profil Kantor DLH', icon: Network },
    { id: 'iklh', label: 'IKLH', icon: Activity },
    { id: 'ika', label: 'Kualitas Air', icon: Droplets },
    { id: 'iku', label: 'Kualitas Udara (IKU & ISPU)', icon: Wind },
    { id: 'iktl', label: 'Tutupan Lahan', icon: Trees },
    { id: 'ikps', label: 'Persampahan', icon: Trash2 },
    { id: 'lb3', label: 'Limbah B3', icon: AlertTriangle },
    { id: 'pengawasan', label: 'Pengawasan Usaha', icon: Building2 },
    { id: 'tata-lingkungan', label: 'Tata Lingkungan & Kehutanan', icon: FileCheck },
    { id: 'dokumen-pemkab', label: 'Dokumen Pemkab Katingan', icon: Landmark },
    { id: 'program', label: 'Program & Kegiatan', icon: Calendar },
    { id: 'realisasi-pendapatan', label: 'Realisasi Anggaran Pendapatan', icon: Coins },
    { id: 'realisasi-anggaran', label: 'Realisasi Anggaran Pertahun', icon: TrendingUp },
    { id: 'pengaduan', label: 'Pengaduan', icon: MessageSquare },
    { id: 'peta', label: 'Peta', icon: MapPin },
    { id: 'evaluasi', label: 'Laporan', icon: FileText },
    ...(allowManageUsers ? [{ id: 'users', label: 'User & Admin', icon: Users }] : []),
    ...(isSuperAdmin ? [{ id: 'supabase-db', label: 'Database Supabase', icon: Database }] : []),
    { id: 'login-admin', label: loginMenuLabel, icon: loggedIn ? ShieldCheck : Lock }
  ];

  const menuList = rawMenuList.filter((item) =>
    canUserAccessForm(item.id, loggedIn, userRole, formPermissions)
  );

  return (
    <>
      {/* Mobile backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden no-print"
        />
      )}

      {/* Sidebar with exact clean light styling matching the screenshot */}
      <aside
        className={`fixed lg:sticky top-[61px] left-0 z-40 lg:z-20 w-60 h-[calc(100vh-61px)] bg-white border-r border-slate-200 text-slate-700 flex flex-col justify-between transition-transform duration-200 ease-in-out shrink-0 no-print ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Mobile close bar */}
        <div className="p-3 border-b border-slate-100 flex lg:hidden items-center justify-between">
          <span className="text-xs font-bold text-slate-800">Menu Navigasi</span>
          <button
            onClick={onCloseMobile}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Menu list */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1 scrollbar-thin">
          {menuList.map((item) => {
            const Icon = item.icon;
            const isLoginItem = item.id === 'login-admin';
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (isLoginItem) {
                    onOpenLogin();
                  } else if (item.id === 'supabase-db') {
                    if (onOpenSupabase) onOpenSupabase();
                  } else {
                    setActiveTab(item.id);
                  }
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isLoginItem
                    ? loggedIn
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                      : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
                    : isActive
                    ? 'bg-[#0d5c3a] text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isLoginItem
                      ? loggedIn ? 'text-emerald-700' : 'text-amber-700'
                      : isActive ? 'text-white' : 'text-slate-500'
                  }`}
                />
                <span className="truncate">{item.label}</span>
                {isLoginItem && (
                  <span className={`ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    loggedIn ? 'bg-emerald-200 text-emerald-900' : 'bg-amber-200 text-amber-900'
                  }`}>
                    {loggedIn ? 'Aktif' : 'Masuk'}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Role & Access Status in Sidebar */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/90">
          {loggedIn ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                  {userRole === 'superadmin' ? 'SA' : userRole === 'admin' ? 'AD' : userRole === 'operator' ? 'OP' : 'US'}
                </div>
                <div className="overflow-hidden flex-1">
                  <div className="text-xs font-bold text-slate-800 truncate">
                    {userRole === 'superadmin'
                      ? 'Super Admin DLH'
                      : userRole === 'admin'
                      ? 'Admin DLH Katingan'
                      : userRole === 'operator'
                      ? 'Operator DLH Katingan'
                      : 'User Pengunjung'}
                  </div>
                  <div className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                    {userRole === 'user' ? 'Mode Lihat (Read-Only)' : userRole === 'operator' ? 'Hak Akses Operator Form' : 'Hak Akses Penuh Aktif'}
                  </div>
                  {userBidang && (
                    <div className="text-[10px] text-slate-500 truncate mt-0.5" title={userBidang}>
                      {userBidang}
                    </div>
                  )}
                </div>
              </div>
              <button
                onClick={onLogout}
                className="w-full py-1.5 px-2 text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar (Logout)</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Status Akses:</span>
                <span className="font-semibold text-amber-800 bg-amber-100/80 px-1.5 py-0.5 rounded text-[10px]">
                  Pengunjung (Lihat)
                </span>
              </div>
              <button
                onClick={onOpenLogin}
                className="w-full py-2 px-3 text-xs font-bold text-white bg-[#0d5c3a] hover:bg-[#09472d] rounded-lg shadow-2xs transition-colors flex items-center justify-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5 text-emerald-200" />
                <span>Login Admin DLH</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer info at bottom */}
        <div className="p-2 border-t border-slate-100 bg-slate-100 text-[10px] text-slate-400 text-center leading-tight">
          DLH Kab. Katingan © 2026
        </div>
      </aside>
    </>
  );
};
