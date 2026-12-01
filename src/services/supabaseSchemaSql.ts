// Schema SQL Export for Supabase Database setup
export const SUPABASE_SCHEMA_SQL = `-- ==============================================================================
-- STRUKTUR DATABASE SUPABASE - SISTEM INFORMASI KINERJA DLH KABUPATEN KATINGAN
-- Platform: Supabase (PostgreSQL 15+)
-- Total: 25 Tabel Relasional + Indeks Unik + Migrasi Aman + Seed Data + RLS + Trigger
-- ==============================================================================

-- 1. Enable Extension UUID & Pgcrypto
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Drop view dependen terlebih dahulu agar migrasi ulang tipe kolom aman (anti error 0A000)
DROP VIEW IF EXISTS v_dlh_program_kegiatan_terurut;

-- ==============================================================================
-- TABEL 1: MASTER DATA TAHUNAN & IKLH (dlh_years)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_years (
    tahun INT PRIMARY KEY,
    catatan_tahun TEXT,
    bobot_ika NUMERIC(5,2) DEFAULT 30.00,
    bobot_iku NUMERIC(5,2) DEFAULT 30.00,
    bobot_iktl NUMERIC(5,2) DEFAULT 30.00,
    bobot_ikps NUMERIC(5,2) DEFAULT 10.00,
    target_pad NUMERIC(18,2) DEFAULT 350000000.00,
    realisasi_pad NUMERIC(18,2) DEFAULT 342500000.00,
    persentase_pad NUMERIC(6,2) DEFAULT 97.86,
    kesimpulan_umum TEXT,
    kendala_tantangan TEXT,
    rekomendasi_solusi TEXT,
    nama_kepala_dinas VARCHAR(255) DEFAULT 'Drs. Yobie Sandra, M.Si.',
    nip_kepala_dinas VARCHAR(100) DEFAULT '19740512 199403 1 004',
    pangkat_golongan VARCHAR(100) DEFAULT 'Pembina Utama Muda (IV/c)',
    tanggal_laporan VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_years ADD COLUMN IF NOT EXISTS catatan_tahun TEXT;
ALTER TABLE dlh_years ADD COLUMN IF NOT EXISTS bobot_ika NUMERIC(5,2) DEFAULT 30.00;
ALTER TABLE dlh_years ADD COLUMN IF NOT EXISTS bobot_iku NUMERIC(5,2) DEFAULT 30.00;
ALTER TABLE dlh_years ADD COLUMN IF NOT EXISTS bobot_iktl NUMERIC(5,2) DEFAULT 30.00;
ALTER TABLE dlh_years ADD COLUMN IF NOT EXISTS bobot_ikps NUMERIC(5,2) DEFAULT 10.00;
ALTER TABLE dlh_years ADD COLUMN IF NOT EXISTS target_pad NUMERIC(18,2) DEFAULT 350000000.00;
ALTER TABLE dlh_years ADD COLUMN IF NOT EXISTS realisasi_pad NUMERIC(18,2) DEFAULT 342500000.00;
ALTER TABLE dlh_years ADD COLUMN IF NOT EXISTS persentase_pad NUMERIC(6,2) DEFAULT 97.86;
ALTER TABLE dlh_years ADD COLUMN IF NOT EXISTS kesimpulan_umum TEXT;
ALTER TABLE dlh_years ADD COLUMN IF NOT EXISTS kendala_tantangan TEXT;
ALTER TABLE dlh_years ADD COLUMN IF NOT EXISTS rekomendasi_solusi TEXT;
ALTER TABLE dlh_years ADD COLUMN IF NOT EXISTS nama_kepala_dinas VARCHAR(255) DEFAULT 'Drs. Yobie Sandra, M.Si.';
ALTER TABLE dlh_years ADD COLUMN IF NOT EXISTS nip_kepala_dinas VARCHAR(100) DEFAULT '19740512 199403 1 004';
ALTER TABLE dlh_years ADD COLUMN IF NOT EXISTS pangkat_golongan VARCHAR(100) DEFAULT 'Pembina Utama Muda (IV/c)';
ALTER TABLE dlh_years ADD COLUMN IF NOT EXISTS tanggal_laporan VARCHAR(100);

-- ==============================================================================
-- TABEL 2: INDEKS KUALITAS AIR (dlh_ika_records)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_ika_records (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    nama VARCHAR(255) NOT NULL,
    koordinat VARCHAR(100),
    lat NUMERIC(10,6),
    lng NUMERIC(10,6),
    target NUMERIC(8,2) DEFAULT 100.00,
    realisasi NUMERIC(8,2) NOT NULL DEFAULT 0,
    persentase NUMERIC(8,2) DEFAULT 0,
    satuan VARCHAR(50) DEFAULT 'Poin',
    keterangan TEXT,
    status_mutu VARCHAR(50) DEFAULT 'Cemar Ringan',
    parameter_uji TEXT,
    periode_pantau VARCHAR(100) DEFAULT 'Triwulan II',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_ika_records ADD COLUMN IF NOT EXISTS koordinat VARCHAR(100);
ALTER TABLE dlh_ika_records ADD COLUMN IF NOT EXISTS lat NUMERIC(10,6);
ALTER TABLE dlh_ika_records ADD COLUMN IF NOT EXISTS lng NUMERIC(10,6);
ALTER TABLE dlh_ika_records ADD COLUMN IF NOT EXISTS status_mutu VARCHAR(50) DEFAULT 'Cemar Ringan';
ALTER TABLE dlh_ika_records ADD COLUMN IF NOT EXISTS parameter_uji TEXT;
ALTER TABLE dlh_ika_records ADD COLUMN IF NOT EXISTS periode_pantau VARCHAR(100) DEFAULT 'Triwulan II';

-- ==============================================================================
-- TABEL 3: INDEKS KUALITAS UDARA TAHUNAN (dlh_iku_records)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_iku_records (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    nama VARCHAR(255) NOT NULL,
    koordinat VARCHAR(100),
    lat NUMERIC(10,6),
    lng NUMERIC(10,6),
    target NUMERIC(8,2) DEFAULT 100.00,
    realisasi NUMERIC(8,2) NOT NULL DEFAULT 0,
    persentase NUMERIC(8,2) DEFAULT 0,
    satuan VARCHAR(50) DEFAULT 'Poin',
    keterangan TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_iku_records ADD COLUMN IF NOT EXISTS koordinat VARCHAR(100);
ALTER TABLE dlh_iku_records ADD COLUMN IF NOT EXISTS lat NUMERIC(10,6);
ALTER TABLE dlh_iku_records ADD COLUMN IF NOT EXISTS lng NUMERIC(10,6);

-- ==============================================================================
-- TABEL 4: ISPU HARIAN / FIRST RELEASE (dlh_ispu_harian)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_ispu_harian (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    tanggal DATE NOT NULL,
    waktu_pantau VARCHAR(50) DEFAULT '15:00 WIB',
    stasiun VARCHAR(255) DEFAULT 'Stasiun AQMS Kasongan',
    nilai_ispu NUMERIC(8,2) NOT NULL DEFAULT 0,
    parameter_kritis VARCHAR(50) NOT NULL DEFAULT 'PM2.5',
    kategori VARCHAR(50) NOT NULL DEFAULT 'Baik', -- 'Baik', 'Sedang', 'Tidak Sehat', 'Sangat Tidak Sehat', 'Berbahaya'
    pm25 NUMERIC(8,2),
    pm10 NUMERIC(8,2),
    so2 NUMERIC(8,2),
    co NUMERIC(8,2),
    o3 NUMERIC(8,2),
    no2 NUMERIC(8,2),
    hc NUMERIC(8,2),
    suhu_c NUMERIC(5,2),
    kelembaban_persen NUMERIC(5,2),
    cuaca VARCHAR(100),
    keterangan TEXT,
    rekomendasi_kesehatan TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_ispu_harian ADD COLUMN IF NOT EXISTS waktu_pantau VARCHAR(50) DEFAULT '15:00 WIB';
ALTER TABLE dlh_ispu_harian ADD COLUMN IF NOT EXISTS stasiun VARCHAR(255) DEFAULT 'Stasiun AQMS Kasongan';
ALTER TABLE dlh_ispu_harian ADD COLUMN IF NOT EXISTS pm25 NUMERIC(8,2);
ALTER TABLE dlh_ispu_harian ADD COLUMN IF NOT EXISTS pm10 NUMERIC(8,2);
ALTER TABLE dlh_ispu_harian ADD COLUMN IF NOT EXISTS so2 NUMERIC(8,2);
ALTER TABLE dlh_ispu_harian ADD COLUMN IF NOT EXISTS co NUMERIC(8,2);
ALTER TABLE dlh_ispu_harian ADD COLUMN IF NOT EXISTS o3 NUMERIC(8,2);
ALTER TABLE dlh_ispu_harian ADD COLUMN IF NOT EXISTS no2 NUMERIC(8,2);
ALTER TABLE dlh_ispu_harian ADD COLUMN IF NOT EXISTS hc NUMERIC(8,2);
ALTER TABLE dlh_ispu_harian ADD COLUMN IF NOT EXISTS suhu_c NUMERIC(5,2);
ALTER TABLE dlh_ispu_harian ADD COLUMN IF NOT EXISTS kelembaban_persen NUMERIC(5,2);
ALTER TABLE dlh_ispu_harian ADD COLUMN IF NOT EXISTS cuaca VARCHAR(100);
ALTER TABLE dlh_ispu_harian ADD COLUMN IF NOT EXISTS keterangan TEXT;
ALTER TABLE dlh_ispu_harian ADD COLUMN IF NOT EXISTS rekomendasi_kesehatan TEXT;

-- ==============================================================================
-- TABEL 5: INDEKS KUALITAS TUTUPAN LAHAN (dlh_iktl_records)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_iktl_records (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    nama VARCHAR(255) NOT NULL,
    target NUMERIC(8,2) DEFAULT 100.00,
    realisasi NUMERIC(8,2) NOT NULL DEFAULT 0,
    persentase NUMERIC(8,2) DEFAULT 0,
    satuan VARCHAR(50) DEFAULT 'Poin',
    keterangan TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_iktl_records ADD COLUMN IF NOT EXISTS keterangan TEXT;

-- ==============================================================================
-- TABEL 6: PENGELOLAAN PERSAMPAHAN BULANAN (dlh_ikps_bulanan)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_ikps_bulanan (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    kategori_sampah VARCHAR(50) NOT NULL CHECK (kategori_sampah IN ('pengurangan', 'penanganan')), -- 'pengurangan' atau 'penanganan'
    bulan VARCHAR(50) NOT NULL,
    bulan_urutan INT NOT NULL CHECK (bulan_urutan BETWEEN 1 AND 12), -- 1 s.d. 12
    target NUMERIC(10,2) NOT NULL DEFAULT 0,
    realisasi NUMERIC(10,2) NOT NULL DEFAULT 0,
    persentase NUMERIC(8,2) DEFAULT 0,
    sampah_ke_tpa_m3 NUMERIC(10,2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_ikps_bulanan ADD COLUMN IF NOT EXISTS sampah_ke_tpa_m3 NUMERIC(10,2) DEFAULT 0;

-- ==============================================================================
-- TABEL 7: DAFTAR USAHA LIMBAH B3 (dlh_lb3_daftar_usaha)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_lb3_daftar_usaha (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    nama_usaha VARCHAR(255) NOT NULL,
    jenis_usaha VARCHAR(255) NOT NULL DEFAULT '',
    nomor_izin VARCHAR(255) NOT NULL DEFAULT '',
    jenis_limbah TEXT NOT NULL DEFAULT '',
    kapasitas_tps VARCHAR(100),
    alamat_kecamatan VARCHAR(255),
    status_izin VARCHAR(50) DEFAULT 'Aktif', -- 'Aktif', 'Perpanjangan', 'Habis'
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_lb3_daftar_usaha ADD COLUMN IF NOT EXISTS jenis_usaha VARCHAR(255) DEFAULT '';
ALTER TABLE dlh_lb3_daftar_usaha ADD COLUMN IF NOT EXISTS nomor_izin VARCHAR(255) DEFAULT '';
ALTER TABLE dlh_lb3_daftar_usaha ADD COLUMN IF NOT EXISTS jenis_limbah TEXT DEFAULT '';
ALTER TABLE dlh_lb3_daftar_usaha ADD COLUMN IF NOT EXISTS kapasitas_tps VARCHAR(100);
ALTER TABLE dlh_lb3_daftar_usaha ADD COLUMN IF NOT EXISTS alamat_kecamatan VARCHAR(255);
ALTER TABLE dlh_lb3_daftar_usaha ADD COLUMN IF NOT EXISTS status_izin VARCHAR(50) DEFAULT 'Aktif';

-- ==============================================================================
-- TABEL 8: LAPORAN TRIWULAN LIMBAH B3 (dlh_lb3_laporan_triwulan)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_lb3_laporan_triwulan (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    nama_usaha VARCHAR(255) NOT NULL,
    triwulan1 VARCHAR(20) DEFAULT 'Sudah',
    triwulan2 VARCHAR(20) DEFAULT 'Sudah',
    triwulan3 VARCHAR(20) DEFAULT 'Sudah',
    triwulan4 VARCHAR(20) DEFAULT 'Sudah',
    total_volume_ton NUMERIC(10,3) DEFAULT 0,
    nomor_manifest VARCHAR(255),
    catatan TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_lb3_laporan_triwulan ADD COLUMN IF NOT EXISTS total_volume_ton NUMERIC(10,3) DEFAULT 0;
ALTER TABLE dlh_lb3_laporan_triwulan ADD COLUMN IF NOT EXISTS nomor_manifest VARCHAR(255);
ALTER TABLE dlh_lb3_laporan_triwulan ADD COLUMN IF NOT EXISTS catatan TEXT;

-- ==============================================================================
-- TABEL 9: PENGAWASAN KETAATAN LIMBAH B3 (dlh_lb3_pengawasan)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_lb3_pengawasan (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    jumlah_melanggar INT DEFAULT 0,
    jumlah_taat INT DEFAULT 0,
    jumlah_pemeriksaan INT DEFAULT 0,
    persentase_ketidaktaatan NUMERIC(6,2) DEFAULT 0,
    persentase_ketaatan NUMERIC(6,2) DEFAULT 100,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_lb3_pengawasan ADD COLUMN IF NOT EXISTS jumlah_melanggar INT DEFAULT 0;
ALTER TABLE dlh_lb3_pengawasan ADD COLUMN IF NOT EXISTS jumlah_taat INT DEFAULT 0;
ALTER TABLE dlh_lb3_pengawasan ADD COLUMN IF NOT EXISTS jumlah_pemeriksaan INT DEFAULT 0;
ALTER TABLE dlh_lb3_pengawasan ADD COLUMN IF NOT EXISTS persentase_ketidaktaatan NUMERIC(6,2) DEFAULT 0;
ALTER TABLE dlh_lb3_pengawasan ADD COLUMN IF NOT EXISTS persentase_ketaatan NUMERIC(6,2) DEFAULT 100;

-- ==============================================================================
-- TABEL 10: PENGADUAN MASYARAKAT (dlh_pengaduan_masyarakat)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_pengaduan_masyarakat (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    tanggal_pengaduan DATE NOT NULL,
    nama_pengaduan VARCHAR(255) NOT NULL,
    pelapor VARCHAR(255) NOT NULL DEFAULT '',
    lokasi VARCHAR(255) NOT NULL DEFAULT '',
    tanggal_ditanggapi DATE,
    tanggapan_tindaklanjut TEXT,
    status VARCHAR(50) DEFAULT 'Selesai', -- 'Diterima', 'Pemeriksaan Lapangan', 'Tindak Lanjut', 'Selesai'
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_pengaduan_masyarakat ADD COLUMN IF NOT EXISTS pelapor VARCHAR(255) DEFAULT '';
ALTER TABLE dlh_pengaduan_masyarakat ADD COLUMN IF NOT EXISTS lokasi VARCHAR(255) DEFAULT '';
ALTER TABLE dlh_pengaduan_masyarakat ADD COLUMN IF NOT EXISTS tanggal_ditanggapi DATE;
ALTER TABLE dlh_pengaduan_masyarakat ADD COLUMN IF NOT EXISTS tanggapan_tindaklanjut TEXT;
ALTER TABLE dlh_pengaduan_masyarakat ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Selesai';

-- ==============================================================================
-- TABEL 11: TATA LINGKUNGAN DAN KEHUTANAN (dlh_tata_lingkungan)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_tata_lingkungan (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    nama_pemrakarsa VARCHAR(255) NOT NULL,
    alamat TEXT NOT NULL DEFAULT '',
    rencana_usaha TEXT NOT NULL DEFAULT '',
    lokasi VARCHAR(255) NOT NULL DEFAULT '',
    besaran_luasan VARCHAR(150),
    bidang_usaha_kegiatan VARCHAR(255), -- 'Pertanian', 'Kehutanan', 'Pekerjaan Umum', 'Kesehatan', 'Pertambangan & Energi', 'PU', 'Pariwisata', 'Jasa Lainnya'
    jenis_perizinan_lingkungan VARCHAR(150) NOT NULL DEFAULT 'UKL-UPL', -- 'Amdal', 'UKL-UPL', 'SPPL', 'Pertek', 'SLO'
    sk_dokumen_izin VARCHAR(255) NOT NULL DEFAULT '',
    penerbit VARCHAR(255) NOT NULL DEFAULT '',
    status_aktif VARCHAR(30) DEFAULT 'Aktif' CHECK (status_aktif IN ('Aktif', 'Tidak Aktif')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_tata_lingkungan ADD COLUMN IF NOT EXISTS alamat TEXT DEFAULT '';
ALTER TABLE dlh_tata_lingkungan ADD COLUMN IF NOT EXISTS rencana_usaha TEXT DEFAULT '';
ALTER TABLE dlh_tata_lingkungan ADD COLUMN IF NOT EXISTS lokasi VARCHAR(255) DEFAULT '';
ALTER TABLE dlh_tata_lingkungan ADD COLUMN IF NOT EXISTS besaran_luasan VARCHAR(150);
ALTER TABLE dlh_tata_lingkungan ADD COLUMN IF NOT EXISTS bidang_usaha_kegiatan VARCHAR(255);
ALTER TABLE dlh_tata_lingkungan ADD COLUMN IF NOT EXISTS jenis_perizinan_lingkungan VARCHAR(150) DEFAULT 'UKL-UPL';
ALTER TABLE dlh_tata_lingkungan ADD COLUMN IF NOT EXISTS sk_dokumen_izin VARCHAR(255) DEFAULT '';
ALTER TABLE dlh_tata_lingkungan ADD COLUMN IF NOT EXISTS penerbit VARCHAR(255) DEFAULT '';
ALTER TABLE dlh_tata_lingkungan ADD COLUMN IF NOT EXISTS status_aktif VARCHAR(30) DEFAULT 'Aktif';

-- ==============================================================================
-- TABEL 12: DAFTAR DOKUMEN IJIN LINGKUNGAN PEMKAB KATINGAN (dlh_dokumen_pemkab)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_dokumen_pemkab (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    nama_pemrakarsa VARCHAR(255) NOT NULL,
    alamat TEXT NOT NULL DEFAULT '',
    rencana_usaha TEXT NOT NULL DEFAULT '',
    lokasi VARCHAR(255) NOT NULL DEFAULT '',
    besaran_luasan VARCHAR(150),
    bidang_usaha_kegiatan VARCHAR(255), -- 'Pertanian', 'Kehutanan', 'Pekerjaan Umum', 'Kesehatan', 'Pertambangan & Energi', 'PU', 'Pariwisata', 'Jasa Lainnya'
    jenis_perizinan_lingkungan VARCHAR(150) NOT NULL DEFAULT 'UKL-UPL', -- 'Amdal', 'UKL-UPL', 'SPPL', 'Pertek', 'SLO'
    sk_dokumen_izin VARCHAR(255) NOT NULL DEFAULT '',
    penerbit VARCHAR(255) NOT NULL DEFAULT 'Pemerintah Kabupaten Katingan',
    status_aktif VARCHAR(30) DEFAULT 'Aktif' CHECK (status_aktif IN ('Aktif', 'Tidak Aktif')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_dokumen_pemkab ADD COLUMN IF NOT EXISTS alamat TEXT DEFAULT '';
ALTER TABLE dlh_dokumen_pemkab ADD COLUMN IF NOT EXISTS rencana_usaha TEXT DEFAULT '';
ALTER TABLE dlh_dokumen_pemkab ADD COLUMN IF NOT EXISTS lokasi VARCHAR(255) DEFAULT '';
ALTER TABLE dlh_dokumen_pemkab ADD COLUMN IF NOT EXISTS besaran_luasan VARCHAR(150);
ALTER TABLE dlh_dokumen_pemkab ADD COLUMN IF NOT EXISTS bidang_usaha_kegiatan VARCHAR(255);
ALTER TABLE dlh_dokumen_pemkab ADD COLUMN IF NOT EXISTS jenis_perizinan_lingkungan VARCHAR(150) DEFAULT 'UKL-UPL';
ALTER TABLE dlh_dokumen_pemkab ADD COLUMN IF NOT EXISTS sk_dokumen_izin VARCHAR(255) DEFAULT '';
ALTER TABLE dlh_dokumen_pemkab ADD COLUMN IF NOT EXISTS penerbit VARCHAR(255) DEFAULT 'Pemerintah Kabupaten Katingan';
ALTER TABLE dlh_dokumen_pemkab ADD COLUMN IF NOT EXISTS status_aktif VARCHAR(30) DEFAULT 'Aktif';

-- ==============================================================================
-- TABEL 13: PROGRAM & KEGIATAN DLH (dlh_program_kegiatan)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_program_kegiatan (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    master_program_id VARCHAR(100),
    nama_program TEXT NOT NULL,
    input_program TEXT,
    master_kegiatan_id VARCHAR(100),
    nama_kegiatan TEXT NOT NULL,
    output_kegiatan TEXT,
    master_sub_kegiatan_id VARCHAR(100),
    sub_kegiatan TEXT,
    outcome_sub_kegiatan TEXT,
    pagu_anggaran NUMERIC(18,2) DEFAULT 0,
    realisasi_anggaran NUMERIC(18,2) DEFAULT 0,
    saldo_anggaran NUMERIC(18,2) DEFAULT 0,
    jumlah_paket INT NOT NULL DEFAULT 0,
    realisasi_paket INT NOT NULL DEFAULT 0,
    persentase_keuangan NUMERIC(8,2) DEFAULT 0,
    persentase_fisik NUMERIC(8,2) DEFAULT 0,
    pptk VARCHAR(255),
    keterangan TEXT,
    urutan INT NOT NULL DEFAULT 0,
    dokumen_pdf JSONB DEFAULT '[]'::jsonb,
    realisasi_bulanan JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'dlh_program_kegiatan'
          AND column_name = 'nama_program' AND data_type <> 'text'
    ) THEN
        ALTER TABLE dlh_program_kegiatan ALTER COLUMN nama_program TYPE TEXT;
    END IF;
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'dlh_program_kegiatan'
          AND column_name = 'nama_kegiatan' AND data_type <> 'text'
    ) THEN
        ALTER TABLE dlh_program_kegiatan ALTER COLUMN nama_kegiatan TYPE TEXT;
    END IF;
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'dlh_program_kegiatan'
          AND column_name = 'sub_kegiatan' AND data_type <> 'text'
    ) THEN
        ALTER TABLE dlh_program_kegiatan ALTER COLUMN sub_kegiatan TYPE TEXT;
    END IF;
END $$;
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS master_program_id VARCHAR(100);
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS input_program TEXT;
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS master_kegiatan_id VARCHAR(100);
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS output_kegiatan TEXT;
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS master_sub_kegiatan_id VARCHAR(100);
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS sub_kegiatan TEXT;
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS outcome_sub_kegiatan TEXT;
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS pagu_anggaran NUMERIC(18,2) DEFAULT 0;
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS realisasi_anggaran NUMERIC(18,2) DEFAULT 0;
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS saldo_anggaran NUMERIC(18,2) DEFAULT 0;
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS jumlah_paket INT NOT NULL DEFAULT 0;
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS realisasi_paket INT NOT NULL DEFAULT 0;
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS persentase_keuangan NUMERIC(8,2) DEFAULT 0;
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS persentase_fisik NUMERIC(8,2) DEFAULT 0;
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS pptk VARCHAR(255);
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS keterangan TEXT;
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS urutan INT NOT NULL DEFAULT 0;
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS dokumen_pdf JSONB DEFAULT '[]'::jsonb;
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS realisasi_bulanan JSONB DEFAULT '[]'::jsonb;

-- ==============================================================================
-- TABEL 14: REALISASI ANGGARAN TAHUNAN (dlh_realisasi_anggaran_tahunan)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_realisasi_anggaran_tahunan (
    tahun INT PRIMARY KEY REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    pagu_dpa_total NUMERIC(18,2) DEFAULT 0,
    target_total_keuangan NUMERIC(18,2) DEFAULT 0,
    realisasi_total_keuangan NUMERIC(18,2) DEFAULT 0,
    capaian_keuangan_total NUMERIC(8,2) DEFAULT 0,
    target_total_fisik NUMERIC(8,2) DEFAULT 100.00,
    realisasi_total_fisik NUMERIC(8,2) DEFAULT 0,
    capaian_fisik_total NUMERIC(8,2) DEFAULT 0,
    catatan_deviasi TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_realisasi_anggaran_tahunan ADD COLUMN IF NOT EXISTS catatan_deviasi TEXT;

-- ==============================================================================
-- TABEL 15: REALISASI ANGGARAN 12 BULAN (dlh_realisasi_anggaran_bulanan)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_realisasi_anggaran_bulanan (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    bulan VARCHAR(50) NOT NULL,
    bulan_urutan INT NOT NULL, -- 1 s.d. 12
    target_keuangan NUMERIC(18,2) DEFAULT 0,
    realisasi_keuangan NUMERIC(18,2) DEFAULT 0,
    persentase_keuangan NUMERIC(8,2) DEFAULT 0,
    target_fisik NUMERIC(8,2) DEFAULT 0,
    realisasi_fisik NUMERIC(8,2) DEFAULT 0,
    persentase_fisik NUMERIC(8,2) DEFAULT 0,
    keterangan TEXT,
    kendala TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_realisasi_anggaran_bulanan ADD COLUMN IF NOT EXISTS kendala TEXT;


-- ==============================================================================
-- TABEL 16: PETA SPASIAL & GIS KALIMANTAN / KATINGAN (dlh_peta_spasial)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_peta_spasial (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    tipe_layer VARCHAR(50) NOT NULL CHECK (tipe_layer IN ('air', 'hotspot', 'sampah')), -- 'air', 'hotspot', 'sampah'
    nama_lokasi VARCHAR(255) NOT NULL,
    lat NUMERIC(11,7) NOT NULL,
    lng NUMERIC(11,7) NOT NULL,
    kecamatan VARCHAR(150),
    provinsi VARCHAR(150),
    kabkota VARCHAR(150),
    parameter_uji TEXT,
    hasil_ika NUMERIC(8,2),
    status_mutu VARCHAR(50),
    periode_pantau VARCHAR(100),
    tingkat_kepercayaan VARCHAR(50),
    tanggal DATE,
    waktu_deteksi VARCHAR(100),
    satelit VARCHAR(100),
    status_verifikasi VARCHAR(50),
    sumber_data VARCHAR(150),
    jenis_fasilitas VARCHAR(100),
    kapasitas_m3 NUMERIC(10,2),
    frekuensi_angkut VARCHAR(100),
    petugas_armada VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS kecamatan VARCHAR(150);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS provinsi VARCHAR(150);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS kabkota VARCHAR(150);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS parameter_uji TEXT;
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS hasil_ika NUMERIC(8,2);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS status_mutu VARCHAR(50);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS periode_pantau VARCHAR(100);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS tingkat_kepercayaan VARCHAR(50);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS tanggal DATE;
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS waktu_deteksi VARCHAR(100);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS satelit VARCHAR(100);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS status_verifikasi VARCHAR(50);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS sumber_data VARCHAR(150);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS jenis_fasilitas VARCHAR(100);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS kapasitas_m3 NUMERIC(10,2);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS frekuensi_angkut VARCHAR(100);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS petugas_armada VARCHAR(255);
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'dlh_peta_spasial'
          AND column_name = 'lat' AND (numeric_precision IS DISTINCT FROM 11 OR numeric_scale IS DISTINCT FROM 7)
    ) THEN
        ALTER TABLE dlh_peta_spasial ALTER COLUMN lat TYPE NUMERIC(11,7);
    END IF;
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'dlh_peta_spasial'
          AND column_name = 'lng' AND (numeric_precision IS DISTINCT FROM 11 OR numeric_scale IS DISTINCT FROM 7)
    ) THEN
        ALTER TABLE dlh_peta_spasial ALTER COLUMN lng TYPE NUMERIC(11,7);
    END IF;
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'dlh_peta_spasial'
          AND column_name = 'kecamatan' AND character_maximum_length IS DISTINCT FROM 150
    ) THEN
        ALTER TABLE dlh_peta_spasial ALTER COLUMN kecamatan TYPE VARCHAR(150);
    END IF;
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'dlh_peta_spasial'
          AND column_name = 'satelit' AND character_maximum_length IS DISTINCT FROM 100
    ) THEN
        ALTER TABLE dlh_peta_spasial ALTER COLUMN satelit TYPE VARCHAR(100);
    END IF;
END $$;

-- ==============================================================================
-- TABEL 17: USER DAN ADMINISTRATOR SISTEM (dlh_users)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_users (
    id VARCHAR(100) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    nama_lengkap VARCHAR(200) NOT NULL,
    nip VARCHAR(50),
    jabatan VARCHAR(150),
    nama_bidang VARCHAR(200),
    role VARCHAR(50) NOT NULL DEFAULT 'operator', -- 'superadmin', 'admin', 'operator', 'user'
    form_permissions JSONB DEFAULT '{}'::jsonb,
    password_hash VARCHAR(255) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'aktif', -- 'aktif', 'nonaktif'
    telepon VARCHAR(50),
    last_login TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_users ADD COLUMN IF NOT EXISTS nip VARCHAR(50);
ALTER TABLE dlh_users ADD COLUMN IF NOT EXISTS jabatan VARCHAR(150);
ALTER TABLE dlh_users ADD COLUMN IF NOT EXISTS nama_bidang VARCHAR(200);
ALTER TABLE dlh_users ADD COLUMN IF NOT EXISTS form_permissions JSONB DEFAULT '{}'::jsonb;
ALTER TABLE dlh_users ADD COLUMN IF NOT EXISTS telepon VARCHAR(50);
ALTER TABLE dlh_users ADD COLUMN IF NOT EXISTS last_login TIMESTAMPTZ;

-- ==============================================================================
-- TABEL 18: JUMLAH PENGUNJUNG SETIAP HARI (dlh_pengunjung_harian)
-- ==============================================================================
-- Migrasi aman: apabila tabel lama berstruktur buku tamu masih ada tanpa kolom jumlah_pengunjung,
-- konversi rekapitulasi harian ke struktur ringkas (tanggal, jumlah_pengunjung)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'dlh_pengunjung_harian'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'dlh_pengunjung_harian' AND column_name = 'jumlah_pengunjung'
    ) THEN
        CREATE TEMP TABLE tmp_pengunjung_rekap AS
        SELECT tanggal::date AS tanggal, COUNT(*)::int AS jumlah_pengunjung
        FROM dlh_pengunjung_harian
        WHERE tanggal IS NOT NULL
        GROUP BY tanggal::date;

        DROP TABLE dlh_pengunjung_harian CASCADE;

        CREATE TABLE dlh_pengunjung_harian (
            tanggal DATE PRIMARY KEY,
            jumlah_pengunjung INT NOT NULL DEFAULT 0 CHECK (jumlah_pengunjung >= 0),
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );

        INSERT INTO dlh_pengunjung_harian (tanggal, jumlah_pengunjung)
        SELECT tanggal, jumlah_pengunjung FROM tmp_pengunjung_rekap
        ON CONFLICT (tanggal) DO UPDATE SET jumlah_pengunjung = EXCLUDED.jumlah_pengunjung;

        DROP TABLE IF EXISTS tmp_pengunjung_rekap;
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS dlh_pengunjung_harian (
    tanggal DATE PRIMARY KEY,
    jumlah_pengunjung INT NOT NULL DEFAULT 0 CHECK (jumlah_pengunjung >= 0),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_pengunjung_harian ADD COLUMN IF NOT EXISTS jumlah_pengunjung INT NOT NULL DEFAULT 0;

-- ==============================================================================
-- TABEL 19: PROFIL KANTOR INSTANSI (dlh_profil_instansi)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_profil_instansi (
    id VARCHAR(100) PRIMARY KEY DEFAULT 'dlh-katingan',
    nama_instansi VARCHAR(255) NOT NULL,
    pemerintah_daerah VARCHAR(255) NOT NULL DEFAULT 'Pemerintah Kabupaten Katingan',
    singkatan VARCHAR(100) DEFAULT 'DLH Kab. Katingan',
    tipe_perangkat_daerah VARCHAR(255),
    alamat TEXT NOT NULL DEFAULT '',
    kecamatan_kota VARCHAR(255),
    provinsi VARCHAR(150) DEFAULT 'Kalimantan Tengah',
    kode_pos VARCHAR(20),
    telepon VARCHAR(100),
    email VARCHAR(255),
    website VARCHAR(255),
    jam_pelayanan TEXT,
    dasar_hukum TEXT,
    visi TEXT,
    misi JSONB DEFAULT '[]'::jsonb,
    tugas_pokok TEXT,
    fungsi_utama JSONB DEFAULT '[]'::jsonb,
    motto_pelayanan TEXT,
    foto_kantor_data_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_profil_instansi ADD COLUMN IF NOT EXISTS singkatan VARCHAR(100) DEFAULT 'DLH Kab. Katingan';
ALTER TABLE dlh_profil_instansi ADD COLUMN IF NOT EXISTS tipe_perangkat_daerah VARCHAR(255);
ALTER TABLE dlh_profil_instansi ADD COLUMN IF NOT EXISTS kecamatan_kota VARCHAR(255);
ALTER TABLE dlh_profil_instansi ADD COLUMN IF NOT EXISTS provinsi VARCHAR(150) DEFAULT 'Kalimantan Tengah';
ALTER TABLE dlh_profil_instansi ADD COLUMN IF NOT EXISTS kode_pos VARCHAR(20);
ALTER TABLE dlh_profil_instansi ADD COLUMN IF NOT EXISTS telepon VARCHAR(100);
ALTER TABLE dlh_profil_instansi ADD COLUMN IF NOT EXISTS email VARCHAR(255);
ALTER TABLE dlh_profil_instansi ADD COLUMN IF NOT EXISTS website VARCHAR(255);
ALTER TABLE dlh_profil_instansi ADD COLUMN IF NOT EXISTS jam_pelayanan TEXT;
ALTER TABLE dlh_profil_instansi ADD COLUMN IF NOT EXISTS dasar_hukum TEXT;
ALTER TABLE dlh_profil_instansi ADD COLUMN IF NOT EXISTS visi TEXT;
ALTER TABLE dlh_profil_instansi ADD COLUMN IF NOT EXISTS misi JSONB DEFAULT '[]'::jsonb;
ALTER TABLE dlh_profil_instansi ADD COLUMN IF NOT EXISTS tugas_pokok TEXT;
ALTER TABLE dlh_profil_instansi ADD COLUMN IF NOT EXISTS fungsi_utama JSONB DEFAULT '[]'::jsonb;
ALTER TABLE dlh_profil_instansi ADD COLUMN IF NOT EXISTS motto_pelayanan TEXT;
ALTER TABLE dlh_profil_instansi ADD COLUMN IF NOT EXISTS foto_kantor_data_url TEXT;

-- ==============================================================================
-- TABEL 20: BAGAN STRUKTUR ORGANISASI & FOTO PEJABAT (dlh_struktur_organisasi)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_struktur_organisasi (
    id VARCHAR(100) PRIMARY KEY,
    instansi_id VARCHAR(100) NOT NULL DEFAULT 'dlh-katingan' REFERENCES dlh_profil_instansi(id) ON DELETE CASCADE,
    jabatan VARCHAR(255) NOT NULL,
    eselon VARCHAR(100),
    level VARCHAR(50) NOT NULL CHECK (level IN ('kepala_dinas', 'sekretaris', 'kasubbag', 'kabid', 'jft')),
    parent_id VARCHAR(100),
    urutan INT NOT NULL DEFAULT 0,
    nama_pejabat VARCHAR(255) NOT NULL,
    nip VARCHAR(100),
    pangkat_golongan VARCHAR(150),
    foto_data_url TEXT,
    tugas_singkat TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

DO $$
DECLARE
    c_name TEXT;
BEGIN
    FOR c_name IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'dlh_struktur_organisasi'::regclass
          AND contype = 'c'
          AND pg_get_constraintdef(oid) ILIKE '%level%'
    LOOP
        EXECUTE format('ALTER TABLE dlh_struktur_organisasi DROP CONSTRAINT IF EXISTS %I', c_name);
    END LOOP;
END $$;

UPDATE dlh_struktur_organisasi
SET level = 'jft'
WHERE level IS NULL OR level NOT IN ('kepala_dinas', 'sekretaris', 'kasubbag', 'kabid', 'jft');

ALTER TABLE dlh_struktur_organisasi ADD CONSTRAINT dlh_struktur_organisasi_level_check CHECK (level IN ('kepala_dinas', 'sekretaris', 'kasubbag', 'kabid', 'jft'));

ALTER TABLE dlh_struktur_organisasi ADD COLUMN IF NOT EXISTS instansi_id VARCHAR(100) DEFAULT 'dlh-katingan';
ALTER TABLE dlh_struktur_organisasi ADD COLUMN IF NOT EXISTS eselon VARCHAR(100);
ALTER TABLE dlh_struktur_organisasi ADD COLUMN IF NOT EXISTS parent_id VARCHAR(100);
ALTER TABLE dlh_struktur_organisasi ADD COLUMN IF NOT EXISTS urutan INT NOT NULL DEFAULT 0;
ALTER TABLE dlh_struktur_organisasi ADD COLUMN IF NOT EXISTS nip VARCHAR(100);
ALTER TABLE dlh_struktur_organisasi ADD COLUMN IF NOT EXISTS pangkat_golongan VARCHAR(150);
ALTER TABLE dlh_struktur_organisasi ADD COLUMN IF NOT EXISTS foto_data_url TEXT;
ALTER TABLE dlh_struktur_organisasi ADD COLUMN IF NOT EXISTS tugas_singkat TEXT;

-- ==============================================================================
-- TABEL 21: MASTER PROGRAM & INPUT / MASUKAN (dlh_master_program)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_master_program (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    nama_program TEXT NOT NULL,
    input_program TEXT DEFAULT '',
    urutan INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_master_program ADD COLUMN IF NOT EXISTS input_program TEXT DEFAULT '';
ALTER TABLE dlh_master_program ADD COLUMN IF NOT EXISTS urutan INT NOT NULL DEFAULT 0;

-- ==============================================================================
-- TABEL 22: MASTER KEGIATAN & OUTPUT / KELUARAN (dlh_master_kegiatan)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_master_kegiatan (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    program_id VARCHAR(100) REFERENCES dlh_master_program(id) ON DELETE CASCADE,
    nama_program TEXT NOT NULL,
    nama_kegiatan TEXT NOT NULL,
    output_kegiatan TEXT DEFAULT '',
    urutan INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_master_kegiatan ADD COLUMN IF NOT EXISTS program_id VARCHAR(100);
ALTER TABLE dlh_master_kegiatan ADD COLUMN IF NOT EXISTS output_kegiatan TEXT DEFAULT '';
ALTER TABLE dlh_master_kegiatan ADD COLUMN IF NOT EXISTS urutan INT NOT NULL DEFAULT 0;

-- ==============================================================================
-- TABEL 23: MASTER SUB KEGIATAN & OUTCOME / HASIL DAMPAK (dlh_master_sub_kegiatan)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_master_sub_kegiatan (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    program_id VARCHAR(100) REFERENCES dlh_master_program(id) ON DELETE CASCADE,
    nama_program TEXT NOT NULL,
    kegiatan_id VARCHAR(100) REFERENCES dlh_master_kegiatan(id) ON DELETE CASCADE,
    nama_kegiatan TEXT NOT NULL,
    sub_kegiatan TEXT NOT NULL,
    outcome_sub_kegiatan TEXT DEFAULT '',
    urutan INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_master_sub_kegiatan ADD COLUMN IF NOT EXISTS program_id VARCHAR(100);
ALTER TABLE dlh_master_sub_kegiatan ADD COLUMN IF NOT EXISTS kegiatan_id VARCHAR(100);
ALTER TABLE dlh_master_sub_kegiatan ADD COLUMN IF NOT EXISTS outcome_sub_kegiatan TEXT DEFAULT '';
ALTER TABLE dlh_master_sub_kegiatan ADD COLUMN IF NOT EXISTS urutan INT NOT NULL DEFAULT 0;

-- ==============================================================================
-- TABEL 24: POLIGON BATAS WILAYAH SIPONGI+ KALIMANTAN (dlh_peta_batas_wilayah)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_peta_batas_wilayah (
    id VARCHAR(100) PRIMARY KEY,
    level VARCHAR(30) NOT NULL CHECK (level IN ('provinsi', 'kabupaten')),
    kode_prov VARCHAR(10) NOT NULL DEFAULT '',
    provinsi VARCHAR(150) NOT NULL DEFAULT '',
    nama_wilayah VARCHAR(150) NOT NULL,
    is_katingan BOOLEAN NOT NULL DEFAULT FALSE,
    geometry JSONB NOT NULL,
    sumber_data VARCHAR(150) DEFAULT 'SiPongi+ Gakkum Kehutanan',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_peta_batas_wilayah ADD COLUMN IF NOT EXISTS kode_prov VARCHAR(10) DEFAULT '';
ALTER TABLE dlh_peta_batas_wilayah ADD COLUMN IF NOT EXISTS provinsi VARCHAR(150) DEFAULT '';
ALTER TABLE dlh_peta_batas_wilayah ADD COLUMN IF NOT EXISTS is_katingan BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE dlh_peta_batas_wilayah ADD COLUMN IF NOT EXISTS sumber_data VARCHAR(150) DEFAULT 'SiPongi+ Gakkum Kehutanan';

-- ==============================================================================
-- TABEL 25: REALISASI ANGGARAN PENDAPATAN / PAD (dlh_realisasi_pendapatan)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_realisasi_pendapatan (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    nama_jenis_pendapatan VARCHAR(255) NOT NULL,
    anggaran NUMERIC(18,2) NOT NULL DEFAULT 0,
    realisasi_keuangan NUMERIC(18,2) NOT NULL DEFAULT 0,
    persentase_keuangan NUMERIC(8,2) NOT NULL DEFAULT 0,
    keterangan TEXT,
    realisasi_bulanan JSONB DEFAULT '[]'::jsonb,
    urutan INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_realisasi_pendapatan ADD COLUMN IF NOT EXISTS keterangan TEXT;
ALTER TABLE dlh_realisasi_pendapatan ADD COLUMN IF NOT EXISTS realisasi_bulanan JSONB DEFAULT '[]'::jsonb;
ALTER TABLE dlh_realisasi_pendapatan ADD COLUMN IF NOT EXISTS urutan INT NOT NULL DEFAULT 0;

-- ==============================================================================
-- NORMALISASI TEKS, RELASI FOREIGN KEY, & DEDUPLIKASI ANTI-DOUBLE
-- ==============================================================================
CREATE OR REPLACE FUNCTION dlh_norm_text(v TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
    SELECT LOWER(BTRIM(REGEXP_REPLACE(COALESCE(v, ''), '\s+', ' ', 'g')));
$$;

-- Backfill jumlah_paket & realisasi_paket dari realisasi_bulanan secara aman (anti error konversi numerik)
UPDATE dlh_program_kegiatan p
SET
    jumlah_paket = COALESCE((
        SELECT SUM(
            CASE
                WHEN (
                    (CASE WHEN BTRIM(COALESCE(elem->>'jumlahPaketOperasi', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'jumlahPaketOperasi')::numeric ELSE 0 END) +
                    (CASE WHEN BTRIM(COALESCE(elem->>'jumlahPaketModal', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'jumlahPaketModal')::numeric ELSE 0 END)
                ) > 0
                THEN
                    (CASE WHEN BTRIM(COALESCE(elem->>'jumlahPaketOperasi', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'jumlahPaketOperasi')::numeric ELSE 0 END) +
                    (CASE WHEN BTRIM(COALESCE(elem->>'jumlahPaketModal', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'jumlahPaketModal')::numeric ELSE 0 END)
                ELSE (CASE WHEN BTRIM(COALESCE(elem->>'jumlahPaket', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'jumlahPaket')::numeric ELSE 0 END)
            END
        )::int
        FROM jsonb_array_elements(COALESCE(p.realisasi_bulanan, '[]'::jsonb)) AS elem
    ), 0),
    realisasi_paket = COALESCE((
        SELECT SUM(
            CASE
                WHEN (
                    (CASE WHEN BTRIM(COALESCE(elem->>'realisasiPaketOperasi', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'realisasiPaketOperasi')::numeric ELSE 0 END) +
                    (CASE WHEN BTRIM(COALESCE(elem->>'realisasiPaketModal', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'realisasiPaketModal')::numeric ELSE 0 END)
                ) > 0
                THEN
                    (CASE WHEN BTRIM(COALESCE(elem->>'realisasiPaketOperasi', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'realisasiPaketOperasi')::numeric ELSE 0 END) +
                    (CASE WHEN BTRIM(COALESCE(elem->>'realisasiPaketModal', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'realisasiPaketModal')::numeric ELSE 0 END)
                ELSE (CASE WHEN BTRIM(COALESCE(elem->>'realisasiPaket', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'realisasiPaket')::numeric ELSE 0 END)
            END
        )::int
        FROM jsonb_array_elements(COALESCE(p.realisasi_bulanan, '[]'::jsonb)) AS elem
    ), 0),
    saldo_anggaran = COALESCE(p.pagu_anggaran, 0) - COALESCE(p.realisasi_anggaran, 0)
WHERE jsonb_typeof(p.realisasi_bulanan) = 'array'
  AND jsonb_array_length(p.realisasi_bulanan) > 0;

UPDATE dlh_program_kegiatan
SET saldo_anggaran = COALESCE(pagu_anggaran, 0) - COALESCE(realisasi_anggaran, 0)
WHERE saldo_anggaran IS DISTINCT FROM (COALESCE(pagu_anggaran, 0) - COALESCE(realisasi_anggaran, 0));

-- Bersihkan duplikat lama & lengkapi relasi Foreign Key sebelum memasang UNIQUE INDEX anti-double
DO $$
BEGIN
    -- 1. Deduplikasi dlh_master_program per (tahun, nama_program)
    WITH ranked_prog AS (
        SELECT id, FIRST_VALUE(id) OVER (
            PARTITION BY tahun, dlh_norm_text(nama_program)
            ORDER BY updated_at DESC NULLS LAST, created_at ASC, id ASC
        ) AS keep_id
        FROM dlh_master_program
    )
    UPDATE dlh_master_kegiatan k
    SET program_id = rp.keep_id
    FROM ranked_prog rp
    WHERE k.program_id = rp.id AND rp.id <> rp.keep_id;

    WITH ranked_prog AS (
        SELECT id, FIRST_VALUE(id) OVER (
            PARTITION BY tahun, dlh_norm_text(nama_program)
            ORDER BY updated_at DESC NULLS LAST, created_at ASC, id ASC
        ) AS keep_id
        FROM dlh_master_program
    )
    UPDATE dlh_master_sub_kegiatan s
    SET program_id = rp.keep_id
    FROM ranked_prog rp
    WHERE s.program_id = rp.id AND rp.id <> rp.keep_id;

    WITH ranked_prog AS (
        SELECT id, FIRST_VALUE(id) OVER (
            PARTITION BY tahun, dlh_norm_text(nama_program)
            ORDER BY updated_at DESC NULLS LAST, created_at ASC, id ASC
        ) AS keep_id
        FROM dlh_master_program
    )
    UPDATE dlh_program_kegiatan p
    SET master_program_id = rp.keep_id
    FROM ranked_prog rp
    WHERE p.master_program_id = rp.id AND rp.id <> rp.keep_id;

    WITH ranked_prog AS (
        SELECT id, ROW_NUMBER() OVER (
            PARTITION BY tahun, dlh_norm_text(nama_program)
            ORDER BY updated_at DESC NULLS LAST, created_at ASC, id ASC
        ) AS rn
        FROM dlh_master_program
    )
    DELETE FROM dlh_master_program WHERE id IN (SELECT id FROM ranked_prog WHERE rn > 1);

    -- 2. Deduplikasi dlh_master_kegiatan per (tahun, nama_kegiatan)
    WITH ranked_keg AS (
        SELECT id, FIRST_VALUE(id) OVER (
            PARTITION BY tahun, dlh_norm_text(nama_kegiatan)
            ORDER BY updated_at DESC NULLS LAST, created_at ASC, id ASC
        ) AS keep_id
        FROM dlh_master_kegiatan
    )
    UPDATE dlh_master_sub_kegiatan s
    SET kegiatan_id = rk.keep_id
    FROM ranked_keg rk
    WHERE s.kegiatan_id = rk.id AND rk.id <> rk.keep_id;

    WITH ranked_keg AS (
        SELECT id, FIRST_VALUE(id) OVER (
            PARTITION BY tahun, dlh_norm_text(nama_kegiatan)
            ORDER BY updated_at DESC NULLS LAST, created_at ASC, id ASC
        ) AS keep_id
        FROM dlh_master_kegiatan
    )
    UPDATE dlh_program_kegiatan p
    SET master_kegiatan_id = rk.keep_id
    FROM ranked_keg rk
    WHERE p.master_kegiatan_id = rk.id AND rk.id <> rk.keep_id;

    WITH ranked_keg AS (
        SELECT id, ROW_NUMBER() OVER (
            PARTITION BY tahun, dlh_norm_text(nama_kegiatan)
            ORDER BY updated_at DESC NULLS LAST, created_at ASC, id ASC
        ) AS rn
        FROM dlh_master_kegiatan
    )
    DELETE FROM dlh_master_kegiatan WHERE id IN (SELECT id FROM ranked_keg WHERE rn > 1);

    -- 3. Deduplikasi dlh_master_sub_kegiatan per (tahun, sub_kegiatan)
    WITH ranked_sub AS (
        SELECT id, FIRST_VALUE(id) OVER (
            PARTITION BY tahun, dlh_norm_text(sub_kegiatan)
            ORDER BY updated_at DESC NULLS LAST, created_at ASC, id ASC
        ) AS keep_id
        FROM dlh_master_sub_kegiatan
    )
    UPDATE dlh_program_kegiatan p
    SET master_sub_kegiatan_id = rs.keep_id
    FROM ranked_sub rs
    WHERE p.master_sub_kegiatan_id = rs.id AND rs.id <> rs.keep_id;

    WITH ranked_sub AS (
        SELECT id, ROW_NUMBER() OVER (
            PARTITION BY tahun, dlh_norm_text(sub_kegiatan)
            ORDER BY updated_at DESC NULLS LAST, created_at ASC, id ASC
        ) AS rn
        FROM dlh_master_sub_kegiatan
    )
    DELETE FROM dlh_master_sub_kegiatan WHERE id IN (SELECT id FROM ranked_sub WHERE rn > 1);

    -- 4. Deduplikasi dlh_program_kegiatan per (tahun, program, kegiatan, sub_kegiatan)
    WITH ranked_dpa AS (
        SELECT id, ROW_NUMBER() OVER (
            PARTITION BY tahun, dlh_norm_text(nama_program), dlh_norm_text(nama_kegiatan), dlh_norm_text(sub_kegiatan)
            ORDER BY updated_at DESC NULLS LAST, created_at ASC, id ASC
        ) AS rn
        FROM dlh_program_kegiatan
    )
    DELETE FROM dlh_program_kegiatan WHERE id IN (SELECT id FROM ranked_dpa WHERE rn > 1);

    -- 5. Deduplikasi bulanan IKPS, Anggaran Bulanan, & Batas Wilayah
    WITH ranked_ikps AS (
        SELECT id, ROW_NUMBER() OVER (
            PARTITION BY tahun, kategori_sampah, bulan_urutan
            ORDER BY updated_at DESC NULLS LAST, created_at ASC, id ASC
        ) AS rn
        FROM dlh_ikps_bulanan
    )
    DELETE FROM dlh_ikps_bulanan WHERE id IN (SELECT id FROM ranked_ikps WHERE rn > 1);

    WITH ranked_ang AS (
        SELECT id, ROW_NUMBER() OVER (
            PARTITION BY tahun, bulan_urutan
            ORDER BY updated_at DESC NULLS LAST, created_at ASC, id ASC
        ) AS rn
        FROM dlh_realisasi_anggaran_bulanan
    )
    DELETE FROM dlh_realisasi_anggaran_bulanan WHERE id IN (SELECT id FROM ranked_ang WHERE rn > 1);

    WITH ranked_batas AS (
        SELECT id, ROW_NUMBER() OVER (
            PARTITION BY level, dlh_norm_text(provinsi), dlh_norm_text(nama_wilayah)
            ORDER BY updated_at DESC NULLS LAST, created_at ASC, id ASC
        ) AS rn
        FROM dlh_peta_batas_wilayah
    )
    DELETE FROM dlh_peta_batas_wilayah WHERE id IN (SELECT id FROM ranked_batas WHERE rn > 1);

    WITH ranked_pad AS (
        SELECT id, ROW_NUMBER() OVER (
            PARTITION BY tahun, dlh_norm_text(nama_jenis_pendapatan)
            ORDER BY updated_at DESC NULLS LAST, created_at ASC, id ASC
        ) AS rn
        FROM dlh_realisasi_pendapatan
    )
    DELETE FROM dlh_realisasi_pendapatan WHERE id IN (SELECT id FROM ranked_pad WHERE rn > 1);

    -- 6. Bersihkan referensi FK yatim (orphaned IDs) lalu tautkan ulang berdasarkan nama yang dinormalisasi
    UPDATE dlh_master_kegiatan k
    SET program_id = NULL
    WHERE program_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM dlh_master_program mp WHERE mp.id = k.program_id);

    UPDATE dlh_master_kegiatan k
    SET program_id = mp.id
    FROM dlh_master_program mp
    WHERE k.program_id IS NULL
      AND mp.tahun = k.tahun
      AND dlh_norm_text(mp.nama_program) = dlh_norm_text(k.nama_program);

    UPDATE dlh_master_sub_kegiatan s
    SET program_id = NULL
    WHERE program_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM dlh_master_program mp WHERE mp.id = s.program_id);

    UPDATE dlh_master_sub_kegiatan s
    SET program_id = mp.id
    FROM dlh_master_program mp
    WHERE s.program_id IS NULL
      AND mp.tahun = s.tahun
      AND dlh_norm_text(mp.nama_program) = dlh_norm_text(s.nama_program);

    UPDATE dlh_master_sub_kegiatan s
    SET kegiatan_id = NULL
    WHERE kegiatan_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM dlh_master_kegiatan mk WHERE mk.id = s.kegiatan_id);

    UPDATE dlh_master_sub_kegiatan s
    SET kegiatan_id = mk.id
    FROM dlh_master_kegiatan mk
    WHERE s.kegiatan_id IS NULL
      AND mk.tahun = s.tahun
      AND dlh_norm_text(mk.nama_kegiatan) = dlh_norm_text(s.nama_kegiatan);

    UPDATE dlh_program_kegiatan p
    SET master_program_id = NULL
    WHERE master_program_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM dlh_master_program mp WHERE mp.id = p.master_program_id);

    UPDATE dlh_program_kegiatan p
    SET master_program_id = mp.id
    FROM dlh_master_program mp
    WHERE p.master_program_id IS NULL
      AND mp.tahun = p.tahun
      AND dlh_norm_text(mp.nama_program) = dlh_norm_text(p.nama_program);

    UPDATE dlh_program_kegiatan p
    SET master_kegiatan_id = NULL
    WHERE master_kegiatan_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM dlh_master_kegiatan mk WHERE mk.id = p.master_kegiatan_id);

    UPDATE dlh_program_kegiatan p
    SET master_kegiatan_id = mk.id
    FROM dlh_master_kegiatan mk
    WHERE p.master_kegiatan_id IS NULL
      AND mk.tahun = p.tahun
      AND dlh_norm_text(mk.nama_kegiatan) = dlh_norm_text(p.nama_kegiatan);

    UPDATE dlh_program_kegiatan p
    SET master_sub_kegiatan_id = NULL
    WHERE master_sub_kegiatan_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM dlh_master_sub_kegiatan ms WHERE ms.id = p.master_sub_kegiatan_id);

    UPDATE dlh_program_kegiatan p
    SET master_sub_kegiatan_id = ms.id
    FROM dlh_master_sub_kegiatan ms
    WHERE p.master_sub_kegiatan_id IS NULL
      AND ms.tahun = p.tahun
      AND dlh_norm_text(ms.sub_kegiatan) = dlh_norm_text(p.sub_kegiatan);

    -- 7. Pasang Foreign Key pada tabel master & dlh_program_kegiatan secara aman
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_master_kegiatan_program') THEN
        ALTER TABLE dlh_master_kegiatan
            ADD CONSTRAINT fk_master_kegiatan_program
            FOREIGN KEY (program_id) REFERENCES dlh_master_program(id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_master_sub_program') THEN
        ALTER TABLE dlh_master_sub_kegiatan
            ADD CONSTRAINT fk_master_sub_program
            FOREIGN KEY (program_id) REFERENCES dlh_master_program(id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_master_sub_kegiatan') THEN
        ALTER TABLE dlh_master_sub_kegiatan
            ADD CONSTRAINT fk_master_sub_kegiatan
            FOREIGN KEY (kegiatan_id) REFERENCES dlh_master_kegiatan(id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_program_kegiatan_master_program') THEN
        ALTER TABLE dlh_program_kegiatan
            ADD CONSTRAINT fk_program_kegiatan_master_program
            FOREIGN KEY (master_program_id) REFERENCES dlh_master_program(id) ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_program_kegiatan_master_kegiatan') THEN
        ALTER TABLE dlh_program_kegiatan
            ADD CONSTRAINT fk_program_kegiatan_master_kegiatan
            FOREIGN KEY (master_kegiatan_id) REFERENCES dlh_master_kegiatan(id) ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_program_kegiatan_master_sub') THEN
        ALTER TABLE dlh_program_kegiatan
            ADD CONSTRAINT fk_program_kegiatan_master_sub
            FOREIGN KEY (master_sub_kegiatan_id) REFERENCES dlh_master_sub_kegiatan(id) ON DELETE SET NULL;
    END IF;
END $$;

-- ==============================================================================
-- INDEXING & UNIQUE CONSTRAINTS (ANTI-DOUBLE & PENGURUTAN CEPAT)
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_ika_tahun ON dlh_ika_records(tahun);
CREATE INDEX IF NOT EXISTS idx_iku_tahun ON dlh_iku_records(tahun);
CREATE INDEX IF NOT EXISTS idx_ispu_tanggal ON dlh_ispu_harian(tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_ispu_tahun ON dlh_ispu_harian(tahun);
CREATE INDEX IF NOT EXISTS idx_iktl_tahun ON dlh_iktl_records(tahun);
CREATE INDEX IF NOT EXISTS idx_ikps_tahun ON dlh_ikps_bulanan(tahun, kategori_sampah);
CREATE UNIQUE INDEX IF NOT EXISTS uq_ikps_bulanan_tahun_kat_bulan ON dlh_ikps_bulanan(tahun, kategori_sampah, bulan_urutan);
CREATE INDEX IF NOT EXISTS idx_lb3_usaha_tahun ON dlh_lb3_daftar_usaha(tahun);
CREATE INDEX IF NOT EXISTS idx_lb3_laporan_tahun ON dlh_lb3_laporan_triwulan(tahun);
CREATE INDEX IF NOT EXISTS idx_lb3_pengawasan_tahun ON dlh_lb3_pengawasan(tahun);
CREATE INDEX IF NOT EXISTS idx_pengaduan_tahun ON dlh_pengaduan_masyarakat(tahun);
CREATE INDEX IF NOT EXISTS idx_tata_lingkungan_tahun_status ON dlh_tata_lingkungan(tahun, status_aktif);
CREATE INDEX IF NOT EXISTS idx_tata_lingkungan_jenis ON dlh_tata_lingkungan(jenis_perizinan_lingkungan);
CREATE INDEX IF NOT EXISTS idx_dokumen_pemkab_tahun_status ON dlh_dokumen_pemkab(tahun, status_aktif);
CREATE INDEX IF NOT EXISTS idx_dokumen_pemkab_jenis ON dlh_dokumen_pemkab(jenis_perizinan_lingkungan);
CREATE INDEX IF NOT EXISTS idx_program_tahun ON dlh_program_kegiatan(tahun);
CREATE INDEX IF NOT EXISTS idx_program_master_program_id ON dlh_program_kegiatan(master_program_id);
CREATE INDEX IF NOT EXISTS idx_program_master_kegiatan_id ON dlh_program_kegiatan(master_kegiatan_id);
CREATE INDEX IF NOT EXISTS idx_program_master_sub_id ON dlh_program_kegiatan(master_sub_kegiatan_id);
CREATE INDEX IF NOT EXISTS idx_program_kegiatan_hierarki ON dlh_program_kegiatan(
    tahun,
    dlh_norm_text(nama_program),
    dlh_norm_text(nama_kegiatan),
    dlh_norm_text(sub_kegiatan)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_program_kegiatan_tahun_kombinasi ON dlh_program_kegiatan(
    tahun,
    dlh_norm_text(nama_program),
    dlh_norm_text(nama_kegiatan),
    dlh_norm_text(sub_kegiatan)
);
CREATE INDEX IF NOT EXISTS idx_master_program_tahun ON dlh_master_program(tahun, urutan);
CREATE UNIQUE INDEX IF NOT EXISTS uq_master_program_tahun_nama ON dlh_master_program(tahun, dlh_norm_text(nama_program));
CREATE INDEX IF NOT EXISTS idx_master_kegiatan_tahun ON dlh_master_kegiatan(tahun, program_id, urutan);
CREATE UNIQUE INDEX IF NOT EXISTS uq_master_kegiatan_tahun_nama ON dlh_master_kegiatan(tahun, dlh_norm_text(nama_kegiatan));
CREATE INDEX IF NOT EXISTS idx_master_sub_kegiatan_tahun ON dlh_master_sub_kegiatan(tahun, kegiatan_id, urutan);
CREATE UNIQUE INDEX IF NOT EXISTS uq_master_sub_kegiatan_tahun_nama ON dlh_master_sub_kegiatan(tahun, dlh_norm_text(sub_kegiatan));
CREATE INDEX IF NOT EXISTS idx_anggaran_bulanan_tahun ON dlh_realisasi_anggaran_bulanan(tahun, bulan_urutan);
CREATE UNIQUE INDEX IF NOT EXISTS uq_anggaran_bulanan_tahun_bulan ON dlh_realisasi_anggaran_bulanan(tahun, bulan_urutan);
CREATE INDEX IF NOT EXISTS idx_realisasi_pendapatan_tahun ON dlh_realisasi_pendapatan(tahun, urutan);
CREATE UNIQUE INDEX IF NOT EXISTS uq_realisasi_pendapatan_tahun_nama ON dlh_realisasi_pendapatan(tahun, dlh_norm_text(nama_jenis_pendapatan));
CREATE INDEX IF NOT EXISTS idx_peta_spasial_tahun_tipe ON dlh_peta_spasial(tahun, tipe_layer);
CREATE INDEX IF NOT EXISTS idx_peta_spasial_provinsi ON dlh_peta_spasial(tahun, tipe_layer, provinsi);
CREATE INDEX IF NOT EXISTS idx_peta_batas_wilayah_level_prov ON dlh_peta_batas_wilayah(level, kode_prov);
CREATE UNIQUE INDEX IF NOT EXISTS uq_peta_batas_wilayah_level_nama ON dlh_peta_batas_wilayah(level, dlh_norm_text(provinsi), dlh_norm_text(nama_wilayah));
CREATE INDEX IF NOT EXISTS idx_users_username ON dlh_users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON dlh_users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON dlh_users(role);
CREATE INDEX IF NOT EXISTS idx_pengunjung_tanggal ON dlh_pengunjung_harian(tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_struktur_instansi_urutan ON dlh_struktur_organisasi(instansi_id, urutan);
CREATE INDEX IF NOT EXISTS idx_struktur_level ON dlh_struktur_organisasi(level);

-- ==============================================================================
-- VIEW HIERARKI TERURUT: PROGRAM -> KEGIATAN -> SUB KEGIATAN
-- ==============================================================================
CREATE OR REPLACE VIEW v_dlh_program_kegiatan_terurut
WITH (security_invoker = true) AS
SELECT
    pk.id,
    pk.tahun,
    pk.master_program_id,
    COALESCE(mp.nama_program, pk.nama_program) AS nama_program,
    COALESCE(NULLIF(pk.input_program, ''), mp.input_program, '') AS input_program,
    pk.master_kegiatan_id,
    COALESCE(mk.nama_kegiatan, pk.nama_kegiatan) AS nama_kegiatan,
    COALESCE(NULLIF(pk.output_kegiatan, ''), mk.output_kegiatan, '') AS output_kegiatan,
    pk.master_sub_kegiatan_id,
    COALESCE(ms.sub_kegiatan, pk.sub_kegiatan, '') AS sub_kegiatan,
    COALESCE(NULLIF(pk.outcome_sub_kegiatan, ''), ms.outcome_sub_kegiatan, '') AS outcome_sub_kegiatan,
    pk.pagu_anggaran,
    pk.realisasi_anggaran,
    pk.saldo_anggaran,
    pk.jumlah_paket,
    pk.realisasi_paket,
    pk.persentase_keuangan,
    pk.persentase_fisik,
    pk.pptk,
    pk.keterangan,
    pk.urutan,
    pk.dokumen_pdf,
    pk.realisasi_bulanan,
    pk.created_at,
    pk.updated_at
FROM dlh_program_kegiatan pk
LEFT JOIN dlh_master_program mp ON mp.id = pk.master_program_id
LEFT JOIN dlh_master_kegiatan mk ON mk.id = pk.master_kegiatan_id
LEFT JOIN dlh_master_sub_kegiatan ms ON ms.id = pk.master_sub_kegiatan_id
ORDER BY
    pk.tahun DESC,
    dlh_norm_text(COALESCE(mp.nama_program, pk.nama_program)) ASC,
    dlh_norm_text(COALESCE(mk.nama_kegiatan, pk.nama_kegiatan)) ASC,
    dlh_norm_text(COALESCE(ms.sub_kegiatan, pk.sub_kegiatan)) ASC;

GRANT SELECT ON v_dlh_program_kegiatan_terurut TO anon, authenticated;

-- ==============================================================================
-- FUNGSI & TRIGGER KALKULASI OTOMATIS PROGRAM & KEGIATAN (SALDO ANGGARAN & PAKET)
-- ==============================================================================
CREATE OR REPLACE FUNCTION dlh_sync_program_kegiatan_totals()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
    v_target_sum NUMERIC := 0;
    v_real_sum NUMERIC := 0;
    v_jml_paket INT := 0;
    v_real_paket INT := 0;
BEGIN
    IF NEW.realisasi_bulanan IS NOT NULL
       AND jsonb_typeof(NEW.realisasi_bulanan) = 'array'
       AND jsonb_array_length(NEW.realisasi_bulanan) > 0 THEN
        SELECT
            COALESCE(SUM(
                CASE
                    WHEN (
                        (CASE WHEN BTRIM(COALESCE(elem->>'targetBelanjaOperasi', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'targetBelanjaOperasi')::numeric ELSE 0 END) +
                        (CASE WHEN BTRIM(COALESCE(elem->>'targetBelanjaModal', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'targetBelanjaModal')::numeric ELSE 0 END)
                    ) > 0
                    THEN
                        (CASE WHEN BTRIM(COALESCE(elem->>'targetBelanjaOperasi', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'targetBelanjaOperasi')::numeric ELSE 0 END) +
                        (CASE WHEN BTRIM(COALESCE(elem->>'targetBelanjaModal', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'targetBelanjaModal')::numeric ELSE 0 END)
                    ELSE (CASE WHEN BTRIM(COALESCE(elem->>'targetKeuangan', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'targetKeuangan')::numeric ELSE 0 END)
                END
            ), 0),
            COALESCE(SUM(
                CASE
                    WHEN (
                        (CASE WHEN BTRIM(COALESCE(elem->>'belanjaOperasi', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'belanjaOperasi')::numeric ELSE 0 END) +
                        (CASE WHEN BTRIM(COALESCE(elem->>'belanjaModal', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'belanjaModal')::numeric ELSE 0 END)
                    ) > 0
                    THEN
                        (CASE WHEN BTRIM(COALESCE(elem->>'belanjaOperasi', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'belanjaOperasi')::numeric ELSE 0 END) +
                        (CASE WHEN BTRIM(COALESCE(elem->>'belanjaModal', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'belanjaModal')::numeric ELSE 0 END)
                    ELSE (CASE WHEN BTRIM(COALESCE(elem->>'realisasiKeuangan', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'realisasiKeuangan')::numeric ELSE 0 END)
                END
            ), 0),
            COALESCE(SUM(
                CASE
                    WHEN (
                        (CASE WHEN BTRIM(COALESCE(elem->>'jumlahPaketOperasi', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'jumlahPaketOperasi')::numeric ELSE 0 END) +
                        (CASE WHEN BTRIM(COALESCE(elem->>'jumlahPaketModal', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'jumlahPaketModal')::numeric ELSE 0 END)
                    ) > 0
                    THEN
                        (CASE WHEN BTRIM(COALESCE(elem->>'jumlahPaketOperasi', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'jumlahPaketOperasi')::numeric ELSE 0 END) +
                        (CASE WHEN BTRIM(COALESCE(elem->>'jumlahPaketModal', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'jumlahPaketModal')::numeric ELSE 0 END)
                    ELSE (CASE WHEN BTRIM(COALESCE(elem->>'jumlahPaket', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'jumlahPaket')::numeric ELSE 0 END)
                END
            )::int, 0),
            COALESCE(SUM(
                CASE
                    WHEN (
                        (CASE WHEN BTRIM(COALESCE(elem->>'realisasiPaketOperasi', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'realisasiPaketOperasi')::numeric ELSE 0 END) +
                        (CASE WHEN BTRIM(COALESCE(elem->>'realisasiPaketModal', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'realisasiPaketModal')::numeric ELSE 0 END)
                    ) > 0
                    THEN
                        (CASE WHEN BTRIM(COALESCE(elem->>'realisasiPaketOperasi', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'realisasiPaketOperasi')::numeric ELSE 0 END) +
                        (CASE WHEN BTRIM(COALESCE(elem->>'realisasiPaketModal', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'realisasiPaketModal')::numeric ELSE 0 END)
                    ELSE (CASE WHEN BTRIM(COALESCE(elem->>'realisasiPaket', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'realisasiPaket')::numeric ELSE 0 END)
                END
            )::int, 0)
        INTO v_target_sum, v_real_sum, v_jml_paket, v_real_paket
        FROM jsonb_array_elements(NEW.realisasi_bulanan) AS elem;

        IF v_target_sum > 0 THEN
            NEW.pagu_anggaran := v_target_sum;
        END IF;
        IF v_real_sum > 0 THEN
            NEW.realisasi_anggaran := v_real_sum;
        END IF;
        NEW.jumlah_paket := v_jml_paket;
        NEW.realisasi_paket := v_real_paket;
    END IF;

    NEW.pagu_anggaran := GREATEST(0, COALESCE(NEW.pagu_anggaran, 0));
    NEW.realisasi_anggaran := GREATEST(0, COALESCE(NEW.realisasi_anggaran, 0));
    NEW.saldo_anggaran := NEW.pagu_anggaran - NEW.realisasi_anggaran;
    NEW.persentase_keuangan := CASE
        WHEN NEW.pagu_anggaran > 0 THEN ROUND((NEW.realisasi_anggaran / NEW.pagu_anggaran) * 100.0, 2)
        ELSE 0
    END;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_sync_program_kegiatan_totals ON dlh_program_kegiatan;
CREATE TRIGGER trigger_sync_program_kegiatan_totals
BEFORE INSERT OR UPDATE ON dlh_program_kegiatan
FOR EACH ROW EXECUTE FUNCTION dlh_sync_program_kegiatan_totals();

-- ==============================================================================
-- FUNGSI & TRIGGER KALKULASI OTOMATIS REALISASI PENDAPATAN (PAD) DARI BULANAN
-- ==============================================================================
CREATE OR REPLACE FUNCTION dlh_build_pad_bulanan(
    p_total_target NUMERIC,
    p_total_real NUMERIC,
    p_note_prefix TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
DECLARE
    v_months TEXT[] := ARRAY['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    v_weights NUMERIC[] := ARRAY[0.06,0.07,0.08,0.08,0.09,0.09,0.09,0.09,0.09,0.09,0.09,0.08];
    v_factors NUMERIC[] := ARRAY[0.97,0.98,0.99,1.01,1.00,1.02,0.99,1.01,1.00,1.01,1.02,1.00];
    v_rem_target NUMERIC := GREATEST(0, COALESCE(p_total_target, 0));
    v_rem_real NUMERIC := GREATEST(0, COALESCE(p_total_real, 0));
    v_target_m NUMERIC;
    v_real_m NUMERIC;
    v_pct NUMERIC;
    v_res JSONB := '[]'::jsonb;
    i INT;
BEGIN
    FOR i IN 1..12 LOOP
        IF i = 12 THEN
            v_target_m := GREATEST(0, v_rem_target);
            v_real_m := GREATEST(0, v_rem_real);
        ELSE
            v_target_m := LEAST(v_rem_target, ROUND((COALESCE(p_total_target, 0) * v_weights[i]) / 1000.0) * 1000);
            v_real_m := LEAST(v_rem_real, ROUND((COALESCE(p_total_real, 0) * v_weights[i] * v_factors[i]) / 1000.0) * 1000);
        END IF;

        v_rem_target := v_rem_target - v_target_m;
        v_rem_real := v_rem_real - v_real_m;
        v_pct := CASE WHEN v_target_m > 0 THEN ROUND((v_real_m / v_target_m) * 100.0, 2) ELSE 0 END;

        v_res := v_res || jsonb_build_object(
            'bulan', v_months[i],
            'targetPerbulan', v_target_m,
            'realisasiPerbulan', v_real_m,
            'keuanganPersen', v_pct,
            'catatan', COALESCE(p_note_prefix, '') || ' bulan ' || v_months[i]
        );
    END LOOP;
    RETURN v_res;
END;
$$;

CREATE OR REPLACE FUNCTION dlh_sync_pendapatan_row_totals()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
    v_target_sum NUMERIC := 0;
    v_real_sum NUMERIC := 0;
BEGIN
    IF NEW.realisasi_bulanan IS NOT NULL
       AND jsonb_typeof(NEW.realisasi_bulanan) = 'array'
       AND jsonb_array_length(NEW.realisasi_bulanan) > 0 THEN
        SELECT
            COALESCE(SUM(GREATEST(0, CASE WHEN BTRIM(COALESCE(elem->>'targetPerbulan', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'targetPerbulan')::numeric ELSE 0 END)), 0),
            COALESCE(SUM(GREATEST(0, CASE WHEN BTRIM(COALESCE(elem->>'realisasiPerbulan', '')) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN BTRIM(elem->>'realisasiPerbulan')::numeric ELSE 0 END)), 0)
        INTO v_target_sum, v_real_sum
        FROM jsonb_array_elements(NEW.realisasi_bulanan) AS elem;

        NEW.anggaran := v_target_sum;
        NEW.realisasi_keuangan := v_real_sum;
    END IF;

    NEW.anggaran := GREATEST(0, COALESCE(NEW.anggaran, 0));
    NEW.realisasi_keuangan := GREATEST(0, COALESCE(NEW.realisasi_keuangan, 0));
    NEW.persentase_keuangan := CASE
        WHEN NEW.anggaran > 0 THEN ROUND((NEW.realisasi_keuangan / NEW.anggaran) * 100.0, 2)
        ELSE 0
    END;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_sync_pendapatan_totals ON dlh_realisasi_pendapatan;
CREATE TRIGGER trigger_sync_pendapatan_totals
BEFORE INSERT OR UPDATE ON dlh_realisasi_pendapatan
FOR EACH ROW EXECUTE FUNCTION dlh_sync_pendapatan_row_totals();

CREATE OR REPLACE FUNCTION dlh_sync_years_pad_from_pendapatan()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
    v_tahun INT;
    v_tot_target NUMERIC := 0;
    v_tot_real NUMERIC := 0;
    v_pct NUMERIC := 0;
BEGIN
    v_tahun := COALESCE(NEW.tahun, OLD.tahun);
    IF v_tahun IS NULL THEN
        RETURN COALESCE(NEW, OLD);
    END IF;

    SELECT
        COALESCE(SUM(anggaran), 0),
        COALESCE(SUM(realisasi_keuangan), 0)
    INTO v_tot_target, v_tot_real
    FROM dlh_realisasi_pendapatan
    WHERE tahun = v_tahun;

    v_pct := CASE WHEN v_tot_target > 0 THEN ROUND((v_tot_real / v_tot_target) * 100.0, 2) ELSE 0 END;

    UPDATE dlh_years
    SET
        target_pad = v_tot_target,
        realisasi_pad = v_tot_real,
        persentase_pad = v_pct
    WHERE tahun = v_tahun;

    RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trigger_sync_years_pad_from_pendapatan ON dlh_realisasi_pendapatan;
CREATE TRIGGER trigger_sync_years_pad_from_pendapatan
AFTER INSERT OR UPDATE OR DELETE ON dlh_realisasi_pendapatan
FOR EACH ROW EXECUTE FUNCTION dlh_sync_years_pad_from_pendapatan();

-- ==============================================================================
-- DATA AWAL (SEED DATA)
-- ==============================================================================
INSERT INTO dlh_years (tahun, catatan_tahun, target_pad, realisasi_pad, persentase_pad, tanggal_laporan)
VALUES
    (2026, 'Tahun Anggaran Berjalan 2026 - RKPD DLH Kabupaten Katingan', 540000000.00, 518000000.00, 95.93, 'Kasongan, 21 Oktober 2026'),
    (2025, 'Laporan Kinerja Instansi Pemerintah (LKjIP) DLH Kabupaten Katingan Tahun 2025', 525000000.00, 504570000.00, 96.11, 'Kasongan, 31 Desember 2025'),
    (2024, 'Laporan Kinerja Instansi Pemerintah (LKjIP) DLH Kabupaten Katingan Tahun 2024', 480000000.00, 462000000.00, 96.25, 'Kasongan, 31 Desember 2024')
ON CONFLICT (tahun) DO NOTHING;

INSERT INTO dlh_realisasi_pendapatan (id, tahun, nama_jenis_pendapatan, anggaran, realisasi_keuangan, persentase_keuangan, keterangan, realisasi_bulanan, urutan)
VALUES
    ('pad-2026-1', 2026, 'Retribusi Pelayanan Persampahan / Kebersihan', 340000000.00, 328000000.00, 96.47, 'Pemungutan retribusi pelayanan kebersihan rumah tangga, pasar, dan niaga Kab. Katingan', dlh_build_pad_bulanan(340000000, 328000000, 'Setoran retribusi kebersihan'), 1),
    ('pad-2026-2', 2026, 'Retribusi Pengujian Laboratorium Kualitas Lingkungan', 125000000.00, 119000000.00, 95.20, 'Jasa pengujian sampel air limbah, air sungai, dan udara ambien UPTD Lab DLH', dlh_build_pad_bulanan(125000000, 119000000, 'Realisasi PNBP/retribusi uji lab'), 2),
    ('pad-2026-3', 2026, 'Retribusi Sewa Kontainer & Jasa Pelayanan Khusus TPA', 75000000.00, 71000000.00, 94.67, 'Layanan pengangkutan khusus dan pemanfaatan fasilitas pengelolaan sampah', dlh_build_pad_bulanan(75000000, 71000000, 'Penerimaan sewa kontainer & TPA'), 3),
    ('pad-2025-1', 2025, 'Retribusi Pelayanan Persampahan / Kebersihan', 330000000.00, 318570000.00, 96.54, 'Retribusi layanan kebersihan wilayah perkotaan Kasongan & Kereng Pangi', dlh_build_pad_bulanan(330000000, 318570000, 'Realisasi retribusi kebersihan'), 1),
    ('pad-2025-2', 2025, 'Retribusi Pengujian Laboratorium Kualitas Lingkungan', 120000000.00, 114500000.00, 95.42, 'Uji laboratorium kualitas air dan limbah usaha/kegiatan', dlh_build_pad_bulanan(120000000, 114500000, 'Realisasi uji laboratorium'), 2),
    ('pad-2025-3', 2025, 'Retribusi Sewa Kontainer & Pengangkutan Sampah Khusus', 75000000.00, 71500000.00, 95.33, 'Layanan penyediaan kontainer sampah dan pengangkutan limbah non-B3', dlh_build_pad_bulanan(75000000, 71500000, 'Sewa kontainer & jasa TPA'), 3),
    ('pad-2024-1', 2024, 'Retribusi Pelayanan Persampahan / Kebersihan', 300000000.00, 290000000.00, 96.67, 'Retribusi pelayanan kebersihan dan persampahan Kabupaten Katingan', dlh_build_pad_bulanan(300000000, 290000000, 'Realisasi retribusi kebersihan'), 1),
    ('pad-2024-2', 2024, 'Retribusi Pengujian Laboratorium Kualitas Lingkungan', 115000000.00, 109500000.00, 95.22, 'Jasa pengujian sampel baku mutu air dan udara', dlh_build_pad_bulanan(115000000, 109500000, 'Pendapatan layanan laboratorium'), 2),
    ('pad-2024-3', 2024, 'Retribusi Sewa Kontainer & Pengangkutan Sampah Khusus', 65000000.00, 62500000.00, 96.15, 'Pelayanan pengangkutan sampah khusus kawasan niaga', dlh_build_pad_bulanan(65000000, 62500000, 'Sewa kontainer & jasa pengangkutan'), 3)
ON CONFLICT DO NOTHING;

-- Lengkapi rincian bulanan untuk baris PAD lama yang masih kosong lalu sinkronkan ulang total & dlh_years
UPDATE dlh_realisasi_pendapatan
SET realisasi_bulanan = dlh_build_pad_bulanan(
    anggaran,
    realisasi_keuangan,
    COALESCE(NULLIF(nama_jenis_pendapatan, ''), 'Realisasi pendapatan')
)
WHERE realisasi_bulanan IS NULL
   OR jsonb_typeof(realisasi_bulanan) <> 'array'
   OR jsonb_array_length(realisasi_bulanan) = 0;

UPDATE dlh_realisasi_pendapatan
SET updated_at = NOW()
WHERE realisasi_bulanan IS NOT NULL
  AND jsonb_typeof(realisasi_bulanan) = 'array'
  AND jsonb_array_length(realisasi_bulanan) > 0;

UPDATE dlh_years y
SET
    target_pad = agg.tot_target,
    realisasi_pad = agg.tot_real,
    persentase_pad = CASE WHEN agg.tot_target > 0 THEN ROUND((agg.tot_real / agg.tot_target) * 100.0, 2) ELSE 0 END
FROM (
    SELECT
        tahun,
        COALESCE(SUM(anggaran), 0) AS tot_target,
        COALESCE(SUM(realisasi_keuangan), 0) AS tot_real
    FROM dlh_realisasi_pendapatan
    GROUP BY tahun
) agg
WHERE y.tahun = agg.tahun;

INSERT INTO dlh_users (id, username, email, nama_lengkap, nip, jabatan, nama_bidang, role, form_permissions, password_hash, status, telepon)
VALUES
    ('user-admin-1', 'admin', 'indrah1981@gmail.com', 'Indra (Super Administrator)', '19810815 200501 1 003', 'Pranata Komputer / Super Admin DLH', 'Sekretariat (Umum, Kepegawaian, Keuangan & Pelaporan)', 'superadmin', '{}'::jsonb, '123indrairfan123', 'aktif', '0812-3456-7890'),
    ('user-admin-2', 'dlh_admin', 'admin@dlhkatingan.go.id', 'Administrator Kinerja DLH', '19790412 200604 1 008', 'Staff Perencanaan & Evaluasi Kinerja', 'Sekretariat (Umum, Kepegawaian, Keuangan & Pelaporan)', 'admin', '{}'::jsonb, 'admin123', 'aktif', '0852-9876-5432'),
    ('user-op-1', 'operator_lingkungan', 'operator@dlhkatingan.go.id', 'Operator Pengendalian Pencemaran', '19851120 201001 2 005', 'Pengawas Lingkungan Hidup Ahli Pertama', 'Bidang Pengendalian Pencemaran dan Kerusakan Lingkungan', 'operator', '{"iklh":true,"ika":true,"iku":true,"peta":true,"profil-kantor":false,"program":false,"realisasi-pendapatan":false,"realisasi-anggaran":false,"evaluasi":false,"iktl":false,"tata-lingkungan":false,"dokumen-pemkab":false,"ikps":false,"lb3":false,"pengawasan":false,"pengaduan":false}'::jsonb, 'operator123', 'aktif', '0813-1122-3344'),
    ('user-guest-1', 'tamu_katingan', 'tamu@katingankab.go.id', 'Pengunjung Publik & OPD Terkait', NULL, 'Masyarakat / Tamu Pemantau', 'Umum / Publik', 'user', '{}'::jsonb, 'tamu123', 'aktif', NULL)
ON CONFLICT DO NOTHING;

INSERT INTO dlh_tata_lingkungan (id, tahun, nama_pemrakarsa, alamat, rencana_usaha, lokasi, besaran_luasan, bidang_usaha_kegiatan, jenis_perizinan_lingkungan, sk_dokumen_izin, penerbit, status_aktif)
VALUES
    ('tlk-2026-1', 2026, 'PT. Rimba Makmur Utama (RMU)', 'Jl. Tjilik Riwut Km. 12, Kasongan, Kab. Katingan', 'Restorasi Ekosistem Hutan Gambut Katingan Mentaya Project', 'Kecamatan Kamipang & Mendawai', '149.800 Ha', 'Kehutanan', 'Amdal', 'SK.538/MENLHK/SETJEN/PLA.4/7/2023', 'Menteri LHK RI', 'Aktif'),
    ('tlk-2026-2', 2026, 'PT. Katingan Indah Utama (KIU)', 'Desa Tumbang Samba, Kec. Katingan Tengah, Kab. Katingan', 'Pengembangan Perkebunan Kelapa Sawit dan Pabrik Pengolahan CPO Kapasitas 60 Ton TBS/Jam', 'Kecamatan Katingan Tengah & Sanaman Mantikei', '11.450 Ha / 60 Ton TBS/Jam', 'Pertanian', 'Amdal', '188.45/214/BUP-KTG/VI/2024', 'Bupati Katingan', 'Aktif'),
    ('tlk-2026-3', 2026, 'RSUD Mas Amsyar Kasongan', 'Jl. Soekarno Hatta No. 1, Kelurahan Kasongan Lama', 'Pengembangan Gedung Rawat Inap Terpadu dan Instalasi Pengolahan Air Limbah (IPAL)', 'Kelurahan Kasongan Lama, Kec. Katingan Hilir', '4,8 Ha / 180 Tempat Tidur', 'Kesehatan', 'UKL-UPL', '660/108/PKPLH/DLH-KTG/2025', 'Kepala DLH Kab. Katingan', 'Aktif'),
    ('tlk-2026-4', 2026, 'PT. Persada Era Agro Kencana (PEAK)', 'Desa Rantau Asem, Kec. Katingan Tengah, Kab. Katingan', 'Operasional Pabrik Minyak Kelapa Sawit dan Kolam Pengolahan Limbah Cair (Land Application)', 'Desa Rantau Asem, Kec. Katingan Tengah', '8.200 Ha / 45 Ton TBS/Jam', 'Pertanian', 'Amdal', '503/089/SKKL/DPMPTSP-KTG/2023', 'DPMPTSP Kab. Katingan (OSS-RBA)', 'Aktif'),
    ('tlk-2026-5', 2026, 'PT. Katingan Energi Nusantara (SPBU Kereng Pangi)', 'Jl. Tjilik Riwut Km. 16, Hampalit, Kec. Katingan Hilir', 'Pembangunan dan Operasional Stasiun Pengisian Bahan Bakar Umum (SPBU 64.744.02)', 'Desa Hampalit, Kec. Katingan Hilir', '3.200 m2 / Kapasitas Tangki 90 KL', 'Pertambangan & Energi', 'UKL-UPL', '660/042/PKPLH/DLH-KTG/2026', 'Kepala DLH Kab. Katingan', 'Aktif'),
    ('tlk-2026-6', 2026, 'CV. Borneo Galian Jaya', 'Jl. Katunen No. 18, Kasongan Baru, Kec. Katingan Hilir', 'Usaha Pertambangan Batuan / Pasir Urug Darat (IUP OP Batuan)', 'Desa Tewang Kadamba, Kec. Katingan Hilir', '14,5 Ha', 'Pertambangan & Energi', 'Pertek', '660/019/DPLH/DLH-KTG/2021', 'Bupati Katingan', 'Tidak Aktif'),
    ('tlk-2025-1', 2025, 'RSUD Mas Amsyar Kasongan', 'Jl. Soekarno Hatta No. 1, Kelurahan Kasongan Lama', 'Pengembangan Gedung Rawat Inap Terpadu dan IPAL Medis', 'Kelurahan Kasongan Lama, Kec. Katingan Hilir', '4,8 Ha / 180 Tempat Tidur', 'Kesehatan', 'UKL-UPL', '660/108/PKPLH/DLH-KTG/2025', 'Kepala DLH Kab. Katingan', 'Aktif'),
    ('tlk-2025-2', 2025, 'PT. Rimba Makmur Utama (RMU)', 'Jl. Tjilik Riwut Km. 12, Kasongan', 'Restorasi Ekosistem Hutan Gambut Katingan Mentaya', 'Kecamatan Kamipang & Mendawai', '149.800 Ha', 'Kehutanan', 'Amdal', 'SK.538/MENLHK/SETJEN/PLA.4/7/2023', 'Menteri LHK RI', 'Aktif'),
    ('tlk-2025-3', 2025, 'Perumda Air Minum Tirta Katingan', 'Jl. Bhayangkara No. 05, Kasongan Baru', 'Peningkatan Kapasitas IPA (Instalasi Pengolahan Air) Kota Kasongan', 'Kelurahan Kasongan Baru, Kec. Katingan Hilir', '1,2 Ha / 50 Liter/Detik', 'Pekerjaan Umum', 'UKL-UPL', '660/077/PKPLH/DLH-KTG/2025', 'DPMPTSP Kab. Katingan (OSS-RBA)', 'Aktif'),
    ('tlk-2025-4', 2025, 'UD. Kayu Jaya Abadi', 'Jl. Bukit Raya Km. 3, Tumbang Samba', 'Industri Pengolahan Kayu Gergajian Skala Kecil (Sawmill)', 'Kecamatan Katingan Tengah', '4.500 m2 / 1.800 m3/Tahun', 'Kehutanan', 'SPPL', '660/031/SPPL/DLH-KTG/2020', 'Kepala DLH Kab. Katingan', 'Tidak Aktif'),
    ('tlk-2024-1', 2024, 'PT. Katingan Indah Utama (KIU)', 'Desa Tumbang Samba, Kec. Katingan Tengah', 'Perkebunan Kelapa Sawit dan Pabrik Pengolahan CPO', 'Kecamatan Katingan Tengah & Sanaman Mantikei', '11.450 Ha / 60 Ton TBS/Jam', 'Pertanian', 'Amdal', '188.45/214/BUP-KTG/VI/2024', 'Bupati Katingan', 'Aktif'),
    ('tlk-2024-2', 2024, 'Klinik Pratama Medika Kasongan', 'Jl. Soekarno Hatta No. 45, Kasongan Hilir', 'Operasional Klinik Rawat Jalan & Laboratorium Sederhana', 'Kelurahan Kasongan Lama, Kec. Katingan Hilir', '850 m2', 'Kesehatan', 'SPPL', '660/053/SPPL/OSS-KTG/2024', 'DPMPTSP Kab. Katingan (OSS-RBA)', 'Aktif')
ON CONFLICT (id) DO NOTHING;

INSERT INTO dlh_dokumen_pemkab (id, tahun, nama_pemrakarsa, alamat, rencana_usaha, lokasi, besaran_luasan, bidang_usaha_kegiatan, jenis_perizinan_lingkungan, sk_dokumen_izin, penerbit, status_aktif)
VALUES
    ('dpk-2026-1', 2026, 'Dinas Pekerjaan Umum dan Penataan Ruang Kab. Katingan', 'Jl. Garuda Komplek Perkantoran Kereng Humbang, Kasongan', 'Peningkatan Jalan Ruas Kasongan - Tumbang Samba & Jembatan Penyeberangan', 'Kecamatan Katingan Hilir - Katingan Tengah', '42,5 Km / Lebar Damija 14 m', 'Pekerjaan Umum', 'UKL-UPL', '660/104/PKPLH/PEMKAB-KTG/2026', 'Pemerintah Kabupaten Katingan', 'Aktif'),
    ('dpk-2026-2', 2026, 'Dinas Kesehatan Kab. Katingan (Puskesmas Tumbang Samba)', 'Jl. Pemuda No. 12, Tumbang Samba, Kec. Katingan Tengah', 'Pembangunan Gedung Pelayanan Rawat Inap & TPS Limbah Medis B3 Terstandar', 'Desa Samba Kahayan, Kec. Katingan Tengah', '1,4 Ha / 24 Tempat Tidur', 'Kesehatan', 'UKL-UPL', '660/087/PKPLH/DPMPTSP-KTG/2026', 'Bupati Katingan', 'Aktif'),
    ('dpk-2026-3', 2026, 'Dinas Kebudayaan, Kepemudaan dan Olahraga serta Pariwisata Kab. Katingan', 'Jl. Revolusi No. 08, Kasongan Lama, Kec. Katingan Hilir', 'Penataan Kawasan Wisata Bukit Batu Kasongan dan Ruang Terbuka Hijau', 'Kelurahan Kasongan Lama, Kec. Katingan Hilir', '18,2 Ha', 'Pariwisata', 'SPPL', '660/065/SPPL/PEMKAB-KTG/2026', 'Pemerintah Kabupaten Katingan', 'Aktif'),
    ('dpk-2026-4', 2026, 'Perumda Air Minum Tirta Katingan', 'Jl. Bhayangkara No. 05, Kasongan Baru, Kec. Katingan Hilir', 'Optimalisasi Instalasi Pengolahan Air Bersih & Persetujuan Teknis Pembuangan Air Limbah', 'Kelurahan Kasongan Baru, Kec. Katingan Hilir', '1,6 Ha / Kapasitas 60 L/detik', 'PU', 'Pertek', '660/119/PERTEK/DLH-KTG/2026', 'Kepala DLH Kab. Katingan', 'Aktif'),
    ('dpk-2025-1', 2025, 'Dinas Pekerjaan Umum dan Penataan Ruang Kab. Katingan', 'Jl. Garuda Komplek Perkantoran Kereng Humbang, Kasongan', 'Pembangunan Drainase Perkotaan & Turap Penahan Banjir Kasongan', 'Kelurahan Kasongan Baru & Kasongan Lama, Kec. Katingan Hilir', '8,4 Km Saluran Primer', 'Pekerjaan Umum', 'UKL-UPL', '660/092/PKPLH/PEMKAB-KTG/2025', 'Pemerintah Kabupaten Katingan', 'Aktif'),
    ('dpk-2025-2', 2025, 'Dinas Ketahanan Pangan dan Pertanian Kab. Katingan', 'Jl. Tjilik Riwut Km. 6, Kasongan Baru', 'Pengembangan Sentra Padi Rawa & Rehabilitasi Saluran Irigasi Mendawai', 'Kecamatan Mendawai & Katingan Kuala', '1.250 Ha', 'Pertanian', 'UKL-UPL', '188.45/148/BUP-KTG/2025', 'Bupati Katingan', 'Aktif'),
    ('dpk-2025-3', 2025, 'RSUD Mas Amsyar Kasongan', 'Jl. Soekarno Hatta No. 1, Kelurahan Kasongan Lama', 'Operasional Instalasi Pengolahan Air Limbah (IPAL) Medis Terpadu', 'Kelurahan Kasongan Lama, Kec. Katingan Hilir', '120 m3/Hari', 'Kesehatan', 'SLO', '660/041/SLO/DLH-KTG/2025', 'Kepala DLH Kab. Katingan', 'Aktif'),
    ('dpk-2024-1', 2024, 'Dinas Lingkungan Hidup Kab. Katingan', 'Jl. Tjilik Riwut Km. 2,5, Kasongan Baru', 'Optimalisasi Tempat Pemrosesan Akhir (TPA) Sampah Kasongan Sistem Controlled Landfill', 'Desa Hampalit, Kec. Katingan Hilir', '10,5 Ha', 'Pekerjaan Umum', 'Amdal', '188.45/112/BUP-KTG/2024', 'Pemerintah Kabupaten Katingan', 'Aktif'),
    ('dpk-2024-2', 2024, 'Pasar Induk Kereng Pangi (Disperindagkop Kab. Katingan)', 'Jl. Tjilik Riwut Km. 15, Kereng Pangi', 'Revitalisasi Pasar Rakyat & Pengelolaan Sampah Organik Pasar', 'Desa Hampalit, Kec. Katingan Hilir', '2,3 Ha', 'Jasa Lainnya', 'UKL-UPL', '660/059/PKPLH/DPMPTSP-KTG/2024', 'DPMPTSP Kab. Katingan (OSS-RBA)', 'Aktif')
ON CONFLICT (id) DO NOTHING;

INSERT INTO dlh_pengunjung_harian (tanggal, jumlah_pengunjung)
VALUES
    (CURRENT_DATE, 18),
    (CURRENT_DATE - 1, 42),
    (CURRENT_DATE - 2, 37),
    (CURRENT_DATE - 3, 51),
    (CURRENT_DATE - 4, 29),
    (CURRENT_DATE - 5, 24),
    (CURRENT_DATE - 6, 46),
    (CURRENT_DATE - 7, 53),
    (CURRENT_DATE - 8, 39),
    (CURRENT_DATE - 9, 44),
    (CURRENT_DATE - 10, 31),
    (CURRENT_DATE - 11, 22),
    (CURRENT_DATE - 12, 48),
    (CURRENT_DATE - 13, 36)
ON CONFLICT (tanggal) DO NOTHING;

INSERT INTO dlh_profil_instansi (
    id, nama_instansi, pemerintah_daerah, singkatan, tipe_perangkat_daerah,
    alamat, kecamatan_kota, provinsi, kode_pos, telepon, email, website,
    jam_pelayanan, dasar_hukum, visi, misi, tugas_pokok, fungsi_utama, motto_pelayanan
)
VALUES (
    'dlh-katingan',
    'Dinas Lingkungan Hidup Kabupaten Katingan',
    'Pemerintah Kabupaten Katingan',
    'DLH Kab. Katingan',
    'Dinas Daerah Tipe B (Urusan Wajib Non-Pelayanan Dasar Lingkungan Hidup)',
    'Jl. Tjilik Riwut Km. 2,5, Komplek Perkantoran Kereng Humbang, Kasongan Baru',
    'Kecamatan Katingan Hilir, Kabupaten Katingan',
    'Kalimantan Tengah',
    '74411',
    '(0536) 4041234',
    'dlh@katingankab.go.id',
    'https://dlh.katingankab.go.id',
    'Senin – Kamis: 07.30 – 16.00 WIB · Jumat: 07.30 – 11.30 WIB',
    'Peraturan Bupati Katingan tentang Kedudukan, Susunan Organisasi, Tugas dan Fungsi serta Tata Kerja Dinas Lingkungan Hidup Kabupaten Katingan.',
    'Terwujudnya Lingkungan Hidup Kabupaten Katingan yang Bersih, Lestari, Berketahanan Iklim, dan Mendukung Pembangunan Berkelanjutan.',
    '["Meningkatkan kualitas udara, air, dan tutupan lahan melalui pemantauan dan pengendalian pencemaran berkelanjutan.","Mengoptimalkan pengelolaan persampahan, kebersihan kota, dan pengawasan pengelolaan Limbah B3.","Memperkuat tata kelola perizinan lingkungan hidup, dokumen UKL-UPL/AMDAL/SPPL, dan konservasi kehutanan.","Meningkatkan penaatan hukum lingkungan serta kapasitas kelembagaan, kemitraan dunia usaha, dan partisipasi masyarakat."]'::jsonb,
    'Membantu Bupati Katingan dalam melaksanakan urusan pemerintahan bidang lingkungan hidup dan sub-urusan terkait yang menjadi kewenangan daerah serta tugas pembantuan.',
    '["Perumusan kebijakan teknis di bidang tata lingkungan, pengelolaan persampahan dan B3, pengendalian pencemaran, serta penaatan hukum lingkungan.","Pelaksanaan kebijakan teknis perlindungan dan pengelolaan lingkungan hidup di Kabupaten Katingan.","Pelaksanaan evaluasi, pelaporan Indeks Kualitas Lingkungan Hidup (IKLH), serta pelayanan rekomendasi dan persetujuan teknis lingkungan.","Pelaksanaan administrasi kesekretariatan dinas meliputi urusan umum, kepegawaian, perencanaan keuangan, dan pelaporan kinerja."]'::jsonb,
    'Bersih, Lestari, Responsif, dan Akuntabel untuk Katingan Hijau.'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO dlh_struktur_organisasi (
    id, instansi_id, jabatan, eselon, level, parent_id, urutan, nama_pejabat, nip, pangkat_golongan, tugas_singkat
)
VALUES
    ('kepala-dinas', 'dlh-katingan', 'Kepala Dinas', 'Eselon II.b', 'kepala_dinas', NULL, 1, 'Drs. Yobie Sandra, M.Si.', '19740512 199403 1 004', 'Pembina Utama Muda (IV/c)', 'Memimpin, mengoordinasikan, dan mengendalikan seluruh pelaksanaan tugas pokok dan fungsi Dinas Lingkungan Hidup.'),
    ('sekretaris', 'dlh-katingan', 'Sekretaris', 'Eselon III.a', 'sekretaris', 'kepala-dinas', 2, 'Pejabat Sekretaris Dinas', '19780314 200312 1 005', 'Pembina Tingkat I (IV/b)', 'Mengoordinasikan pelayanan administrasi umum, kepegawaian, perencanaan program, keuangan, dan pelaporan kinerja.'),
    ('kasubbag-umum', 'dlh-katingan', 'Kasubbag. Umum & Kepegawaian', 'Eselon IV.a', 'kasubbag', 'sekretaris', 3, 'Pejabat Kasubbag. Umum & Kepegawaian', '19820619 200801 2 007', 'Penata Tingkat I (III/d)', 'Menyelenggarakan ketatausahaan, kearsipan, perlengkapan aset kantor, rumah tangga, dan administrasi kepegawaian.'),
    ('kasubbag-keuangan', 'dlh-katingan', 'Kasubbag. Keuangan & Pelaporan', 'Eselon IV.a', 'kasubbag', 'sekretaris', 4, 'Pejabat Kasubbag. Keuangan & Pelaporan', '19840922 200903 1 004', 'Penata Tingkat I (III/d)', 'Menyusun rencana anggaran DPA, penatausahaan perbendaharaan, verifikasi SPJ, serta pelaporan LKjIP/LPPD.'),
    ('kabid-tata-lingkungan', 'dlh-katingan', 'Kepala Bidang Tata Lingkungan dan Kehutanan', 'Eselon III.b', 'kabid', 'kepala-dinas', 5, 'Pejabat Kabid. Tata Lingkungan & Kehutanan', '19791108 200501 1 006', 'Pembina (IV/a)', 'Penilaian dokumen AMDAL/UKL-UPL/SPPL, RPPLH, KLHS, tutupan lahan, dan pembinaan konservasi kehutanan.'),
    ('kabid-persampahan-lb3', 'dlh-katingan', 'Kepala Bidang Pengelolaan Sampah, Kebersihan & Limbah B3', 'Eselon III.b', 'kabid', 'kepala-dinas', 6, 'Pejabat Kabid. Pengelolaan Sampah & LB3', '19800417 200604 1 009', 'Pembina (IV/a)', 'Pengurangan dan penanganan persampahan, operasional TPA/TPS3R, kebersihan wilayah, dan perizinan TPS Limbah B3.'),
    ('kabid-pengendalian-pencemaran', 'dlh-katingan', 'Kepala Bidang Pengendalian Pencemaran dan Kerusakan Lingkungan', 'Eselon III.b', 'kabid', 'kepala-dinas', 7, 'Pejabat Kabid. Pengendalian Pencemaran', '19810225 200604 2 011', 'Pembina (IV/a)', 'Pemantauan kualitas air sungai (IKA), udara ambien & ISPU harian, dan pengendalian kerusakan lahan/karhutla.'),
    ('kabid-penaatan-kapasitas', 'dlh-katingan', 'Kepala Bidang Penaatan dan Peningkatan Kapasitas Lingkungan', 'Eselon III.b', 'kabid', 'kepala-dinas', 8, 'Pejabat Kabid. Penaatan & Kapasitas', '19830711 200701 1 003', 'Pembina (IV/a)', 'Pengawasan ketaatan izin usaha, penanganan pengaduan lingkungan, penegakan hukum PPLH, dan Adiwiyata/Proklim.'),
    ('jft-pengendali-dampak', 'dlh-katingan', 'Pejabat Fungsional Pengendali Dampak Lingkungan', 'Jabatan Fungsional Tertentu', 'jft', 'kepala-dinas', 9, 'Pejabat Fungsional Pengendali Dampak Lingkungan', '19850410 201001 1 008', 'Penata Tingkat I (III/d)', 'Melaksanakan pengendalian dampak lingkungan, pemantauan kualitas lingkungan, dan kajian teknis dampak.'),
    ('jft-pengawas-lingkungan', 'dlh-katingan', 'Pejabat Fungsional Pengawas Lingkungan Hidup', 'Jabatan Fungsional Tertentu', 'jft', 'kepala-dinas', 10, 'Pejabat Fungsional Pengawas Lingkungan Hidup', '19860815 201101 2 012', 'Penata (III/c)', 'Melaksanakan pengawasan ketaatan penanggung jawab usaha/kegiatan terhadap izin lingkungan dan peraturan PPLH.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO dlh_master_program (id, tahun, nama_program, input_program, urutan)
VALUES
    ('mprog-2026-1', 2026, 'Program Pengendalian Pencemaran dan Kerusakan Lingkungan Hidup', 'Anggaran DPA APBD, Tim Teknis Laboratorium & Peralatan Sampling Kualitas Lingkungan', 1),
    ('mprog-2026-2', 2026, 'Program Pengelolaan Keanekaragaman Hayati dan Perlindungan Hutan', 'Anggaran DPA APBD, Tim Patroli Terpadu MPA & Perangkat Pemantauan Hotspot', 2),
    ('mprog-2026-3', 2026, 'Program Pengelolaan Persampahan dan Peningkatan Sarana Prasarana', 'Anggaran DPA APBD, Armada Dump Truck, Kontainer Arm Roll & Petugas Kebersihan', 3)
ON CONFLICT DO NOTHING;

INSERT INTO dlh_master_kegiatan (id, tahun, program_id, nama_program, nama_kegiatan, output_kegiatan, urutan)
VALUES
    ('mkeg-2026-1', 2026, 'mprog-2026-1', 'Program Pengendalian Pencemaran dan Kerusakan Lingkungan Hidup', 'Pemantauan Kualitas Air Sungai Katingan dan Uji Laboratorium Lingkungan Terakreditasi', '4 Periode Pemantauan & Hasil Uji Lab di 12 Titik Sungai Utama', 1),
    ('mkeg-2026-2', 2026, 'mprog-2026-2', 'Program Pengelolaan Keanekaragaman Hayati dan Perlindungan Hutan', 'Pengendalian dan Pengawasan Titik Rawan Kebakaran Hutan dan Lahan (Karhutla)', 'Patroli Terpadu 8 Posko Lapangan & Laporan Pemantauan Hotspot', 2),
    ('mkeg-2026-3', 2026, 'mprog-2026-3', 'Program Pengelolaan Persampahan dan Peningkatan Sarana Prasarana', 'Optimalisasi Operasional Pengangkutan Sampah dan Pengelolaan TPS 3R Kasongan', '6 Unit Armada Beroperasi & Pengelolaan TPS 3R Kota Kasongan', 3)
ON CONFLICT DO NOTHING;

INSERT INTO dlh_master_sub_kegiatan (id, tahun, program_id, nama_program, kegiatan_id, nama_kegiatan, sub_kegiatan, outcome_sub_kegiatan, urutan)
VALUES
    ('msub-2026-1', 2026, 'mprog-2026-1', 'Program Pengendalian Pencemaran dan Kerusakan Lingkungan Hidup', 'mkeg-2026-1', 'Pemantauan Kualitas Air Sungai Katingan dan Uji Laboratorium Lingkungan Terakreditasi', 'Pengambilan Sampel dan Pengujian Mutu Air Sungai Serta Udara Ambien', 'Terpantaunya Indeks Kualitas Air (IKA) dan Udara (IKU) Kabupaten Katingan', 1),
    ('msub-2026-2', 2026, 'mprog-2026-2', 'Program Pengelolaan Keanekaragaman Hayati dan Perlindungan Hutan', 'mkeg-2026-2', 'Pengendalian dan Pengawasan Titik Rawan Kebakaran Hutan dan Lahan (Karhutla)', 'Patroli Terpadu dan Pengawasan Titik Rawan Kebakaran Hutan Gambut', 'Menurunnya kejadian kebakaran lahan gambut dan meningkatnya kesiapsiagaan MPA', 2),
    ('msub-2026-3', 2026, 'mprog-2026-3', 'Program Pengelolaan Persampahan dan Peningkatan Sarana Prasarana', 'mkeg-2026-3', 'Optimalisasi Operasional Pengangkutan Sampah dan Pengelolaan TPS 3R Kasongan', 'Penyediaan Sarana Prasarana dan Operasional Pengangkutan Sampah ke TPA', 'Meningkatnya persentase pengurangan dan penanganan sampah perkotaan (IKPS)', 3)
ON CONFLICT DO NOTHING;

-- ==============================================================================
-- HAK AKSES SCHEMA & ROW LEVEL SECURITY (RLS) POLICIES
-- Memberikan akses baca/tulis terkontrol melalui Supabase Anon Key
-- ==============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

ALTER TABLE dlh_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_ika_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_iku_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_ispu_harian ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_iktl_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_ikps_bulanan ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_lb3_daftar_usaha ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_lb3_laporan_triwulan ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_lb3_pengawasan ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_pengaduan_masyarakat ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_tata_lingkungan ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_dokumen_pemkab ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_program_kegiatan ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_realisasi_anggaran_tahunan ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_realisasi_anggaran_bulanan ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_peta_spasial ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_pengunjung_harian ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_profil_instansi ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_struktur_organisasi ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_master_program ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_master_kegiatan ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_master_sub_kegiatan ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_peta_batas_wilayah ENABLE ROW LEVEL SECURITY;
ALTER TABLE dlh_realisasi_pendapatan ENABLE ROW LEVEL SECURITY;

DO $$ 
DECLARE
    tbl TEXT;
BEGIN
    FOR tbl IN 
        SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename LIKE 'dlh!_%' ESCAPE '!'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS "Public Read Access" ON %I', tbl);
        EXECUTE format('DROP POLICY IF EXISTS "Allow All For Anon Key" ON %I', tbl);
        EXECUTE format('CREATE POLICY "Allow All For Anon Key" ON %I FOR ALL USING (true) WITH CHECK (true)', tbl);
    END LOOP;
END $$;

-- ==============================================================================
-- TRIGGER AUTO-UPDATE updated_at
-- ==============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DO $$ 
DECLARE
    tbl TEXT;
BEGIN
    FOR tbl IN 
        SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename LIKE 'dlh!_%' ESCAPE '!'
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trigger_updated_at ON %I', tbl);
        EXECUTE format('CREATE TRIGGER trigger_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()', tbl);
    END LOOP;
END $$;
`;

export interface SupabaseTableMeta {
  name: string;
  category: string;
  description: string;
  rowCountEstimate: number;
}

export const SUPABASE_TABLES_META: SupabaseTableMeta[] = [
  { name: 'dlh_years', category: 'Master', description: 'Data dasar tahunan, catatan tahun, bobot IKLH, evaluasi Kepala Dinas, dan capaian PAD', rowCountEstimate: 3 },
  { name: 'dlh_ika_records', category: 'Kualitas Air', description: 'Titik pantau sungai, koordinat GPS, parameter uji laboratorium & hasil IKA', rowCountEstimate: 15 },
  { name: 'dlh_iku_records', category: 'Kualitas Udara', description: 'Indeks Kualitas Udara tahunan kawasan perkantoran, permukiman, dan industri', rowCountEstimate: 12 },
  { name: 'dlh_ispu_harian', category: 'ISPU Harian', description: 'Pencatatan real-time ISPU harian / First Release stasiun AQMS Kasongan (7 polutan)', rowCountEstimate: 120 },
  { name: 'dlh_iktl_records', category: 'Tutupan Lahan', description: 'Indeks Kualitas Tutupan Lahan kecamatan & kawasan lindung Katingan', rowCountEstimate: 13 },
  { name: 'dlh_ikps_bulanan', category: 'Sampah (IKPS)', description: 'Target & realisasi bulanan pengurangan sampah (3R) dan penanganan ke TPA', rowCountEstimate: 24 },
  { name: 'dlh_lb3_daftar_usaha', category: 'Limbah B3', description: 'Daftar penanggung jawab usaha berizin TPS Limbah B3 berizin di Katingan', rowCountEstimate: 10 },
  { name: 'dlh_lb3_laporan_triwulan', category: 'Limbah B3', description: 'Logbook limbah masuk/keluar triwulanan dan nomor manifest Festronik KLHK', rowCountEstimate: 10 },
  { name: 'dlh_lb3_pengawasan', category: 'Limbah B3', description: 'Rasio ketaatan dan ketidaktaatan pengawasan PPLH pada izin lingkungan', rowCountEstimate: 3 },
  { name: 'dlh_pengaduan_masyarakat', category: 'Pengaduan', description: 'Aduan pencemaran, perusakan lingkungan, pelapor, dan berita acara tindak lanjut DLH', rowCountEstimate: 15 },
  { name: 'dlh_tata_lingkungan', category: 'Tata Lingkungan & Kehutanan', description: 'Registrasi dokumen izin lingkungan yang diterbitkan (pemrakarsa, rencana usaha, besaran, jenis perizinan, SK, penerbit, status)', rowCountEstimate: 12 },
  { name: 'dlh_dokumen_pemkab', category: 'Dokumen Pemkab Katingan', description: 'Daftar Dokumen Ijin Lingkungan yang diterbitkan Pemerintah Kabupaten Katingan per tahun (butir a s.d. j)', rowCountEstimate: 9 },
  { name: 'dlh_program_kegiatan', category: 'DPA & Kegiatan', description: 'Program, Kegiatan, Sub-Kegiatan, Input/Output/Outcome, Pagu, Realisasi, Saldo Anggaran otomatis, PPTK, rincian bulanan & arsip PDF', rowCountEstimate: 8 },
  { name: 'dlh_realisasi_anggaran_tahunan', category: 'Keuangan', description: 'Pagu total DPA DLH, realisasi tahunan fisik/keuangan, dan catatan deviasi anggaran', rowCountEstimate: 3 },
  { name: 'dlh_realisasi_anggaran_bulanan', category: 'Keuangan', description: 'Rincian 12 bulan target & serapan keuangan, kendala, serta kurva kemajuan fisik dinas', rowCountEstimate: 36 },
  { name: 'dlh_peta_spasial', category: 'GIS Spasial', description: 'Marker koordinat spasial titik air, sebaran hotspot Karhutla SiPongi+ se-Kalimantan (provinsi, kab/kota, waktu deteksi, sumber), dan rute pelayanan sampah', rowCountEstimate: 250 },
  { name: 'dlh_peta_batas_wilayah', category: 'GIS Batas Wilayah', description: 'Poligon GeoJSON batas administrasi provinsi & kabupaten/kota Pulau Kalimantan dari templat peta SiPongi+', rowCountEstimate: 61 },
  { name: 'dlh_users', category: 'Pengguna & Admin', description: 'Data akun user & administrator, peran, nama bidang operator, dan checklist otoritas form (buka/tutup)', rowCountEstimate: 4 },
  { name: 'dlh_pengunjung_harian', category: 'Pengunjung Harian', description: 'Rekap jumlah pengunjung setiap hari pada Beranda Portal DLH Kabupaten Katingan', rowCountEstimate: 14 },
  { name: 'dlh_profil_instansi', category: 'Profil Kantor DLH', description: 'Identitas resmi kantor instansi, alamat, kontak, dasar hukum, visi, misi, tupoksi, dan foto gedung kantor', rowCountEstimate: 1 },
  { name: 'dlh_struktur_organisasi', category: 'Struktur Organisasi', description: 'Bagan hierarki jabatan (Kepala Dinas, Sekretaris, Kasubbag, 4 Kepala Bidang, dan Jabatan Fungsional Tertentu) beserta NIP dan foto pejabat', rowCountEstimate: 10 },
  { name: 'dlh_master_program', category: 'Master Program', description: 'Referensi Tab 1: Daftar Master Program dan Input (Masukan / Sumber Daya Program)', rowCountEstimate: 3 },
  { name: 'dlh_master_kegiatan', category: 'Master Kegiatan', description: 'Referensi Tab 2: Daftar Master Kegiatan dan Output (Keluaran Kegiatan) per Program', rowCountEstimate: 3 },
  { name: 'dlh_master_sub_kegiatan', category: 'Master Sub Kegiatan', description: 'Referensi Tab 3: Daftar Master Sub Kegiatan dan Outcome (Hasil / Dampak) per Kegiatan', rowCountEstimate: 3 },
  { name: 'dlh_realisasi_pendapatan', category: 'Pendapatan (PAD)', description: 'Rincian Realisasi Anggaran Pendapatan (PAD) per jenis pendapatan dengan total otomatis dari rincian target, realisasi, % keuangan, dan catatan bulanan (Jan–Des)', rowCountEstimate: 9 }
];
