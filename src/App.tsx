import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { HomeDashboardTab } from './components/tabs/HomeDashboardTab';
import { IklhTab } from './components/tabs/IklhTab';
import { IndicatorTableForm } from './components/common/IndicatorTableForm';
import { KualitasUdaraTab } from './components/tabs/KualitasUdaraTab';
import { IkpsTab } from './components/tabs/IkpsTab';
import { LimbahB3Tab } from './components/tabs/LimbahB3Tab';
import { PengaduanTab } from './components/tabs/PengaduanTab';
import { ProgramKegiatanTab } from './components/tabs/ProgramKegiatanTab';
import { RealisasiPendapatanTab } from './components/tabs/RealisasiPendapatanTab';
import { RealisasiAnggaranTab } from './components/tabs/RealisasiAnggaranTab';
import { PetaTab } from './components/tabs/PetaTab';
import { EvaluasiTab } from './components/tabs/EvaluasiTab';
import { UserManagementTab } from './components/tabs/UserManagementTab';
import { TataLingkunganTab } from './components/tabs/TataLingkunganTab';
import { ProfilKantorTab } from './components/tabs/ProfilKantorTab';
import { INITIAL_DATA_BY_YEAR } from './data/initialData';
import { YearlyDLHData, UserRole } from './types/dlh';
import { calculateIKLH, computePendapatanItemTotals, summarizePendapatanList } from './utils/calculations';
import { canUserAccessForm } from './constants/formPermissions';
import { RotateCcw, Droplets, Wind, Trees, Trash2, Lock } from 'lucide-react';
import { AdminLoginModal } from './components/common/AdminLoginModal';
import { SupabaseModal } from './components/common/SupabaseModal';
import { fetchSipongiKalimantanHotspots, mergeSipongiHotspots } from './services/sipongiService';

const STORAGE_KEY = 'dlh_katingan_performance_data_v6';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('home');
  const [activeYear, setActiveYear] = useState<number>(() => {
    const currentYear = new Date().getFullYear();
    return INITIAL_DATA_BY_YEAR[currentYear] ? currentYear : 2026;
  });
  const [selectedKecamatan, setSelectedKecamatan] = useState<string>('Semua Kecamatan');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [showAddYearModal, setShowAddYearModal] = useState<boolean>(false);
  const [newYearInput, setNewYearInput] = useState<number>(new Date().getFullYear() + 1);
  const [showSupabaseModal, setShowSupabaseModal] = useState<boolean>(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  // Authentication & Admin Role State
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    try {
      return localStorage.getItem('dlh_admin_session') === 'true';
    } catch {
      return false;
    }
  });
  const [adminName, setAdminName] = useState<string>(() => {
    try {
      return localStorage.getItem('dlh_admin_name') || 'Administrator DLH Katingan';
    } catch {
      return 'Administrator DLH Katingan';
    }
  });
  const [userRole, setUserRole] = useState<UserRole>(() => {
    try {
      if (localStorage.getItem('dlh_admin_session') !== 'true') {
        return 'user';
      }
      const savedRole = localStorage.getItem('dlh_admin_role') as UserRole;
      if (savedRole) return savedRole;
      const savedName = localStorage.getItem('dlh_admin_name') || '';
      if (savedName.toLowerCase().includes('super') || savedName.toLowerCase().includes('indra')) {
        return 'superadmin';
      }
      return 'admin';
    } catch {
      return 'user';
    }
  });

  const isAdmin = isLoggedIn && userRole !== 'user';
  const isSuperAdmin = isLoggedIn && userRole === 'superadmin';
  const canManageUsers = isLoggedIn && (userRole === 'admin' || userRole === 'superadmin');
  const [userBidang, setUserBidang] = useState<string>(() => {
    try {
      return localStorage.getItem('dlh_admin_bidang') || '';
    } catch {
      return '';
    }
  });
  const [formPermissions, setFormPermissions] = useState<Record<string, boolean> | null>(() => {
    try {
      const raw = localStorage.getItem('dlh_admin_permissions');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);

  const isCurrentTabAllowed = canUserAccessForm(
    activeTab,
    isLoggedIn,
    userRole,
    formPermissions
  );

  useEffect(() => {
    if (activeTab === 'users' && !canManageUsers) {
      setActiveTab('home');
    }
  }, [activeTab, canManageUsers]);

  const handleLoginSuccess = (
    name: string,
    role: UserRole = 'admin',
    namaBidang?: string,
    permissions?: Record<string, boolean>
  ) => {
    setIsLoggedIn(true);
    setAdminName(name);
    setUserRole(role);
    setUserBidang(namaBidang || '');
    setFormPermissions(permissions || null);
    try {
      localStorage.setItem('dlh_admin_session', 'true');
      localStorage.setItem('dlh_admin_name', name);
      localStorage.setItem('dlh_admin_role', role);
      if (namaBidang) {
        localStorage.setItem('dlh_admin_bidang', namaBidang);
      } else {
        localStorage.removeItem('dlh_admin_bidang');
      }
      if (permissions) {
        localStorage.setItem('dlh_admin_permissions', JSON.stringify(permissions));
      } else {
        localStorage.removeItem('dlh_admin_permissions');
      }
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUserRole('user');
    setUserBidang('');
    setFormPermissions(null);
    setShowSupabaseModal(false);
    if (activeTab === 'users') {
      setActiveTab('home');
    }
    try {
      localStorage.removeItem('dlh_admin_session');
      localStorage.removeItem('dlh_admin_name');
      localStorage.removeItem('dlh_admin_role');
      localStorage.removeItem('dlh_admin_bidang');
      localStorage.removeItem('dlh_admin_permissions');
    } catch (e) {
      console.warn('LocalStorage clear failed:', e);
    }
  };

  const handleOpenSupabase = () => {
    if (!isSuperAdmin) {
      alert('Akses Khusus: Menu Database Supabase hanya dapat dibuka oleh Super Administrator.');
      setShowLoginModal(true);
      return;
    }
    setShowSupabaseModal(true);
  };

  const handleOpenAddYear = () => {
    if (!isAdmin) {
      setShowLoginModal(true);
      return;
    }
    setShowAddYearModal(true);
  };

  const [dataStore, setDataStore] = useState<Record<number, YearlyDLHData>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Failed to parse localStorage data:', e);
    }
    return INITIAL_DATA_BY_YEAR;
  });

  // Save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dataStore));
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }
  }, [dataStore]);

  // Sinkronisasi otomatis data titik api SiPongi+ khusus Pulau Kalimantan pada tahun berjalan (2026)
  useEffect(() => {
    let cancelled = false;
    fetchSipongiKalimantanHotspots({ lateHours: '24' }).then((result) => {
      if (cancelled || !result.items.length) return;
      const targetYear = 2026;
      setDataStore((prev) => {
        const baseYear = prev[targetYear] || INITIAL_DATA_BY_YEAR[targetYear];
        if (!baseYear) return prev;
        const mergedHotspot = mergeSipongiHotspots(baseYear.petaHotspot || [], result.items);
        return {
          ...prev,
          [targetYear]: {
            ...baseYear,
            petaHotspot: mergedHotspot
          }
        };
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const currentYearData: YearlyDLHData = dataStore[activeYear] || INITIAL_DATA_BY_YEAR[2026] || Object.values(dataStore)[0];
  const availableYears = Object.keys(dataStore)
    .map(Number)
    .sort((a, b) => b - a);

  const updateCurrentData = (updater: (prev: YearlyDLHData) => YearlyDLHData) => {
    setDataStore((prev) => {
      const current = prev[activeYear] || INITIAL_DATA_BY_YEAR[2026];
      const updated = updater(current);
      return {
        ...prev,
        [activeYear]: updated
      };
    });
  };

  const handleAddYearSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newYearInput || isNaN(newYearInput)) return;
    if (availableYears.includes(newYearInput)) {
      alert(`Tahun ${newYearInput} sudah ada dalam data.`);
      return;
    }
    const template = JSON.parse(JSON.stringify(currentYearData));
    template.tahun = newYearInput;
    template.catatanTahun = `Rencana Kinerja DLH Kabupaten Katingan Tahun ${newYearInput}`;
    setDataStore((prev) => ({
      ...prev,
      [newYearInput]: template
    }));
    setActiveYear(newYearInput);
    setShowAddYearModal(false);
  };

  const handleResetCurrentYear = () => {
    if (confirm(`Kembalikan seluruh data tahun ${activeYear} ke baseline standar resmi DLH Kabupaten Katingan?`)) {
      if (INITIAL_DATA_BY_YEAR[activeYear]) {
        setDataStore((prev) => ({
          ...prev,
          [activeYear]: JSON.parse(JSON.stringify(INITIAL_DATA_BY_YEAR[activeYear]))
        }));
      } else {
        const base = JSON.parse(JSON.stringify(INITIAL_DATA_BY_YEAR[2026]));
        base.tahun = activeYear;
        setDataStore((prev) => ({
          ...prev,
          [activeYear]: base
        }));
      }
    }
  };

  const handleExportJson = () => {
    const jsonStr = JSON.stringify(dataStore, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Backup_Data_DLH_Katingan_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    setActiveTab('evaluasi');
    setTimeout(() => {
      window.print();
    }, 300);
  };

  const iklhSummary = calculateIKLH(currentYearData);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex flex-col">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {/* 1. Top Header - Spans Full Width (Dark Green) strictly matching screenshot */}
      <Header
        onPrint={handlePrint}
        onExportJson={handleExportJson}
        activeTab={activeTab}
        onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        activeYear={activeYear}
        availableYears={availableYears}
        onSelectYear={setActiveYear}
        onOpenAddYear={handleOpenAddYear}
        selectedKecamatan={selectedKecamatan}
        onSelectKecamatan={setSelectedKecamatan}
        isAdmin={isAdmin}
        isSuperAdmin={isSuperAdmin}
        isLoggedIn={isLoggedIn}
        userRole={userRole}
        onOpenLogin={() => setShowLoginModal(true)}
        onOpenSupabase={handleOpenSupabase}
      />

      <div className="flex flex-1">
        {/* 2. Left Sidebar Navigation (White background matching screenshot) */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          currentData={currentYearData}
          activeYear={activeYear}
          isOpenMobile={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
          isAdmin={isAdmin}
          isSuperAdmin={isSuperAdmin}
          isLoggedIn={isLoggedIn}
          userRole={userRole}
          userBidang={userBidang}
          formPermissions={formPermissions}
          canManageUsers={canManageUsers}
          onOpenLogin={() => setShowLoginModal(true)}
          onLogout={handleLogout}
          onOpenSupabase={handleOpenSupabase}
        />

        {/* 3. Main Workspace on the Right */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Main Content Viewport */}
          <main className="flex-1 w-full max-w-[1440px] mx-auto p-3 sm:p-4 lg:p-5">
            {!isCurrentTabAllowed ? (
              <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-8 sm:p-10 text-center max-w-xl mx-auto my-8">
                <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center mx-auto mb-4">
                  <Lock className="w-8 h-8" />
                </div>
                <h2 className="text-lg font-bold text-slate-900">
                  Akses Form Ditutup oleh Administrator
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                  Otoritas pada form ini sedang berstatus <strong>Tutup (Terkunci)</strong> untuk akun Anda{userBidang ? ` (${userBidang})` : ''}. Hubungi Admin atau Super Admin apabila Anda membutuhkan pembukaan akses pada bidang ini.
                </p>
                <div className="mt-6">
                  <button
                    onClick={() => setActiveTab('home')}
                    className="px-5 py-2.5 text-xs font-bold text-white bg-[#0d5c3a] hover:bg-[#09472d] rounded-xl transition-colors shadow-sm"
                  >
                    Kembali ke Beranda
                  </button>
                </div>
              </div>
            ) : (
              <>
            {/* Tab 0: Home Dashboard Utama (Rangkuman) strictly matching reference */}
            {activeTab === 'home' && (
              <HomeDashboardTab
                data={currentYearData}
                year={activeYear}
                onNavigateTab={setActiveTab}
                onPrint={handlePrint}
                selectedKecamatan={selectedKecamatan}
              />
            )}

            {/* Tab 0b: Profil Kantor Dinas Lingkungan Hidup */}
            {activeTab === 'profil-kantor' && (
              <ProfilKantorTab
                isAdmin={isAdmin}
                onOpenLogin={() => setShowLoginModal(true)}
              />
            )}

          {/* Tab 1: IKLH */}
          {activeTab === 'iklh' && (
            <IklhTab
              data={currentYearData}
              isAdmin={isAdmin}
              onOpenLogin={() => setShowLoginModal(true)}
              onUpdateWeights={(bobotIklh) =>
                updateCurrentData((prev) => ({ ...prev, bobotIklh }))
              }
              onNavigateTab={setActiveTab}
            />
          )}

          {/* Tab 2: Indeks Kualitas Air */}
          {activeTab === 'ika' && (
            <IndicatorTableForm
              sectionTitle="II. Indeks Kualitas Air (IKA)"
              sectionSubtitle="Pemantauan mutu air sungai utama, danau, dan titik pantau perairan di Kabupaten Katingan."
              items={currentYearData.ikaList}
              year={activeYear}
              nameLabel="Nama Titik Pantau / Perairan"
              namePlaceholder="Contoh: Sungai Katingan Hilir / Muara Sungai Samba"
              showCoordinates={true}
              isAdmin={isAdmin}
              onOpenLogin={() => setShowLoginModal(true)}
              onUpdateItems={(ikaList) =>
                updateCurrentData((prev) => ({ ...prev, ikaList }))
              }
            />
          )}

          {/* Tab 3: Indeks Kualitas Udara (IKU & ISPU Harian) */}
          {activeTab === 'iku' && (
            <KualitasUdaraTab
              ikuList={currentYearData.ikuList}
              ispuHarianList={currentYearData.ispuHarianList || []}
              year={activeYear}
              isAdmin={isAdmin}
              onOpenLogin={() => setShowLoginModal(true)}
              onUpdateIkuList={(ikuList) =>
                updateCurrentData((prev) => ({ ...prev, ikuList }))
              }
              onUpdateIspuList={(ispuHarianList) =>
                updateCurrentData((prev) => ({ ...prev, ispuHarianList }))
              }
            />
          )}

          {/* Tab 4: Indeks Tutupan Lahan */}
          {activeTab === 'iktl' && (
            <IndicatorTableForm
              sectionTitle="IV. Indeks Tutupan Lahan (IKTL)"
              sectionSubtitle="Pemantauan persentase tutupan vegetasi hutan lindung, TN Bukit Baka Bukit Raya, dan kawasan gambut."
              items={currentYearData.iktlList}
              year={activeYear}
              nameLabel="Nama Area / Kawasan Tutupan Lahan"
              namePlaceholder="Contoh: Hutan Lindung Schwaner / Kawasan Gambut Katingan Mentaya"
              isAdmin={isAdmin}
              onOpenLogin={() => setShowLoginModal(true)}
              onUpdateItems={(iktlList) =>
                updateCurrentData((prev) => ({ ...prev, iktlList }))
              }
            />
          )}

          {/* Tab 5: Indeks Kinerja Pengelolaan Persampahan */}
          {activeTab === 'ikps' && (
            <IkpsTab
              data={currentYearData.ikpsData}
              year={activeYear}
              isAdmin={isAdmin}
              onOpenLogin={() => setShowLoginModal(true)}
              onUpdateData={(ikpsData) =>
                updateCurrentData((prev) => ({ ...prev, ikpsData }))
              }
            />
          )}

          {/* Tab 6: Limbah B3 & Pengawasan Usaha */}
          {(activeTab === 'lb3' || activeTab === 'pengawasan') && (
            <LimbahB3Tab
              daftarUsaha={currentYearData.lb3DaftarUsaha}
              laporanTriwulan={currentYearData.lb3LaporanTriwulan}
              pengawasan={currentYearData.lb3Pengawasan}
              year={activeYear}
              isAdmin={isAdmin}
              onOpenLogin={() => setShowLoginModal(true)}
              onUpdateDaftarUsaha={(lb3DaftarUsaha) =>
                updateCurrentData((prev) => ({ ...prev, lb3DaftarUsaha }))
              }
              onUpdateLaporanTriwulan={(lb3LaporanTriwulan) =>
                updateCurrentData((prev) => ({ ...prev, lb3LaporanTriwulan }))
              }
              onUpdatePengawasan={(lb3Pengawasan) =>
                updateCurrentData((prev) => ({ ...prev, lb3Pengawasan }))
              }
            />
          )}

          {/* Tab 7: Pengaduan */}
          {activeTab === 'pengaduan' && (
            <PengaduanTab
              items={currentYearData.pengaduanList}
              year={activeYear}
              isAdmin={isAdmin}
              onOpenLogin={() => setShowLoginModal(true)}
              onUpdateItems={(pengaduanList) =>
                updateCurrentData((prev) => ({ ...prev, pengaduanList }))
              }
            />
          )}

          {/* Tab 7b: Tata Lingkungan dan Kehutanan */}
          {activeTab === 'tata-lingkungan' && (
            <TataLingkunganTab
              items={currentYearData.tataLingkunganList ?? INITIAL_DATA_BY_YEAR[activeYear]?.tataLingkunganList ?? []}
              year={activeYear}
              isAdmin={isAdmin}
              onOpenLogin={() => setShowLoginModal(true)}
              onUpdateItems={(tataLingkunganList) =>
                updateCurrentData((prev) => ({ ...prev, tataLingkunganList }))
              }
            />
          )}

          {/* Tab 7c: Daftar Dokumen Ijin Lingkungan yang diterbitkan Pemerintah Kabupaten Katingan */}
          {activeTab === 'dokumen-pemkab' && (
            <TataLingkunganTab
              items={currentYearData.dokumenPemkabList ?? INITIAL_DATA_BY_YEAR[activeYear]?.dokumenPemkabList ?? []}
              year={activeYear}
              isAdmin={isAdmin}
              onOpenLogin={() => setShowLoginModal(true)}
              onUpdateItems={(dokumenPemkabList) =>
                updateCurrentData((prev) => ({ ...prev, dokumenPemkabList }))
              }
              title={`Daftar Dokumen Ijin Lingkungan yang diterbitkan Pemerintah Kabupaten Katingan Tahun ${activeYear}`}
              subtitle="1. Jumlah Dokumen Ijin Lingkungan yang Diterbitkan — Registrasi pemrakarsa, alamat, rencana usaha, lokasi, besaran/luasan, bidang usaha, jenis perizinan, SK izin, penerbit, dan status keberlakuan."
              formTitle="Daftar Dokumen Ijin Lingkungan yang diterbitkan Pemerintah Kabupaten Katingan"
              formName="Daftar Dokumen Ijin Lingkungan Pemkab Katingan"
              modalTitlePrefix="Dokumen Ijin Lingkungan Pemkab Katingan"
              defaultPenerbit="Pemerintah Kabupaten Katingan"
              filePrefix="Dokumen_Ijin_Lingkungan_Pemkab_Katingan"
              idPrefix="dpk"
              emptyMessage="Tidak ada dokumen ijin lingkungan terbitan Pemerintah Kabupaten Katingan yang cocok dengan pencarian."
              penerbitOptions={[
                'Pemerintah Kabupaten Katingan',
                'Bupati Katingan',
                'Sekretaris Daerah Kab. Katingan',
                'DPMPTSP Kab. Katingan (OSS-RBA)',
                'Kepala DLH Kab. Katingan'
              ]}
            />
          )}

          {/* Tab 8: Program & Kegiatan */}
          {activeTab === 'program' && (
            <ProgramKegiatanTab
              items={currentYearData.programKegiatanList}
              year={activeYear}
              isAdmin={isAdmin}
              onOpenLogin={() => setShowLoginModal(true)}
              onUpdateItems={(programKegiatanList) =>
                updateCurrentData((prev) => {
                  const hasMonthlyData = programKegiatanList.some((p) =>
                    (p.realisasiBulanan || []).some(
                      (b) => (Number(b.targetKeuangan) || 0) > 0 || (Number(b.realisasiKeuangan) || 0) > 0
                    )
                  );
                  if (!hasMonthlyData) {
                    return { ...prev, programKegiatanList };
                  }

                  const monthNames = [
                    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
                    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
                  ];
                  const paguDpaTotal = programKegiatanList.reduce(
                    (acc, p) => acc + (Number(p.paguAnggaran) || 0),
                    0
                  );
                  const existingMonths = prev.realisasiAnggaranTahunan?.dataBulanan || [];
                  const dataBulanan = monthNames.map((bulan, idx) => {
                    let targetKeuangan = 0;
                    let realisasiKeuangan = 0;
                    programKegiatanList.forEach((prog) => {
                      const row = (prog.realisasiBulanan || []).find(
                        (b) => b.bulan && b.bulan.toLowerCase() === bulan.toLowerCase()
                      );
                      if (row) {
                        targetKeuangan += Number(row.targetKeuangan) || 0;
                        realisasiKeuangan += Number(row.realisasiKeuangan) || 0;
                      }
                    });
                    const persentaseKeuangan =
                      targetKeuangan > 0
                        ? Number(((realisasiKeuangan / targetKeuangan) * 100).toFixed(2))
                        : 0;
                    const existingMonth = existingMonths.find(
                      (m) => m.bulan && m.bulan.toLowerCase() === bulan.toLowerCase()
                    ) || existingMonths[idx];
                    return {
                      bulan,
                      targetKeuangan,
                      realisasiKeuangan,
                      persentaseKeuangan,
                      targetFisik: existingMonth?.targetFisik ?? 0,
                      realisasiFisik: existingMonth?.realisasiFisik ?? 0,
                      persentaseFisik: existingMonth?.persentaseFisik ?? 0,
                      keterangan: existingMonth?.keterangan || '',
                      kendala: existingMonth?.kendala || ''
                    };
                  });
                  const targetTotalKeuangan = dataBulanan.reduce((s, m) => s + m.targetKeuangan, 0);
                  const realisasiTotalKeuangan = dataBulanan.reduce((s, m) => s + m.realisasiKeuangan, 0);
                  const capaianKeuanganTotal =
                    targetTotalKeuangan > 0
                      ? Number(((realisasiTotalKeuangan / targetTotalKeuangan) * 100).toFixed(2))
                      : 0;

                  return {
                    ...prev,
                    programKegiatanList,
                    realisasiAnggaranTahunan: {
                      paguDpaTotal,
                      targetTotalKeuangan,
                      realisasiTotalKeuangan,
                      capaianKeuanganTotal,
                      targetTotalFisik: prev.realisasiAnggaranTahunan?.targetTotalFisik ?? 100,
                      realisasiTotalFisik: prev.realisasiAnggaranTahunan?.realisasiTotalFisik ?? 0,
                      capaianFisikTotal: prev.realisasiAnggaranTahunan?.capaianFisikTotal ?? 0,
                      catatanDeviasi: prev.realisasiAnggaranTahunan?.catatanDeviasi || '',
                      dataBulanan
                    }
                  };
                })
              }
            />
          )}

          {/* Tab: Realisasi Anggaran Pendapatan (PAD) */}
          {activeTab === 'realisasi-pendapatan' && (
            <RealisasiPendapatanTab
              items={
                currentYearData.realisasiPendapatanList ??
                INITIAL_DATA_BY_YEAR[activeYear]?.realisasiPendapatanList ??
                []
              }
              year={activeYear}
              isAdmin={isAdmin}
              onOpenLogin={() => setShowLoginModal(true)}
              onUpdateItems={(realisasiPendapatanList) =>
                updateCurrentData((prev) => {
                  const normalizedList = realisasiPendapatanList.map((item) => {
                    const totals = computePendapatanItemTotals(item);
                    return {
                      ...item,
                      anggaran: totals.anggaran,
                      realisasiKeuangan: totals.realisasiKeuangan,
                      persentaseKeuangan: totals.persentaseKeuangan
                    };
                  });
                  const summary = summarizePendapatanList(normalizedList);

                  return {
                    ...prev,
                    realisasiPendapatanList: normalizedList,
                    padRetribusi: {
                      target: summary.totalAnggaran,
                      realisasi: summary.totalRealisasi,
                      persentase: summary.persentaseTotal,
                      satuan: 'Rupiah'
                    }
                  };
                })
              }
            />
          )}

          {/* Tab: Realisasi Anggaran Pertahun */}
          {activeTab === 'realisasi-anggaran' && (
            <RealisasiAnggaranTab
              data={currentYearData.realisasiAnggaranTahunan}
              programKegiatanList={currentYearData.programKegiatanList}
              year={activeYear}
              isAdmin={isAdmin}
              onOpenLogin={() => setShowLoginModal(true)}
              onNavigateToProgram={
                canUserAccessForm('program', isLoggedIn, userRole, formPermissions)
                  ? () => setActiveTab('program')
                  : undefined
              }
              onUpdateData={(realisasiAnggaranTahunan) =>
                updateCurrentData((prev) => ({ ...prev, realisasiAnggaranTahunan }))
              }
            />
          )}

          {/* Tab 9: Peta */}
          {activeTab === 'peta' && (
            <PetaTab
              titikAir={currentYearData.petaTitikAir}
              hotspot={currentYearData.petaHotspot}
              pelayananSampah={currentYearData.petaPelayananSampah}
              year={activeYear}
              isAdmin={isAdmin}
              onOpenLogin={() => setShowLoginModal(true)}
              onUpdateTitikAir={(petaTitikAir) =>
                updateCurrentData((prev) => ({ ...prev, petaTitikAir }))
              }
              onUpdateHotspot={(petaHotspot) =>
                updateCurrentData((prev) => ({ ...prev, petaHotspot }))
              }
              onUpdatePelayananSampah={(petaPelayananSampah) =>
                updateCurrentData((prev) => ({ ...prev, petaPelayananSampah }))
              }
            />
          )}

          {/* Tab 10: Laporan Evaluasi Seluruh Kegiatan */}
          {activeTab === 'evaluasi' && (
            <EvaluasiTab
              data={currentYearData}
              allYearsData={dataStore}
              year={activeYear}
              isAdmin={isAdmin}
              onOpenLogin={() => setShowLoginModal(true)}
              onUpdateEvaluasiCatatan={(evaluasiCatatan) =>
                updateCurrentData((prev) => ({ ...prev, evaluasiCatatan }))
              }
              onPrint={handlePrint}
            />
          )}

          {/* Tab 11: Manajemen Pengguna & Admin (Hanya Admin & Super Admin) */}
          {activeTab === 'users' && (
            <UserManagementTab
              isAdmin={isAdmin}
              isSuperAdmin={isSuperAdmin}
              userRole={userRole}
              canManageUsers={canManageUsers}
              onOpenLogin={() => setShowLoginModal(true)}
            />
          )}
              </>
            )}
        </main>

        {/* Footer */}
        <footer className="bg-white border-t border-slate-200 py-4 px-6 text-xs text-slate-500 no-print flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            Dinas Lingkungan Hidup Kabupaten Katingan · Pemerintah Kabupaten Katingan
          </div>
          <div className="text-slate-400">
            Sistem Informasi Evaluasi Kinerja Lingkungan Hidup (SI-IKLH)
          </div>
        </footer>
      </div>
    </div>

      {/* Modal Add Year */}
      {showAddYearModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md p-6 animate-in fade-in">
            <h3 className="text-base font-bold text-slate-900 mb-2">
              Tambah Tahun Kinerja Baru
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Data tahun baru akan diduplikasi dari struktur tahun {activeYear} agar dapat langsung diperbarui target dan realisasinya.
            </p>
            <form onSubmit={handleAddYearSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Masukkan Angka Tahun:
                </label>
                <input
                  type="number"
                  min="2010"
                  max="2035"
                  value={newYearInput}
                  onChange={(e) => setNewYearInput(parseInt(e.target.value) || 2027)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 font-mono"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddYearModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs"
                >
                  Tambahkan Tahun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Login Modal */}
      <AdminLoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        isAdmin={isAdmin}
        isLoggedIn={isLoggedIn}
        adminName={adminName}
        userRole={userRole}
        userBidang={userBidang}
        onLoginSuccess={handleLoginSuccess}
        onLogout={handleLogout}
      />

      {/* Supabase Database Integration Modal - Khusus Super Administrator */}
      {isSuperAdmin && (
        <SupabaseModal
          isOpen={showSupabaseModal}
          onClose={() => setShowSupabaseModal(false)}
          dataStore={dataStore}
          onDataStoreUpdated={(newData) => setDataStore(newData)}
        />
      )}
    </div>
  );
}
