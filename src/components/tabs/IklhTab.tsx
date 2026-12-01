import React, { useState } from 'react';
import { YearlyDLHData } from '../../types/dlh';
import { calculateIKLH } from '../../utils/calculations';
import { Droplets, Wind, Trees, Trash2, Sliders, CheckCircle2, Info, Lock } from 'lucide-react';
import { VisitorModeBanner } from '../common/VisitorModeBanner';

interface IklhTabProps {
  data: YearlyDLHData;
  onUpdateWeights: (newWeights: YearlyDLHData['bobotIklh']) => void;
  onNavigateTab: (tab: string) => void;
  isAdmin?: boolean;
  onOpenLogin?: () => void;
}

export const IklhTab: React.FC<IklhTabProps> = ({
  data,
  onUpdateWeights,
  onNavigateTab,
  isAdmin = false,
  onOpenLogin
}) => {
  const [showWeightConfig, setShowWeightConfig] = useState(false);
  const [tempWeights, setTempWeights] = useState(data.bobotIklh);

  const iklh = calculateIKLH(data);

  const handleSaveWeights = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateWeights(tempWeights);
    setShowWeightConfig(false);
  };

  const components = [
    {
      id: 'ika',
      label: 'Indeks Kualitas Air (IKA)',
      value: iklh.ika,
      targetAvg: (data.ikaList.reduce((acc, c) => acc + c.target, 0) / (data.ikaList.length || 1)).toFixed(2),
      weight: data.bobotIklh.bobotIka,
      icon: Droplets,
      color: 'blue',
      keterangan: `${data.ikaList.length} titik pantau perairan di Sungai Katingan & danau`,
      nav: 'ika'
    },
    {
      id: 'iku',
      label: 'Indeks Kualitas Udara (IKU)',
      value: iklh.iku,
      targetAvg: (data.ikuList.reduce((acc, c) => acc + c.target, 0) / (data.ikuList.length || 1)).toFixed(2),
      weight: data.bobotIklh.bobotIku,
      icon: Wind,
      color: 'emerald',
      keterangan: `${data.ikuList.length} lokasi pengujian kawasan perkantoran, transportasi, pemukiman`,
      nav: 'iku'
    },
    {
      id: 'iktl',
      label: 'Indeks Tutupan Lahan (IKTL)',
      value: iklh.iktl,
      targetAvg: (data.iktlList.reduce((acc, c) => acc + c.target, 0) / (data.iktlList.length || 1)).toFixed(2),
      weight: data.bobotIklh.bobotIktl,
      icon: Trees,
      color: 'teal',
      keterangan: 'Kawasan Hutan Lindung, TNBBBR & Konservasi Gambut',
      nav: 'iktl'
    },
    {
      id: 'ikps',
      label: 'Indeks Pengelolaan Sampah (IKPS)',
      value: iklh.ikps,
      targetAvg: '100.00',
      weight: data.bobotIklh.bobotIkps,
      icon: Trash2,
      color: 'amber',
      keterangan: 'Kinerja Pengurangan & Penanganan Sampah 12 Bulan',
      nav: 'ikps'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Title & Context */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            I. Indeks Kualitas Lingkungan Hidup (IKLH) Tahun {data.tahun}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Agregasi kinerja lingkungan hidup Kabupaten Katingan berdasarkan komponen IKA, IKU, IKTL, dan IKPS.
          </p>
        </div>
        <button
          onClick={() => {
            if (!isAdmin) {
              if (onOpenLogin) onOpenLogin();
              return;
            }
            setTempWeights(data.bobotIklh);
            setShowWeightConfig(!showWeightConfig);
          }}
          className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 self-start sm:self-auto shadow-xs ${
            isAdmin
              ? 'text-slate-700 bg-white border border-slate-200 hover:bg-slate-50'
              : 'text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100'
          }`}
        >
          {isAdmin ? (
            <>
              <Sliders className="w-3.5 h-3.5 text-slate-500" />
              <span>Pengaturan Bobot Rumus</span>
            </>
          ) : (
            <>
              <Lock className="w-3.5 h-3.5 text-amber-700" />
              <span>Login Admin untuk Ubah Bobot</span>
            </>
          )}
        </button>
      </div>

      {/* Visitor / Admin Status Banner */}
      <VisitorModeBanner isAdmin={isAdmin} onOpenLogin={onOpenLogin} formName="Indeks Kualitas Lingkungan Hidup (IKLH)" />

      {/* Weight Modal / Dropdown Config */}
      {showWeightConfig && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 animate-in fade-in">
          <div className="flex items-center gap-2 mb-3">
            <Info className="w-4 h-4 text-emerald-600" />
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Bobot Komponen Perhitungan IKLH (%)
            </h4>
          </div>
          <form onSubmit={handleSaveWeights} className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bobot IKA (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={tempWeights.bobotIka}
                onChange={(e) => setTempWeights({ ...tempWeights, bobotIka: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bobot IKU (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={tempWeights.bobotIku}
                onChange={(e) => setTempWeights({ ...tempWeights, bobotIku: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bobot IKTL (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={tempWeights.bobotIktl}
                onChange={(e) => setTempWeights({ ...tempWeights, bobotIktl: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bobot IKPS (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={tempWeights.bobotIkps}
                onChange={(e) => setTempWeights({ ...tempWeights, bobotIkps: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
              />
            </div>
            <div className="sm:col-span-4 flex items-center justify-between pt-2 border-t border-slate-200">
              <span className="text-xs text-slate-500 font-mono">
                Total Bobot: {tempWeights.bobotIka + tempWeights.bobotIku + tempWeights.bobotIktl + tempWeights.bobotIkps}%
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowWeightConfig(false)}
                  className="px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200 rounded-md"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-3 py-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md shadow-xs"
                >
                  Terapkan Bobot
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Main IKLH Executive Card */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 rounded-2xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden">
        {/* Subtle decorative geometry */}
        <div className="absolute right-0 top-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Indeks Komposit Kinerja Lingkungan Hidup Kabupaten Katingan</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              IKLH Katingan: <span className="text-emerald-400 font-mono tabular-nums">{iklh.skor}</span>
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              {iklh.deskripsi}
            </p>

            <div className="pt-2 flex flex-wrap gap-4 text-xs text-slate-300">
              <div className="bg-white/10 px-3 py-1.5 rounded-lg backdrop-blur-xs">
                Kategori: <strong className="text-white font-semibold">{iklh.kategori}</strong>
              </div>
              <div className="bg-white/10 px-3 py-1.5 rounded-lg backdrop-blur-xs">
                Formula: <span className="font-mono">({data.bobotIklh.bobotIka}% IKA) + ({data.bobotIklh.bobotIku}% IKU) + ({data.bobotIklh.bobotIktl}% IKTL) + ({data.bobotIklh.bobotIkps}% IKPS)</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white/5 border border-white/10 rounded-xl p-5 backdrop-blur-xs">
            <h4 className="text-xs font-semibold text-emerald-300 uppercase tracking-wider mb-3">
              Rentang Klasifikasi Permen LHK
            </h4>
            <div className="space-y-2 text-xs">
              <div className={`flex justify-between items-center px-2.5 py-1 rounded ${iklh.skor >= 80 ? 'bg-emerald-600/40 text-emerald-200 font-bold' : 'text-slate-400'}`}>
                <span>≥ 80.00</span>
                <span>Sangat Baik</span>
              </div>
              <div className={`flex justify-between items-center px-2.5 py-1 rounded ${iklh.skor >= 70 && iklh.skor < 80 ? 'bg-emerald-600/40 text-emerald-200 font-bold' : 'text-slate-400'}`}>
                <span>70.00 – 79.99</span>
                <span>Baik (Posisi Katingan)</span>
              </div>
              <div className={`flex justify-between items-center px-2.5 py-1 rounded ${iklh.skor >= 60 && iklh.skor < 70 ? 'bg-blue-600/40 text-blue-200 font-bold' : 'text-slate-400'}`}>
                <span>60.00 – 69.99</span>
                <span>Cukup / Sedang</span>
              </div>
              <div className={`flex justify-between items-center px-2.5 py-1 rounded ${iklh.skor >= 50 && iklh.skor < 60 ? 'bg-amber-600/40 text-amber-200 font-bold' : 'text-slate-400'}`}>
                <span>50.00 – 59.99</span>
                <span>Kurang</span>
              </div>
              <div className={`flex justify-between items-center px-2.5 py-1 rounded ${iklh.skor < 50 ? 'bg-rose-600/40 text-rose-200 font-bold' : 'text-slate-400'}`}>
                <span>&lt; 50.00</span>
                <span>Sangat Kurang</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Core Pillars Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {components.map((c) => {
          const Icon = c.icon;
          const contribution = ((c.value * c.weight) / 100).toFixed(2);
          return (
            <div
              key={c.id}
              className="bg-white rounded-xl border border-slate-200 p-5 hover:border-emerald-300 transition-colors shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700">
                    <Icon className="w-5 h-5 text-emerald-600" />
                  </div>
                  <span className="text-xs text-slate-600 font-medium font-mono">
                    Bobot {c.weight}%
                  </span>
                </div>

                <h4 className="text-sm font-bold text-slate-900 mb-1">
                  {c.label}
                </h4>
                <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                  {c.keterangan}
                </p>
              </div>

              <div>
                <div className="pt-3 border-t border-slate-100 flex items-baseline justify-between mb-2">
                  <span className="text-xs text-slate-500">Nilai Realisasi:</span>
                  <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                    {c.value}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 mb-3 font-mono">
                  <span>Kontribusi IKLH:</span>
                  <span className="font-semibold text-emerald-700">+{contribution} poin</span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden mb-3">
                  <div
                    className="bg-emerald-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, c.value)}%` }}
                  />
                </div>

                <button
                  onClick={() => onNavigateTab(c.nav)}
                  className="w-full py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors text-center"
                >
                  Kelola Data Detail →
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Visual Comparison & Analysis */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <h3 className="text-base font-bold text-slate-900 mb-2">
          Analisis Keseimbangan Indeks Lingkungan Hidup Katingan
        </h3>
        <p className="text-xs text-slate-500 mb-6">
          Perbandingan proporsi capaian antar keempat komponen pembentuk IKLH Tahun {data.tahun}.
        </p>

        <div className="space-y-4">
          {components.map((item) => (
            <div key={item.id} className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-700">{item.label}</span>
                <span className="font-mono text-slate-600 tabular-nums">
                  {item.value} / 100 ({item.value >= 70 ? 'Optimal' : item.value >= 60 ? 'Cukup' : 'Perlu Perhatian'})
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-emerald-600 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, item.value)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
