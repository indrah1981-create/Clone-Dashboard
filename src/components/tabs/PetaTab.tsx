import React, { useMemo, useState } from 'react';
import { TitikPantauAir, TitikHotspotKarhutla, TitikPelayananSampah } from '../../types/dlh';
import { Plus, Trash2, Pencil, Flame, Trash, Droplet, Download, X, Compass, Map as MapIcon, Lock, Navigation, MapPin, RefreshCw, ExternalLink, Globe } from 'lucide-react';
import { KatinganConservationMap } from '../common/KatinganConservationMap';
import { GoogleKatinganMap } from '../common/GoogleKatinganMap';
import { SipongiKalimantanMap } from '../common/SipongiKalimantanMap';
import { VisitorModeBanner } from '../common/VisitorModeBanner';
import { ExcelTemplateActions } from '../common/ExcelTemplateActions';
import { ExcelTemplateConfig } from '../../utils/excelTemplateHelpers';
import {
  SIPONGI_PETA_URL,
  KALIMANTAN_PROVINCES,
  fetchSipongiKalimantanHotspots,
  mergeSipongiHotspots,
  getHotspotProvinceLabel,
  countByProvince
} from '../../services/sipongiService';

interface PetaTabProps {
  titikAir: TitikPantauAir[];
  hotspot: TitikHotspotKarhutla[];
  pelayananSampah: TitikPelayananSampah[];
  year: number;
  isAdmin?: boolean;
  onOpenLogin?: () => void;
  onUpdateTitikAir: (items: TitikPantauAir[]) => void;
  onUpdateHotspot: (items: TitikHotspotKarhutla[]) => void;
  onUpdatePelayananSampah: (items: TitikPelayananSampah[]) => void;
}

export const PetaTab: React.FC<PetaTabProps> = ({
  titikAir,
  hotspot,
  pelayananSampah,
  year,
  isAdmin = false,
  onOpenLogin,
  onUpdateTitikAir,
  onUpdateHotspot,
  onUpdatePelayananSampah
}) => {
  // Layer filter toggles
  const [showAir, setShowAir] = useState(true);
  const [showHotspot, setShowHotspot] = useState(true);
  const [showSampah, setShowSampah] = useState(true);
  const [activeTableTab, setActiveTableTab] = useState<'air' | 'hotspot' | 'sampah'>('air');
  const [mapViewMode, setMapViewMode] = useState<'sipongi' | 'google-maps' | 'konservasi'>('sipongi');
  const [focusedPointId, setFocusedPointId] = useState<string | null>(null);
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [mapViewRequest, setMapViewRequest] = useState<{
    center: { lat: number; lng: number };
    zoom: number;
    nonce: number;
  } | null>(null);

  // Filter & sinkronisasi SiPongi khusus Pulau Kalimantan
  const [selectedKalimantanProv, setSelectedKalimantanProv] = useState<string>('ALL');
  const [sipongiLateHours, setSipongiLateHours] = useState<'24' | '48'>('24');
  const [isSyncingSipongi, setIsSyncingSipongi] = useState(false);
  const [sipongiSyncMeta, setSipongiSyncMeta] = useState<{
    source: 'live-sipongi' | 'snapshot-fallback';
    fetchedAt: string;
    totalKalimantan: number;
  } | null>(null);

  const hotspotCountsByProv = useMemo(() => countByProvince(hotspot), [hotspot]);

  const filteredHotspots = useMemo(() => {
    if (selectedKalimantanProv === 'ALL') return hotspot;
    return hotspot.filter((item) => getHotspotProvinceLabel(item) === selectedKalimantanProv);
  }, [hotspot, selectedKalimantanProv]);

  const handleFocusKalimantanMap = () => {
    if (mapViewMode === 'konservasi') {
      setMapViewMode('sipongi');
    }
    if (!showHotspot) setShowHotspot(true);
    setMapViewRequest({
      center: { lat: -1.15, lng: 114.0 },
      zoom: 6,
      nonce: Date.now()
    });
  };

  const handleSyncSipongiKalimantan = async (lateOverride?: '24' | '48') => {
    const targetLate = lateOverride || sipongiLateHours;
    if (lateOverride) setSipongiLateHours(lateOverride);
    setIsSyncingSipongi(true);
    try {
      const result = await fetchSipongiKalimantanHotspots({
        lateHours: targetLate,
        refresh: true
      });
      const merged = mergeSipongiHotspots(hotspot, result.items);
      onUpdateHotspot(merged);
      setSipongiSyncMeta({
        source: result.source,
        fetchedAt: result.fetchedAt,
        totalKalimantan: result.items.length
      });
      if (!showHotspot) setShowHotspot(true);
    } finally {
      setIsSyncingSipongi(false);
    }
  };

  // Modal states for adding / editing marker
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addType, setAddType] = useState<'air' | 'hotspot' | 'sampah'>('air');
  const [namaLokasi, setNamaLokasi] = useState('');
  const [lat, setLat] = useState<number | ''>(-1.9023);
  const [lng, setLng] = useState<number | ''>(113.3820);

  // Air fields
  const [parameterUji, setParameterUji] = useState('pH, DO, BOD, COD, TSS');
  const [hasilIka, setHasilIka] = useState<number | ''>(60.0);
  const [statusMutu, setStatusMutu] = useState<TitikPantauAir['statusMutu']>('Cemar Ringan');
  const [periodePantau, setPeriodePantau] = useState(`Tahun ${year}`);

  // Hotspot fields
  const [kecamatanHotspot, setKecamatanHotspot] = useState('Katingan Hilir');
  const [tingkatKepercayaan, setTingkatKepercayaan] = useState<TitikHotspotKarhutla['tingkatKepercayaan']>('Sedang');
  const [tanggalHotspot, setTanggalHotspot] = useState(() => new Date().toISOString().split('T')[0]);
  const [satelitHotspot, setSatelitHotspot] = useState('SNPP / VIIRS');
  const [statusVerifikasi, setStatusVerifikasi] = useState<TitikHotspotKarhutla['statusVerifikasi']>('Terpantau');

  // Sampah fields
  const [jenisSampah, setJenisSampah] = useState<TitikPelayananSampah['jenis']>('Kontainer Sampah');
  const [kapasitasM3, setKapasitasM3] = useState<number | ''>(8.0);
  const [frekuensiAngkut, setFrekuensiAngkut] = useState('1 kali sehari');
  const [petugasArmada, setPetugasArmada] = useState('Armada DLH Kasongan');

  // Excel template configuration for Titik Air
  const excelAirConfig: ExcelTemplateConfig<TitikPantauAir> = {
    sheetName: `Titik_Air_${year}`,
    filenamePrefix: `Template_Excel_Titik_Air_${year}`,
    columns: [
      { key: 'namaLokasi', label: 'Nama Lokasi Titik Pantau Air', width: 35, required: true, example: 'Sungai Katingan - Kasongan Hilir' },
      { key: 'lat', label: 'Latitude (Lintang, cth: -1.902340)', width: 25, required: true, example: -1.902340 },
      { key: 'lng', label: 'Longitude (Bujur, cth: 113.382010)', width: 25, required: true, example: 113.382010 },
      { key: 'parameterUji', label: 'Parameter Uji Laboratorium', width: 35, example: 'BOD, COD, TSS, DO, pH, Fecal Coliform' },
      { key: 'hasilIka', label: 'Hasil Nilai IKA', width: 18, example: 54.20 },
      { key: 'statusMutu', label: 'Status Mutu Air (Cemar Ringan/Sedang/Baik)', width: 25, example: 'Cemar Ringan' },
    ],
    sampleRows: titikAir.map((a) => ({
      namaLokasi: a.namaLokasi,
      lat: a.koordinat.lat,
      lng: a.koordinat.lng,
      parameterUji: a.parameterUji,
      hasilIka: a.hasilIka,
      statusMutu: a.statusMutu
    })),
    transformRow: (raw: Record<string, any>, index: number) => {
      const namaLokasi = String(raw.namaLokasi || raw['nama lokasi'] || raw['titik pantau'] || '').trim();
      if (!namaLokasi) return null;
      const lat = Number(raw.lat || raw['latitude'] || raw['lintang']) || -1.9023;
      const lng = Number(raw.lng || raw['longitude'] || raw['bujur']) || 113.3820;
      const parameterUji = String(raw.parameterUji || raw['parameter uji'] || 'BOD, COD, TSS, DO, pH').trim();
      const hasilIka = Number(raw.hasilIka || raw['hasil ika'] || raw['ika']) || 50;
      const rawStatus = String(raw.statusMutu || raw['status mutu'] || '').trim().toLowerCase();
      let statusMutu: TitikPantauAir['statusMutu'] = 'Cemar Ringan';
      if (rawStatus.includes('memenuhi') || rawStatus.includes('baik')) statusMutu = 'Memenuhi Baku Mutu';
      else if (rawStatus.includes('sedang')) statusMutu = 'Cemar Sedang';
      else if (rawStatus.includes('berat')) statusMutu = 'Cemar Berat';

      return {
        id: `pt-air-${Date.now()}-${index}`,
        namaLokasi,
        koordinat: { lat, lng },
        parameterUji,
        hasilIka,
        statusMutu,
        periodePantau: String(raw.periodePantau || raw['periode'] || 'Triwulan II').trim()
      };
    }
  };

  // Excel template configuration for Hotspot Karhutla
  const excelHotspotConfig: ExcelTemplateConfig<TitikHotspotKarhutla> = {
    sheetName: `Hotspot_${year}`,
    filenamePrefix: `Template_Excel_Hotspot_Karhutla_${year}`,
    columns: [
      { key: 'namaLokasi', label: 'Nama Lokasi Hotspot', width: 32, required: true, example: 'Desa Jahanjang' },
      { key: 'kecamatan', label: 'Kecamatan', width: 22, required: true, example: 'Kamipang' },
      { key: 'lat', label: 'Latitude (Lintang, cth: -2.315020)', width: 25, required: true, example: -2.315020 },
      { key: 'lng', label: 'Longitude (Bujur, cth: 113.254100)', width: 25, required: true, example: 113.254100 },
      { key: 'tingkatKepercayaan', label: 'Tingkat Kepercayaan (Tinggi/Sedang/Rendah)', width: 25, example: 'Tinggi' },
      { key: 'tanggal', label: 'Tanggal Kejadian (YYYY-MM-DD)', width: 22, example: `${year}-08-15` },
      { key: 'satelit', label: 'Satelit Pendeteksi', width: 20, example: 'SNPP / VIIRS' },
      { key: 'statusVerifikasi', label: 'Status Verifikasi (Terverifikasi/Padam/Terpantau)', width: 25, example: 'Terverifikasi Padam' },
    ],
    sampleRows: hotspot.map((h) => ({
      namaLokasi: h.namaLokasi,
      kecamatan: h.kecamatan,
      lat: h.koordinat.lat,
      lng: h.koordinat.lng,
      tingkatKepercayaan: h.tingkatKepercayaan,
      tanggal: h.tanggal,
      satelit: h.satelit,
      statusVerifikasi: h.statusVerifikasi
    })),
    transformRow: (raw: Record<string, any>, index: number) => {
      const namaLokasi = String(raw.namaLokasi || raw['nama lokasi'] || raw['lokasi'] || '').trim();
      if (!namaLokasi) return null;
      const kecamatan = String(raw.kecamatan || raw['nama kecamatan'] || 'Katingan Hilir').trim();
      const lat = Number(raw.lat || raw['latitude'] || raw['lintang']) || -2.0;
      const lng = Number(raw.lng || raw['longitude'] || raw['bujur']) || 113.3;
      const rawConf = String(raw.tingkatKepercayaan || raw['tingkat kepercayaan'] || '').trim().toLowerCase();
      let tingkatKepercayaan: TitikHotspotKarhutla['tingkatKepercayaan'] = 'Sedang';
      if (rawConf.includes('tinggi') || rawConf.includes('high')) tingkatKepercayaan = 'Tinggi';
      else if (rawConf.includes('rendah') || rawConf.includes('low')) tingkatKepercayaan = 'Rendah';

      const tanggal = String(raw.tanggal || raw['tanggal deteksi'] || `${year}-08-01`).trim();
      const satelit = String(raw.satelit || 'SNPP / VIIRS').trim();
      const rawVerif = String(raw.statusVerifikasi || raw['status verifikasi'] || '').trim().toLowerCase();
      let statusVerifikasi: TitikHotspotKarhutla['statusVerifikasi'] = 'Terpantau';
      if (rawVerif.includes('padam')) statusVerifikasi = 'Dipadamkan';
      else if (rawVerif.includes('ground') || rawVerif.includes('verif')) statusVerifikasi = 'Diverifikasi Groundcheck';

      return {
        id: `hs-${Date.now()}-${index}`,
        namaLokasi,
        kecamatan,
        koordinat: { lat, lng },
        tingkatKepercayaan,
        tanggal,
        satelit,
        statusVerifikasi
      };
    }
  };

  // Excel template configuration for Pelayanan Sampah
  const excelSampahConfig: ExcelTemplateConfig<TitikPelayananSampah> = {
    sheetName: `Pelayanan_Sampah_${year}`,
    filenamePrefix: `Template_Excel_Pelayanan_Sampah_${year}`,
    columns: [
      { key: 'namaLokasi', label: 'Nama Lokasi Pelayanan / TPS', width: 35, required: true, example: 'TPS Pasar Kereng Pangi' },
      { key: 'jenis', label: 'Jenis Fasilitas (TPS 3R/Kontainer Sampah/Depo)', width: 25, required: true, example: 'Kontainer Sampah' },
      { key: 'lat', label: 'Latitude (Lintang, cth: -1.912500)', width: 25, required: true, example: -1.912500 },
      { key: 'lng', label: 'Longitude (Bujur, cth: 113.398000)', width: 25, required: true, example: 113.398000 },
      { key: 'kapasitasM3', label: 'Kapasitas Tampung (M³)', width: 22, example: 8.0 },
      { key: 'frekuensiAngkut', label: 'Frekuensi Pengangkutan', width: 25, example: '1 kali sehari' },
      { key: 'petugasArmada', label: 'Petugas / Armada DLH', width: 28, example: 'Truk Amrol DLH Unit 02' },
    ],
    sampleRows: pelayananSampah.map((s) => ({
      namaLokasi: s.namaLokasi,
      jenis: s.jenis,
      lat: s.koordinat.lat,
      lng: s.koordinat.lng,
      kapasitasM3: s.kapasitasM3,
      frekuensiAngkut: s.frekuensiAngkut,
      petugasArmada: s.petugasArmada
    })),
    transformRow: (raw: Record<string, any>, index: number) => {
      const namaLokasi = String(raw.namaLokasi || raw['nama lokasi'] || raw['lokasi'] || '').trim();
      if (!namaLokasi) return null;
      const rawJenis = String(raw.jenis || raw['jenis fasilitas'] || '').trim().toLowerCase();
      let jenis: TitikPelayananSampah['jenis'] = 'Kontainer Sampah';
      if (rawJenis.includes('3r') || rawJenis.includes('tps 3r')) jenis = 'TPS 3R';
      else if (rawJenis.includes('bank')) jenis = 'Bank Sampah';
      else if (rawJenis.includes('rute') || rawJenis.includes('truk') || rawJenis.includes('armada')) jenis = 'Rute Truk Armada';

      const lat = Number(raw.lat || raw['latitude'] || raw['lintang']) || -1.9;
      const lng = Number(raw.lng || raw['longitude'] || raw['bujur']) || 113.3;
      const kapasitasM3 = Number(raw.kapasitasM3 || raw['kapasitas'] || raw['kapasitas m3']) || 8.0;
      const frekuensiAngkut = String(raw.frekuensiAngkut || raw['frekuensi pengangkutan'] || '1 kali sehari').trim();
      const petugasArmada = String(raw.petugasArmada || raw['petugas armada'] || 'Armada DLH').trim();

      return {
        id: `smp-${Date.now()}-${index}`,
        namaLokasi,
        jenis,
        koordinat: { lat, lng },
        kapasitasM3,
        frekuensiAngkut,
        petugasArmada
      };
    }
  };

  const resetFormFields = (targetType: 'air' | 'hotspot' | 'sampah', coords?: { lat: number; lng: number } | null) => {
    setEditingId(null);
    setAddType(targetType);
    setNamaLokasi('');
    setLat(coords ? coords.lat : -1.9023);
    setLng(coords ? coords.lng : 113.3820);
    setParameterUji('pH, DO, BOD, COD, TSS');
    setHasilIka(60.0);
    setStatusMutu('Cemar Ringan');
    setPeriodePantau(`Tahun ${year}`);
    setKecamatanHotspot('Katingan Hilir');
    setTingkatKepercayaan('Sedang');
    setTanggalHotspot(new Date().toISOString().split('T')[0]);
    setSatelitHotspot('SNPP / VIIRS');
    setStatusVerifikasi('Terpantau');
    setJenisSampah('Kontainer Sampah');
    setKapasitasM3(8.0);
    setFrekuensiAngkut('1 kali sehari');
    setPetugasArmada('Armada DLH Kasongan');
  };

  const handleOpenAddModal = () => {
    resetFormFields(activeTableTab, pickedCoords);
    setShowAddModal(true);
  };

  const handleOpenEditAir = (item: TitikPantauAir) => {
    setEditingId(item.id);
    setAddType('air');
    setNamaLokasi(item.namaLokasi);
    setLat(item.koordinat.lat);
    setLng(item.koordinat.lng);
    setParameterUji(item.parameterUji || '');
    setHasilIka(item.hasilIka);
    setStatusMutu(item.statusMutu);
    setPeriodePantau(item.periodePantau || `Tahun ${year}`);
    setShowAddModal(true);
  };

  const handleOpenEditHotspot = (item: TitikHotspotKarhutla) => {
    setEditingId(item.id);
    setAddType('hotspot');
    setNamaLokasi(item.namaLokasi);
    setLat(item.koordinat.lat);
    setLng(item.koordinat.lng);
    setKecamatanHotspot(item.kecamatan);
    setTingkatKepercayaan(item.tingkatKepercayaan);
    setTanggalHotspot(item.tanggal);
    setSatelitHotspot(item.satelit);
    setStatusVerifikasi(item.statusVerifikasi);
    setShowAddModal(true);
  };

  const handleOpenEditSampah = (item: TitikPelayananSampah) => {
    setEditingId(item.id);
    setAddType('sampah');
    setNamaLokasi(item.namaLokasi);
    setLat(item.koordinat.lat);
    setLng(item.koordinat.lng);
    setJenisSampah(item.jenis);
    setKapasitasM3(item.kapasitasM3);
    setFrekuensiAngkut(item.frekuensiAngkut);
    setPetugasArmada(item.petugasArmada);
    setShowAddModal(true);
  };

  const handlePickCoordsFromMap = (coords: { lat: number; lng: number }) => {
    setPickedCoords(coords);
    setLat(coords.lat);
    setLng(coords.lng);
  };

  const handleRequestAddAtCoords = (coords: { lat: number; lng: number }) => {
    resetFormFields(activeTableTab, coords);
    setShowAddModal(true);
  };

  const handleFocusOnGoogleMap = (id: string, category: 'air' | 'hotspot' | 'sampah') => {
    if (mapViewMode === 'konservasi') {
      setMapViewMode('sipongi');
    }
    if (category === 'air' && !showAir) setShowAir(true);
    if (category === 'hotspot' && !showHotspot) setShowHotspot(true);
    if (category === 'sampah' && !showSampah) setShowSampah(true);
    setFocusedPointId(null);
    setTimeout(() => setFocusedPointId(id), 40);
  };

  const handleSaveMarker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaLokasi.trim() || lat === '' || lng === '') return;

    const numLat = Number(lat);
    const numLng = Number(lng);

    if (addType === 'air') {
      const payload: TitikPantauAir = {
        id: editingId || `pta-${Date.now()}`,
        namaLokasi: namaLokasi.trim(),
        koordinat: { lat: numLat, lng: numLng },
        hasilIka: hasilIka === '' ? 0 : Number(hasilIka),
        statusMutu,
        parameterUji: parameterUji.trim() || 'pH, DO, BOD, COD, TSS',
        periodePantau: periodePantau.trim() || `Tahun ${year}`
      };
      if (editingId) {
        onUpdateTitikAir(titikAir.map((item) => (item.id === editingId ? payload : item)));
      } else {
        onUpdateTitikAir([...titikAir, payload]);
      }
    } else if (addType === 'hotspot') {
      const payload: TitikHotspotKarhutla = {
        id: editingId || `hot-${Date.now()}`,
        namaLokasi: namaLokasi.trim(),
        kecamatan: kecamatanHotspot.trim() || 'Katingan Hilir',
        koordinat: { lat: numLat, lng: numLng },
        tingkatKepercayaan,
        tanggal: tanggalHotspot || new Date().toISOString().split('T')[0],
        satelit: satelitHotspot.trim() || 'SNPP / VIIRS',
        statusVerifikasi
      };
      if (editingId) {
        onUpdateHotspot(hotspot.map((item) => (item.id === editingId ? payload : item)));
      } else {
        onUpdateHotspot([...hotspot, payload]);
      }
    } else {
      const payload: TitikPelayananSampah = {
        id: editingId || `smp-${Date.now()}`,
        namaLokasi: namaLokasi.trim(),
        jenis: jenisSampah,
        koordinat: { lat: numLat, lng: numLng },
        kapasitasM3: kapasitasM3 === '' ? 0 : Number(kapasitasM3),
        frekuensiAngkut: frekuensiAngkut.trim() || '1 kali sehari',
        petugasArmada: petugasArmada.trim() || 'Armada DLH Kasongan'
      };
      if (editingId) {
        onUpdatePelayananSampah(pelayananSampah.map((item) => (item.id === editingId ? payload : item)));
      } else {
        onUpdatePelayananSampah([...pelayananSampah, payload]);
      }
    }

    setShowAddModal(false);
    setEditingId(null);
  };

  const handleExportGeoJson = () => {
    const geojson = {
      type: 'FeatureCollection',
      features: [
        ...titikAir.map((a) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [a.koordinat.lng, a.koordinat.lat] },
          properties: { tipe: 'Titik Pantau Air', nama: a.namaLokasi, ika: a.hasilIka, status: a.statusMutu }
        })),
        ...hotspot.map((h) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [h.koordinat.lng, h.koordinat.lat] },
          properties: { tipe: 'Hotspot Karhutla', nama: h.namaLokasi, kecamatan: h.kecamatan, confidence: h.tingkatKepercayaan }
        })),
        ...pelayananSampah.map((s) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [s.koordinat.lng, s.koordinat.lat] },
          properties: { tipe: 'Pelayanan Sampah', nama: s.namaLokasi, kapasitasM3: s.kapasitasM3 }
        }))
      ]
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(geojson, null, 2));
    const dl = document.createElement('a');
    dl.setAttribute('href', dataStr);
    dl.setAttribute('download', `Peta_Spasial_DLH_Katingan_${year}.geojson`);
    document.body.appendChild(dl);
    dl.click();
    document.body.removeChild(dl);
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            6. Peta & Koordinat Spasial Lingkungan Hidup Kabupaten Katingan Tahun {year}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Integrasi GIS pemantauan kualitas air perairan, sebaran titik panas karhutla, dan pelayanan rute/titik persampahan.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportGeoJson}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ekspor GeoJSON</span>
          </button>
          <button
            onClick={isAdmin ? handleOpenAddModal : onOpenLogin}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 shadow-xs ${
              isAdmin
                ? 'text-white bg-emerald-600 hover:bg-emerald-700'
                : 'text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300'
            }`}
          >
            {isAdmin ? (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Titik Koordinat</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-amber-700" />
                <span>Login Admin untuk Tambah Titik</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Visitor / Admin Status Banner */}
      <VisitorModeBanner isAdmin={isAdmin} onOpenLogin={onOpenLogin} formName="Peta Spasial & Titik Koordinat" />

      {/* View Mode Switcher: SiPongi Template, Google Maps Template & Official Conservation Map */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-1.5 bg-slate-100 rounded-xl border border-slate-200">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setMapViewMode('sipongi')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              mapViewMode === 'sipongi'
                ? 'bg-slate-900 text-white shadow-xs border border-slate-800'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Globe className={`w-4 h-4 ${mapViewMode === 'sipongi' ? 'text-orange-400' : 'text-orange-600'}`} />
            <span>Templat Peta SiPongi+ (Batas Wilayah)</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full border ${
                mapViewMode === 'sipongi'
                  ? 'bg-orange-500/20 text-orange-200 border-orange-400/40'
                  : 'bg-orange-50 text-orange-700 border-orange-200'
              }`}
            >
              Poligon SiPongi
            </span>
          </button>

          <button
            onClick={() => setMapViewMode('google-maps')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              mapViewMode === 'google-maps'
                ? 'bg-white text-sky-800 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MapIcon className="w-4 h-4 text-sky-600" />
            <span>Templat Google Maps Interaktif</span>
            <span className="text-[10px] px-1.5 py-0.2 bg-sky-50 text-sky-700 rounded-full border border-sky-200">
              Google Maps
            </span>
          </button>

          <button
            onClick={() => setMapViewMode('konservasi')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              mapViewMode === 'konservasi'
                ? 'bg-white text-emerald-800 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Compass className="w-4 h-4 text-emerald-600" />
            <span>Peta Areal Konservasi Resmi (Skala 1 : 800.000)</span>
            <span className="text-[10px] px-1.5 py-0.2 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200">
              Telaah Kadis
            </span>
          </button>
        </div>

        <div className="text-xs text-slate-500 pr-2 hidden sm:block">
          {mapViewMode === 'sipongi' ? (
            <span>* Templat peta SiPongi+ (Satelit Imagery, Relief &amp; Poligon Batas Provinsi/Kabupaten Kalimantan)</span>
          ) : mapViewMode === 'google-maps' ? (
            <span>* Templat Google Maps interaktif (Satelit, Hybrid, Medan &amp; Street View)</span>
          ) : (
            <span>* Sebaran isu lingkungan dipetakan pada zonasi kawasan resmi Katingan</span>
          )}
        </div>
      </div>

      {/* 1. SiPongi+ Map Template Mode (Default) */}
      {mapViewMode === 'sipongi' && (
        <SipongiKalimantanMap
          titikAir={titikAir}
          hotspot={activeTableTab === 'hotspot' ? filteredHotspots : hotspot}
          pelayananSampah={pelayananSampah}
          showAir={showAir}
          showHotspot={showHotspot}
          showSampah={showSampah}
          onToggleAir={setShowAir}
          onToggleHotspot={setShowHotspot}
          onToggleSampah={setShowSampah}
          focusedPointId={focusedPointId}
          pickedCoords={pickedCoords}
          onPickCoords={handlePickCoordsFromMap}
          isAdmin={isAdmin}
          onRequestAddAtCoords={handleRequestAddAtCoords}
          mapViewRequest={mapViewRequest}
        />
      )}

      {/* 2. Google Maps Template Mode */}
      {mapViewMode === 'google-maps' && (
        <GoogleKatinganMap
          titikAir={titikAir}
          hotspot={activeTableTab === 'hotspot' ? filteredHotspots : hotspot}
          pelayananSampah={pelayananSampah}
          showAir={showAir}
          showHotspot={showHotspot}
          showSampah={showSampah}
          onToggleAir={setShowAir}
          onToggleHotspot={setShowHotspot}
          onToggleSampah={setShowSampah}
          focusedPointId={focusedPointId}
          pickedCoords={pickedCoords}
          onPickCoords={handlePickCoordsFromMap}
          isAdmin={isAdmin}
          onRequestAddAtCoords={handleRequestAddAtCoords}
          mapViewRequest={mapViewRequest}
        />
      )}

      {/* 3. Official Conservation Map Layout Mode */}
      {mapViewMode === 'konservasi' && (
        <KatinganConservationMap
          titikAir={titikAir}
          hotspot={hotspot}
          pelayananSampah={pelayananSampah}
        />
      )}

      {/* Sub-Tables of Coordinates for Section 6.1, 6.2, 6.3 */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50/70 p-2.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setActiveTableTab('air')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 ${
                activeTableTab === 'air'
                  ? 'bg-white text-sky-800 shadow-xs border border-slate-200 font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Droplet className="w-3.5 h-3.5 text-sky-600" />
              <span>1. Titik Pantau Air ({titikAir.length})</span>
            </button>
            <button
              onClick={() => setActiveTableTab('hotspot')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 ${
                activeTableTab === 'hotspot'
                  ? 'bg-white text-rose-800 shadow-xs border border-slate-200 font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-rose-600" />
              <span>2. Hotspot Karhutla ({hotspot.length})</span>
            </button>
            <button
              onClick={() => setActiveTableTab('sampah')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 ${
                activeTableTab === 'sampah'
                  ? 'bg-white text-emerald-800 shadow-xs border border-slate-200 font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Trash className="w-3.5 h-3.5 text-emerald-600" />
              <span>3. Pelayanan Sampah ({pelayananSampah.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {activeTableTab === 'air' && (
              <ExcelTemplateActions<TitikPantauAir>
                config={excelAirConfig}
                currentData={titikAir}
                onDataUploaded={(data: TitikPantauAir[], mode: 'replace' | 'append') =>
                  mode === 'replace' ? onUpdateTitikAir(data) : onUpdateTitikAir([...titikAir, ...data])
                }
                isAdmin={isAdmin}
                onOpenLogin={onOpenLogin}
                formName="Titik Pantau Kualitas Air"
              />
            )}
            {activeTableTab === 'hotspot' && (
              <ExcelTemplateActions<TitikHotspotKarhutla>
                config={excelHotspotConfig}
                currentData={hotspot}
                onDataUploaded={(data: TitikHotspotKarhutla[], mode: 'replace' | 'append') =>
                  mode === 'replace' ? onUpdateHotspot(data) : onUpdateHotspot([...hotspot, ...data])
                }
                isAdmin={isAdmin}
                onOpenLogin={onOpenLogin}
                formName="Titik Hotspot Karhutla"
              />
            )}
            {activeTableTab === 'sampah' && (
              <ExcelTemplateActions<TitikPelayananSampah>
                config={excelSampahConfig}
                currentData={pelayananSampah}
                onDataUploaded={(data: TitikPelayananSampah[], mode: 'replace' | 'append') =>
                  mode === 'replace' ? onUpdatePelayananSampah(data) : onUpdatePelayananSampah([...pelayananSampah, ...data])
                }
                isAdmin={isAdmin}
                onOpenLogin={onOpenLogin}
                formName="Titik Pelayanan Sampah"
              />
            )}
          </div>
        </div>

        {/* Table 1: Titik Pantau Air */}
        {activeTableTab === 'air' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                  <th className="py-2.5 px-4 w-12 text-center">No</th>
                  <th className="py-2.5 px-4">Nama Lokasi Titik Pantau</th>
                  <th className="py-2.5 px-4">Koordinat (Latitude, Longitude)</th>
                  <th className="py-2.5 px-4">Parameter Uji</th>
                  <th className="py-2.5 px-4 text-center">Hasil IKA</th>
                  <th className="py-2.5 px-4 text-center">Status Mutu</th>
                  <th className="py-2.5 px-4 w-24 text-center no-print">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {titikAir.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-4 text-center font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-4 font-bold text-slate-900">{item.namaLokasi}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-600">
                      {item.koordinat.lat}, {item.koordinat.lng}
                    </td>
                    <td className="py-2.5 px-4 text-slate-500">{item.parameterUji}</td>
                    <td className="py-2.5 px-4 text-center font-mono font-bold text-sky-800">{item.hasilIka}</td>
                    <td className="py-2.5 px-4 text-center">
                      <span className="bg-sky-50 text-sky-700 px-2 py-0.5 rounded font-medium text-xs">
                        {item.statusMutu}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-center no-print">
                      <div className="inline-flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleFocusOnGoogleMap(item.id, 'air')}
                          className="text-sky-600 hover:text-sky-800 hover:bg-sky-50 p-1 rounded"
                          title="Fokus di Google Maps"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                        </button>
                        {isAdmin ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenEditAir(item)}
                              className="text-amber-600 hover:text-amber-800 hover:bg-amber-50 p-1 rounded"
                              title="Edit Data Titik Pantau Air"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`Hapus titik ${item.namaLokasi}?`)) {
                                  onUpdateTitikAir(titikAir.filter((a) => a.id !== item.id));
                                }
                              }}
                              className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-1 rounded"
                              title="Hapus Titik Pantau"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={onOpenLogin}
                            className="text-slate-400 hover:text-amber-700 p-1 rounded"
                            title="Hanya Lihat (Login Admin untuk mengedit atau menghapus)"
                          >
                            <Lock className="w-3.5 h-3.5 text-slate-400" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Table 2: Hotspot */}
        {activeTableTab === 'hotspot' && (
          <div>
            {/* Panel Filter & Sinkronisasi SiPongi+ Khusus Pulau Kalimantan */}
            <div className="p-3.5 bg-rose-50/60 border-b border-rose-100 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-bold">
                      <Flame className="w-3.5 h-3.5 text-rose-600" />
                      <span>Titik Api SiPongi+ · Khusus Pulau Kalimantan</span>
                    </span>
                    <a
                      href={SIPONGI_PETA_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
                    >
                      <Globe className="w-3 h-3" />
                      <span>sipongi.gakkum.kehutanan.go.id/peta</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Menampilkan <strong className="text-slate-900">{filteredHotspots.length}</strong> dari{' '}
                    <strong className="text-slate-900">{hotspot.length}</strong> koordinat titik panas wilayah Pulau Kalimantan
                    {sipongiSyncMeta
                      ? ` · Sinkronisasi ${
                          sipongiSyncMeta.source === 'live-sipongi' ? 'Live SiPongi+' : 'Snapshot Kalimantan'
                        } (${new Date(sipongiSyncMeta.fetchedAt).toLocaleTimeString('id-ID')})`
                      : ''}
                    .
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center bg-white rounded-lg border border-slate-200 p-0.5 text-[11px] font-semibold">
                    {(['24', '48'] as const).map((hrs) => (
                      <button
                        key={hrs}
                        type="button"
                        onClick={() => handleSyncSipongiKalimantan(hrs)}
                        disabled={isSyncingSipongi}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          sipongiLateHours === hrs
                            ? 'bg-rose-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {hrs} Jam
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSyncSipongiKalimantan()}
                    disabled={isSyncingSipongi}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncingSipongi ? 'animate-spin' : ''}`} />
                    <span>{isSyncingSipongi ? 'Menyinkronkan...' : 'Sinkronisasi SiPongi Kalimantan'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleFocusKalimantanMap}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Fokus Peta Kalimantan</span>
                  </button>
                </div>
              </div>

              {/* Filter Provinsi di Pulau Kalimantan */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedKalimantanProv('ALL')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                    selectedKalimantanProv === 'ALL'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  Semua Pulau Kalimantan ({hotspot.length})
                </button>
                {[
                  ...KALIMANTAN_PROVINCES,
                  ...Object.keys(hotspotCountsByProv).filter(
                    (p) => !(KALIMANTAN_PROVINCES as readonly string[]).includes(p)
                  )
                ].map((prov) => {
                  const cnt = hotspotCountsByProv[prov] || 0;
                  if (cnt === 0) return null;
                  return (
                    <button
                      key={prov}
                      type="button"
                      onClick={() => setSelectedKalimantanProv(prov)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                        selectedKalimantanProv === prov
                          ? 'bg-rose-700 text-white border-rose-700'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300'
                      }`}
                    >
                      {prov} ({cnt})
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                    <th className="py-2.5 px-4 w-12 text-center">No</th>
                    <th className="py-2.5 px-4">Nama Lokasi Hotspot</th>
                    <th className="py-2.5 px-4">Kecamatan / Provinsi</th>
                    <th className="py-2.5 px-4">Koordinat (Latitude, Longitude)</th>
                    <th className="py-2.5 px-4 text-center">Tingkat Kepercayaan</th>
                    <th className="py-2.5 px-4 text-center">Tanggal & Satelit</th>
                    <th className="py-2.5 px-4 text-center">Status Verifikasi</th>
                    <th className="py-2.5 px-4 w-24 text-center no-print">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredHotspots.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-4 text-center font-mono text-slate-400">{idx + 1}</td>
                      <td className="py-2.5 px-4 font-bold text-slate-900">{item.namaLokasi}</td>
                      <td className="py-2.5 px-4 text-slate-700">
                        <div>{item.kecamatan}</div>
                        {item.provinsi && (
                          <div className="text-[10px] font-semibold text-rose-700">{item.provinsi}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-600">
                        {item.koordinat.lat}, {item.koordinat.lng}
                      </td>
                      <td className="py-2.5 px-4 text-center font-semibold text-rose-700">
                        {item.tingkatKepercayaan}
                      </td>
                      <td className="py-2.5 px-4 text-center font-mono text-slate-600">
                        <div>{item.tanggal}</div>
                        <div className="text-[10px] text-slate-400 font-sans">{item.satelit}</div>
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        <span className="bg-rose-50 text-rose-700 px-2 py-0.5 rounded font-medium text-xs">
                          {item.statusVerifikasi}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-center no-print">
                        <div className="inline-flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleFocusOnGoogleMap(item.id, 'hotspot')}
                            className="text-rose-600 hover:text-rose-800 hover:bg-rose-50 p-1 rounded"
                            title="Fokus di Peta"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                          </button>
                          {isAdmin ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenEditHotspot(item)}
                                className="text-amber-600 hover:text-amber-800 hover:bg-amber-50 p-1 rounded"
                                title="Edit Data Hotspot Karhutla"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Hapus titik hotspot ${item.namaLokasi}?`)) {
                                    onUpdateHotspot(hotspot.filter((h) => h.id !== item.id));
                                  }
                                }}
                                className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-1 rounded"
                                title="Hapus Titik Hotspot"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={onOpenLogin}
                              className="text-slate-400 hover:text-amber-700 p-1 rounded"
                              title="Hanya Lihat (Login Admin untuk mengedit atau menghapus)"
                            >
                              <Lock className="w-3.5 h-3.5 text-slate-400" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Table 3: Pelayanan Pengangkutan Sampah */}
        {activeTableTab === 'sampah' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                  <th className="py-2.5 px-4 w-12 text-center">No</th>
                  <th className="py-2.5 px-4">Nama Lokasi Pelayanan / TPS</th>
                  <th className="py-2.5 px-4">Jenis Fasilitas</th>
                  <th className="py-2.5 px-4">Koordinat (Latitude, Longitude)</th>
                  <th className="py-2.5 px-4 text-right">Kapasitas (M³)</th>
                  <th className="py-2.5 px-4">Frekuensi Pengangkutan</th>
                  <th className="py-2.5 px-4">Petugas / Armada</th>
                  <th className="py-2.5 px-4 w-24 text-center no-print">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {pelayananSampah.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-4 text-center font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-4 font-bold text-slate-900">{item.namaLokasi}</td>
                    <td className="py-2.5 px-4 text-slate-700">{item.jenis}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-600">
                      {item.koordinat.lat}, {item.koordinat.lng}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-emerald-800">
                      {item.kapasitasM3} M³
                    </td>
                    <td className="py-2.5 px-4 text-slate-500">{item.frekuensiAngkut}</td>
                    <td className="py-2.5 px-4 text-slate-600 text-xs">{item.petugasArmada}</td>
                    <td className="py-2.5 px-4 text-center no-print">
                      <div className="inline-flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleFocusOnGoogleMap(item.id, 'sampah')}
                          className="text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 p-1 rounded"
                          title="Fokus di Google Maps"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                        </button>
                        {isAdmin ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenEditSampah(item)}
                              className="text-amber-600 hover:text-amber-800 hover:bg-amber-50 p-1 rounded"
                              title="Edit Data Pelayanan Sampah"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`Hapus titik ${item.namaLokasi}?`)) {
                                  onUpdatePelayananSampah(pelayananSampah.filter((s) => s.id !== item.id));
                                }
                              }}
                              className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-1 rounded"
                              title="Hapus Titik TPS"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={onOpenLogin}
                            className="text-slate-400 hover:text-amber-700 p-1 rounded"
                            title="Hanya Lihat (Login Admin untuk mengedit atau menghapus)"
                          >
                            <Lock className="w-3.5 h-3.5 text-slate-400" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Add / Edit Point */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg max-h-[92vh] overflow-y-auto p-6 animate-in fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {editingId
                  ? `Edit Data ${
                      addType === 'air'
                        ? 'Titik Pantau Kualitas Air'
                        : addType === 'hotspot'
                        ? 'Titik Hotspot Karhutla'
                        : 'Pelayanan Pengangkutan Sampah'
                    }`
                  : 'Tambah Titik & Koordinat Lokasi Baru'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setEditingId(null);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMarker} className="space-y-4">
              {!editingId && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori Layer Titik *</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setAddType('air')}
                      className={`py-2 px-2 text-xs font-semibold rounded-lg border text-center ${
                        addType === 'air' ? 'bg-sky-50 border-sky-400 text-sky-800 font-bold' : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      1. Pantau Air
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddType('hotspot')}
                      className={`py-2 px-2 text-xs font-semibold rounded-lg border text-center ${
                        addType === 'hotspot' ? 'bg-rose-50 border-rose-400 text-rose-800 font-bold' : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      2. Hotspot Karhutla
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddType('sampah')}
                      className={`py-2 px-2 text-xs font-semibold rounded-lg border text-center ${
                        addType === 'sampah' ? 'bg-emerald-50 border-emerald-400 text-emerald-800 font-bold' : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      3. Pelayanan Sampah
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lokasi *</label>
                <input
                  type="text"
                  required
                  placeholder={
                    addType === 'air'
                      ? 'Contoh: Sungai Samba Hulu'
                      : addType === 'hotspot'
                      ? 'Contoh: Rawa Gambut Kamipang'
                      : 'Contoh: TPS Pasar Kasongan Baru'
                  }
                  value={namaLokasi}
                  onChange={(e) => setNamaLokasi(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="space-y-1.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude (Lintang) *</label>
                    <input
                      type="number"
                      step="0.000001"
                      required
                      placeholder="-1.902300"
                      value={lat}
                      onChange={(e) => setLat(e.target.value === '' ? '' : parseFloat(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude (Bujur) *</label>
                    <input
                      type="number"
                      step="0.000001"
                      required
                      placeholder="113.382000"
                      value={lng}
                      onChange={(e) => setLng(e.target.value === '' ? '' : parseFloat(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                {pickedCoords && (
                  <button
                    type="button"
                    onClick={() => {
                      setLat(pickedCoords.lat);
                      setLng(pickedCoords.lng);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2.5 py-1 rounded-md transition-colors"
                  >
                    <MapPin className="w-3 h-3 text-amber-600" />
                    <span>Gunakan Koordinat Klik Peta ({pickedCoords.lat}, {pickedCoords.lng})</span>
                  </button>
                )}
              </div>

              {/* Category-specific fields */}
              {addType === 'air' && (
                <div className="space-y-3 pt-1 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Parameter Uji Laboratorium</label>
                    <input
                      type="text"
                      value={parameterUji}
                      onChange={(e) => setParameterUji(e.target.value)}
                      placeholder="BOD, COD, TSS, DO, pH, Fecal Coliform"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Hasil Nilai IKA</label>
                      <input
                        type="number"
                        step="0.01"
                        value={hasilIka}
                        onChange={(e) => setHasilIka(e.target.value === '' ? '' : parseFloat(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Status Mutu Air</label>
                      <select
                        value={statusMutu}
                        onChange={(e) => setStatusMutu(e.target.value as TitikPantauAir['statusMutu'])}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="Memenuhi Baku Mutu">Memenuhi Baku Mutu</option>
                        <option value="Cemar Ringan">Cemar Ringan</option>
                        <option value="Cemar Sedang">Cemar Sedang</option>
                        <option value="Cemar Berat">Cemar Berat</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Periode Pantau</label>
                    <input
                      type="text"
                      value={periodePantau}
                      onChange={(e) => setPeriodePantau(e.target.value)}
                      placeholder="Triwulan II 2026"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              )}

              {addType === 'hotspot' && (
                <div className="space-y-3 pt-1 border-t border-slate-100">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Kecamatan *</label>
                      <input
                        type="text"
                        required
                        value={kecamatanHotspot}
                        onChange={(e) => setKecamatanHotspot(e.target.value)}
                        placeholder="Katingan Hilir / Kamipang"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Tingkat Kepercayaan</label>
                      <select
                        value={tingkatKepercayaan}
                        onChange={(e) => setTingkatKepercayaan(e.target.value as TitikHotspotKarhutla['tingkatKepercayaan'])}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="Rendah">Rendah</option>
                        <option value="Sedang">Sedang</option>
                        <option value="Tinggi">Tinggi</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal Deteksi</label>
                      <input
                        type="date"
                        value={tanggalHotspot}
                        onChange={(e) => setTanggalHotspot(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Satelit Pendeteksi</label>
                      <input
                        type="text"
                        value={satelitHotspot}
                        onChange={(e) => setSatelitHotspot(e.target.value)}
                        placeholder="SNPP / VIIRS"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Status Verifikasi</label>
                    <select
                      value={statusVerifikasi}
                      onChange={(e) => setStatusVerifikasi(e.target.value as TitikHotspotKarhutla['statusVerifikasi'])}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Terpantau">Terpantau</option>
                      <option value="Diverifikasi Groundcheck">Diverifikasi Groundcheck</option>
                      <option value="Dipadamkan">Dipadamkan</option>
                    </select>
                  </div>
                </div>
              )}

              {addType === 'sampah' && (
                <div className="space-y-3 pt-1 border-t border-slate-100">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Fasilitas</label>
                      <select
                        value={jenisSampah}
                        onChange={(e) => setJenisSampah(e.target.value as TitikPelayananSampah['jenis'])}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="TPS 3R">TPS 3R</option>
                        <option value="Kontainer Sampah">Kontainer Sampah</option>
                        <option value="Rute Truk Armada">Rute Truk Armada</option>
                        <option value="Bank Sampah">Bank Sampah</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Kapasitas (M³)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={kapasitasM3}
                        onChange={(e) => setKapasitasM3(e.target.value === '' ? '' : parseFloat(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Frekuensi Pengangkutan</label>
                      <input
                        type="text"
                        value={frekuensiAngkut}
                        onChange={(e) => setFrekuensiAngkut(e.target.value)}
                        placeholder="1 kali sehari"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Petugas / Armada</label>
                      <input
                        type="text"
                        value={petugasArmada}
                        onChange={(e) => setPetugasArmada(e.target.value)}
                        placeholder="Truk Amrol DLH Unit 02"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingId(null);
                  }}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs"
                >
                  {editingId ? 'Simpan Perubahan' : 'Simpan Titik Koordinat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
