import React, { useState } from 'react';
import { Calendar, Plus, RotateCcw, ShieldCheck, Activity } from 'lucide-react';
import { YearlyDLHData } from '../types/dlh';
import { calculateIKLH } from '../utils/calculations';

interface YearSelectorProps {
  years: number[];
  activeYear: number;
  onSelectYear: (year: number) => void;
  onAddYear: (newYear: number) => void;
  onResetData: () => void;
  currentData: YearlyDLHData;
}

export const YearSelector: React.FC<YearSelectorProps> = ({
  years,
  activeYear,
  onSelectYear,
  onAddYear,
  onResetData,
  currentData
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [inputYear, setInputYear] = useState<number>(new Date().getFullYear() + 1);
  const iklhInfo = calculateIKLH(currentData);

  const handleCreateYear = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputYear || isNaN(inputYear)) return;
    if (years.includes(inputYear)) {
      alert(`Tahun ${inputYear} sudah terdaftar.`);
      return;
    }
    onAddYear(inputYear);
    setShowAddModal(false);
  };

  return (
    <div className="bg-white border-b border-slate-200 shadow-xs no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Left: Year Switcher & New Year */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <Calendar className="w-4 h-4 text-emerald-600" />
              <span>Tahun Data:</span>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg border border-slate-200">
              {years.map((y) => (
                <button
                  key={y}
                  onClick={() => onSelectYear(y)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                    activeYear === y
                      ? 'bg-white text-emerald-800 shadow-xs border border-slate-200/80 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                >
                  {y}
                </button>
              ))}
              <button
                onClick={() => setShowAddModal(true)}
                title="Tambah Tahun Baru"
                className="px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tambah Tahun</span>
              </button>
            </div>

            <button
              onClick={() => {
                if (confirm('Kembalikan seluruh data tahun ini ke data standar baseline DLH Kabupaten Katingan?')) {
                  onResetData();
                }
              }}
              title="Reset data tahun ini ke standar resmi"
              className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md border border-slate-200 transition-colors flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3 text-slate-400" />
              <span className="hidden sm:inline">Reset Baseline</span>
            </button>
          </div>

          {/* Right: Quick IKLH status banner for the active year */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-200">
              <Activity className="w-4 h-4 text-emerald-600" />
              <div className="text-xs">
                <span className="text-slate-500">Skor IKLH {activeYear}: </span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {iklhInfo.skor}
                </span>
              </div>
              <span className="text-slate-300">|</span>
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-slate-800">{iklhInfo.kategori}</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Modal Add Year */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md p-6 animate-in fade-in zoom-in duration-150">
            <h3 className="text-base font-bold text-slate-900 mb-2">
              Tambah Tahun Anggaran / Kinerja Baru
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Data untuk tahun baru akan diduplikasi dari struktur tahun {activeYear} sehingga Anda dapat langsung memperbarui target dan realisasi.
            </p>
            <form onSubmit={handleCreateYear} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Masukkan Angka Tahun:
                </label>
                <input
                  type="number"
                  min="2010"
                  max="2035"
                  value={inputYear}
                  onChange={(e) => setInputYear(parseInt(e.target.value) || 2027)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors shadow-xs"
                >
                  Tambahkan Tahun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
