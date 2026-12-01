import React, { useState, useEffect } from 'react';
import {
  Database,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Download,
  RefreshCw,
  UploadCloud,
  DownloadCloud,
  X,
  ExternalLink,
  Table,
  ShieldCheck,
  Server,
  Zap,
  Info
} from 'lucide-react';
import {
  getSupabaseConfig,
  saveSupabaseConfig,
  testSupabaseConnection,
  syncLocalDataToSupabase,
  fetchAllDataFromSupabase,
  sanitizeSupabaseUrl
} from '../../services/supabaseClient';
import { SUPABASE_SCHEMA_SQL, SUPABASE_TABLES_META } from '../../services/supabaseSchemaSql';
import { YearlyDLHData } from '../../types/dlh';

interface SupabaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  dataStore: Record<number, YearlyDLHData>;
  onDataStoreUpdated: (newDataStore: Record<number, YearlyDLHData>) => void;
}

export const SupabaseModal: React.FC<SupabaseModalProps> = ({
  isOpen,
  onClose,
  dataStore,
  onDataStoreUpdated
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'config' | 'schema' | 'sync'>('config');
  const [urlInput, setUrlInput] = useState('');
  const [keyInput, setKeyInput] = useState('');
  const [urlNotice, setUrlNotice] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<{
    tested: boolean;
    loading: boolean;
    success: boolean;
    message: string;
    latencyMs?: number;
    tablesReady?: boolean;
  }>({
    tested: false,
    loading: false,
    success: false,
    message: ''
  });

  const [isCopied, setIsCopied] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [confirmPullCloud, setConfirmPullCloud] = useState(false);
  const [syncResult, setSyncResult] = useState<{
    success: boolean;
    message: string;
    details?: Record<string, number>;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      const cfg = getSupabaseConfig();
      setUrlInput(cfg.url);
      setKeyInput(cfg.anonKey);
      setUrlNotice(null);
      if (cfg.url && cfg.anonKey) {
        handleTestConnection(cfg.url, cfg.anonKey);
      } else {
        setConnectionStatus({
          tested: true,
          loading: false,
          success: false,
          message: 'Kredensial Supabase belum diisi. Masukkan URL dan Anon Key project Anda di bawah ini.'
        });
      }
    }
  }, [isOpen]);

  const handleUrlChange = (val: string) => {
    setUrlNotice(null);
    if (!val) {
      setUrlInput('');
      return;
    }

    // Detect common paste mistakes and automatically sanitize
    const sanitized = sanitizeSupabaseUrl(val);
    if (sanitized !== val.trim()) {
      setUrlInput(sanitized);
      if (val.includes('/rest/v1')) {
        setUrlNotice('Bagian "/rest/v1" otomatis dibersihkan karena SDK Supabase menambahkannya secara otomatis.');
      } else if (val.includes('supabase.com/dashboard/project/')) {
        setUrlNotice('URL Dashboard otomatis dikonversi ke Project API URL.');
      } else if (val.endsWith('/')) {
        setUrlNotice('Karakter slash akhir ("/") otomatis dihapus.');
      }
    } else {
      setUrlInput(val);
    }
  };

  const handleTestConnection = async (urlToTest?: string, keyToTest?: string) => {
    setConnectionStatus({ tested: false, loading: true, success: false, message: 'Menguji koneksi ke Supabase...' });
    
    const targetUrl = urlToTest !== undefined ? sanitizeSupabaseUrl(urlToTest) : urlInput;
    const targetKey = keyToTest !== undefined ? keyToTest.trim() : keyInput;

    // Save temporarily if testing from inputs
    if (targetUrl && targetKey) {
      saveSupabaseConfig(targetUrl, targetKey);
    }

    const res = await testSupabaseConnection();
    setConnectionStatus({
      tested: true,
      loading: false,
      success: res.success,
      message: res.message,
      latencyMs: res.latencyMs,
      tablesReady: res.tablesReady
    });
  };

  const handleSaveConfig = () => {
    const cleanUrl = sanitizeSupabaseUrl(urlInput);
    saveSupabaseConfig(cleanUrl, keyInput);
    handleTestConnection(cleanUrl, keyInput);
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
  };

  const handleDownloadSql = () => {
    const blob = new Blob([SUPABASE_SCHEMA_SQL], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'supabase-schema-dlh-katingan.sql';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSyncToCloud = async () => {
    setIsSyncing(true);
    setSyncResult(null);
    const res = await syncLocalDataToSupabase(dataStore);
    setIsSyncing(false);
    setSyncResult(res);
  };

  const handleFetchFromCloud = async () => {
    setConfirmPullCloud(false);
    setIsSyncing(true);
    setSyncResult(null);
    const res = await fetchAllDataFromSupabase();
    setIsSyncing(false);
    if (res.success && res.dataStore) {
      onDataStoreUpdated(res.dataStore);
      setSyncResult({
        success: true,
        message: res.message
      });
    } else {
      setSyncResult({
        success: false,
        message: res.message
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
        
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-900 text-white flex items-center justify-between border-b border-emerald-800/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shadow-inner">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold tracking-tight">Koneksi Database Supabase</h3>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  PostgreSQL 15+
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Struktur Database Kinerja DLH Kabupaten Katingan & Sinkronisasi Cloud
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-5 pt-3 border-b border-slate-200 bg-slate-50 text-xs font-semibold">
          <button
            onClick={() => setActiveSubTab('config')}
            className={`pb-3 px-3 border-b-2 flex items-center gap-1.5 transition-colors ${
              activeSubTab === 'config'
                ? 'border-emerald-600 text-emerald-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>Konfigurasi & Status</span>
          </button>
          <button
            onClick={() => setActiveSubTab('schema')}
            className={`pb-3 px-3 border-b-2 flex items-center gap-1.5 transition-colors ${
              activeSubTab === 'schema'
                ? 'border-emerald-600 text-emerald-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Table className="w-3.5 h-3.5" />
            <span>Struktur Database ({SUPABASE_TABLES_META.length} Tabel SQL)</span>
          </button>
          <button
            onClick={() => setActiveSubTab('sync')}
            className={`pb-3 px-3 border-b-2 flex items-center gap-1.5 transition-colors ${
              activeSubTab === 'sync'
                ? 'border-emerald-600 text-emerald-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sinkronisasi Data Cloud</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5 text-slate-700 text-xs">
          
          {/* TAB 1: CONFIG & STATUS */}
          {activeSubTab === 'config' && (
            <div className="space-y-5">
              {/* Status Banner */}
              <div
                className={`p-4 rounded-xl border flex flex-col gap-3 ${
                  connectionStatus.loading
                    ? 'bg-slate-50 border-slate-200 text-slate-700'
                    : connectionStatus.success && connectionStatus.tablesReady !== false
                    ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                    : connectionStatus.success && connectionStatus.tablesReady === false
                    ? 'bg-amber-50/90 border-amber-300 text-amber-950'
                    : 'bg-rose-50/80 border-rose-200 text-rose-900'
                }`}
              >
                <div className="flex items-start gap-3">
                  {connectionStatus.loading ? (
                    <RefreshCw className="w-5 h-5 text-slate-500 animate-spin shrink-0 mt-0.5" />
                  ) : connectionStatus.success && connectionStatus.tablesReady !== false ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : connectionStatus.success && connectionStatus.tablesReady === false ? (
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm">
                        {connectionStatus.loading
                          ? 'Memeriksa Koneksi...'
                          : connectionStatus.success && connectionStatus.tablesReady !== false
                          ? 'Status: Terhubung & Tabel Siap Digunakan'
                          : connectionStatus.success && connectionStatus.tablesReady === false
                          ? 'Status: Terhubung ke Server (Tabel Belum Dibuat)'
                          : 'Status: Belum Terhubung'}
                      </span>
                      {connectionStatus.latencyMs !== undefined && (
                        <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-slate-200 font-semibold text-slate-700">
                          {connectionStatus.latencyMs} ms
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs opacity-90 leading-relaxed">
                      {connectionStatus.message || 'Masukkan Project URL dan Anon Key untuk menghubungkan aplikasi ke Supabase.'}
                    </p>
                  </div>
                </div>

                {/* Prompt to create tables if connected but tables are missing */}
                {connectionStatus.success && connectionStatus.tablesReady === false && (
                  <div className="pt-2.5 border-t border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-amber-100/50 p-2.5 rounded-lg">
                    <div className="text-[11px] text-amber-900">
                      <strong>Langkah Selanjutnya:</strong> Jalankan script skema SQL di Supabase SQL Editor untuk mengaktifkan seluruh {SUPABASE_TABLES_META.length} tabel database.
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        handleCopySql();
                        setActiveSubTab('schema');
                      }}
                      className="px-3 py-1.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shrink-0 flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin SQL & Buka Tab Skema</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Form Input */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Zap className="w-4 h-4 text-emerald-600" />
                    <span>Pengaturan Kredensial Supabase</span>
                  </h4>
                  <a
                    href="https://supabase.com/dashboard"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-emerald-700 hover:text-emerald-800 flex items-center gap-1 font-semibold hover:underline"
                  >
                    <span>Buka Supabase Dashboard</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Supabase Project URL *
                  </label>
                  <input
                    type="text"
                    placeholder="https://xyzcompany.supabase.co"
                    value={urlInput}
                    onChange={(e) => handleUrlChange(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  {urlNotice && (
                    <div className="mt-1.5 p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                      <span>{urlNotice}</span>
                    </div>
                  )}
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Format: <code className="font-mono bg-slate-200/70 px-1 py-0.5 rounded text-slate-800">https://[project-ref].supabase.co</code> (jangan menambahkan <code className="text-rose-600 font-mono">/rest/v1</code>).
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Supabase Anon Public API Key *
                  </label>
                  <input
                    type="password"
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    value={keyInput}
                    onChange={(e) => setKeyInput(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <span className="text-[11px] text-slate-500 mt-0.5 block">
                    Dapat dilihat di menu <strong>Project Settings → API → Project API Keys (anon / public)</strong>.
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      setUrlInput('');
                      setKeyInput('');
                      setUrlNotice(null);
                      saveSupabaseConfig('', '');
                      setConnectionStatus({
                        tested: true,
                        loading: false,
                        success: false,
                        message: 'Kredensial telah direset.'
                      });
                    }}
                    className="px-3 py-1.5 text-xs text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors font-semibold"
                  >
                    Reset Kredensial
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={connectionStatus.loading || !urlInput || !keyInput}
                      onClick={() => handleTestConnection(urlInput, keyInput)}
                      className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
                    >
                      {connectionStatus.loading ? 'Menguji...' : 'Uji Koneksi'}
                    </button>
                    <button
                      type="button"
                      disabled={connectionStatus.loading || !urlInput || !keyInput}
                      onClick={handleSaveConfig}
                      className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors shadow-xs disabled:opacity-50"
                    >
                      Simpan & Terapkan
                    </button>
                  </div>
                </div>
              </div>

              {/* Troubleshooting PGRST125 Guide */}
              <div className="bg-amber-50/60 rounded-xl p-4 border border-amber-200 space-y-2">
                <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
                  <Info className="w-4 h-4 text-amber-700" />
                  <span>Solusi Mengatasi Error PGRST125 (Invalid path specified in request URL):</span>
                </div>
                <div className="space-y-1.5 text-[11px] text-amber-900/90 leading-relaxed pl-6 list-disc">
                  <p>
                    <strong>1. Path URL Ekstra (/rest/v1):</strong> Jangan memasukkan akhiran <code className="bg-amber-200/60 px-1 rounded text-rose-800">/rest/v1</code> pada isian URL. Aplikasi kini membersihkan akhiran ini secara otomatis menjadi <code className="bg-amber-200/60 px-1 rounded text-emerald-800">https://xyz.supabase.co</code>.
                  </p>
                  <p>
                    <strong>2. Tabel Belum Dibuat di Supabase:</strong> PostgREST mengeluarkan error <em>PGRST125 (404)</em> apabila tabel target (<code className="font-mono">dlh_years</code>) belum ada di database. Silakan klik tab <strong>Struktur Database ({SUPABASE_TABLES_META.length} Tabel SQL)</strong>, salin script SQL, lalu jalankan di <strong>Supabase SQL Editor</strong>.
                  </p>
                  <p>
                    <strong>3. URL Dashboard Browser:</strong> Jika Anda menyalin URL dari bilah alamat browser (<code className="bg-amber-200/60 px-1 rounded">supabase.com/dashboard/project/...</code>), sistem akan otomatis mengekstrak ID project Anda menjadi Project API URL yang valid.
                  </p>
                </div>
              </div>

              {/* Security & Architecture Info */}
              <div className="bg-emerald-50/50 rounded-xl p-4 border border-emerald-200 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-bold text-xs text-emerald-950">
                    Arsitektur Aman & Terstandarisasi
                  </span>
                  <p className="text-slate-600 leading-relaxed text-[11px]">
                    Koneksi menggunakan client-side public anon key yang dilindungi oleh <strong>Row Level Security (RLS)</strong> di Supabase.
                    Pengunjung dapat membaca data secara publik, sedangkan data administrasi dan perubahan terverifikasi tersimpan secara persisten di cloud PostgreSQL.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SCHEMA & TABLES */}
          {activeSubTab === 'schema' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">
                    Skema Database Relasional PostgreSQL DLH ({SUPABASE_TABLES_META.length} Tabel Lengkap: Kinerja, Realisasi PAD, Tata Lingkungan, Pemkab, Peta &amp; Batas Wilayah, Profil Kantor, Struktur Organisasi, Pengunjung, User)
                  </h4>
                  <p className="text-slate-500 text-xs mt-0.5">
                    Salin script SQL di bawah ini dan jalankan pada <strong>Supabase SQL Editor</strong> untuk membuat atau memperbarui seluruh {SUPABASE_TABLES_META.length} tabel secara otomatis dan aman.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopySql}
                    className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{isCopied ? 'Tersalin!' : 'Salin SQL Script'}</span>
                  </button>
                  <button
                    onClick={handleDownloadSql}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh .sql</span>
                  </button>
                </div>
              </div>

              {/* Table Metadata Grid */}
              <div>
                <span className="font-bold text-slate-900 block mb-2">Rincian {SUPABASE_TABLES_META.length} Tabel yang Dibuat:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
                  {SUPABASE_TABLES_META.map((t, idx) => (
                    <div key={t.name} className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-slate-900">
                          <span className="text-slate-400 mr-1.5">#{idx + 1}</span>
                          {t.name}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 shrink-0">
                          {t.category}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                        {t.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* SQL Viewer */}
              <div>
                <span className="font-bold text-slate-900 block mb-1.5">Preview SQL Migration Script:</span>
                <pre className="bg-slate-900 text-slate-200 p-4 rounded-xl text-[11px] font-mono overflow-x-auto max-h-64 border border-slate-800 leading-relaxed selection:bg-emerald-700">
                  {SUPABASE_SCHEMA_SQL}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 3: CLOUD DATA SYNC */}
          {activeSubTab === 'sync' && (
            <div className="space-y-5">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-emerald-600" />
                  <span>Sinkronisasi Data Dua Arah</span>
                </h4>
                <p className="text-slate-600 leading-relaxed text-xs">
                  Anda dapat mengirim seluruh data kinerja lingkungan hidup lokal (tahun 2024, 2025, 2026 beserta seluruh modul termasuk Tata Lingkungan & Dokumen Pemkab Katingan) ke Supabase Database,
                  atau mengambil data terbaru dari cloud untuk disinkronkan ke peramban.
                </p>
              </div>

              {/* Sync Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Push to Cloud */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm mb-1">
                      <UploadCloud className="w-4 h-4" />
                      <span>Kirim Data Lokal ke Supabase</span>
                    </div>
                    <p className="text-slate-500 text-xs leading-relaxed">
                      Mengunggah seluruh data IKLH, IKA, IKU, ISPU harian, IKTL, Sampah, Limbah B3, Pengaduan, Tata Lingkungan, Dokumen Pemkab, Program, Realisasi PAD Bulanan, Anggaran, Peta, Pengunjung Harian, serta Profil Kantor &amp; Struktur Organisasi ke tabel Supabase.
                    </p>
                  </div>
                  <button
                    disabled={isSyncing || !connectionStatus.success}
                    onClick={handleSyncToCloud}
                    className="w-full py-2 px-3 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-xs"
                  >
                    {isSyncing ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <UploadCloud className="w-3.5 h-3.5" />
                    )}
                    <span>Kirim Data ke Supabase</span>
                  </button>
                </div>

                {/* Pull from Cloud */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center gap-2 text-sky-700 font-bold text-sm mb-1">
                      <DownloadCloud className="w-4 h-4" />
                      <span>Tarik Data dari Supabase</span>
                    </div>
                    <p className="text-slate-500 text-xs leading-relaxed">
                      Memuat dan memperbarui data aplikasi di peramban ini menggunakan data resmi yang tersimpan di database Supabase.
                    </p>
                  </div>
                  {confirmPullCloud ? (
                    <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 space-y-2">
                      <p className="text-[11px] font-semibold text-amber-950">
                        Timpa data lokal peramban ini dengan data terbaru dari Supabase Cloud?
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isSyncing}
                          onClick={handleFetchFromCloud}
                          className="flex-1 py-1.5 px-2.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-md transition-colors"
                        >
                          Ya, Tarik Data
                        </button>
                        <button
                          type="button"
                          disabled={isSyncing}
                          onClick={() => setConfirmPullCloud(false)}
                          className="py-1.5 px-2.5 text-xs font-semibold text-slate-600 bg-white border border-slate-300 hover:bg-slate-100 rounded-md transition-colors"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      disabled={isSyncing || !connectionStatus.success}
                      onClick={() => setConfirmPullCloud(true)}
                      className="w-full py-2 px-3 text-xs font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-300 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-xs"
                    >
                      {isSyncing ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <DownloadCloud className="w-3.5 h-3.5" />
                      )}
                      <span>Tarik Data Cloud</span>
                    </button>
                  )}
                </div>

              </div>

              {/* Sync Result Feedback */}
              {syncResult && (
                <div
                  className={`p-3.5 rounded-xl border flex items-start gap-2.5 ${
                    syncResult.success
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  {syncResult.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <span className="font-bold">{syncResult.message}</span>
                    {syncResult.details && (
                      <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px] font-mono bg-white/70 p-2 rounded-lg border border-emerald-200">
                        {Object.entries(syncResult.details).map(([k, v]) => (
                          <span key={k}>
                            {k}: <strong>{v}</strong>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-100 border-t border-slate-200 flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 text-slate-500">
            <Info className="w-3.5 h-3.5" />
            <span>Koneksi Supabase DLH Kabupaten Katingan</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 font-semibold text-slate-700 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
};
