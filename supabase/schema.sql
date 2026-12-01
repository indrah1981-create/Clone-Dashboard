-- ==============================================================================
-- STRUKTUR DATABASE SUPABASE - SISTEM INFORMASI KINERJA DLH KABUPATEN KATINGAN
-- Platform: Supabase (PostgreSQL 15+)
-- Total: 20 Tabel Relasional + Indeks + Migrasi Aman + Seed Data + RLS + Trigger
-- ==============================================================================

-- 1. Enable Extension UUID & Pgcrypto
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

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

-- ==============================================================================
-- TABEL 6: PENGELOLAAN PERSAMPAHAN BULANAN (dlh_ikps_bulanan)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_ikps_bulanan (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    kategori_sampah VARCHAR(50) NOT NULL, -- 'pengurangan' atau 'penanganan'
    bulan VARCHAR(50) NOT NULL,
    bulan_urutan INT NOT NULL, -- 1 s.d. 12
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
    nama_program VARCHAR(255) NOT NULL,
    input_program TEXT,
    nama_kegiatan VARCHAR(255) NOT NULL,
    output_kegiatan TEXT,
    sub_kegiatan VARCHAR(255),
    outcome_sub_kegiatan TEXT,
    pagu_anggaran NUMERIC(18,2) DEFAULT 0,
    realisasi_anggaran NUMERIC(18,2) DEFAULT 0,
    persentase_keuangan NUMERIC(8,2) DEFAULT 0,
    persentase_fisik NUMERIC(8,2) DEFAULT 0,
    pptk VARCHAR(255),
    keterangan TEXT,
    dokumen_pdf JSONB DEFAULT '[]'::jsonb,
    realisasi_bulanan JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS input_program TEXT;
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS output_kegiatan TEXT;
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS sub_kegiatan VARCHAR(255);
ALTER TABLE dlh_program_kegiatan ADD COLUMN IF NOT EXISTS outcome_sub_kegiatan TEXT;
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
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- TABEL 16: PETA SPASIAL & GIS (dlh_peta_spasial)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS dlh_peta_spasial (
    id VARCHAR(100) PRIMARY KEY,
    tahun INT NOT NULL REFERENCES dlh_years(tahun) ON DELETE CASCADE,
    tipe_layer VARCHAR(50) NOT NULL, -- 'air', 'hotspot', 'sampah'
    nama_lokasi VARCHAR(255) NOT NULL,
    lat NUMERIC(10,6) NOT NULL,
    lng NUMERIC(10,6) NOT NULL,
    kecamatan VARCHAR(100),
    parameter_uji TEXT,
    hasil_ika NUMERIC(8,2),
    status_mutu VARCHAR(50),
    periode_pantau VARCHAR(100),
    tingkat_kepercayaan VARCHAR(50),
    tanggal DATE,
    satelit VARCHAR(50),
    status_verifikasi VARCHAR(50),
    jenis_fasilitas VARCHAR(100),
    kapasitas_m3 NUMERIC(10,2),
    frekuensi_angkut VARCHAR(100),
    petugas_armada VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS kecamatan VARCHAR(100);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS parameter_uji TEXT;
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS hasil_ika NUMERIC(8,2);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS status_mutu VARCHAR(50);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS periode_pantau VARCHAR(100);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS tingkat_kepercayaan VARCHAR(50);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS tanggal DATE;
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS satelit VARCHAR(50);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS status_verifikasi VARCHAR(50);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS jenis_fasilitas VARCHAR(100);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS kapasitas_m3 NUMERIC(10,2);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS frekuensi_angkut VARCHAR(100);
ALTER TABLE dlh_peta_spasial ADD COLUMN IF NOT EXISTS petugas_armada VARCHAR(255);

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
    level VARCHAR(50) NOT NULL CHECK (level IN ('kepala_dinas', 'sekretaris', 'kasubbag', 'kabid')),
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

ALTER TABLE dlh_struktur_organisasi ADD COLUMN IF NOT EXISTS instansi_id VARCHAR(100) DEFAULT 'dlh-katingan';
ALTER TABLE dlh_struktur_organisasi ADD COLUMN IF NOT EXISTS eselon VARCHAR(100);
ALTER TABLE dlh_struktur_organisasi ADD COLUMN IF NOT EXISTS parent_id VARCHAR(100);
ALTER TABLE dlh_struktur_organisasi ADD COLUMN IF NOT EXISTS urutan INT NOT NULL DEFAULT 0;
ALTER TABLE dlh_struktur_organisasi ADD COLUMN IF NOT EXISTS nip VARCHAR(100);
ALTER TABLE dlh_struktur_organisasi ADD COLUMN IF NOT EXISTS pangkat_golongan VARCHAR(150);
ALTER TABLE dlh_struktur_organisasi ADD COLUMN IF NOT EXISTS foto_data_url TEXT;
ALTER TABLE dlh_struktur_organisasi ADD COLUMN IF NOT EXISTS tugas_singkat TEXT;

-- ==============================================================================
-- INDEXING UNTUK PERFORMA QUERY CEPAT
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_ika_tahun ON dlh_ika_records(tahun);
CREATE INDEX IF NOT EXISTS idx_iku_tahun ON dlh_iku_records(tahun);
CREATE INDEX IF NOT EXISTS idx_ispu_tanggal ON dlh_ispu_harian(tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_ispu_tahun ON dlh_ispu_harian(tahun);
CREATE INDEX IF NOT EXISTS idx_iktl_tahun ON dlh_iktl_records(tahun);
CREATE INDEX IF NOT EXISTS idx_ikps_tahun ON dlh_ikps_bulanan(tahun, kategori_sampah);
CREATE INDEX IF NOT EXISTS idx_lb3_usaha_tahun ON dlh_lb3_daftar_usaha(tahun);
CREATE INDEX IF NOT EXISTS idx_lb3_laporan_tahun ON dlh_lb3_laporan_triwulan(tahun);
CREATE INDEX IF NOT EXISTS idx_lb3_pengawasan_tahun ON dlh_lb3_pengawasan(tahun);
CREATE INDEX IF NOT EXISTS idx_pengaduan_tahun ON dlh_pengaduan_masyarakat(tahun);
CREATE INDEX IF NOT EXISTS idx_tata_lingkungan_tahun_status ON dlh_tata_lingkungan(tahun, status_aktif);
CREATE INDEX IF NOT EXISTS idx_tata_lingkungan_jenis ON dlh_tata_lingkungan(jenis_perizinan_lingkungan);
CREATE INDEX IF NOT EXISTS idx_dokumen_pemkab_tahun_status ON dlh_dokumen_pemkab(tahun, status_aktif);
CREATE INDEX IF NOT EXISTS idx_dokumen_pemkab_jenis ON dlh_dokumen_pemkab(jenis_perizinan_lingkungan);
CREATE INDEX IF NOT EXISTS idx_program_tahun ON dlh_program_kegiatan(tahun);
CREATE INDEX IF NOT EXISTS idx_anggaran_bulanan_tahun ON dlh_realisasi_anggaran_bulanan(tahun, bulan_urutan);
CREATE INDEX IF NOT EXISTS idx_peta_spasial_tahun_tipe ON dlh_peta_spasial(tahun, tipe_layer);
CREATE INDEX IF NOT EXISTS idx_users_username ON dlh_users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON dlh_users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON dlh_users(role);
CREATE INDEX IF NOT EXISTS idx_pengunjung_tanggal ON dlh_pengunjung_harian(tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_struktur_instansi_urutan ON dlh_struktur_organisasi(instansi_id, urutan);
CREATE INDEX IF NOT EXISTS idx_struktur_level ON dlh_struktur_organisasi(level);

-- ==============================================================================
-- DATA AWAL (SEED DATA)
-- ==============================================================================
INSERT INTO dlh_years (tahun, catatan_tahun, target_pad, realisasi_pad, persentase_pad, tanggal_laporan)
VALUES
    (2026, 'Tahun Anggaran Berjalan 2026 - RKPD DLH Kabupaten Katingan', 540000000.00, 518000000.00, 95.93, 'Kasongan, 21 Oktober 2026'),
    (2025, 'Laporan Kinerja Instansi Pemerintah (LKjIP) DLH Kabupaten Katingan Tahun 2025', 525000000.00, 504570000.00, 96.11, 'Kasongan, 31 Desember 2025'),
    (2024, 'Laporan Kinerja Instansi Pemerintah (LKjIP) DLH Kabupaten Katingan Tahun 2024', 480000000.00, 462000000.00, 96.25, 'Kasongan, 31 Desember 2024')
ON CONFLICT (tahun) DO NOTHING;

INSERT INTO dlh_users (id, username, email, nama_lengkap, nip, jabatan, nama_bidang, role, form_permissions, password_hash, status, telepon)
VALUES
    ('user-admin-1', 'admin', 'indrah1981@gmail.com', 'Indra (Super Administrator)', '19810815 200501 1 003', 'Pranata Komputer / Super Admin DLH', 'Sekretariat (Umum, Kepegawaian, Keuangan & Pelaporan)', 'superadmin', '{}'::jsonb, '123indrairfan123', 'aktif', '0812-3456-7890'),
    ('user-admin-2', 'dlh_admin', 'admin@dlhkatingan.go.id', 'Administrator Kinerja DLH', '19790412 200604 1 008', 'Staff Perencanaan & Evaluasi Kinerja', 'Sekretariat (Umum, Kepegawaian, Keuangan & Pelaporan)', 'admin', '{}'::jsonb, 'admin123', 'aktif', '0852-9876-5432'),
    ('user-op-1', 'operator_lingkungan', 'operator@dlhkatingan.go.id', 'Operator Pengendalian Pencemaran', '19851120 201001 2 005', 'Pengawas Lingkungan Hidup Ahli Pertama', 'Bidang Pengendalian Pencemaran dan Kerusakan Lingkungan', 'operator', '{"iklh":true,"ika":true,"iku":true,"peta":true,"profil-kantor":false,"program":false,"realisasi-anggaran":false,"evaluasi":false,"iktl":false,"tata-lingkungan":false,"dokumen-pemkab":false,"ikps":false,"lb3":false,"pengawasan":false,"pengaduan":false}'::jsonb, 'operator123', 'aktif', '0813-1122-3344'),
    ('user-guest-1', 'tamu_katingan', 'tamu@katingankab.go.id', 'Pengunjung Publik & OPD Terkait', NULL, 'Masyarakat / Tamu Pemantau', 'Umum / Publik', 'user', '{}'::jsonb, 'tamu123', 'aktif', NULL)
ON CONFLICT (username) DO NOTHING;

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
    ('kabid-penaatan-kapasitas', 'dlh-katingan', 'Kepala Bidang Penaatan dan Peningkatan Kapasitas Lingkungan', 'Eselon III.b', 'kabid', 'kepala-dinas', 8, 'Pejabat Kabid. Penaatan & Kapasitas', '19830711 200701 1 003', 'Pembina (IV/a)', 'Pengawasan ketaatan izin usaha, penanganan pengaduan lingkungan, penegakan hukum PPLH, dan Adiwiyata/Proklim.')
ON CONFLICT (id) DO NOTHING;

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

DO $$ 
DECLARE
    tbl TEXT;
BEGIN
    FOR tbl IN 
        SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename LIKE 'dlh\_%' ESCAPE '\'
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
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ 
DECLARE
    tbl TEXT;
BEGIN
    FOR tbl IN 
        SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename LIKE 'dlh\_%' ESCAPE '\'
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trigger_updated_at ON %I', tbl);
        EXECUTE format('CREATE TRIGGER trigger_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()', tbl);
    END LOOP;
END $$;
