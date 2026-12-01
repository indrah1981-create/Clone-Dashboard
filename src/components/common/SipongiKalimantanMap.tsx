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
  LocateFixed,
  ExternalLink,
  Globe
} from 'lucide-react';
import type { GoogleMapPointItem } from './GoogleKatinganMap';
import { MapCategoryIcon, getMapCategorySvgString } from './MapCategoryIcons';
import {
  SIPONGI_PETA_URL,
  fetchSipongiKalimantanBoundaries,
  SipongiBoundaryCollection,
  SipongiBoundaryFeature
} from '../../services/sipongiService';

interface SipongiKalimantanMapProps {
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

type SipongiBasemapId = 'imagery' | 'relief' | 'roadmap';

const KALIMANTAN_CENTER: [number, number] = [-1.15, 114.0];

const SIPONGI_PRESETS = [
  { id: 'kalimantan', label: 'Pulau Kalimantan', center: [-1.15, 114.0] as [number, number], zoom: 6 },
  { id: 'kalteng', label: 'Kalimantan Tengah', center: [-1.55, 113.45] as [number, number], zoom: 7 },
  { id: 'katingan', label: 'Kab. Katingan', center: [-1.9023, 113.382] as [number, number], zoom: 9 },
  { id: 'kalbar', label: 'Kalbar', center: [0.05, 110.95] as [number, number], zoom: 7 },
  { id: 'kaltim', label: 'Kaltim & IKN', center: [0.45, 116.5] as [number, number], zoom: 7 },
  { id: 'kalsel', label: 'Kalsel', center: [-2.85, 115.3] as [number, number], zoom: 8 },
  { id: 'kaltara', label: 'Kaltara', center: [3.2, 116.4] as [number, number], zoom: 7 }
];

const PROVINCE_BORDER_COLORS: Record<string, { border: string; fill: string }> = {
  '61': { border: '#38bdf8', fill: '#0ea5e9' }, // Kalimantan Barat
  '62': { border: '#34d399', fill: '#10b981' }, // Kalimantan Tengah
  '63': { border: '#f472b6', fill: '#ec4899' }, // Kalimantan Selatan
  '64': { border: '#facc15', fill: '#eab308' }, // Kalimantan Timur
  '65': { border: '#a78bfa', fill: '#8b5cf6' }  // Kalimantan Utara
};

const CATEGORY_STYLE: Record<
  GoogleMapPointItem['category'],
  { label: string; pinBg: string; headerColor: string }
> = {
  air: { label: 'Titik Pantau Kualitas Air', pinBg: '#0284c7', headerColor: '#0284c7' },
  hotspot: { label: 'Titik Hotspot Karhutla (SiPongi+)', pinBg: '#f97316', headerColor: '#ea580c' },
  sampah: { label: 'Pelayanan Sampah / TPS', pinBg: '#059669', headerColor: '#059669' }
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const SipongiKalimantanMap: React.FC<SipongiKalimantanMapProps> = ({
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
  const provinceLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const kabupatenLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const markerLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<Record<string, L.Marker>>({});
  const pickedMarkerRef = useRef<L.Marker | null>(null);
  const onPickCoordsRef = useRef(onPickCoords);

  const [basemap, setBasemap] = useState<SipongiBasemapId>('imagery');
  const [showProvinsiPolygon, setShowProvinsiPolygon] = useState(true);
  const [showKabupatenPolygon, setShowKabupatenPolygon] = useState(true);
  const [showBoundaryLabels, setShowBoundaryLabels] = useState(true);
  const [highlightKatingan, setHighlightKatingan] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [copiedCoord, setCopiedCoord] = useState(false);

  const [provinsiGeoJson, setProvinsiGeoJson] = useState<SipongiBoundaryCollection | null>(null);
  const [kabupatenGeoJson, setKabupatenGeoJson] = useState<SipongiBoundaryCollection | null>(null);
  const [boundariesLoading, setBoundariesLoading] = useState(true);

  useEffect(() => {
    onPickCoordsRef.current = onPickCoords;
  }, [onPickCoords]);

  // Muat poligon resmi Provinsi & Kabupaten Kalimantan dari SiPongi
  useEffect(() => {
    let cancelled = false;
    setBoundariesLoading(true);
    Promise.all([
      fetchSipongiKalimantanBoundaries('provinsi'),
      fetchSipongiKalimantanBoundaries('kabupaten')
    ])
      .then(([provData, kabData]) => {
        if (cancelled) return;
        setProvinsiGeoJson(provData);
        setKabupatenGeoJson(kabData);
      })
      .finally(() => {
        if (!cancelled) setBoundariesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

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
            tanggal: pt.tanggal,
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

  // Hasil pencarian meliputi wilayah batas (Provinsi/Kabupaten) + titik marker
  const boundarySearchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const matches: Array<{
      id: string;
      label: string;
      subLabel: string;
      feature: SipongiBoundaryFeature;
    }> = [];
    for (const f of provinsiGeoJson?.features || []) {
      const name = String(f.properties?.nama_wilayah || f.properties?.provinsi || '');
      if (name.toLowerCase().includes(q)) {
        matches.push({
          id: `prov-${f.properties?.id || name}`,
          label: name,
          subLabel: 'Batas Wilayah Provinsi',
          feature: f
        });
      }
    }
    for (const f of kabupatenGeoJson?.features || []) {
      const name = String(f.properties?.nama_wilayah || f.properties?.kabupaten || '');
      const prov = String(f.properties?.provinsi || '');
      if (name.toLowerCase().includes(q) || prov.toLowerCase().includes(q)) {
        matches.push({
          id: `kab-${f.properties?.id || name}`,
          label: name,
          subLabel: `Kabupaten/Kota · ${prov}`,
          feature: f
        });
      }
    }
    return matches.slice(0, 4);
  }, [searchQuery, provinsiGeoJson, kabupatenGeoJson]);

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

  // Inisialisasi Leaflet sekali
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: KALIMANTAN_CENTER,
      zoom: compact ? 5 : 6,
      zoomControl: false,
      attributionControl: true
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ position: 'bottomright', imperial: false }).addTo(map);

    const baseLayerGroup = L.layerGroup().addTo(map);
    const provinceLayerGroup = L.layerGroup().addTo(map);
    const kabupatenLayerGroup = L.layerGroup().addTo(map);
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
    provinceLayerGroupRef.current = provinceLayerGroup;
    kabupatenLayerGroupRef.current = kabupatenLayerGroup;
    markerLayerGroupRef.current = markerLayerGroup;

    setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      baseLayerGroupRef.current = null;
      provinceLayerGroupRef.current = null;
      kabupatenLayerGroupRef.current = null;
      markerLayerGroupRef.current = null;
      markerMapRef.current = {};
      pickedMarkerRef.current = null;
    };
  }, []);

  // Layer Basemap sesuai templat SiPongi+ (World Imagery, World Shaded Relief, OSM)
  useEffect(() => {
    const baseGroup = baseLayerGroupRef.current;
    if (!baseGroup) return;
    baseGroup.clearLayers();

    if (basemap === 'imagery') {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 19,
          attribution: 'SiPongi+ Basemap · Esri World Imagery'
        }
      ).addTo(baseGroup);
    } else if (basemap === 'relief') {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 13,
          attribution: 'SiPongi+ Basemap · Esri World Shaded Relief'
        }
      ).addTo(baseGroup);
      L.tileLayer(
        'https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png',
        {
          maxZoom: 19,
          subdomains: 'abcd'
        }
      ).addTo(baseGroup);
    } else {
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(baseGroup);
    }
  }, [basemap]);

  // Hitung jumlah hotspot per provinsi & kabupaten untuk popup poligon
  const hotspotStatsByName = useMemo(() => {
    const provCount: Record<string, number> = {};
    const kabCount: Record<string, number> = {};
    for (const h of hotspot) {
      const provKey = (h.provinsi || 'kalimantan tengah').toLowerCase();
      provCount[provKey] = (provCount[provKey] || 0) + 1;
      const kabKey = (h.kabkota || h.kecamatan || '').toLowerCase();
      if (kabKey) {
        kabCount[kabKey] = (kabCount[kabKey] || 0) + 1;
      }
    }
    return { provCount, kabCount };
  }, [hotspot]);

  // Render Poligon Batas Provinsi Kalimantan (dari API SiPongi)
  useEffect(() => {
    const provGroup = provinceLayerGroupRef.current;
    if (!provGroup) return;
    provGroup.clearLayers();

    if (!showProvinsiPolygon || !provinsiGeoJson?.features?.length) return;

    const layer = L.geoJSON(provinsiGeoJson as unknown as GeoJSON.GeoJsonObject, {
      style: (feature) => {
        const kode = String(feature?.properties?.kode_prov || '');
        const palette = PROVINCE_BORDER_COLORS[kode] || { border: '#ffffff', fill: '#94a3b8' };
        return {
          color: palette.border,
          weight: 2.2,
          opacity: 0.92,
          fillColor: palette.fill,
          fillOpacity: 0.06
        };
      },
      onEachFeature: (feature, featureLayer) => {
        const props = feature.properties || {};
        const namaProv = String(props.nama_wilayah || props.provinsi || 'Provinsi');
        const kode = String(props.kode_prov || '');
        const palette = PROVINCE_BORDER_COLORS[kode] || { border: '#ffffff', fill: '#94a3b8' };
        const count =
          hotspotStatsByName.provCount[namaProv.toLowerCase()] ||
          Object.entries(hotspotStatsByName.provCount).reduce(
            (acc, [k, v]) => (k.includes(namaProv.toLowerCase()) ? acc + v : acc),
            0
          );

        featureLayer.on('mouseover', () => {
          (featureLayer as L.Path).setStyle({ fillOpacity: 0.2, weight: 3 });
        });
        featureLayer.on('mouseout', () => {
          (featureLayer as L.Path).setStyle({ fillOpacity: 0.06, weight: 2.2 });
        });

        featureLayer.bindPopup(
          `<div style="font-family:system-ui,sans-serif;font-size:12px;min-width:170px;">
            <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#047857;margin-bottom:2px;">Batas Provinsi Kalimantan</div>
            <div style="font-weight:800;color:#0f172a;font-size:13px;">${escapeHtml(namaProv)}</div>
            <div style="margin-top:4px;font-size:11px;color:#475569;">Kode Wilayah: <span style="font-family:monospace;">${escapeHtml(kode)}</span></div>
            <div style="margin-top:3px;font-size:11px;color:#c2410c;font-weight:600;">Titik Api Terpantau: ${count} titik</div>
          </div>`
        );

        if (showBoundaryLabels && 'getBounds' in featureLayer) {
          const center = (featureLayer as L.Polygon).getBounds().getCenter();
          const labelText = namaProv.toUpperCase().replace('KALIMANTAN ', 'KALIMANTAN<br/>');
          const labelIcon = L.divIcon({
            className: 'sipongi-prov-label',
            html: `<div style="color:${palette.border};font-size:10px;font-weight:800;line-height:1.15;text-align:center;text-shadow:0 1px 3px rgba(0,0,0,0.95),0 0 6px rgba(0,0,0,0.9);letter-spacing:0.06em;pointer-events:none;white-space:nowrap;">${labelText}</div>`,
            iconSize: [120, 32],
            iconAnchor: [60, 16]
          });
          L.marker(center, { icon: labelIcon, interactive: false }).addTo(provGroup);
        }
      }
    });

    layer.addTo(provGroup);
  }, [showProvinsiPolygon, showBoundaryLabels, provinsiGeoJson, hotspotStatsByName]);

  // Render Poligon Batas Kabupaten / Kota Kalimantan (dari API SiPongi)
  useEffect(() => {
    const kabGroup = kabupatenLayerGroupRef.current;
    if (!kabGroup) return;
    kabGroup.clearLayers();

    if (!showKabupatenPolygon || !kabupatenGeoJson?.features?.length) return;

    const layer = L.geoJSON(kabupatenGeoJson as unknown as GeoJSON.GeoJsonObject, {
      style: (feature) => {
        const nama = String(feature?.properties?.nama_wilayah || '').toLowerCase();
        const isKatingan = highlightKatingan && nama.includes('katingan');
        if (isKatingan) {
          return {
            color: '#10b981',
            weight: 2.8,
            opacity: 1,
            fillColor: '#10b981',
            fillOpacity: 0.14
          };
        }
        return {
          color: basemap === 'roadmap' ? '#475569' : '#f8fafc',
          weight: 1.0,
          opacity: 0.72,
          dashArray: '4, 3',
          fillColor: '#ffffff',
          fillOpacity: 0.01
        };
      },
      onEachFeature: (feature, featureLayer) => {
        const props = feature.properties || {};
        const namaKab = String(props.nama_wilayah || props.kabupaten || 'Kabupaten/Kota');
        const namaProv = String(props.provinsi || '');
        const isKatingan = highlightKatingan && namaKab.toLowerCase().includes('katingan');

        const kabLower = namaKab.toLowerCase();
        const count = Object.entries(hotspotStatsByName.kabCount).reduce(
          (acc, [k, v]) => (k.includes(kabLower) || kabLower.includes(k) ? acc + v : acc),
          0
        );

        featureLayer.on('mouseover', () => {
          (featureLayer as L.Path).setStyle({
            fillOpacity: isKatingan ? 0.24 : 0.14,
            weight: isKatingan ? 3.2 : 1.8
          });
        });
        featureLayer.on('mouseout', () => {
          (featureLayer as L.Path).setStyle({
            fillOpacity: isKatingan ? 0.14 : 0.01,
            weight: isKatingan ? 2.8 : 1.0
          });
        });

        featureLayer.bindPopup(
          `<div style="font-family:system-ui,sans-serif;font-size:12px;min-width:185px;">
            <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:${
              isKatingan ? '#047857' : '#334155'
            };margin-bottom:2px;">
              ${isKatingan ? 'Wilayah Kerja DLH Kab. Katingan' : 'Batas Kabupaten / Kota'}
            </div>
            <div style="font-weight:800;color:#0f172a;font-size:13px;">${escapeHtml(namaKab)}</div>
            <div style="font-size:11px;color:#64748b;margin-top:2px;">Provinsi: ${escapeHtml(namaProv)}</div>
            <div style="margin-top:4px;font-size:11px;color:#c2410c;font-weight:600;">Titik Api di Sekitar Wilayah: ${count} titik</div>
          </div>`
        );

        if (showBoundaryLabels && 'getBounds' in featureLayer) {
          const center = (featureLayer as L.Polygon).getBounds().getCenter();
          const labelIcon = L.divIcon({
            className: 'sipongi-kab-label',
            html: isKatingan
              ? `<div style="background:rgba(6,95,70,0.88);color:#ecfdf5;border:1px solid #34d399;padding:1px 6px;border-radius:4px;font-size:9px;font-weight:800;white-space:nowrap;pointer-events:none;box-shadow:0 1px 4px rgba(0,0,0,0.45);">KAB. KATINGAN</div>`
              : `<div style="color:${
                  basemap === 'roadmap' ? '#1e293b' : '#f1f5f9'
                };font-size:8.5px;font-weight:600;text-align:center;text-shadow:${
                  basemap === 'roadmap' ? '0 0 3px #fff' : '0 1px 2px rgba(0,0,0,0.9)'
                };pointer-events:none;white-space:nowrap;opacity:0.88;">${escapeHtml(namaKab)}</div>`,
            iconSize: [96, 18],
            iconAnchor: [48, 9]
          });
          L.marker(center, { icon: labelIcon, interactive: false }).addTo(kabGroup);
        }
      }
    });

    layer.addTo(kabGroup);
  }, [showKabupatenPolygon, showBoundaryLabels, highlightKatingan, kabupatenGeoJson, basemap, hotspotStatsByName]);

  // Recalculate map size on fullscreen/compact
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);
    return () => clearTimeout(timer);
  }, [isFullscreen, compact]);

  // Render markers (Titik api oranye saja, titik air tetesan, sampah truk)
  useEffect(() => {
    const markerGroup = markerLayerGroupRef.current;
    if (!markerGroup) return;

    markerGroup.clearLayers();
    const nextMarkers: Record<string, L.Marker> = {};

    allPoints.forEach((item) => {
      const style = CATEGORY_STYLE[item.category];
      const svgPin = getMapCategorySvgString(item.category, 24);
      const svgPopup = getMapCategorySvgString(item.category, 16);

      const isExpiredExtinguished = (() => {
        if (!item.tanggal) return false;
        try {
          const hotDate = new Date(item.tanggal).getTime();
          const now = new Date().getTime();
          const diffDays = (now - hotDate) / (1000 * 60 * 60 * 24);
          return diffDays > 7;
        } catch {
          return false;
        }
      })();

      const pinBgColor = isExpiredExtinguished ? '#10b981' : '#f97316';
      const pinShadowColor = isExpiredExtinguished ? 'rgba(16, 185, 129, 0.55)' : 'rgba(249, 115, 22, 0.55)';
      const statusLabelBadge = isExpiredExtinguished ? 'Padam (> 7 Hari)' : 'Aktif (Fresh Release)';
      const statusBadgeClass = isExpiredExtinguished ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-orange-50 text-orange-800 border-orange-200';

      const icon =
        item.category === 'hotspot'
          ? L.divIcon({
              className: 'dlh-hotspot-dot',
              html: `<div style="width:14px;height:14px;border-radius:9999px;background:${pinBgColor};border:2px solid #ffffff;box-shadow:0 2px 6px ${pinShadowColor};" title="${statusLabelBadge}"></div>`,
              iconSize: [14, 14],
              iconAnchor: [7, 7],
              popupAnchor: [0, -8]
            })
          : L.divIcon({
              className: 'dlh-custom-leaflet-pin',
              html: `<div style="display:flex;flex-direction:column;align-items:center;">
                <div style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:#ffffff;border:2.5px solid ${style.pinBg};box-shadow:0 3px 10px rgba(15,23,42,0.35);">
                  ${svgPin}
                </div>
                <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid ${style.pinBg};margin-top:-1px;"></div>
              </div>`,
              iconSize: [36, 44],
              iconAnchor: [18, 43],
              popupAnchor: [0, -38]
            });

      const popupHtml = `
        <div style="min-width:215px;font-family:system-ui,sans-serif;font-size:12px;line-height:1.4;">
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

  const focusPoint = (item: GoogleMapPointItem, zoomTarget = 12) => {
    const map = mapInstanceRef.current;
    if (map) {
      map.setView([item.lat, item.lng], zoomTarget, { animate: true });
    }
    const markerObj = markerMapRef.current[item.id];
    if (markerObj) {
      markerObj.openPopup();
    }
  };

  const focusBoundaryFeature = (feature: SipongiBoundaryFeature) => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const temp = L.geoJSON(feature as unknown as GeoJSON.GeoJsonObject);
    const bounds = temp.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [28, 28], animate: true });
    }
  };

  useEffect(() => {
    if (!focusedPointId) return;
    const found = allPoints.find((pt) => pt.id === focusedPointId);
    if (found) {
      focusPoint(found, 12);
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
      {/* Top SiPongi Template Header + Layer Controls */}
      <div className={`${compact ? 'p-2.5' : 'p-3'} bg-slate-900 text-white border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs`}>
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-orange-500 text-white flex items-center justify-center shadow-xs shrink-0">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-white leading-tight">
                Templat Peta SiPongi+ · Pulau Kalimantan
              </span>
              <a
                href={SIPONGI_PETA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-300 hover:text-amber-200 hover:underline"
              >
                <span>sipongi.gakkum.kehutanan.go.id/peta</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>
            <span className="text-[10px] text-slate-300">
              {allPoints.length} titik aktif · Poligon batas {provinsiGeoJson?.features.length || 5} Provinsi &amp;{' '}
              {kabupatenGeoJson?.features.length || 56} Kab/Kota Kalimantan
              {boundariesLoading ? ' (Memuat batas wilayah...)' : ''}
            </span>
          </div>
        </div>

        {/* Layer Visibility Checkboxes */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <label className="flex items-center gap-1.5 cursor-pointer font-medium text-slate-100 bg-slate-800/90 px-2 py-1 rounded-md border border-slate-700 hover:border-amber-400/70 transition-colors text-[11px]">
            <input
              type="checkbox"
              checked={showProvinsiPolygon}
              onChange={(e) => setShowProvinsiPolygon(e.target.checked)}
              className="rounded text-amber-500 focus:ring-amber-500"
            />
            <span>Poligon Provinsi</span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer font-medium text-slate-100 bg-slate-800/90 px-2 py-1 rounded-md border border-slate-700 hover:border-emerald-400/70 transition-colors text-[11px]">
            <input
              type="checkbox"
              checked={showKabupatenPolygon}
              onChange={(e) => setShowKabupatenPolygon(e.target.checked)}
              className="rounded text-emerald-500 focus:ring-emerald-500"
            />
            <span>Poligon Kab/Kota</span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer font-medium text-slate-100 bg-slate-800/90 px-2 py-1 rounded-md border border-slate-700 hover:border-emerald-400/70 transition-colors text-[11px]">
            <input
              type="checkbox"
              checked={highlightKatingan}
              onChange={(e) => setHighlightKatingan(e.target.checked)}
              className="rounded text-emerald-500 focus:ring-emerald-500"
            />
            <span>Sorot Katingan</span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer font-medium text-slate-100 bg-slate-800/90 px-2 py-1 rounded-md border border-slate-700 hover:border-orange-400/70 transition-colors text-[11px]">
            <input
              type="checkbox"
              checked={showHotspot}
              onChange={(e) => onToggleHotspot(e.target.checked)}
              className="rounded text-orange-500 focus:ring-orange-500"
            />
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 border border-white inline-block shrink-0" />
            <span>Hotspot ({hotspot.length})</span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer font-medium text-slate-100 bg-slate-800/90 px-2 py-1 rounded-md border border-slate-700 hover:border-sky-400/70 transition-colors text-[11px]">
            <input
              type="checkbox"
              checked={showAir}
              onChange={(e) => onToggleAir(e.target.checked)}
              className="rounded text-sky-500 focus:ring-sky-500"
            />
            <MapCategoryIcon category="air" size={13} className="shrink-0" />
            <span>Air ({titikAir.length})</span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer font-medium text-slate-100 bg-slate-800/90 px-2 py-1 rounded-md border border-slate-700 hover:border-emerald-400/70 transition-colors text-[11px]">
            <input
              type="checkbox"
              checked={showSampah}
              onChange={(e) => onToggleSampah(e.target.checked)}
              className="rounded text-emerald-500 focus:ring-emerald-500"
            />
            <MapCategoryIcon category="sampah" size={13} className="shrink-0" />
            <span>Sampah ({pelayananSampah.length})</span>
          </label>
        </div>
      </div>

      {/* Main Map Canvas */}
      <div
        className={`relative w-full bg-slate-900 ${
          isFullscreen
            ? 'flex-1 min-h-[420px]'
            : compact
            ? 'h-[390px] sm:h-[420px]'
            : 'h-[520px] sm:h-[580px]'
        }`}
      >
        {/* Floating Top Controls: Search + SiPongi Basemap Switcher */}
        <div className="absolute top-2.5 inset-x-2.5 z-[500] flex flex-wrap items-start justify-between gap-2 pointer-events-none">
          <div className={`pointer-events-auto w-full ${compact && !isFullscreen ? 'sm:w-56' : 'sm:w-80'}`}>
            <div className="bg-white/95 backdrop-blur-xs rounded-lg shadow-lg border border-slate-200/90 flex items-center px-2.5 py-1.5 gap-2">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setShowSearchDropdown(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSearchDropdown(true);
                }}
                placeholder="Cari kabupaten, provinsi, atau titik api..."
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
              <div className="mt-1.5 bg-white rounded-lg shadow-xl border border-slate-200 max-h-64 overflow-y-auto divide-y divide-slate-100">
                <div className="px-3 py-1.5 bg-slate-50 flex items-center justify-between text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  <span>Hasil Wilayah &amp; Lokasi</span>
                  <button
                    type="button"
                    onClick={() => setShowSearchDropdown(false)}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    Tutup
                  </button>
                </div>
                {boundarySearchMatches.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      focusBoundaryFeature(b.feature);
                      setShowSearchDropdown(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-emerald-50/70 flex items-start gap-2.5 transition-colors"
                  >
                    <Layers className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-800 truncate">{b.label}</div>
                      <div className="text-[11px] text-emerald-700 truncate">{b.subLabel}</div>
                    </div>
                  </button>
                ))}
                {searchResults.length === 0 && boundarySearchMatches.length === 0 ? (
                  <div className="px-3 py-3 text-xs text-slate-500 text-center">
                    Tidak ada wilayah atau titik yang cocok dengan "{searchQuery}"
                  </div>
                ) : (
                  searchResults.map((pt) => (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => {
                        focusPoint(pt, 12);
                        setShowSearchDropdown(false);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-slate-50 flex items-start gap-2.5 transition-colors"
                    >
                      <MapCategoryIcon category={pt.category} size={16} className="mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-800 truncate">{pt.title}</div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {pt.subtitle} · {pt.badgeText}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Basemap Switcher (Sesuai SiPongi+: World Imagery, Shaded Relief, OSM) */}
          <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap justify-end ml-auto">
            <div className="bg-white/95 backdrop-blur-xs rounded-lg shadow-lg border border-slate-200/90 p-0.5 flex items-center text-[11px] font-semibold">
              {(
                [
                  { id: 'imagery', label: 'Satelit (SiPongi)' },
                  { id: 'relief', label: 'Relief' },
                  { id: 'roadmap', label: 'Peta Jalan' }
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setBasemap(mode.id)}
                  className={`${compact && !isFullscreen ? 'px-2 py-1' : 'px-2.5 py-1.5'} rounded-md transition-colors cursor-pointer ${
                    basemap === mode.id
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowBoundaryLabels((prev) => !prev)}
              className={`px-2.5 py-1.5 rounded-lg shadow-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                showBoundaryLabels
                  ? 'bg-emerald-600 text-white border-emerald-700'
                  : 'bg-white text-slate-700 border-slate-200/90 hover:bg-slate-50'
              }`}
              title="Tampilkan / Sembunyikan Label Wilayah"
            >
              Label Wilayah
            </button>

            <button
              type="button"
              onClick={() => handleJumpPreset(KALIMANTAN_CENTER, 6)}
              className="bg-white hover:bg-slate-50 text-slate-700 p-1.5 rounded-lg shadow-lg border border-slate-200/90 transition-colors cursor-pointer"
              title="Reset Kamera ke Seluruh Pulau Kalimantan"
            >
              <LocateFixed className="w-4 h-4 text-emerald-700" />
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              className="bg-white hover:bg-slate-50 text-slate-700 p-1.5 rounded-lg shadow-lg border border-slate-200/90 transition-colors cursor-pointer"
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

        {/* Floating Bottom-Left Region Focus Presets */}
        <div className={`${compact && !isFullscreen ? 'hidden' : 'hidden md:flex'} absolute bottom-5 left-3 z-[500] bg-white/95 backdrop-blur-xs rounded-lg shadow-lg border border-slate-200/90 p-1 items-center gap-1 flex-wrap max-w-[75%]`}>
          <span className="px-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <Compass className="w-3 h-3 text-emerald-600" />
            Wilayah:
          </span>
          {SIPONGI_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleJumpPreset(preset.center, preset.zoom)}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                preset.id === 'katingan'
                  ? 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 font-semibold'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Floating Compact Legend Card (Bottom-Left above presets on non-compact) */}
        {!compact && (
          <div className="hidden lg:block absolute bottom-16 left-3 z-[500] bg-slate-900/88 backdrop-blur-xs text-white rounded-lg border border-slate-700/80 px-3 py-2 text-[10px] shadow-lg space-y-1">
            <div className="font-bold uppercase tracking-wider text-slate-300 text-[9px]">
              Legenda Templat SiPongi+
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-500 border border-white inline-block" />
                <span>Titik Api</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-0.5 bg-amber-300 inline-block" />
                <span>Batas Provinsi</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-0.5 border-t border-dashed border-slate-200 inline-block" />
                <span>Batas Kab/Kota</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-2.5 rounded-xs bg-emerald-500/30 border border-emerald-400 inline-block" />
                <span>Kab. Katingan</span>
              </span>
            </div>
          </div>
        )}

        {/* Leaflet Map Canvas */}
        <div ref={mapContainerRef} className="w-full h-full z-0" />
      </div>

      {/* Bottom Interactive Coordinate Picker & Status Bar */}
      <div className="p-3 bg-slate-50/90 border-t border-slate-200 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span>
            * Klik poligon wilayah untuk melihat detail batas, atau klik titik mana saja di peta untuk menyalin koordinat <b>Lat &amp; Lng</b>.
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
          Sumber Poligon &amp; Titik Api: SiPongi+ Gakkum Kehutanan
        </span>
      </div>
    </div>
  );
};
