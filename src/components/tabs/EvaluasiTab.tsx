import React, { useState } from 'react';
import { YearlyDLHData } from '../../types/dlh';
import {
  calculateIKLH,
  summarizeMonthlySampah,
  calculateIKPS,
  formatAngka,
  formatRupiah,
  summarizePendapatanList
} from '../../utils/calculations';
import { Printer, Download, Save, Award, CheckCircle2, Lock } from 'lucide-react';
import { KatinganEmblem } from '../common/KatinganEmblem';
import { VisitorModeBanner } from '../common/VisitorModeBanner';

interface EvaluasiTabProps {
  data: YearlyDLHData;
  allYearsData: Record<number, YearlyDLHData>;
  year: number;
  onUpdateEvaluasiCatatan: (notes: YearlyDLHData['evaluasiCatatan']) => void;
  onPrint: () => void;
  isAdmin?: boolean;
  onOpenLogin?: () => void;
}

export const EvaluasiTab: React.FC<EvaluasiTabProps> = ({
  data,
  allYearsData,
  year,
  onUpdateEvaluasiCatatan,
  onPrint,
  isAdmin = false,
  onOpenLogin
}) => {
  const [notes, setNotes] = useState(data.evaluasiCatatan);
  const [isSaved, setIsSaved] = useState(false);

  const iklh = calculateIKLH(data);
  const sumPengurangan = summarizeMonthlySampah(data.ikpsData.pengurangan);
  const sumPenanganan = summarizeMonthlySampah(data.ikpsData.penanganan);
  const ikps = calculateIKPS(data.ikpsData);

  const currentPengawasan = data.lb3Pengawasan[0] || {
    indikatorNegatif: { jumlahMelanggar: 0, jumlahPemeriksaan: 0, persentaseKetidaktaatan: 0 },
    indikatorPositif: { jumlahTaat: 0, jumlahPemeriksaan: 0, persentaseKetaatan: 0 }
  };

  const totalPengaduan = data.pengaduanList.length;
  const selesaiPengaduan = data.pengaduanList.filter((p) => p.status === 'Selesai').length;
  const pctPengaduan = totalPengaduan > 0 ? ((selesaiPengaduan / totalPengaduan) * 100).toFixed(1) : '100';

  const realisasiTahunan = data.realisasiAnggaranTahunan;
  const totalPagu = realisasiTahunan?.paguDpaTotal || data.programKegiatanList.reduce((acc, c) => acc + (c.paguAnggaran || 0), 0);
  const totalRealisasiKeuangan = realisasiTahunan?.realisasiTotalKeuangan || data.programKegiatanList.reduce((acc, c) => acc + (c.realisasiAnggaran || 0), 0);
  const pctKeuangan = realisasiTahunan?.capaianKeuanganTotal 
    ? realisasiTahunan.capaianKeuanganTotal.toFixed(2)
    : (totalPagu > 0 ? ((totalRealisasiKeuangan / totalPagu) * 100).toFixed(2) : '0');

  const targetFisikTotal = realisasiTahunan?.targetTotalFisik ?? 100.0;
  const realisasiFisikTotal = realisasiTahunan?.realisasiTotalFisik ?? 99.5;
  const pctFisik = realisasiTahunan?.capaianFisikTotal 
    ? realisasiTahunan.capaianFisikTotal.toFixed(2) 
    : ((realisasiFisikTotal / targetFisikTotal) * 100).toFixed(2);

  const hasPendapatanList = Array.isArray(data.realisasiPendapatanList);
  const padSummary = hasPendapatanList ? summarizePendapatanList(data.realisasiPendapatanList) : null;
  const padTarget = padSummary ? padSummary.totalAnggaran : (data.padRetribusi?.target ?? 0);
  const padRealisasi = padSummary ? padSummary.totalRealisasi : (data.padRetribusi?.realisasi ?? 0);
  const padPersen = padSummary ? padSummary.persentaseTotal : (data.padRetribusi?.persentase ?? 0);

  const handleSaveNotes = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      if (onOpenLogin) onOpenLogin();
      return;
    }
    onUpdateEvaluasiCatatan(notes);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  const handleExportTextSummary = () => {
    const reportText = `
================================================================================
PEMERINTAH KABUPATEN KATINGAN - DINAS LINGKUNGAN HIDUP
LAPORAN EVALUASI KINERJA TAHUN ${year}
================================================================================

I. INDEKS KUALITAS LINGKUNGAN HIDUP (IKLH): ${iklh.skor} (${iklh.kategori})
- Indeks Kualitas Air (IKA): ${iklh.ika}
- Indeks Kualitas Udara (IKU): ${iklh.iku}
- Indeks Tutupan Lahan (IKTL): ${iklh.iktl}
- Indeks Pengelolaan Persampahan (IKPS): ${ikps}

II. PENGELOLAAN PERSAMPAHAN
- Pengurangan Sampah: ${sumPengurangan.totalRealisasi} Ton / Thn (${sumPengurangan.avgPersentase}%)
- Penanganan Sampah: ${sumPenanganan.totalRealisasi} Ton / Thn (${sumPenanganan.avgPersentase}%)
- Sampah Diangkut ke TPA: ${sumPenanganan.totalM3} M3

III. PENGAWASAN IZIN LINGKUNGAN & LIMBAH B3
- Tingkat Ketaatan (Positif): ${currentPengawasan.indikatorPositif.persentaseKetaatan}% (${currentPengawasan.indikatorPositif.jumlahTaat} dari ${currentPengawasan.indikatorPositif.jumlahPemeriksaan} usaha taat)
- Tingkat Pelanggaran (Negatif): ${currentPengawasan.indikatorNegatif.persentaseKetidaktaatan}% (${currentPengawasan.indikatorNegatif.jumlahMelanggar} melanggar)

IV. PENGADUAN LINGKUNGAN HIDUP
- Total Aduan: ${totalPengaduan} | Ditindaklanjuti & Selesai: ${selesaiPengaduan} (${pctPengaduan}%)

V. REALISASI ANGGARAN & FISIK PER TAHUN
- Pagu Total DPA: ${formatRupiah(totalPagu)}
- Realisasi Keuangan: ${formatRupiah(totalRealisasiKeuangan)} (${pctKeuangan}%)
- Capaian Kinerja Fisik: ${realisasiFisikTotal}% dari target ${targetFisikTotal}% (${pctFisik}%)

VI. KESIMPULAN & EVALUASI
${notes.kesimpulanUmum}

KENDALA:
${notes.kendalaTantangan}

REKOMENDASI:
${notes.rekomendasiSolusi}

Kasongan, ${notes.tanggalLaporan}
Kepala Dinas Lingkungan Hidup Kabupaten Katingan
${notes.namaKepalaDinas}
NIP. ${notes.nipKepalaDinas}
    `.trim();

    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Laporan_Evaluasi_DLH_Katingan_${year}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top action header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 no-print">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            7. Laporan Evaluasi Seluruh Kegiatan Kinerja DLH Tahun {year}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Format resmi evaluasi kinerja kedinasan lengkap dengan matriks capaian, analisis kendala, dan lembar pengesahan.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportTextSummary}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor Teks</span>
          </button>
          <button
            onClick={onPrint}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Format Kedinasan (PDF)</span>
          </button>
        </div>
      </div>

      {/* Visitor / Admin Status Banner */}
      <VisitorModeBanner isAdmin={isAdmin} onOpenLogin={onOpenLogin} formName="Laporan Evaluasi & Catatan Kedinasan" />

      {/* Official Kop Surat & Report Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10 text-slate-900">
        
        {/* Kop Surat Resmi DLH Kabupaten Katingan */}
        <div className="border-b-4 border-double border-slate-900 pb-5 mb-8 text-center relative flex items-center justify-center">
          <KatinganEmblem className="w-16 h-20 absolute left-2 top-0 hidden sm:block print:block" />
          <div className="max-w-3xl mx-auto space-y-1">
            <h4 className="text-sm sm:text-base font-bold tracking-widest uppercase text-slate-800">
              Pemerintah Kabupaten Katingan
            </h4>
            <h2 className="text-xl sm:text-2xl font-extrabold uppercase tracking-tight text-slate-950">
              Dinas Lingkungan Hidup
            </h2>
            <p className="text-xs text-slate-600">
              Komplek Perkantoran Pemerintah Daerah Jalan MT. Haryono, Kasongan 74411, Kalimantan Tengah
            </p>
            <p className="text-xs text-slate-500">
              Telepon: (0536) 4043xxx | Email: dlh@katingankab.go.id | Website: dlh.katingankab.go.id
            </p>
          </div>
        </div>

        {/* Title of Document */}
        <div className="text-center mb-8">
          <h3 className="text-base sm:text-lg font-bold uppercase tracking-wide text-slate-900 underline decoration-slate-400 underline-offset-4">
            Laporan Evaluasi Akuntabilitas Kinerja Instansi Pemerintah (LKjIP)
          </h3>
          <p className="text-xs font-semibold text-slate-500 mt-1 uppercase tracking-wider">
            Dinas Lingkungan Hidup Kabupaten Katingan Tahun Anggaran {year}
          </p>
        </div>

        {/* Section 1: Executive KPI Matrix */}
        <div className="mb-8">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-700" />
            <span>A. Rekapitulasi Capaian Indikator Kinerja Utama (IKU / IKLH)</span>
          </h4>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/80 text-slate-700 border-b border-slate-200 font-bold">
                  <th className="py-2.5 px-3 w-10 text-center">No</th>
                  <th className="py-2.5 px-3">Komponen Kinerja Lingkungan</th>
                  <th className="py-2.5 px-3 text-right">Target</th>
                  <th className="py-2.5 px-3 text-right">Realisasi</th>
                  <th className="py-2.5 px-3 text-right">Capaian (%)</th>
                  <th className="py-2.5 px-3 text-center">Klasifikasi Kinerja</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr className="bg-emerald-50/40 font-bold">
                  <td className="py-2.5 px-3 text-center font-mono">1</td>
                  <td className="py-2.5 px-3">Indeks Kualitas Lingkungan Hidup (IKLH)</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">70.00</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-800">{iklh.skor}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700">
                    {((iklh.skor / 70.0) * 100).toFixed(2)}%
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span className="font-bold text-emerald-800 uppercase text-[11px]">{iklh.kategori}</span>
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 text-center font-mono text-slate-400">1.a</td>
                  <td className="py-2 px-3 pl-6">Indeks Kualitas Air (IKA) Sungai Katingan & Danau</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">60.00</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{iklh.ika}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{((iklh.ika / 60) * 100).toFixed(2)}%</td>
                  <td className="py-2 px-3 text-center font-semibold text-slate-600">Cemar Ringan</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 text-center font-mono text-slate-400">1.b</td>
                  <td className="py-2 px-3 pl-6">Indeks Kualitas Udara (IKU)</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">84.00</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{iklh.iku}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{((iklh.iku / 84) * 100).toFixed(2)}%</td>
                  <td className="py-2 px-3 text-center font-semibold text-emerald-700">Sangat Baik</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 text-center font-mono text-slate-400">1.c</td>
                  <td className="py-2 px-3 pl-6">Indeks Tutupan Lahan (IKTL)</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">75.00</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{iklh.iktl}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{((iklh.iktl / 75) * 100).toFixed(2)}%</td>
                  <td className="py-2 px-3 text-center font-semibold text-teal-700">Terjaga Baik</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 text-center font-mono text-slate-400">1.d</td>
                  <td className="py-2 px-3 pl-6">Indeks Kinerja Pengelolaan Sampah (IKPS)</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">70.00</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{ikps}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{((ikps / 70) * 100).toFixed(2)}%</td>
                  <td className="py-2 px-3 text-center font-semibold text-slate-600">Tercapai</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 text-center font-mono">2</td>
                  <td className="py-2.5 px-3">Penanganan Sampah Masuk ke TPA Kasongan (M³)</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">12.000 M³</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                    {formatAngka(sumPenanganan.totalM3)} M³
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{sumPenanganan.avgPersentase}%</td>
                  <td className="py-2.5 px-3 text-center font-semibold text-slate-600">Terkelola</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 text-center font-mono">3</td>
                  <td className="py-2.5 px-3">Tingkat Ketaatan Izin Lingkungan Usaha & LB3 (Positif)</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">80.00%</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-emerald-700">
                    {formatAngka(currentPengawasan.indikatorPositif.persentaseKetaatan)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {((currentPengawasan.indikatorPositif.persentaseKetaatan / 80) * 100).toFixed(2)}%
                  </td>
                  <td className="py-2.5 px-3 text-center font-semibold text-emerald-700">Memenuhi Sasaran</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 text-center font-mono">4</td>
                  <td className="py-2.5 px-3">Penyelesaian Pengaduan Masalah Lingkungan</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">100%</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900">{pctPengaduan}%</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{pctPengaduan}%</td>
                  <td className="py-2.5 px-3 text-center font-semibold text-emerald-700">
                    {selesaiPengaduan}/{totalPengaduan} Tuntas
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 text-center font-mono">5</td>
                  <td className="py-2.5 px-3">Realisasi Keuangan Program & Kegiatan DPA</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{formatRupiah(totalPagu)}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                    {formatRupiah(totalRealisasiKeuangan)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-emerald-700">
                    {pctKeuangan}%
                  </td>
                  <td className="py-2.5 px-3 text-center font-semibold text-emerald-700">Sangat Tinggi</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 text-center font-mono">6</td>
                  <td className="py-2.5 px-3">Realisasi Fisik Kinerja Program & Pelayanan DLH</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{targetFisikTotal}%</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                    {realisasiFisikTotal}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-teal-700">
                    {pctFisik}%
                  </td>
                  <td className="py-2.5 px-3 text-center font-semibold text-teal-700">Sangat Baik</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 text-center font-mono">7</td>
                  <td className="py-2.5 px-3">Realisasi Anggaran Pendapatan (PAD)</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{formatRupiah(padTarget)}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                    {formatRupiah(padRealisasi)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-amber-700">
                    {formatAngka(padPersen)}%
                  </td>
                  <td className="py-2.5 px-3 text-center font-semibold text-amber-700">
                    {padPersen >= 90 ? 'Sangat Baik' : padPersen >= 70 ? 'Dalam Progres' : 'Perlu Optimalisasi'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 2: Form/Editable Evaluasi & Rekomendasi */}
        <div className="space-y-6 mb-10">
          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              B. Kesimpulan Umum Kinerja DLH Tahun {year}
            </h4>
            <textarea
              rows={3}
              value={notes.kesimpulanUmum}
              onChange={(e) => setNotes({ ...notes, kesimpulanUmum: e.target.value })}
              className="w-full p-3 text-xs border border-slate-300 rounded-lg leading-relaxed focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              C. Kendala dan Tantangan Strategis
            </h4>
            <textarea
              rows={3}
              value={notes.kendalaTantangan}
              onChange={(e) => setNotes({ ...notes, kendalaTantangan: e.target.value })}
              className="w-full p-3 text-xs border border-slate-300 rounded-lg leading-relaxed focus:ring-2 focus:ring-emerald-500 font-mono"
            />
          </div>

          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              D. Rekomendasi & Tindak Lanjut Program
            </h4>
            <textarea
              rows={3}
              value={notes.rekomendasiSolusi}
              onChange={(e) => setNotes({ ...notes, rekomendasiSolusi: e.target.value })}
              className="w-full p-3 text-xs border border-slate-300 rounded-lg leading-relaxed focus:ring-2 focus:ring-emerald-500 font-mono"
            />
          </div>

          {/* Signature info fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl no-print">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Kepala Dinas</label>
              <input
                type="text"
                value={notes.namaKepalaDinas}
                onChange={(e) => setNotes({ ...notes, namaKepalaDinas: e.target.value })}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">NIP Kepala Dinas</label>
              <input
                type="text"
                value={notes.nipKepalaDinas}
                onChange={(e) => setNotes({ ...notes, nipKepalaDinas: e.target.value })}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pangkat / Golongan Ruang</label>
              <input
                type="text"
                value={notes.pangkatGolongan}
                onChange={(e) => setNotes({ ...notes, pangkatGolongan: e.target.value })}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tempat & Tanggal Pengesahan</label>
              <input
                type="text"
                value={notes.tanggalLaporan}
                onChange={(e) => setNotes({ ...notes, tanggalLaporan: e.target.value })}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              />
            </div>
          </div>

          <div className="flex justify-end no-print">
            {isAdmin ? (
              <button
                onClick={handleSaveNotes}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaved ? 'Catatan Evaluasi Disimpan!' : 'Simpan Catatan Evaluasi'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="px-4 py-2 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
              >
                <Lock className="w-3.5 h-3.5 text-amber-700" />
                <span>Login Admin untuk Simpan Perubahan Catatan</span>
              </button>
            )}
          </div>
        </div>

        {/* Section 3: Official Signature Block */}
        <div className="pt-8 flex justify-end">
          <div className="w-72 text-center space-y-1 text-xs">
            <p className="text-slate-600">{notes.tanggalLaporan}</p>
            <p className="font-bold text-slate-900 uppercase">
              Kepala Dinas Lingkungan Hidup
              <br />
              Kabupaten Katingan
            </p>
            {/* Signature space */}
            <div className="h-20 flex items-center justify-center">
              <span className="text-[11px] text-slate-300 italic">[ Tanda Tangan & Cap Dinas ]</span>
            </div>
            <p className="font-bold text-slate-950 underline decoration-slate-400">
              {notes.namaKepalaDinas}
            </p>
            <p className="text-slate-600 text-[11px]">{notes.pangkatGolongan}</p>
            <p className="text-slate-600 font-mono text-[11px]">NIP. {notes.nipKepalaDinas}</p>
          </div>
        </div>

      </div>
    </div>
  );
};
