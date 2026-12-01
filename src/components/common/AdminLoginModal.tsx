import React, { useState } from 'react';
import { Lock, User, Key, CheckCircle2, AlertCircle, X, ShieldCheck, LogOut, Eye, EyeOff, RefreshCw } from 'lucide-react';
import { KatinganEmblem } from './KatinganEmblem';
import { authenticateUser } from '../../services/supabaseClient';
import { UserRole } from '../../types/dlh';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
  isLoggedIn?: boolean;
  onLoginSuccess: (
    adminName: string,
    role?: UserRole,
    namaBidang?: string,
    formPermissions?: Record<string, boolean>
  ) => void;
  onLogout: () => void;
  adminName?: string;
  userRole?: UserRole;
  userBidang?: string;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  isAdmin,
  isLoggedIn,
  onLoginSuccess,
  onLogout,
  adminName = 'Administrator DLH Katingan',
  userRole = 'user',
  userBidang
}) => {
  const hasSession = isLoggedIn ?? isAdmin;
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsAuthenticating(true);

    try {
      const res = await authenticateUser(username, password);
      if (res.success && res.user) {
        onLoginSuccess(
          res.user.role === 'superadmin'
            ? `${res.user.namaLengkap} (Super Admin)`
            : `${res.user.namaLengkap} (${res.user.role.toUpperCase()})`,
          res.user.role,
          res.user.namaBidang,
          res.user.formPermissions
        );
        setUsername('');
        setPassword('');
        setErrorMessage('');
        onClose();
      } else {
        setErrorMessage(res.message);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Gagal memverifikasi login. Coba lagi.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-150">
        
        {/* Modal Top Header with DLH Green Tone */}
        <div className="bg-linear-to-r from-[#0d5c3a] to-[#084229] p-6 text-white text-center relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            title="Tutup"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex justify-center mb-2.5">
            <div className="p-2 bg-white/10 rounded-2xl backdrop-blur-md border border-white/20 shadow-inner">
              <KatinganEmblem className="w-12 h-14 drop-shadow-md" />
            </div>
          </div>

          <h3 className="text-lg font-bold tracking-tight">
            {hasSession
              ? userRole === 'superadmin'
                ? 'Akun Super Administrator Aktif'
                : userRole === 'admin'
                ? 'Akun Administrator Aktif'
                : userRole === 'operator'
                ? 'Akun Operator Aktif'
                : 'Akun Pengguna Aktif'
              : 'Portal Login Administrator'}
          </h3>
          <p className="text-xs text-emerald-100/90 mt-1 max-w-xs mx-auto">
            Dinas Lingkungan Hidup Kabupaten Katingan
          </p>
        </div>

        {/* Modal Content */}
        <div className="p-6">
          {hasSession ? (
            /* Logged In State */
            <div className="space-y-5 text-center">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <ShieldCheck className="w-9 h-9" />
              </div>

              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 inline-block mb-1.5">
                  {userRole === 'superadmin'
                    ? 'Akses Penuh Sistem'
                    : userRole === 'admin'
                    ? 'Hak Akses Administrator'
                    : userRole === 'operator'
                    ? 'Hak Akses Operator Form'
                    : 'Mode Lihat (Read-Only)'}
                </span>
                <h4 className="text-base font-bold text-slate-900">{adminName}</h4>
                <p className="text-xs text-slate-500 mt-1">
                  {userRole === 'superadmin' || userRole === 'admin'
                    ? 'Anda memiliki otorisasi untuk mengelola akun pengguna serta menambah, mengubah, mengunggah laporan PDF, dan menginput realisasi anggaran tiap form.'
                    : userRole === 'operator'
                    ? 'Anda memiliki otorisasi untuk menginput dan memperbarui data kinerja pada form operasional. Pengelolaan akun lain hanya dapat diakses oleh Admin dan Super Admin.'
                    : 'Anda masuk dalam mode lihat (Read-Only) dan tidak dapat mengubah data kinerja maupun melihat akun pengguna lain.'}
                </p>
              </div>

              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 text-left text-xs space-y-1.5 text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Peran Sistem:</span>
                  <span className="font-semibold text-slate-800">
                    {userRole === 'superadmin'
                      ? 'Super Administrator'
                      : userRole === 'admin'
                      ? 'Administrator Kinerja'
                      : userRole === 'operator'
                      ? 'Operator Form'
                      : 'Pengunjung / User'}
                  </span>
                </div>
                {userBidang && (
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-slate-500 shrink-0">Nama Bidang:</span>
                    <span className="font-semibold text-slate-800 text-right">{userBidang}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Instansi:</span>
                  <span className="font-semibold text-slate-800">DLH Kab. Katingan</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Status Sesi:</span>
                  <span className="font-semibold text-emerald-700 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
                    Terhubung
                  </span>
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 px-4 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                >
                  Tutup Jendela
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className="flex-1 py-2.5 px-4 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar (Logout)</span>
                </button>
              </div>
            </div>
          ) : (
            /* Login Form State */
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="text-xs text-slate-600 bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3 flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div className="leading-snug text-slate-700">
                  <strong className="text-emerald-900 block mb-0.5">Otorisasi Penginputan Data</strong>
                  Pengunjung publik hanya memiliki hak baca. Silakan login sebagai administrator untuk menginput target, realisasi, dan program DPA.
                </div>
              </div>

              {errorMessage && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Username field */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Pengguna / Email Resmi *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="admin atau admin@dlhkatingan.go.id"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 outline-none"
                  />
                </div>
              </div>

              {/* Password field */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kata Sandi Administrator *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Key className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Masukkan kata sandi"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-10 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none text-slate-600">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Simpan sesi di peramban</span>
                </label>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isAuthenticating}
                  className="w-full py-2.5 px-4 text-xs font-bold text-white bg-[#0d5c3a] hover:bg-[#09472d] rounded-xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isAuthenticating ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Memverifikasi Akun Supabase...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Masuk sebagai Administrator</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>

      </div>
    </div>
  );
};
