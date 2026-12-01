import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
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
  Plus,
  LocateFixed
} from 'lucide-react';
import type { GoogleMapPointItem } from './GoogleKatinganMap';
import { MapCategoryIcon, getMapCategorySvgString } from './MapCategoryIcons';

interface LeafletFallbackMapProps {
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

type FallbackMapTypeId = 'roadmap' | 'satellite' | 'hybrid' | 'terrain';

const KASONGAN_CENTER: [number, number] = [-1.9023, 113.3820];

const KATINGAN_PRESETS = [
  { id: 'kalimantan', label: 'Pulau Kalimantan', center: [-0.65, 114.15] as [number, number], zoom: 6 },
  { id: 'all', label: 'Seluruh Katingan', center: [-1.9023, 113.3820] as [number, number], zoom: 8 },
  { id: 'kasongan', label: 'Kasongan', center: [-1.9023, 113.3820] as [number, number], zoom: 13 },
  { id: 'samba', label: 'Tumbang Samba (Hulu)', center: [-1.4800, 113.1200] as [number, number], zoom: 10 },
  { id: 'kamipang', label: 'Kamipang / Sebangau', center: [-2.3500, 113.3400] as [number, number], zoom: 10 },
  { id: 'pagatan', label: 'Pagatan (Pesisir)', center: [-3.1200, 113.3600] as [number, number], zoom: 11 }
];

const CATEGORY_STYLE: Record<
  GoogleMapPointItem['category'],
  {
    label: string;
    pinBg: string;
    pinBorder: string;
    emoji: string;
    headerColor: string;
  }
> = {
  air: {
    label: 'Titik Pantau Kualitas Air',
    pinBg: '#0284c7',
    pinBorder: '#075985',
    emoji: '💧',
    headerColor: '#0284c7'
  },
  hotspot: {
    label: 'Titik Hotspot Karhutla',
    pinBg: '#f97316',
    pinBorder: '#c2410c',
    emoji: '🟠',
    headerColor: '#ea580c'
  },
  sampah: {
    label: 'Pelayanan Sampah / TPS',
    pinBg: '#059669',
    pinBorder: '#065f46',
    emoji: '🚛',
    headerColor: '#059669'
  }
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const LeafletFallbackMap: React.FC<LeafletFallbackMapProps> = ({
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
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const baseLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const markerLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<Record<string, L.Marker>>({});
  const pickedMarkerRef = useRef<L.Marker | null>(null);
  const onPickCoordsRef = useRef(onPickCoords);

  const [mapTypeId, setMapTypeId] = useState<FallbackMapTypeId>('hybrid');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [copiedCoord, setCopiedCoord] = useState(false);

  useEffect(() => {
    onPickCoordsRef.current = onPickCoords;
  }, [onPickCoords]);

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

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: KASONGAN_CENTER,
      zoom: 9,
      zoomControl: false,
      attributionControl: true
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ position: 'bottomright', imperial: false }).addTo(map);

    const baseLayerGroup = L.layerGroup().addTo(map);
    const markerLayerGroup = L.layerGroup().addTo(map);

    map.on('click', (ev: L.LeafletMouseEvent) => {
      if (onPickCoordsRef.current) {
        onPickCoordsRef.current({
          lat: Number(ev.latlng.lat.toFixed(6)),
          lng: Number(ev.latlng.lng.toFixed(6))
        });
      }
      setShowSearchDropdown(false);
    });

    mapInstanceRef.current = map;
    baseLayerGroupRef.current = baseLayerGroup;
    markerLayerGroupRef.current = markerLayerGroup;

    setTimeout(() => {
      map.invalidateSize();
    }, 100);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      baseLayerGroupRef.current = null;
      markerLayerGroupRef.current = null;
      markerMapRef.current = {};
      pickedMarkerRef.current = null;
    };
  }, []);

  // Update tile layers when mapTypeId changes
  useEffect(() => {
    const baseGroup = baseLayerGroupRef.current;
    if (!baseGroup) return;

    baseGroup.clearLayers();

    if (mapTypeId === 'roadmap') {
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(baseGroup);
    } else if (mapTypeId === 'terrain') {
      L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
        maxZoom: 17,
        attribution: '&copy; OpenTopoMap (CC-BY-SA)'
      }).addTo(baseGroup);
    } else if (mapTypeId === 'satellite') {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 19,
          attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics'
        }
      ).addTo(baseGroup);
    } else {
      // hybrid: satellite imagery + clean boundary/place labels overlay
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 19,
          attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics'
        }
      ).addTo(baseGroup);
      L.tileLayer(
        'https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png',
        {
          maxZoom: 19,
          subdomains: 'abcd'
        }
      ).addTo(baseGroup);
    }

  }, [mapTypeId]);

  // Recalculate size on fullscreen or compact toggle
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);
    return () => clearTimeout(timer);
  }, [isFullscreen, compact]);

  // Render markers
  useEffect(() => {
    const markerGroup = markerLayerGroupRef.current;
    if (!markerGroup) return;

    markerGroup.clearLayers();
    const nextMarkers: Record<string, L.Marker> = {};

    allPoints.forEach((item) => {
      const style = CATEGORY_STYLE[item.category];
      const svgPin = getMapCategorySvgString(item.category, 24);
      const svgPopup = getMapCategorySvgString(item.category, 16);
      const icon =
        item.category === 'hotspot'
          ? L.divIcon({
              className: 'dlh-hotspot-orange-dot',
              html: `<div style="width:14px;height:14px;border-radius:9999px;background:#f97316;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(194,65,12,0.5);"></div>`,
              iconSize: [14, 14],
              iconAnchor: [7, 7],
              popupAnchor: [0, -9]
            })
          : L.divIcon({
              className: 'dlh-custom-leaflet-pin',
              html: `<div style="display:flex;flex-direction:column;align-items:center;">
          <div style="display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:9999px;background:#ffffff;border:2.5px solid ${style.pinBg};box-shadow:0 3px 10px rgba(15,23,42,0.35);">
            ${svgPin}
          </div>
          <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid ${style.pinBg};margin-top:-1px;"></div>
        </div>`,
              iconSize: [38, 46],
              iconAnchor: [19, 45],
              popupAnchor: [0, -40]
            });

      const popupHtml = `
        <div style="min-width:210px;font-family:system-ui,sans-serif;font-size:12px;line-height:1.4;">
          <div style="display:flex;align-items:center;gap:5px;font-weight:700;font-size:10px;text-transform:uppercase;color:${style.headerColor};margin-bottom:4px;">
            ${svgPopup} <span>${escapeHtml(style.label)}</span>
          </div>
          <div style="font-weight:700;color:#0f172a;font-size:13px;margin-bottom:2px;">
            ${escapeHtml(item.title)}
          </div>
          <div style="color:#64748b;font-size:11px;margin-bottom:6px;">
            ${escapeHtml(item.subtitle)}
          </div>
          <div style="display:inline-block;padding:2px 6px;border-radius:4px;background:#f8fafc;border:1px solid #e2e8f0;font-weight:600;font-size:11px;color:#1e293b;margin-bottom:6px;">
            ${escapeHtml(item.badgeText)}
          </div>
          <div style="border-top:1px solid #f1f5f9;padding-top:5px;color:#475569;font-size:11px;">
            <div>${escapeHtml(item.detailPrimary)}</div>
            <div>${escapeHtml(item.detailSecondary)}</div>
            <div style="font-family:monospace;font-size:10px;color:#64748b;margin-top:3px;">
              Koordinat: ${item.lat.toFixed(6)}, ${item.lng.toFixed(6)}
            </div>
          </div>
          <div style="border-top:1px solid #f1f5f9;margin-top:6px;padding-top:6px;text-align:right;">
            <a href="https://www.google.com/maps/search/?api=1&query=${item.lat},${item.lng}" target="_blank" rel="noopener noreferrer" style="color:#047857;font-weight:600;text-decoration:none;font-size:11px;">
              Buka di Google Maps ↗
            </a>
          </div>
        </div>
      `;

      const marker = L.marker([item.lat, item.lng], {
        icon,
        zIndexOffset: item.zIndexBase
      })
        .bindPopup(popupHtml, { maxWidth: 290 })
        .addTo(markerGroup);

      nextMarkers[item.id] = marker;
    });

    markerMapRef.current = nextMarkers;
  }, [allPoints]);

  // Sync picked coordinate pin
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (pickedMarkerRef.current) {
      pickedMarkerRef.current.remove();
      pickedMarkerRef.current = null;
    }

    if (pickedCoords) {
      const pickIcon = L.divIcon({
        className: 'dlh-picked-pin',
        html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:#f59e0b;border:2.5px solid #ffffff;box-shadow:0 3px 8px rgba(180,83,9,0.45);color:#fff;font-size:13px;">📍</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });
      pickedMarkerRef.current = L.marker([pickedCoords.lat, pickedCoords.lng], {
        icon: pickIcon,
        zIndexOffset: 900
      }).addTo(map);
    }
  }, [pickedCoords]);

  const focusPoint = (item: GoogleMapPointItem, zoomTarget = 13) => {
    const map = mapInstanceRef.current;
    if (map) {
      map.setView([item.lat, item.lng], zoomTarget, { animate: true });
    }
    const markerObj = markerMapRef.current[item.id];
    if (markerObj) {
      markerObj.openPopup();
    }
  };

  useEffect(() => {
    if (!focusedPointId) return;
    const found = allPoints.find((pt) => pt.id === focusedPointId);
    if (found) {
      focusPoint(found, 13);
    }
  }, [focusedPointId, allPoints]);

  useEffect(() => {
    if (!mapViewRequest) return;
    const map = mapInstanceRef.current;
    if (!map) return;
    map.setView([mapViewRequest.center.lat, mapViewRequest.center.lng], mapViewRequest.zoom, {
      animate: true
    });
  }, [mapViewRequest]);

  const handleJumpPreset = (center: [number, number], zoom: number) => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.setView(center, zoom, { animate: true });
  };

  const handleCopyCoords = (latVal: number, lngVal: number) => {
    const txt = `${latVal.toFixed(6)}, ${lngVal.toFixed(6)}`;
    navigator.clipboard?.writeText(txt).catch(() => {});
    setCopiedCoord(true);
    setTimeout(() => setCopiedCoord(false), 1800);
  };

  return (
    <div
      className={`bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs relative ${
        isFullscreen ? 'fixed inset-4 z-50 flex flex-col shadow-2xl' : ''
      }`}
    >
      {/* Top Layer & Map Control Header */}
      <div className={`${compact ? 'p-2.5' : 'p-3'} bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs`}>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-emerald-600 text-white flex items-center justify-center shadow-2xs shrink-0">
            <Layers className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="font-bold text-slate-800 block leading-tight">
              Peta Spasial Interaktif DLH Katingan
            </span>
            <span className="text-[10px] text-slate-500">
              {allPoints.length} titik aktif tampil · Satelit & Peta Wilayah Katingan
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

      {/* Main Map Canvas + Floating Controls */}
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
        <div className="absolute top-2.5 inset-x-2.5 z-[500] flex flex-wrap items-start justify-between gap-2 pointer-events-none">
          {/* Search Box */}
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

          {/* Map-Type Switcher & Utilities */}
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
        <div className={`${compact && !isFullscreen ? 'hidden' : 'hidden md:flex'} absolute bottom-5 left-3 z-[500] bg-white/95 backdrop-blur-xs rounded-lg shadow-lg border border-slate-200/90 p-1 items-center gap-1`}>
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

        {/* Leaflet Interactive Canvas */}
        <div ref={mapContainerRef} className="w-full h-full z-0" />
      </div>

      {/* Bottom Interactive Coordinate Picker & Status Bar */}
      <div className="p-3 bg-slate-50/90 border-t border-slate-200 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span>
            * Klik area mana saja di peta untuk mengambil koordinat <b>Latitude & Longitude</b> secara otomatis.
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
          Pusat Peta: Kasongan ({KASONGAN_CENTER[0]}, {KASONGAN_CENTER[1]})
        </span>
      </div>
    </div>
  );
};
