import React from 'react';
import { Calendar, Printer, Download, Menu, ChevronDown, Lock, ShieldCheck, Database } from 'lucide-react';
import { KatinganEmblem } from './common/KatinganEmblem';
import { UserRole } from '../types/dlh';

interface HeaderProps {
  onPrint: () => void;
  onExportJson: () => void;
  activeTab: string;
  onToggleMobileMenu: () => void;
  activeYear: number;
  availableYears: number[];
  onSelectYear: (year: number) => void;
  onOpenAddYear: () => void;
  selectedKecamatan: string;
  onSelectKecamatan: (kecamatan: string) => void;
  isAdmin?: boolean;
  isSuperAdmin?: boolean;
  isLoggedIn?: boolean;
  userRole?: UserRole;
  onOpenLogin: () => void;
  onOpenSupabase?: () => void;
}

export const KECAMATAN_LIST = [
  'Semua Kecamatan',
  'Katingan Hilir (Kasongan)',
  'Katingan Tengah (Tumbang Samba)',
  'Katingan Hulu',
  'Kamipang',
  'Mendawai',
  'Katingan Kuala',
  'Tasik Payawan',
  'Tewang Sangalang Garing',
  'Pulau Malan',
  'Sanaman Mantikei',
  'Marikit',
  'Petak Malai',
  'Bukit Raya'
];

export const Header: React.FC<HeaderProps> = ({
  onPrint,
  onExportJson,
  activeTab,
  onToggleMobileMenu,
  activeYear,
  availableYears,
  onSelectYear,
  onOpenAddYear,
  selectedKecamatan,
  onSelectKecamatan,
  isAdmin = false,
  isSuperAdmin = false,
  isLoggedIn,
  userRole = 'user',
  onOpenLogin,
  onOpenSupabase
}) => {
  const loggedIn = isLoggedIn ?? isAdmin;
  const roleLabel =
    userRole === 'superadmin'
      ? 'Super Admin'
      : userRole === 'admin'
      ? 'Admin DLH'
      : userRole === 'operator'
      ? 'Operator DLH'
      : 'Akun User';

  return (
    <header className="sticky top-0 z-30 bg-[#0d5c3a] text-white shadow-md border-b border-[#0a482e] no-print">
      <div className="px-4 sm:px-6 lg:px-8 py-2.5">
        <div className="flex items-center justify-between gap-4">
          
          {/* Left: Mobile hamburger + Emblem + Title */}
          <div className="flex items-center gap-3">
            <button
              onClick={onToggleMobileMenu}
              className="p-1.5 text-white/90 hover:text-white hover:bg-white/10 rounded-lg lg:hidden"
              title="Buka Menu Samping"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Emblem */}
            <KatinganEmblem className="w-9 h-11 sm:w-10 sm:h-12 drop-shadow-md" />

            {/* Header Title strictly matching reference design */}
            <div className="leading-tight select-none">
              <span className="text-[11px] sm:text-xs font-bold tracking-wider text-emerald-200 block uppercase">
                DASHBOARD
              </span>
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white uppercase">
                KINERJA LINGKUNGAN HIDUP
              </h1>
              <span className="text-[11px] sm:text-xs font-bold tracking-wider text-emerald-100 block uppercase">
                KABUPATEN KATINGAN
              </span>
            </div>
          </div>

          {/* Right: Year Badge + Kecamatan Dropdown + Action Buttons */}
          <div className="flex items-center gap-2.5 flex-wrap justify-end">
            
            {/* Year Selector matching reference [📅 Tahun 2025] */}
            <div className="flex items-center gap-1.5 bg-[#084229] border border-emerald-600/40 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white shadow-inner">
              <Calendar className="w-4 h-4 text-emerald-300" />
              <div className="flex items-center gap-1">
                <span className="text-emerald-300 hidden sm:inline">Tahun</span>
                <select
                  value={activeYear}
                  onChange={(e) => onSelectYear(parseInt(e.target.value))}
                  className="bg-transparent text-white font-mono font-bold focus:outline-none cursor-pointer"
                >
                  {availableYears.map((y) => (
                    <option key={y} value={y} className="bg-slate-900 text-white">
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={onOpenAddYear}
                title="Tambah Tahun Anggaran Baru"
                className="ml-1 text-[10px] text-emerald-200 hover:text-white px-1 py-0.5 rounded bg-emerald-800/80 hover:bg-emerald-700 transition-colors"
              >
                +
              </button>
            </div>

            {/* Kecamatan Selector matching reference [Semua Kecamatan v] */}
            <div className="relative">
              <select
                value={selectedKecamatan}
                onChange={(e) => onSelectKecamatan(e.target.value)}
                className="appearance-none bg-white text-slate-800 text-xs font-semibold px-3 py-1.5 pr-8 rounded-lg border border-slate-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 cursor-pointer"
              >
                {KECAMATAN_LIST.map((kec) => (
                  <option key={kec} value={kec}>
                    {kec}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Action buttons */}
            <button
              onClick={onExportJson}
              title="Cadangkan data ke JSON"
              className="p-1.5 text-emerald-100 hover:text-white hover:bg-white/10 rounded-lg transition-colors hidden md:block"
            >
              <Download className="w-4 h-4" />
            </button>
            {/* Database Supabase Button - Hanya Tampil untuk Super Admin */}
            {isSuperAdmin && onOpenSupabase && (
              <button
                onClick={onOpenSupabase}
                title="Koneksi & Struktur Database Supabase (Khusus Super Admin)"
                className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#084229] hover:bg-[#052b1b] border border-emerald-600/50 rounded-lg transition-colors flex items-center gap-1.5 shadow-inner"
              >
                <Database className="w-3.5 h-3.5 text-emerald-300" />
                <span className="hidden xl:inline">Database Supabase</span>
              </button>
            )}

            <button
              onClick={onPrint}
              title="Cetak Laporan Resmi"
              className="px-3 py-1.5 text-xs font-semibold text-[#0d5c3a] bg-white hover:bg-emerald-50 rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cetak</span>
            </button>

            {/* Admin Login / Status Trigger */}
            <button
              onClick={onOpenLogin}
              title={loggedIn ? 'Kelola Sesi Akun' : 'Masuk sebagai Administrator'}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-sm ${
                loggedIn
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-white border border-emerald-300'
                  : 'bg-emerald-800/90 hover:bg-emerald-700 text-emerald-100 border border-emerald-600/60'
              }`}
            >
              {loggedIn ? (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-white" />
                  <span>{roleLabel}</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Login Admin</span>
                </>
              )}
            </button>

          </div>

        </div>
      </div>
    </header>
  );
};
