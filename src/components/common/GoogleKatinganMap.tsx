/// <reference types="google.maps" />
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useApiLoadingStatus,
  APILoadingStatus,
  useAdvancedMarkerRef,
  MapMouseEvent
} from '@vis.gl/react-google-maps';
import { TitikPantauAir, TitikHotspotKarhutla, TitikPelayananSampah } from '../../types/dlh';
import {
  Search,
  X,
  Layers,
  Maximize2,
  Minimize2,
  Compass,
  MapPin,
  Copy,
  Check,
  ExternalLink,
  Plus,
  LocateFixed
} from 'lucide-react';
import { LeafletFallbackMap } from './LeafletFallbackMap';
import { MapCategoryIcon } from './MapCategoryIcons';

export interface GoogleMapPointItem {
  id: string;
  category: 'air' | 'hotspot' | 'sampah';
  title: string;
  subtitle: string;
  lat: number;
  lng: number;
  badgeText: string;
  detailPrimary: string;
  detailSecondary: string;
  tanggal?: string;
  zIndexBase: number;
}

interface GoogleKatinganMapProps {
  titikAir: TitikPantauAir[];
  hotspot: TitikHotspotKarhutla[];
  pelayananSampah: TitikPelayananSampah[];
  showAir: boolean;
  showHotspot: boolean;
  showSampah: boolean;
  onToggleAir: (val: boolean) => void;
  onToggleHotspot: (val: boolean) => void;
  onToggleSampah: (val: boolean) => void;
  focusedPointId?: string | null;
  pickedCoords?: { lat: number; lng: number } | null;
  onPickCoords?: (coords: { lat: number; lng: number }) => void;
  isAdmin?: boolean;
  onRequestAddAtCoords?: (coords: { lat: number; lng: number }) => void;
  compact?: boolean;
  mapViewRequest?: { center: { lat: number; lng: number }; zoom: number; nonce: number } | null;
}

type GoogleMapTypeId = 'roadmap' | 'satellite' | 'hybrid' | 'terrain';

const KASONGAN_CENTER = { lat: -1.9023, lng: 113.3820 };
const Z_INDEX_SELECTED = 1000;
const Z_INDEX_HOVER = 999;

const KATINGAN_PRESETS = [
  { id: 'kalimantan', label: 'Pulau Kalimantan', center: { lat: -0.65, lng: 114.15 }, zoom: 6 },
  { id: 'all', label: 'Seluruh Katingan', center: { lat: -1.9023, lng: 113.3820 }, zoom: 8 },
  { id: 'kasongan', label: 'Kasongan', center: { lat: -1.9023, lng: 113.3820 }, zoom: 13 },
  { id: 'samba', label: 'Tumbang Samba (Hulu)', center: { lat: -1.4800, lng: 113.1200 }, zoom: 10 },
  { id: 'kamipang', label: 'Kamipang / Sebangau', center: { lat: -2.3500, lng: 113.3400 }, zoom: 10 },
  { id: 'pagatan', label: 'Pagatan (Pesisir)', center: { lat: -3.1200, lng: 113.3600 }, zoom: 11 }
];

const CATEGORY_STYLE: Record<
  GoogleMapPointItem['category'],
  {
    label: string;
    pinBg: string;
    pinBorder: string;
    pinGlyph: string;
    emoji: string;
    badgeClass: string;
    headerColor: string;
  }
> = {
  air: {
    label: 'Titik Pantau Kualitas Air',
    pinBg: '#0284c7',
    pinBorder: '#075985',
    pinGlyph: '#ffffff',
    emoji: '💧',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    headerColor: '#0284c7'
  },
  hotspot: {
    label: 'Titik Hotspot Karhutla',
    pinBg: '#f97316',
    pinBorder: '#c2410c',
    pinGlyph: '#ffffff',
    emoji: '🟠',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
    headerColor: '#ea580c'
  },
  sampah: {
    label: 'Pelayanan Sampah / TPS',
    pinBg: '#059669',
    pinBorder: '#065f46',
    pinGlyph: '#ffffff',
    emoji: '🚛',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    headerColor: '#059669'
  }
};

interface MarkerWithAnchorProps {
  item: GoogleMapPointItem;
  isSelected: boolean;
  isHovered: boolean;
  onSelect: (item: GoogleMapPointItem, marker: google.maps.marker.AdvancedMarkerElement) => void;
  onHover: (id: string | null) => void;
  registerMarkerRef?: (id: string, marker: google.maps.marker.AdvancedMarkerElement | null) => void;
}

const MarkerWithAnchor: React.FC<MarkerWithAnchorProps> = ({
  item,
  isSelected,
  isHovered,
  onSelect,
  onHover,
  registerMarkerRef
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const style = CATEGORY_STYLE[item.category];

  useEffect(() => {
    if (registerMarkerRef) {
      registerMarkerRef(item.id, marker);
    }
    return () => {
      if (registerMarkerRef) {
        registerMarkerRef(item.id, null);
      }
    };
  }, [item.id, marker, registerMarkerRef]);

  let zIndex = item.zIndexBase;
  if (isHovered) zIndex = Z_INDEX_HOVER;
  if (isSelected) zIndex = Z_INDEX_SELECTED;

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat: item.lat, lng: item.lng }}
      zIndex={zIndex}
      title={`${item.title} (${style.label})`}
      onClick={() => {
        if (marker) {
          onSelect(item, marker);
        }
      }}
      onMouseEnter={() => onHover(item.id)}
      onMouseLeave={() => onHover(null)}
    >
      {item.category === 'hotspot' ? (
        <div
          className="rounded-full transition-transform duration-150 cursor-pointer"
          style={{
            width: isSelected ? '18px' : '14px',
            height: isSelected ? '18px' : '14px',
            backgroundColor: '#f97316',
            border: isSelected ? '2.5px solid #0f172a' : '2px solid #ffffff',
            boxShadow: isSelected
              ? '0 0 0 3px rgba(249, 115, 22, 0.35), 0 4px 10px rgba(15, 23, 42, 0.45)'
              : '0 2px 6px rgba(194, 65, 12, 0.5)',
            transform: isHovered && !isSelected ? 'scale(1.25)' : 'scale(1)'
          }}
        />
      ) : (
        <div
          className="relative flex flex-col items-center transition-transform duration-150 cursor-pointer"
          style={{
            transform: isSelected ? 'scale(1.22)' : isHovered ? 'scale(1.1)' : 'scale(1)'
          }}
        >
          <div
            className="flex items-center justify-center rounded-full bg-white shadow-lg"
            style={{
              width: '38px',
              height: '38px',
              border: `2.5px solid ${isSelected ? '#0f172a' : style.pinBg}`,
              boxShadow: isSelected
                ? '0 6px 16px rgba(15, 23, 42, 0.45)'
                : '0 3px 10px rgba(15, 23, 42, 0.32)'
            }}
          >
            <MapCategoryIcon category={item.category} size={24} />
          </div>
          <div
            style={{
              width: 0,
              height: 0,
              borderLeft: '6px solid transparent',
              borderRight: '6px solid transparent',
              borderTop: `8px solid ${isSelected ? '#0f172a' : style.pinBg}`,
              marginTop: '-1px'
            }}
          />
        </div>
      )}
    </AdvancedMarker>
  );
};

interface InnerGoogleMapProps extends GoogleKatinganMapProps {}

const InnerGoogleMapContent: React.FC<InnerGoogleMapProps> = ({
  titikAir,
  hotspot,
  pelayananSampah,
  showAir,
  showHotspot,
  showSampah,
  onToggleAir,
  onToggleHotspot,
  onToggleSampah,
  focusedPointId,
  pickedCoords,
  onPickCoords,
  isAdmin = false,
  onRequestAddAtCoords,
  compact = false,
  mapViewRequest = null
}) => {
  const map = useMap();
  const loadingStatus = useApiLoadingStatus();

  const [mapTypeId, setMapTypeId] = useState<GoogleMapTypeId>('hybrid');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<GoogleMapPointItem | null>(null);
  const [selectedMarker, setSelectedMarker] = useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [copiedCoord, setCopiedCoord] = useState(false);

  // Use plain Record<string, ...> instead of JS Map to avoid shadowing issues
  const markerInstancesRef = React.useRef<Record<string, google.maps.marker.AdvancedMarkerElement | null>>({});

  const registerMarkerRef = useCallback(
    (id: string, marker: google.maps.marker.AdvancedMarkerElement | null) => {
      markerInstancesRef.current[id] = marker;
    },
    []
  );

  const allPoints: GoogleMapPointItem[] = useMemo(() => {
    const combined: Omit<GoogleMapPointItem, 'zIndexBase'>[] = [];

    if (showAir) {
      titikAir.forEach((pt) => {
        if (Number.isFinite(pt.koordinat?.lat) && Number.isFinite(pt.koordinat?.lng)) {
          combined.push({
            id: pt.id,
            category: 'air',
            title: pt.namaLokasi,
            subtitle: pt.periodePantau || 'Pemantauan Kualitas Air',
            lat: pt.koordinat.lat,
            lng: pt.koordinat.lng,
            badgeText: `${pt.statusMutu} · IKA ${pt.hasilIka ?? '-'}`,
            detailPrimary: `Nilai IKA: ${pt.hasilIka ?? '-'} (${pt.statusMutu})`,
            detailSecondary: `Parameter: ${pt.parameterUji || 'pH, DO, BOD, COD, TSS'}`
          });
        }
      });
    }

    if (showHotspot) {
      hotspot.forEach((pt) => {
        if (Number.isFinite(pt.koordinat?.lat) && Number.isFinite(pt.koordinat?.lng)) {
          combined.push({
            id: pt.id,
            category: 'hotspot',
            title: pt.namaLokasi,
            subtitle: pt.provinsi ? `${pt.kecamatan} · ${pt.provinsi}` : `Kec. ${pt.kecamatan}`,
            lat: pt.koordinat.lat,
            lng: pt.koordinat.lng,
            badgeText: `Kepercayaan ${pt.tingkatKepercayaan}`,
            detailPrimary: `Satelit: ${pt.satelit} · ${pt.waktuDeteksi || pt.tanggal}`,
            detailSecondary: pt.sumberData
              ? `${pt.statusVerifikasi} (${pt.sumberData})`
              : `Status: ${pt.statusVerifikasi}`
          });
        }
      });
    }

    if (showSampah) {
      pelayananSampah.forEach((pt) => {
        if (Number.isFinite(pt.koordinat?.lat) && Number.isFinite(pt.koordinat?.lng)) {
          combined.push({
            id: pt.id,
            category: 'sampah',
            title: pt.namaLokasi,
            subtitle: pt.jenis,
            lat: pt.koordinat.lat,
            lng: pt.koordinat.lng,
            badgeText: `Kapasitas ${pt.kapasitasM3} M³`,
            detailPrimary: `Frekuensi: ${pt.frekuensiAngkut}`,
            detailSecondary: `Armada: ${pt.petugasArmada}`
          });
        }
      });
    }

    // Sort descending by latitude so southern markers appear on top visually
    return combined
      .sort((a, b) => b.lat - a.lat)
      .map((item, idx) => ({
        ...item,
        zIndexBase: idx + 1
      }));
  }, [titikAir, hotspot, pelayananSampah, showAir, showHotspot, showSampah]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allPoints.slice(0, 6);
    return allPoints
      .filter(
        (pt) =>
          pt.title.toLowerCase().includes(q) ||
          pt.subtitle.toLowerCase().includes(q) ||
          pt.badgeText.toLowerCase().includes(q) ||
          pt.detailSecondary.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [allPoints, searchQuery]);

  const focusPoint = useCallback(
    (item: GoogleMapPointItem, zoomTarget = 13) => {
      if (map) {
        map.panTo({ lat: item.lat, lng: item.lng });
        map.setZoom(zoomTarget);
      }
      setSelectedItem(item);
      const markerObj = markerInstancesRef.current[item.id] || null;
      setSelectedMarker(markerObj);
    },
    [map]
  );

  // Sync with external table click
  useEffect(() => {
    if (!focusedPointId) return;
    const found = allPoints.find((pt) => pt.id === focusedPointId);
    if (found) {
      focusPoint(found, 13);
    }
  }, [focusedPointId, allPoints, focusPoint]);

  // Sync with external region zoom request (e.g. Fokus Pulau Kalimantan)
  useEffect(() => {
    if (!mapViewRequest || !map) return;
    map.panTo(mapViewRequest.center);
    map.setZoom(mapViewRequest.zoom);
  }, [mapViewRequest, map]);

  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      const latLng = ev.detail.latLng;
      if (!latLng) return;
      if (onPickCoords) {
        onPickCoords({
          lat: Number(latLng.lat.toFixed(6)),
          lng: Number(latLng.lng.toFixed(6))
        });
      }
      setShowSearchDropdown(false);
    },
    [onPickCoords]
  );

  const handleCopyCoords = (latVal: number, lngVal: number) => {
    const txt = `${latVal.toFixed(6)}, ${lngVal.toFixed(6)}`;
    navigator.clipboard?.writeText(txt).catch(() => {});
    setCopiedCoord(true);
    setTimeout(() => setCopiedCoord(false), 1800);
  };

  const handleJumpPreset = (center: { lat: number; lng: number }, zoom: number) => {
    if (!map) return;
    map.panTo(center);
    map.setZoom(zoom);
  };

  if (loadingStatus === APILoadingStatus.FAILED || loadingStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <LeafletFallbackMap
        titikAir={titikAir}
        hotspot={hotspot}
        pelayananSampah={pelayananSampah}
        showAir={showAir}
        showHotspot={showHotspot}
        showSampah={showSampah}
        onToggleAir={onToggleAir}
        onToggleHotspot={onToggleHotspot}
        onToggleSampah={onToggleSampah}
        focusedPointId={focusedPointId}
        pickedCoords={pickedCoords}
        onPickCoords={onPickCoords}
        isAdmin={isAdmin}
        onRequestAddAtCoords={onRequestAddAtCoords}
        compact={compact}
        mapViewRequest={mapViewRequest}
      />
    );
  }

  return (
    <div
      className={`bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs relative ${
        isFullscreen ? 'fixed inset-4 z-50 flex flex-col shadow-2xl' : ''
      }`}
    >
      {/* Top Layer & Google Maps Control Header */}
      <div className={`${compact ? 'p-2.5' : 'p-3'} bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs`}>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-emerald-600 text-white flex items-center justify-center shadow-2xs shrink-0">
            <Layers className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="font-bold text-slate-800 block leading-tight">
              Templat Google Maps Spasial DLH Katingan
            </span>
            <span className="text-[10px] text-slate-500">
              {allPoints.length} titik aktif tampil · Bahasa Indonesia (ID)
            </span>
          </div>
        </div>

        {/* Layer Visibility Toggles */}
        <div className={`flex items-center ${compact ? 'gap-1.5' : 'gap-3 sm:gap-4'} flex-wrap`}>
          <label className={`flex items-center gap-1.5 cursor-pointer font-medium text-slate-700 bg-white ${compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1'} rounded-lg border border-slate-200 hover:border-sky-300 transition-colors`}>
            <input
              type="checkbox"
              checked={showAir}
              onChange={(e) => onToggleAir(e.target.checked)}
              className="rounded text-sky-600 focus:ring-sky-500"
            />
            <MapCategoryIcon category="air" size={15} className="shrink-0" />
            <span>{compact ? `Air (${titikAir.length})` : `1. Kualitas Air (${titikAir.length})`}</span>
          </label>

          <label className={`flex items-center gap-1.5 cursor-pointer font-medium text-slate-700 bg-white ${compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1'} rounded-lg border border-slate-200 hover:border-rose-300 transition-colors`}>
            <input
              type="checkbox"
              checked={showHotspot}
              onChange={(e) => onToggleHotspot(e.target.checked)}
              className="rounded text-rose-600 focus:ring-rose-500"
            />
            <MapCategoryIcon category="hotspot" size={15} className="shrink-0" />
            <span>{compact ? `Hotspot (${hotspot.length})` : `2. Hotspot Karhutla (${hotspot.length})`}</span>
          </label>

          <label className={`flex items-center gap-1.5 cursor-pointer font-medium text-slate-700 bg-white ${compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1'} rounded-lg border border-slate-200 hover:border-emerald-300 transition-colors`}>
            <input
              type="checkbox"
              checked={showSampah}
              onChange={(e) => onToggleSampah(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <MapCategoryIcon category="sampah" size={15} className="shrink-0" />
            <span>{compact ? `Sampah (${pelayananSampah.length})` : `3. Pelayanan Sampah (${pelayananSampah.length})`}</span>
          </label>
        </div>
      </div>

      {/* Main Google Map Canvas + Floating Google Maps UI Controls */}
      <div
        className={`relative w-full bg-slate-100 ${
          isFullscreen
            ? 'flex-1 min-h-[400px]'
            : compact
            ? 'h-[390px] sm:h-[420px]'
            : 'h-[500px] sm:h-[540px]'
        }`}
      >
        {/* Non-overlapping Responsive Floating Top Bar */}
        <div className="absolute top-2.5 inset-x-2.5 z-20 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
          {/* Floating Google Maps Search Box */}
          <div className={`pointer-events-auto w-full ${compact && !isFullscreen ? 'sm:w-52' : 'sm:w-72'}`}>
            <div className="bg-white rounded-lg shadow-lg border border-slate-200/90 flex items-center px-2.5 py-1.5 gap-2">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setShowSearchDropdown(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSearchDropdown(true);
                }}
                placeholder="Cari titik pantau, TPS..."
                className="w-full text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none bg-transparent"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setShowSearchDropdown(false);
                  }}
                  className="text-slate-400 hover:text-slate-600"
                  title="Bersihkan pencarian"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {showSearchDropdown && (
              <div className="mt-1.5 bg-white rounded-lg shadow-xl border border-slate-200 max-h-56 overflow-y-auto divide-y divide-slate-100">
                <div className="px-3 py-1.5 bg-slate-50 flex items-center justify-between text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  <span>Hasil Lokasi ({searchResults.length})</span>
                  <button
                    type="button"
                    onClick={() => setShowSearchDropdown(false)}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    Tutup
                  </button>
                </div>
                {searchResults.length === 0 ? (
                  <div className="px-3 py-3 text-xs text-slate-500 text-center">
                    Tidak ada titik yang cocok dengan "{searchQuery}"
                  </div>
                ) : (
                  searchResults.map((pt) => {
                    const style = CATEGORY_STYLE[pt.category];
                    return (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => {
                          focusPoint(pt, 13);
                          setShowSearchDropdown(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-slate-50 flex items-start gap-2.5 transition-colors"
                      >
                        <MapCategoryIcon category={pt.category} size={18} className="mt-0.5 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-800 truncate">{pt.title}</div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {pt.subtitle} · {pt.badgeText}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Floating Google Maps Map-Type Switcher & Utilities */}
          <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap justify-end ml-auto">
            <div className="bg-white rounded-lg shadow-lg border border-slate-200/90 p-0.5 flex items-center text-[11px] font-semibold">
              {(
                [
                  { id: 'roadmap', label: 'Peta' },
                  { id: 'hybrid', label: compact && !isFullscreen ? 'Hybrid' : 'Satelit + Label' },
                  { id: 'satellite', label: 'Satelit' },
                  { id: 'terrain', label: 'Medan' }
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setMapTypeId(mode.id)}
                  className={`${compact && !isFullscreen ? 'px-2 py-1' : 'px-2.5 py-1.5'} rounded-md transition-colors ${
                    mapTypeId === mode.id
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => handleJumpPreset(KASONGAN_CENTER, 9)}
              className="bg-white hover:bg-slate-50 text-slate-700 p-1.5 rounded-lg shadow-lg border border-slate-200/90 transition-colors"
              title="Reset Kamera ke Wilayah Katingan"
            >
              <LocateFixed className="w-4 h-4 text-emerald-700" />
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              className="bg-white hover:bg-slate-50 text-slate-700 p-1.5 rounded-lg shadow-lg border border-slate-200/90 transition-colors"
              title={isFullscreen ? 'Keluar Layar Penuh' : 'Tampilan Layar Penuh'}
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4 text-slate-700" />
              ) : (
                <Maximize2 className="w-4 h-4 text-slate-700" />
              )}
            </button>
          </div>
        </div>

        {/* Floating Bottom-Left Quick Region Presets */}
        <div className={`${compact && !isFullscreen ? 'hidden' : 'hidden md:flex'} absolute bottom-5 left-3 z-20 bg-white/95 backdrop-blur-xs rounded-lg shadow-lg border border-slate-200/90 p-1 items-center gap-1`}>
          <span className="px-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <Compass className="w-3 h-3 text-emerald-600" />
            Fokus:
          </span>
          {KATINGAN_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleJumpPreset(preset.center, preset.zoom)}
              className="px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 rounded transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Official Google Maps Component */}
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={KASONGAN_CENTER}
          defaultZoom={9}
          mapTypeId={mapTypeId}
          gestureHandling="greedy"
          mapTypeControl={false}
          streetViewControl={true}
          fullscreenControl={false}
          zoomControl={true}
          scaleControl={true}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          onClick={handleMapClick}
          style={{
            width: '100%',
            height: '100%',
            minHeight: isFullscreen ? '400px' : compact ? '390px' : '500px'
          }}
        >
          {allPoints.map((item) => (
            <MarkerWithAnchor
              key={item.id}
              item={item}
              isSelected={selectedItem?.id === item.id}
              isHovered={hoveredId === item.id}
              onSelect={(clickedItem, markerEl) => {
                setSelectedItem(clickedItem);
                setSelectedMarker(markerEl);
              }}
              onHover={setHoveredId}
              registerMarkerRef={registerMarkerRef}
            />
          ))}

          {/* Temporary coordinate-picker pin when clicking empty spot on map */}
          {pickedCoords && (
            <AdvancedMarker
              position={pickedCoords}
              zIndex={900}
              title={`Titik Koordinat Dipilih: ${pickedCoords.lat}, ${pickedCoords.lng}`}
            >
              <Pin background="#f59e0b" borderColor="#b45309" glyphColor="#ffffff" scale={0.9}>
                <MapPin className="w-3 h-3" />
              </Pin>
            </AdvancedMarker>
          )}

          {/* Anchored InfoWindow for selected point */}
          {selectedItem && selectedMarker && (
            <InfoWindow
              anchor={selectedMarker}
              maxWidth={300}
              onCloseClick={() => {
                setSelectedItem(null);
                setSelectedMarker(null);
              }}
            >
              <div className="p-1 text-xs space-y-1.5 min-w-[220px]">
                <div className="flex items-center gap-1.5">
                  <MapCategoryIcon category={selectedItem.category} size={16} className="shrink-0" />
                  <span
                    className="font-bold text-[11px] uppercase tracking-wide"
                    style={{ color: CATEGORY_STYLE[selectedItem.category].headerColor }}
                  >
                    {CATEGORY_STYLE[selectedItem.category].label}
                  </span>
                </div>

                <div className="font-bold text-slate-900 text-sm leading-snug">
                  {selectedItem.title}
                </div>
                <div className="text-[11px] text-slate-500">{selectedItem.subtitle}</div>

                <div
                  className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${
                    CATEGORY_STYLE[selectedItem.category].badgeClass
                  }`}
                >
                  {selectedItem.badgeText}
                </div>

                <div className="pt-1 border-t border-slate-100 space-y-0.5 text-[11px] text-slate-600">
                  <div>{selectedItem.detailPrimary}</div>
                  <div>{selectedItem.detailSecondary}</div>
                  <div className="font-mono text-[10px] text-slate-500 pt-0.5">
                    Koordinat: {selectedItem.lat.toFixed(6)}, {selectedItem.lng.toFixed(6)}
                  </div>
                </div>

                <div className="pt-1.5 flex items-center justify-between gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => focusPoint(selectedItem, 15)}
                    className="px-2 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded transition-colors"
                  >
                    Zoom Dekat
                  </button>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${selectedItem.lat},${selectedItem.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50 rounded flex items-center gap-1 transition-colors"
                  >
                    <span>Google Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      </div>

      {/* Bottom Interactive Coordinate Picker & Status Bar */}
      <div className="p-3 bg-slate-50/90 border-t border-slate-200 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span>
            * Klik area mana saja di Google Maps untuk mengambil koordinat <b>Latitude & Longitude</b> secara otomatis.
          </span>
          {pickedCoords && (
            <div className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-900 px-2.5 py-1 rounded-md font-mono text-[11px]">
              <MapPin className="w-3 h-3 text-amber-600" />
              <span>
                Dipilih: {pickedCoords.lat.toFixed(6)}, {pickedCoords.lng.toFixed(6)}
              </span>
              <button
                type="button"
                onClick={() => handleCopyCoords(pickedCoords.lat, pickedCoords.lng)}
                className="p-0.5 hover:bg-amber-100 rounded text-amber-800"
                title="Salin Koordinat"
              >
                {copiedCoord ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              </button>
              {isAdmin && onRequestAddAtCoords && (
                <button
                  type="button"
                  onClick={() => onRequestAddAtCoords(pickedCoords)}
                  className="ml-1 px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white font-sans font-semibold rounded flex items-center gap-1 text-[10px]"
                >
                  <Plus className="w-3 h-3" />
                  <span>Tambah Titik di Sini</span>
                </button>
              )}
            </div>
          )}
        </div>

        <span className="font-mono text-slate-500">
          Pusat Peta: Kasongan ({KASONGAN_CENTER.lat}, {KASONGAN_CENTER.lng})
        </span>
      </div>
    </div>
  );
};

const PLACEHOLDER_KEYS = new Set([
  '',
  'MY_GOOGLE_MAPS_API_KEY',
  'YOUR_API_KEY',
  'YOUR_GOOGLE_MAPS_API_KEY',
  'undefined',
  'null'
]);

function normalizeMapsKey(raw?: string | null): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || PLACEHOLDER_KEYS.has(trimmed)) return '';
  return trimmed;
}

function getSyncGoogleMapsApiKey(): string {
  const fromViteEnv = normalizeMapsKey(import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined);
  if (fromViteEnv) return fromViteEnv;

  if (typeof window !== 'undefined') {
    const winCfg = (
      window as unknown as { __DLH_RUNTIME_CONFIG__?: { googleMapsApiKey?: string } }
    ).__DLH_RUNTIME_CONFIG__;
    const fromWindow = normalizeMapsKey(winCfg?.googleMapsApiKey);
    if (fromWindow) return fromWindow;
  }

  return '';
}

export const GoogleKatinganMap: React.FC<GoogleKatinganMapProps> = (props) => {
  const [apiKey, setApiKey] = useState<string>(() => getSyncGoogleMapsApiKey());
  const [isResolvingKey, setIsResolvingKey] = useState<boolean>(() => !getSyncGoogleMapsApiKey());
  const [hasProviderError, setHasProviderError] = useState<boolean>(false);

  useEffect(() => {
    const handleAuthOrQuotaError = () => {
      setHasProviderError(true);
    };
    window.addEventListener('gmp-quota-exceeded', handleAuthOrQuotaError);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleAuthOrQuotaError);
    };
  }, []);

  useEffect(() => {
    if (apiKey) {
      setIsResolvingKey(false);
      return;
    }

    let cancelled = false;
    fetch('/api/maps-config', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return null;
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) return null;
        return (await res.json()) as { apiKey?: string } | null;
      })
      .then((payload) => {
        if (cancelled) return;
        const runtimeKey = normalizeMapsKey(payload?.apiKey);
        if (runtimeKey) {
          setApiKey(runtimeKey);
        }
        setIsResolvingKey(false);
      })
      .catch(() => {
        if (!cancelled) {
          setIsResolvingKey(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [apiKey]);

  if (isResolvingKey) {
    return (
      <div className="p-8 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-500">
        Memuat Peta Spasial Kabupaten Katingan...
      </div>
    );
  }

  if (!apiKey || hasProviderError) {
    return (
      <LeafletFallbackMap
        titikAir={props.titikAir}
        hotspot={props.hotspot}
        pelayananSampah={props.pelayananSampah}
        showAir={props.showAir}
        showHotspot={props.showHotspot}
        showSampah={props.showSampah}
        onToggleAir={props.onToggleAir}
        onToggleHotspot={props.onToggleHotspot}
        onToggleSampah={props.onToggleSampah}
        focusedPointId={props.focusedPointId}
        pickedCoords={props.pickedCoords}
        onPickCoords={props.onPickCoords}
        isAdmin={props.isAdmin}
        onRequestAddAtCoords={props.onRequestAddAtCoords}
        compact={props.compact}
        mapViewRequest={props.mapViewRequest}
      />
    );
  }

  return (
    <APIProvider
      apiKey={apiKey}
      libraries={['marker']}
      language="id"
      region="ID"
      onError={() => setHasProviderError(true)}
    >
      <InnerGoogleMapContent {...props} />
    </APIProvider>
  );
};
