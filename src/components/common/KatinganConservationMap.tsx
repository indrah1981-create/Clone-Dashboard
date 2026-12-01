import React, { useState, useRef } from 'react';
import { TitikPantauAir, TitikHotspotKarhutla, TitikPelayananSampah, UsahaLB3 } from '../../types/dlh';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  Droplets,
  Wind,
  Trash2,
  AlertTriangle,
  Flame,
  Trees,
  Info,
  X,
  MapPin,
  Compass,
  CheckCircle2
} from 'lucide-react';
import { MapCategoryIcon } from './MapCategoryIcons';

export interface EnvironmentalIssuePoint {
  id: string;
  nama: string;
  tipe: 'air' | 'udara' | 'sampah' | 'lb3' | 'karhutla' | 'konservasi';
  kategoriLabel: string;
  kecamatan: string;
  lat: number;
  lng: number;
  // Position override in % on the map image if needed for perfect visual alignment
  xPct: number;
  yPct: number;
  nilaiUtama: string;
  status: string;
  deskripsi: string;
  kawasanStatus?: string;
  icon: string;
  warna: string;
  badgeBg: string;
}

interface KatinganConservationMapProps {
  titikAir?: TitikPantauAir[];
  hotspot?: TitikHotspotKarhutla[];
  pelayananSampah?: TitikPelayananSampah[];
  usahaLb3?: UsahaLB3[];
  selectedKecamatan?: string;
  compact?: boolean;
  onNavigateToTab?: (tab: string) => void;
}

// Coordinate to image percentage projection function based on grid markings:
// Lat: -0.50 (Y~2.6%) to -3.00 (Y~85.9%)
// Lng: 112.50 (X~23.8%) to 113.50 (X~79.1%)
export function projectCoordsToMapPct(lat: number, lng: number): { x: number; y: number } {
  const y = 2.6 + ((Math.abs(lat) - 0.5) / 2.5) * (85.9 - 2.6);
  const x = 23.8 + ((lng - 112.5) / 1.0) * (79.1 - 23.8);
  return {
    x: Math.max(5, Math.min(95, Number(x.toFixed(2)))),
    y: Math.max(5, Math.min(95, Number(y.toFixed(2))))
  };
}

export const KatinganConservationMap: React.FC<KatinganConservationMapProps> = ({
  titikAir = [],
  hotspot = [],
  pelayananSampah = [],
  usahaLb3 = [],
  selectedKecamatan = 'Semua Kecamatan',
  compact = false,
  onNavigateToTab
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activePin, setActivePin] = useState<EnvironmentalIssuePoint | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showLegend, setShowLegend] = useState<boolean>(false);

  // Path to the authentic official map uploaded by user
  const mapImageSrc = '/assets/aistudio/peta_layout_daerah_konservasi_katingan_kadis_001_616565a0.jpg';

  // Comprehensive environmental issue points tailored precisely to the official layout landmarks
  const issuePoints: EnvironmentalIssuePoint[] = [
    // === 1. ZONA HULU (NORTH) ===
    {
      id: 'isu-nbbbr',
      nama: 'Taman Nasional Bukit Baka Bukit Raya (TNBBBR)',
      tipe: 'konservasi',
      kategoriLabel: 'Tutupan Lahan & Konservasi',
      kecamatan: 'Katingan Hulu & Bukit Raya',
      lat: -0.6667,
      lng: 112.5833,
      xPct: 29.5,
      yPct: 9.8,
      nilaiUtama: 'Luas ± 126.400 Ha',
      status: 'Kawasan Suaka Alam (KSA/KPA)',
      deskripsi: 'Areal konservasi primata & tutupan hutan hujan tropis dataran tinggi Schwaner.',
      kawasanStatus: 'Kawasan Suaka Alam / Kawasan Pelestarian Alam (KSA/KPA)',
      icon: '🌲',
      warna: '#16a34a',
      badgeBg: 'bg-emerald-600'
    },
    {
      id: 'isu-kaburai',
      nama: 'Desa Konservasi Tumbang Kaburai',
      tipe: 'konservasi',
      kategoriLabel: 'Desa Konservasi Hulu',
      kecamatan: 'Katingan Hulu',
      lat: -0.712,
      lng: 112.355,
      xPct: 18.2,
      yPct: 11.5,
      nilaiUtama: 'Hutan Adat & HL 44.300 Ha',
      status: 'Desa Konservasi Aktif',
      deskripsi: 'Program perhutanan sosial dan perlindungan mata air hulu Sungai Katingan.',
      kawasanStatus: 'Hutan Lindung (HL)',
      icon: '🏡',
      warna: '#059669',
      badgeBg: 'bg-emerald-700'
    },
    {
      id: 'isu-dwima',
      nama: 'Konservasi Pohon Ulin PT. Dwima Group',
      tipe: 'lb3',
      kategoriLabel: 'Pengawasan Usaha / Konservasi',
      kecamatan: 'Katingan Hulu',
      lat: -1.242,
      lng: 113.451,
      xPct: 76.5,
      yPct: 24.2,
      nilaiUtama: 'Luas ± 244 Ha',
      status: 'Pengawasan Ketaatan Lingkungan',
      deskripsi: 'Zona konservasi pohon ulin endemik Kalimantan dan penyimpanan limbah B3 bengkel alat berat.',
      kawasanStatus: 'Hutan Produksi Terbatas (HPT)',
      icon: '☣️',
      warna: '#9333ea',
      badgeBg: 'bg-purple-600'
    },
    {
      id: 'isu-air-sanamang',
      nama: 'Titik Pantau Air Sungai Sanamang Hulu',
      tipe: 'air',
      kategoriLabel: 'Kualitas Air (IKA)',
      kecamatan: 'Katingan Hulu',
      lat: -1.285,
      lng: 112.452,
      xPct: 28.5,
      yPct: 25.8,
      nilaiUtama: 'Indeks IKA: 72.30',
      status: 'Memenuhi Baku Mutu',
      deskripsi: 'Kondisi air hulu jernih dengan vegetasi alami tepi sungai terjaga.',
      kawasanStatus: 'Hutan Produksi Terbatas',
      icon: '💧',
      warna: '#0284c7',
      badgeBg: 'bg-sky-600'
    },
    {
      id: 'isu-habangoi',
      nama: 'Desa Konservasi Habangoi',
      tipe: 'konservasi',
      kategoriLabel: 'Desa Konservasi',
      kecamatan: 'Katingan Hulu',
      lat: -0.852,
      lng: 112.925,
      xPct: 46.5,
      yPct: 16.2,
      nilaiUtama: 'Kemitraan Konservasi',
      status: 'Kawasan Lindung Terjaga',
      deskripsi: 'Partisipasi masyarakat adat Dayak Ot Danum dalam penjagaan hutan desa.',
      kawasanStatus: 'Hutan Lindung',
      icon: '🌲',
      warna: '#16a34a',
      badgeBg: 'bg-emerald-600'
    },

    // === 2. ZONA TENGAH (CENTRAL / KATINGAN TENGAH, HILIR, KASONGAN) ===
    {
      id: 'isu-samba-air',
      nama: 'Titik Pantau Air Muara Sungai Samba',
      tipe: 'air',
      kategoriLabel: 'Kualitas Air (IKA)',
      kecamatan: 'Katingan Tengah (Tumbang Samba)',
      lat: -1.652,
      lng: 113.152,
      xPct: 56.5,
      yPct: 35.2,
      nilaiUtama: 'Indeks IKA: 68.10',
      status: 'Memenuhi Baku Mutu',
      deskripsi: 'Titik temu aliran Sungai Samba dan Katingan. Pemantauan rutin pH, TSS, dan DO.',
      kawasanStatus: 'Areal Penggunaan Lain (APL)',
      icon: '💧',
      warna: '#0284c7',
      badgeBg: 'bg-sky-600'
    },
    {
      id: 'isu-samba-sampah',
      nama: 'Transfer Depo Sampah Tumbang Samba',
      tipe: 'sampah',
      kategoriLabel: 'Pengelolaan Sampah',
      kecamatan: 'Katingan Tengah',
      lat: -1.638,
      lng: 113.165,
      xPct: 58.0,
      yPct: 34.0,
      nilaiUtama: 'Kapasitas 16 M³ / Hari',
      status: 'Armada Pengangkutan Aktif',
      deskripsi: 'Depo pengumpul sampah pasar dan permukiman sentra niaga Katingan Tengah.',
      kawasanStatus: 'Areal Penggunaan Lain (APL)',
      icon: '🚛',
      warna: '#15803d',
      badgeBg: 'bg-green-700'
    },
    {
      id: 'isu-kiu-lb3',
      nama: 'Pabrik Kelapa Sawit PT. Katingan Indah Utama',
      tipe: 'lb3',
      kategoriLabel: 'Limbah B3 & Pengawasan',
      kecamatan: 'Katingan Tengah',
      lat: -1.72,
      lng: 113.22,
      xPct: 62.0,
      yPct: 39.5,
      nilaiUtama: 'TPS LB3 45.0 M³ Berizin',
      status: 'Izin Aktif / Taat Pelaporan',
      deskripsi: 'Pengelolaan limbah B3 oli bekas, baterai, sludge IPAL, dan manifest festronik resmi.',
      kawasanStatus: 'Hutan Produksi yang dapat di-Konversi (HPK)',
      icon: '☣️',
      warna: '#9333ea',
      badgeBg: 'bg-purple-600'
    },
    {
      id: 'isu-kasongan-pusat',
      nama: 'Pusat Ibukota KASONGAN - DLH & Pemkab',
      tipe: 'udara',
      kategoriLabel: 'Kualitas Udara (IKU)',
      kecamatan: 'Katingan Hilir (Kasongan)',
      lat: -1.9023,
      lng: 113.382,
      xPct: 68.5,
      yPct: 51.5,
      nilaiUtama: 'Indeks IKU: 91.20',
      status: 'Kategori Sangat Baik',
      deskripsi: 'Kawasan perkantoran Bumi Penyang Hinje Simpei dengan pemantauan kualitas udara ambient berkelanjutan.',
      kawasanStatus: 'Ibukota Kabupaten / APL',
      icon: '💨',
      warna: '#ea580c',
      badgeBg: 'bg-orange-600'
    },
    {
      id: 'isu-jembatan-kasongan',
      nama: 'Jembatan Kasongan - Titik Pantau Utama Air',
      tipe: 'air',
      kategoriLabel: 'Kualitas Air (IKA)',
      kecamatan: 'Katingan Hilir',
      lat: -1.912,
      lng: 113.375,
      xPct: 67.2,
      yPct: 52.8,
      nilaiUtama: 'Indeks IKA: 62.45',
      status: 'Cemar Ringan',
      deskripsi: 'Titik sampling utama Sungai Katingan. Terpantau parameter kekeruhan (TSS) dan coliform dari aktivitas domestik.',
      kawasanStatus: 'Sempadan Sungai Katingan',
      icon: '💧',
      warna: '#0284c7',
      badgeBg: 'bg-sky-600'
    },
    {
      id: 'isu-kebun-raya',
      nama: 'Kebun Raya Katingan (127 Ha) & Hutan Kota',
      tipe: 'konservasi',
      kategoriLabel: 'Kawasan Konservasi & RTH',
      kecamatan: 'Katingan Hilir',
      lat: -1.895,
      lng: 113.425,
      xPct: 71.5,
      yPct: 50.2,
      nilaiUtama: 'Luas Total ± 229.8 Ha',
      status: 'Areal Konservasi Eks-Situ',
      deskripsi: 'Koleksi flora kantong semar (Nepenthes) dan tumbuhan khas hutan rawa gambut Kalimantan.',
      kawasanStatus: 'Areal Konservasi Kabupaten Katingan',
      icon: '🌿',
      warna: '#16a34a',
      badgeBg: 'bg-emerald-600'
    },
    {
      id: 'isu-tpa-telangkah',
      nama: 'TPA Telangkah Sanitary Landfill',
      tipe: 'sampah',
      kategoriLabel: 'Persampahan (IKPS)',
      kecamatan: 'Katingan Hilir',
      lat: -1.965,
      lng: 113.345,
      xPct: 64.5,
      yPct: 54.0,
      nilaiUtama: 'Realisasi 1.250 M³ / Bulan',
      status: 'Sanitary Landfill Aktif',
      deskripsi: 'Fasilitas pemrosesan akhir sampah residu dengan penanganan gas metana dan kolam lindi terkelola.',
      kawasanStatus: 'Areal Penggunaan Lain (APL)',
      icon: '🚛',
      warna: '#15803d',
      badgeBg: 'bg-green-700'
    },
    {
      id: 'isu-rsud-lb3',
      nama: 'TPS Medis B3 RSUD Mas Amsyar',
      tipe: 'lb3',
      kategoriLabel: 'Limbah B3 Medis',
      kecamatan: 'Katingan Hilir',
      lat: -1.898,
      lng: 113.39,
      xPct: 69.5,
      yPct: 51.0,
      nilaiUtama: 'Kapasitas 15.5 M³ (Cold Storage)',
      status: 'Berizin & Kerjasama Pihak ke-3',
      deskripsi: 'Penyimpanan limbah medis infeksius berstandar cold-chain sebelum pengangkutan insinerasi resmi.',
      kawasanStatus: 'Areal Penggunaan Lain (APL)',
      icon: '☣️',
      warna: '#9333ea',
      badgeBg: 'bg-purple-600'
    },
    {
      id: 'isu-rmu',
      nama: 'Restorasi Ekosistem PT. Rimba Makmur Utama',
      tipe: 'konservasi',
      kategoriLabel: 'Restorasi Ekosistem Gambut',
      kecamatan: 'Kamipang & Mendawai',
      lat: -2.25,
      lng: 113.18,
      xPct: 52.5,
      yPct: 63.5,
      nilaiUtama: 'Luas di Katingan ± 95.360 Ha',
      status: 'Restorasi Ekosistem Aktif',
      deskripsi: 'Kawasan konservasi karbon gambut terbesar, pembasahan hidrologis gambut, dan patroli anti-karhutla.',
      kawasanStatus: 'Kawasan Konservasi Restorasi Ekosistem',
      icon: '🌲',
      warna: '#059669',
      badgeBg: 'bg-emerald-700'
    },

    // === 3. ZONA HILIR & PESISIR (SOUTH / KAMIPANG, MENDAWAI, KATINGAN KUALA) ===
    {
      id: 'isu-baun-bango',
      nama: 'Posko Pantau Karhutla Rawa Baun Bango',
      tipe: 'karhutla',
      kategoriLabel: 'Titik Pantau Karhutla',
      kecamatan: 'Kamipang',
      lat: -2.15,
      lng: 113.4,
      xPct: 70.0,
      yPct: 61.8,
      nilaiUtama: 'Tingkat Kepercayaan: Sedang',
      status: 'Groundcheck Patroli Terpadu',
      deskripsi: 'Deteksi satelit SNPP/VIIRS pada lahan gambut rawan kekeringan saat kemarau.',
      kawasanStatus: 'Kawasan Gambut Bervegetasi',
      icon: '🔥',
      warna: '#dc2626',
      badgeBg: 'bg-rose-600'
    },
    {
      id: 'isu-tn-sebangau',
      nama: 'Taman Nasional Sebangau Bagian Katingan',
      tipe: 'konservasi',
      kategoriLabel: 'Kawasan Pelestarian Alam',
      kecamatan: 'Kamipang & Mendawai',
      lat: -2.55,
      lng: 113.48,
      xPct: 75.0,
      yPct: 68.5,
      nilaiUtama: 'Luas Total ± 324.680 Ha',
      status: 'KSA/KPA Perlindungan Penuh',
      deskripsi: 'Habitat kunci Orangutan Kalimantan (Pongo pygmaeus) dan bentang alam rawa gambut lindung.',
      kawasanStatus: 'Kawasan Suaka Alam/Kawasan Pelestarian Alam (KSA/KPA)',
      icon: '🌲',
      warna: '#16a34a',
      badgeBg: 'bg-emerald-600'
    },
    {
      id: 'isu-mendawai-gambut',
      nama: 'Kawasan Moratorium Gambut Mendawai',
      tipe: 'karhutla',
      kategoriLabel: 'Moratorium Gambut & Karhutla',
      kecamatan: 'Mendawai',
      lat: -2.85,
      lng: 113.3,
      xPct: 63.5,
      yPct: 86.0,
      nilaiUtama: 'PIPIB Gambut Primer',
      status: 'Perlindungan Mutlak Gambut',
      deskripsi: 'Larangan izin baru pada kubah gambut dalam, pemantauan titik panas via satelit BPBD/DLH.',
      kawasanStatus: 'Moratorium Gambut dan Hutan Primer',
      icon: '🔥',
      warna: '#dc2626',
      badgeBg: 'bg-rose-600'
    },
    {
      id: 'isu-mangrove',
      nama: 'Ekosistem Hutan Mangrove Katingan Kuala',
      tipe: 'konservasi',
      kategoriLabel: 'Konservasi Mangrove Pesisir',
      kecamatan: 'Katingan Kuala (Pagatan)',
      lat: -3.12,
      lng: 113.42,
      xPct: 78.5,
      yPct: 94.0,
      nilaiUtama: 'Luas ± 2.300 Ha',
      status: 'Perlindungan Sabuk Hijau Pesisir',
      deskripsi: 'Penahan abrasi Laut Jawa, habitat kepiting bakau, dan pembibitan ikan muara Katingan.',
      kawasanStatus: 'Hutan Lindung & Mangrove Pesisir',
      icon: '🌿',
      warna: '#059669',
      badgeBg: 'bg-emerald-700'
    },
    {
      id: 'isu-pagatan-muara',
      nama: 'Muara Pagatan - Titik Pantau Air & Sampah Pesisir',
      tipe: 'air',
      kategoriLabel: 'Kualitas Air & Pelayanan Pesisir',
      kecamatan: 'Katingan Kuala',
      lat: -3.15,
      lng: 113.31,
      xPct: 66.0,
      yPct: 95.2,
      nilaiUtama: 'Indeks IKA: 60.25',
      status: 'Intrusi Payau & Pelabuhan',
      deskripsi: 'Titik pantau muara laut dan pengelolaan sampah dermaga nelayan Katingan Kuala.',
      kawasanStatus: 'Pesisir / Muara Sungai Katingan',
      icon: '💧',
      warna: '#0284c7',
      badgeBg: 'bg-sky-600'
    }
  ];

  // Filter based on active category
  const filteredPoints = issuePoints.filter((pt) => {
    if (activeCategory === 'all') return true;
    if (activeCategory === 'air') return pt.tipe === 'air';
    if (activeCategory === 'udara') return pt.tipe === 'udara';
    if (activeCategory === 'sampah') return pt.tipe === 'sampah';
    if (activeCategory === 'lb3') return pt.tipe === 'lb3';
    if (activeCategory === 'karhutla') return pt.tipe === 'karhutla';
    if (activeCategory === 'konservasi') return pt.tipe === 'konservasi';
    return true;
  });

  const categoryCounts = {
    all: issuePoints.length,
    air: issuePoints.filter((p) => p.tipe === 'air').length,
    udara: issuePoints.filter((p) => p.tipe === 'udara').length,
    sampah: issuePoints.filter((p) => p.tipe === 'sampah').length,
    lb3: issuePoints.filter((p) => p.tipe === 'lb3').length,
    karhutla: issuePoints.filter((p) => p.tipe === 'karhutla').length,
    konservasi: issuePoints.filter((p) => p.tipe === 'konservasi').length
  };

  const mapContainerRef = useRef<HTMLDivElement>(null);

  const handleZoom = (delta: number) => {
    setZoomLevel((prev) => Math.min(2.5, Math.max(1, Number((prev + delta).toFixed(1)))));
  };

  const handleResetZoom = () => {
    setZoomLevel(1);
  };

  return (
    <div className={`relative flex flex-col bg-slate-900/5 rounded-xl border border-slate-200 overflow-hidden ${isFullscreen ? 'fixed inset-4 z-50 bg-white shadow-2xl p-4' : ''}`}>
      
      {/* 1. Header Toolbar */}
      <div className="p-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-emerald-100 text-emerald-800 rounded-lg">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 leading-tight">
              Peta Areal Konservasi & Sebaran Isu Lingkungan
            </h4>
            <p className="text-[10px] text-slate-500">
              Lampiran Telaah Kadis - Skala 1 : 800.000 · Terintegrasi Titik Pantau DLH
            </p>
          </div>
        </div>

        {/* Zoom & Fullscreen Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => handleZoom(0.25)}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
            title="Perbesar Peta (+)"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleZoom(-0.25)}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
            title="Perkecil Peta (-)"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={handleResetZoom}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors text-[11px] font-mono"
            title="Reset Ukuran (100%)"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-mono text-slate-400 px-1">
            {Math.round(zoomLevel * 100)}%
          </span>
          <button
            onClick={() => setShowLegend(!showLegend)}
            className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors flex items-center gap-1 ${
              showLegend ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Info className="w-3.5 h-3.5" />
            <span>Legenda</span>
          </button>
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors ml-1"
            title={isFullscreen ? 'Keluar Layar Penuh' : 'Tampilan Layar Penuh'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* 2. Interactive Category Filter Chips */}
      <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto scrollbar-none text-[11px]">
        <button
          onClick={() => setActiveCategory('all')}
          className={`px-2.5 py-1 rounded-md font-semibold transition-all shrink-0 ${
            activeCategory === 'all'
              ? 'bg-slate-800 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-200/70 border border-slate-200'
          }`}
        >
          Semua Isu ({categoryCounts.all})
        </button>

        <button
          onClick={() => setActiveCategory('air')}
          className={`px-2.5 py-1 rounded-md font-semibold transition-all shrink-0 flex items-center gap-1 ${
            activeCategory === 'air'
              ? 'bg-sky-600 text-white shadow-xs'
              : 'bg-white text-sky-700 hover:bg-sky-50 border border-sky-200'
          }`}
        >
          <span>💧 Kualitas Air</span>
          <span className="text-[10px] opacity-80 font-mono">({categoryCounts.air})</span>
        </button>

        <button
          onClick={() => setActiveCategory('udara')}
          className={`px-2.5 py-1 rounded-md font-semibold transition-all shrink-0 flex items-center gap-1 ${
            activeCategory === 'udara'
              ? 'bg-orange-600 text-white shadow-xs'
              : 'bg-white text-orange-700 hover:bg-orange-50 border border-orange-200'
          }`}
        >
          <span>💨 Kualitas Udara</span>
          <span className="text-[10px] opacity-80 font-mono">({categoryCounts.udara})</span>
        </button>

        <button
          onClick={() => setActiveCategory('sampah')}
          className={`px-2.5 py-1 rounded-md font-semibold transition-all shrink-0 flex items-center gap-1 ${
            activeCategory === 'sampah'
              ? 'bg-green-700 text-white shadow-xs'
              : 'bg-white text-green-800 hover:bg-green-50 border border-green-200'
          }`}
        >
          <span>🚛 Persampahan</span>
          <span className="text-[10px] opacity-80 font-mono">({categoryCounts.sampah})</span>
        </button>

        <button
          onClick={() => setActiveCategory('lb3')}
          className={`px-2.5 py-1 rounded-md font-semibold transition-all shrink-0 flex items-center gap-1 ${
            activeCategory === 'lb3'
              ? 'bg-purple-700 text-white shadow-xs'
              : 'bg-white text-purple-800 hover:bg-purple-50 border border-purple-200'
          }`}
        >
          <span>☣️ Limbah B3</span>
          <span className="text-[10px] opacity-80 font-mono">({categoryCounts.lb3})</span>
        </button>

        <button
          onClick={() => setActiveCategory('karhutla')}
          className={`px-2.5 py-1 rounded-md font-semibold transition-all shrink-0 flex items-center gap-1 ${
            activeCategory === 'karhutla'
              ? 'bg-rose-600 text-white shadow-xs'
              : 'bg-white text-rose-700 hover:bg-rose-50 border border-rose-200'
          }`}
        >
          <span>🔥 Karhutla</span>
          <span className="text-[10px] opacity-80 font-mono">({categoryCounts.karhutla})</span>
        </button>

        <button
          onClick={() => setActiveCategory('konservasi')}
          className={`px-2.5 py-1 rounded-md font-semibold transition-all shrink-0 flex items-center gap-1 ${
            activeCategory === 'konservasi'
              ? 'bg-emerald-700 text-white shadow-xs'
              : 'bg-white text-emerald-800 hover:bg-emerald-50 border border-emerald-200'
          }`}
        >
          <span>🌲 Konservasi</span>
          <span className="text-[10px] opacity-80 font-mono">({categoryCounts.konservasi})</span>
        </button>
      </div>

      {/* 3. Main Map Canvas viewport with scroll & zoom */}
      <div
        ref={mapContainerRef}
        className={`relative overflow-auto bg-slate-900/10 flex items-center justify-center p-2 select-none ${
          isFullscreen ? 'h-[calc(100vh-180px)]' : 'h-[440px] md:h-[480px]'
        }`}
      >
        <div
          className="relative transition-transform duration-200 origin-center inline-block shadow-md bg-white rounded-lg overflow-hidden"
          style={{
            transform: `scale(${zoomLevel})`,
            maxWidth: '100%'
          }}
        >
          {/* Authentic High-Resolution Map Layout Image */}
          <img
            src={mapImageSrc}
            alt="Peta Layout Usulan Areal Konservasi Kabupaten Katingan - Telaah Kadis Kehutanan"
            className="block w-auto h-[410px] md:h-[450px] object-contain pointer-events-none"
            loading="eager"
          />

          {/* Environmental Issue Markers Overlay */}
          {filteredPoints.map((pt) => {
            const isSelected = activePin?.id === pt.id;
            const matchesKecamatan =
              selectedKecamatan === 'Semua Kecamatan' ||
              pt.kecamatan.toLowerCase().includes(selectedKecamatan.toLowerCase().replace('kecamatan', '').trim());

            return (
              <div
                key={pt.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setActivePin(isSelected ? null : pt);
                }}
                className={`absolute group cursor-pointer -translate-x-1/2 -translate-y-1/2 transition-transform duration-150 hover:scale-125 z-20 ${
                  isSelected ? 'scale-130 z-30' : ''
                }`}
                style={{
                  left: `${pt.xPct}%`,
                  top: `${pt.yPct}%`
                }}
                title={`${pt.nama} (${pt.kategoriLabel})`}
              >
                {/* Pulsing ring on selected or highlighted point */}
                {(isSelected || (matchesKecamatan && selectedKecamatan !== 'Semua Kecamatan')) && (
                  <span
                    className="absolute -inset-1.5 rounded-full animate-ping opacity-75"
                    style={{ backgroundColor: pt.warna }}
                  />
                )}

                {/* Pin Badge */}
                {pt.tipe === 'karhutla' ? (
                  <div
                    className="relative w-4 h-4 rounded-full bg-orange-500 border-2 border-white shadow-md transition-all"
                    style={{ boxShadow: '0 2px 6px rgba(194, 65, 12, 0.5)' }}
                  />
                ) : pt.tipe === 'air' || pt.tipe === 'sampah' ? (
                  <div
                    className="relative flex items-center justify-center w-7 h-7 rounded-full bg-white shadow-md transition-all"
                    style={{ border: `2px solid ${pt.warna}` }}
                  >
                    <MapCategoryIcon
                      category={pt.tipe}
                      size={18}
                    />
                  </div>
                ) : (
                  <div
                    className="relative flex items-center justify-center w-6 h-6 rounded-full border-2 border-white shadow-md text-white text-[11px] font-bold transition-all"
                    style={{ backgroundColor: pt.warna }}
                  >
                    <span>{pt.icon}</span>
                  </div>
                )}

                {/* Mini permanent label for major hubs (Kasongan, TN Sebangau, TN Bukit Baka) */}
                {['isu-kasongan-pusat', 'isu-nbbbr', 'isu-tn-sebangau', 'isu-samba-air'].includes(pt.id) && (
                  <div className="absolute top-full left-1/2 -translate-x-1/2 mt-0.5 whitespace-nowrap bg-black/75 backdrop-blur-xs text-white text-[9px] font-semibold px-1.5 py-0.2 rounded shadow-xs pointer-events-none">
                    {pt.nama.split('-')[0].replace('Pusat Ibukota ', '').trim()}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Legend Overlay Card (Collapsible) */}
        {showLegend && (
          <div className="absolute top-3 right-3 z-30 bg-white/95 backdrop-blur-md rounded-xl border border-slate-200 p-3 shadow-lg max-w-xs text-xs animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200">
              <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-emerald-700" />
                <span>Legenda Fungsi Kawasan & Isu</span>
              </span>
              <button
                onClick={() => setShowLegend(false)}
                className="text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-1.5 text-[11px]">
              <div className="font-semibold text-slate-800 text-[10px] uppercase tracking-wider mb-1">
                Kategori Isu DLH:
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-600"></span>
                  <span className="text-slate-700">Kualitas Air</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-600"></span>
                  <span className="text-slate-700">Kualitas Udara</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-green-700"></span>
                  <span className="text-slate-700">Persampahan</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-700"></span>
                  <span className="text-slate-700">Limbah B3</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-500"></span>
                  <span className="text-slate-700">Hotspot Karhutla</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-700"></span>
                  <span className="text-slate-700">Kawasan Konservasi</span>
                </div>
              </div>

              <div className="font-semibold text-slate-800 text-[10px] uppercase tracking-wider mt-2.5 mb-1 pt-2 border-t border-slate-100">
                Fungsi Kawasan Hutan (Peta Dinas):
              </div>
              <div className="space-y-1 text-slate-600">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-2.5 bg-purple-600 rounded-xs"></span>
                  <span>KSA / KPA (Suaka Alam & Taman Nasional)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-2.5 bg-emerald-600 rounded-xs"></span>
                  <span>Hutan Lindung (HL)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-2.5 bg-lime-400 rounded-xs"></span>
                  <span>Hutan Produksi Terbatas (HPT)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-2.5 bg-yellow-200 rounded-xs border border-yellow-300"></span>
                  <span>Hutan Produksi Tetap (HP)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-2.5 bg-pink-200 rounded-xs"></span>
                  <span>HPK (Dapat di-Konversi)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-2.5 bg-white border border-slate-300 rounded-xs"></span>
                  <span>Areal Penggunaan Lain (APL)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-2.5 bg-emerald-100 border border-emerald-400 rounded-xs"></span>
                  <span>Moratorium Gambut & Hutan Primer</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4. Active Hotspot Detail Card / Popup */}
      {activePin ? (
        <div className="p-3 bg-white border-t border-slate-200 animate-in fade-in flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            {activePin.tipe === 'air' || activePin.tipe === 'sampah' || activePin.tipe === 'karhutla' ? (
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center bg-white shrink-0 shadow-xs"
                style={{ border: `2px solid ${activePin.warna}` }}
              >
                <MapCategoryIcon
                  category={activePin.tipe === 'karhutla' ? 'hotspot' : activePin.tipe}
                  size={22}
                />
              </div>
            ) : (
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0 shadow-xs"
                style={{ backgroundColor: activePin.warna }}
              >
                <span className="text-sm">{activePin.icon}</span>
              </div>
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h5 className="font-bold text-slate-900 text-sm">
                  {activePin.nama}
                </h5>
                <span
                  className="px-2 py-0.5 rounded text-[10px] font-bold text-white shadow-2xs"
                  style={{ backgroundColor: activePin.warna }}
                >
                  {activePin.kategoriLabel}
                </span>
                <span className="text-slate-500 font-mono text-[11px]">
                  {activePin.kecamatan}
                </span>
              </div>
              <p className="text-slate-600 text-xs mt-0.5">
                {activePin.deskripsi}
              </p>
              <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-500">
                <span>
                  Indikator: <strong className="text-slate-800">{activePin.nilaiUtama}</strong>
                </span>
                <span>•</span>
                <span>
                  Status: <strong className="text-slate-800">{activePin.status}</strong>
                </span>
                {activePin.kawasanStatus && (
                  <>
                    <span>•</span>
                    <span className="text-emerald-700 font-medium">
                      Zonasi: {activePin.kawasanStatus}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            {onNavigateToTab && (
              <button
                onClick={() => {
                  if (activePin.tipe === 'air') onNavigateToTab('ika');
                  else if (activePin.tipe === 'udara') onNavigateToTab('iku');
                  else if (activePin.tipe === 'sampah') onNavigateToTab('ikps');
                  else if (activePin.tipe === 'lb3') onNavigateToTab('lb3');
                  else if (activePin.tipe === 'karhutla') onNavigateToTab('peta');
                  else onNavigateToTab('iktl');
                }}
                className="px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-colors"
              >
                Buka Data Tab Terkait
              </button>
            )}
            <button
              onClick={() => setActivePin(null)}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-md"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="px-3 py-2 bg-slate-50/70 border-t border-slate-200 text-[11px] text-slate-500 flex items-center justify-between">
          <span>
            * Klik salah satu titik pin pada peta untuk melihat data detail pemantauan, indikator capaian, dan zonasi kawasan.
          </span>
          <span className="font-mono text-slate-400">
            {filteredPoints.length} Titik Terpasang
          </span>
        </div>
      )}

    </div>
  );
};
