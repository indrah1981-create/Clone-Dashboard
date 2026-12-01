export type TriwulanStatus = 'Sudah' | 'Belum';

export interface IndicatorRow {
  id: string;
  nama: string;
  koordinat?: string; // e.g. "-1.9023, 113.3820" or "01°54'08.3"S 113°22'55.2"E"
  lat?: number;
  lng?: number;
  target: number;
  realisasi: number;
  persentase: number; // calculated as (realisasi / target) * 100
  satuan?: string;
  keterangan?: string;
}

export interface MonthlySampahData {
  bulan: string;
  target: number; // target ton/hari atau ton/bulan
  realisasi: number; // realisasi ton
  persentase: number; // realisasi / target * 100
  sampahKeTpaM3?: number; // m3 sampah yang diangkut ke TPA
}

export interface PengelolaanSampahData {
  pengurangan: MonthlySampahData[];
  penanganan: MonthlySampahData[];
}

export interface UsahaLB3 {
  id: string;
  namaUsaha: string;
  jenisUsaha: string; // misal: Rumah Sakit, Bengkel, Kebun Kelapa Sawit, Industri Pengolahan Kayu
  nomorIzin: string;
  jenisLimbah: string; // misal: Medis, Oli Bekas, Sludge, Aki Bekas
  kapasitasTps: string;
  alamatKecamatan: string;
  statusIzin: 'Aktif' | 'Perpanjangan' | 'Habis';
}

export interface LaporanTriwulanLB3 {
  id: string;
  namaUsaha: string;
  triwulan1: TriwulanStatus;
  triwulan2: TriwulanStatus;
  triwulan3: TriwulanStatus;
  triwulan4: TriwulanStatus;
  totalVolumeTon: number;
  nomorManifest: string;
  catatan?: string;
}

export interface PengawasanLB3 {
  // Indikator Negatif
  indikatorNegatif: {
    jumlahMelanggar: number; // Jumlah Penanggung Jawab Usaha/kegiatan yang melanggar
    jumlahPemeriksaan: number; // Jumlah Usaha/kegiatan dilakukan pemeriksaan
    persentaseKetidaktaatan: number; // (jumlahMelanggar / jumlahPemeriksaan) * 100
  };
  // Indikator Positif
  indikatorPositif: {
    jumlahTaat: number; // Jumlah Ketaatan Penanggung Jawab Usaha/kegiatan
    jumlahPemeriksaan: number; // Jumlah Usaha/kegiatan dilakukan pemeriksaan
    persentaseKetaatan: number; // (jumlahTaat / jumlahPemeriksaan) * 100
  };
}

export interface Pengaduan {
  id: string;
  tanggalPengaduan: string;
  namaPengaduan: string;
  pelapor: string;
  lokasi: string;
  tanggalDitanggapi: string;
  tanggapanTindaklanjut: string;
  status: 'Diterima' | 'Pemeriksaan Lapangan' | 'Tindak Lanjut' | 'Selesai';
}

export interface DokumenPDF {
  name: string;
  sizeBytes: number;
  uploadedAt: string;
  dataUrl?: string; // base64 or object URL
}

export interface RealisasiAnggaranBulanan {
  bulan: string; // Januari s.d. Desember
  targetKeuangan: number; // Rupiah
  realisasiKeuangan: number; // Rupiah
  persentaseKeuangan: number; // (realisasiKeuangan / targetKeuangan) * 100
  targetFisik: number; // %
  realisasiFisik: number; // %
  persentaseFisik: number; // (realisasiFisik / targetFisik) * 100
  keterangan?: string;
  kendala?: string; // Kendala yang dihadapi per bulan
}

export interface RealisasiAnggaranTahunan {
  paguDpaTotal: number; // Total pagu DPA tahunan DLH
  targetTotalKeuangan: number;
  realisasiTotalKeuangan: number;
  capaianKeuanganTotal: number; // %
  targetTotalFisik: number; // %
  realisasiTotalFisik: number; // %
  capaianFisikTotal: number; // %
  dataBulanan: RealisasiAnggaranBulanan[];
  catatanDeviasi?: string;
}

export interface ProgramKegiatanBulanan {
  bulan: string; // Januari s.d. Desember
  targetKeuangan: number; // Target keuangan per bulan (Rp)
  targetBelanjaOperasi?: number; // Target Belanja Operasi per bulan (Rp)
  targetBelanjaModal?: number; // Target Belanja Modal per bulan (Rp)
  jumlahPaket?: number; // Jumlah paket per bulan
  jumlahPaketOperasi?: number; // Jumlah paket Belanja Operasi per bulan
  jumlahPaketModal?: number; // Jumlah paket Belanja Modal per bulan
  realisasiPaket?: number; // Realisasi paket per bulan
  realisasiPaketOperasi?: number; // Realisasi paket Belanja Operasi per bulan
  realisasiPaketModal?: number; // Realisasi paket Belanja Modal per bulan
  belanjaOperasi?: number; // Rincian Belanja Operasi per bulan (Rp)
  belanjaModal?: number; // Rincian Belanja Modal per bulan (Rp)
  realisasiKeuangan: number; // Realisasi keuangan per bulan (Rp)
  capaianFisik: number; // Capaian fisik per bulan (%)
  capaianFisikOperasi?: number; // Capaian fisik Belanja Operasi per bulan (%)
  capaianFisikModal?: number; // Capaian fisik Belanja Modal per bulan (%)
}

export interface ProgramKegiatan {
  id: string;
  namaProgram: string;
  inputProgram?: string; // Indikator Input Program
  namaKegiatan: string;
  outputKegiatan?: string; // Indikator Output Kegiatan
  subKegiatan?: string; // Sub Kegiatan DPA / SIPD
  outcomeSubKegiatan?: string; // Indikator Outcome Sub Kegiatan
  paguAnggaran: number;
  realisasiAnggaran: number;
  persentaseKeuangan: number;
  persentaseFisik: number;
  pptk: string;
  keterangan: string;
  dokumenPdf: DokumenPDF[];
  realisasiBulanan?: ProgramKegiatanBulanan[];
}

export interface TitikPantauAir {
  id: string;
  namaLokasi: string;
  koordinat: { lat: number; lng: number };
  parameterUji: string;
  hasilIka: number;
  statusMutu: 'Memenuhi Baku Mutu' | 'Cemar Ringan' | 'Cemar Sedang' | 'Cemar Berat';
  periodePantau: string;
}

export interface TitikHotspotKarhutla {
  id: string;
  namaLokasi: string;
  kecamatan: string;
  koordinat: { lat: number; lng: number };
  tingkatKepercayaan: 'Rendah' | 'Sedang' | 'Tinggi';
  tanggal: string;
  satelit: string;
  statusVerifikasi: 'Diverifikasi Groundcheck' | 'Dipadamkan' | 'Terpantau';
  provinsi?: string;
  kabkota?: string;
  waktuDeteksi?: string;
  sumberData?: string;
}

export interface TitikPelayananSampah {
  id: string;
  namaLokasi: string;
  jenis: 'TPS 3R' | 'Kontainer Sampah' | 'Rute Truk Armada' | 'Bank Sampah';
  koordinat: { lat: number; lng: number };
  kapasitasM3: number;
  frekuensiAngkut: string;
  petugasArmada: string;
}

export type IspuCategory = 'Baik' | 'Sedang' | 'Tidak Sehat' | 'Sangat Tidak Sehat' | 'Berbahaya';

export interface IspuHarianData {
  id: string;
  tanggal: string; // YYYY-MM-DD
  waktuPantau: string; // e.g. "15:00 WIB"
  stasiun: string; // e.g. "Stasiun AQMS Kasongan"
  nilaiIspu: number; // Nilai ISPU tertinggi
  parameterKritis: string; // Parameter penentu (PM2.5, PM10, SO2, CO, O3, NO2, HC)
  kategori: IspuCategory;
  pm25?: number; // µg/m3
  pm10?: number; // µg/m3
  so2?: number;  // µg/m3
  co?: number;   // µg/m3
  o3?: number;   // µg/m3
  no2?: number;  // µg/m3
  hc?: number;   // µg/m3
  suhuC?: number;
  kelembabanPersen?: number;
  cuaca?: string;
  keterangan?: string;
  rekomendasiKesehatan?: string;
}

export interface DokumenTataLingkungan {
  id: string;
  namaPemrakarsa: string; // a. Nama Pemrakarsa
  alamat: string; // b. Alamat
  rencanaUsaha: string; // c. Rencana Usaha
  lokasi: string; // d. Lokasi
  besaranLuasan: string; // e. Besaran / Luasan
  bidangUsahaKegiatan: string; // f. Bidang Usaha/Kegiatan
  jenisPerizinanLingkungan: string; // g. Jenis Perizinan Lingkungan
  skDokumenIzin: string; // h. SK / Dokumen Izin Lingkungan
  penerbit: string; // i. Penerbit
  statusAktif: 'Aktif' | 'Tidak Aktif'; // j. Keterangan Aktif/Tidak Aktif
}

export interface RealisasiPendapatanBulanan {
  bulan: string; // Januari s.d. Desember
  targetPerbulan: number; // Target Perbulan (Rp)
  realisasiPerbulan: number; // Realisasi Pendapatan perbulan (Rp)
  keuanganPersen: number; // Keuangan % Perbulan (otomatis: realisasiPerbulan / targetPerbulan * 100)
  catatan?: string; // Catatan perbulan
}

export interface RealisasiPendapatanItem {
  id: string;
  namaJenisPendapatan: string;
  anggaran: number; // Total otomatis dari penjumlahan Target Perbulan
  realisasiKeuangan: number; // Total otomatis dari penjumlahan Realisasi Pendapatan perbulan
  persentaseKeuangan: number; // Total otomatis: (realisasiKeuangan / anggaran) * 100
  keterangan?: string;
  realisasiBulanan?: RealisasiPendapatanBulanan[];
}

export interface YearlyDLHData {
  tahun: number;
  catatanTahun?: string;
  // I. IKLH weights & calculations
  bobotIklh: {
    bobotIka: number; // default 30%
    bobotIku: number; // default 30%
    bobotIktl: number; // default 30%
    bobotIkps: number; // default 10%
  };
  // II. IKA
  ikaList: IndicatorRow[];
  // III. IKU (Indeks Kualitas Udara Tahunan)
  ikuList: IndicatorRow[];
  // III.b ISPU Harian (Indeks Standar Pencemaran Udara Harian)
  ispuHarianList?: IspuHarianData[];
  // IV. IKTL
  iktlList: IndicatorRow[];
  // V. IKPS
  ikpsData: PengelolaanSampahData;
  // VI. Limbah B3
  lb3DaftarUsaha: UsahaLB3[];
  lb3LaporanTriwulan: LaporanTriwulanLB3[];
  lb3Pengawasan: PengawasanLB3[];
  // VI.4 Pengaduan
  pengaduanList: Pengaduan[];
  // VI.4.b Tata Lingkungan dan Kehutanan
  tataLingkunganList?: DokumenTataLingkungan[];
  // VI.4.c Daftar Dokumen Diterbitkan Pemerintah Kabupaten Katingan
  dokumenPemkabList?: DokumenTataLingkungan[];
  // VI.5 Program & Kegiatan
  programKegiatanList: ProgramKegiatan[];
  // VI.5.a Realisasi Anggaran Pendapatan (PAD)
  realisasiPendapatanList?: RealisasiPendapatanItem[];
  // VI.5.b Realisasi Anggaran Pertahun (Bulanan Fisik & Keuangan)
  realisasiAnggaranTahunan?: RealisasiAnggaranTahunan;
  // VI.6 Peta Spasial
  petaTitikAir: TitikPantauAir[];
  petaHotspot: TitikHotspotKarhutla[];
  petaPelayananSampah: TitikPelayananSampah[];
  // PAD (Pendapatan Asli Daerah / Retribusi Pelayanan Kebersihan & Lab)
  padRetribusi?: {
    target: number; // in rupiah
    realisasi: number;
    persentase: number;
    satuan: string;
  };
  // Historical trends for executive charts
  historicalTrendIklh?: Array<{ tahun: number; skor: number }>;
  historicalPengaduan?: Array<{ tahun: number; total: number }>;
  // VII. Evaluasi
  evaluasiCatatan: {
    kesimpulanUmum: string;
    kendalaTantangan: string;
    rekomendasiSolusi: string;
    namaKepalaDinas: string;
    nipKepalaDinas: string;
    pangkatGolongan: string;
    tanggalLaporan: string;
  };
}

export type UserRole = 'superadmin' | 'admin' | 'operator' | 'user';

export interface DLHUser {
  id: string;
  username: string;
  email: string;
  namaLengkap: string;
  nip?: string;
  jabatan?: string;
  namaBidang?: string;
  role: UserRole;
  formPermissions?: Record<string, boolean>;
  password?: string;
  status: 'aktif' | 'nonaktif';
  telepon?: string;
  lastLogin?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface JumlahPengunjungHarian {
  tanggal: string; // YYYY-MM-DD
  jumlahPengunjung: number;
  updatedAt?: string;
}

export type LevelStrukturOrganisasi = 'kepala_dinas' | 'sekretaris' | 'kasubbag' | 'kabid' | 'jft';

export interface JabatanStrukturNode {
  id: string;
  jabatan: string;
  eselon: string;
  level: LevelStrukturOrganisasi;
  parentId?: string;
  namaPejabat: string;
  nip: string;
  pangkatGolongan: string;
  fotoDataUrl?: string;
  tugasSingkat?: string;
}

export interface ProfilKantorInstansi {
  namaInstansi: string;
  pemerintahDaerah: string;
  singkatan: string;
  tipePerangkatDaerah: string;
  alamat: string;
  kecamatanKota: string;
  provinsi: string;
  kodePos: string;
  telepon: string;
  email: string;
  website: string;
  jamPelayanan: string;
  dasarHukum: string;
  visi: string;
  misi: string[];
  tugasPokok: string;
  fungsiUtama: string[];
  mottoPelayanan: string;
  fotoKantorDataUrl?: string;
  updatedAt?: string;
}

export interface ProfilKantorData {
  instansi: ProfilKantorInstansi;
  struktur: JabatanStrukturNode[];
}

