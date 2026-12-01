import React, { useState } from 'react';
import { TitikPantauAir, TitikHotspotKarhutla, TitikPelayananSampah, UsahaLB3 } from '../../types/dlh';
import { MapPin, Layers, Info } from 'lucide-react';

interface KatinganMapSvgProps {
  titikAir: TitikPantauAir[];
  hotspot: TitikHotspotKarhutla[];
  pelayananSampah: TitikPelayananSampah[];
  usahaLb3: UsahaLB3[];
  selectedKecamatan: string;
}

export const KatinganMapSvg: React.FC<KatinganMapSvgProps> = ({
  titikAir,
  hotspot,
  pelayananSampah,
  usahaLb3,
  selectedKecamatan
}) => {
  const [activePin, setActivePin] = useState<{
    nama: string;
    tipe: string;
    keterangan: string;
    color: string;
  } | null>(null);

  // The 5 issue categories matching the reference screenshot
  const legendItems = [
    { label: 'Kualitas Air', color: '#0ea5e9', bg: 'bg-[#0ea5e9]', count: titikAir.length },
    { label: 'Kualitas Udara', color: '#f97316', bg: 'bg-[#f97316]', count: 4 },
    { label: 'Persampahan', color: '#16a34a', bg: 'bg-[#16a34a]', count: pelayananSampah.length },
    { label: 'Limbah B3', color: '#dc2626', bg: 'bg-[#dc2626]', count: usahaLb3.length },
    { label: 'Titik Pengawasan', color: '#eab308', bg: 'bg-[#eab308]', count: hotspot.length + 3 },
  ];

  // Specific representative map markers positioned on Katingan's geographic silhouette
  const mapPoints = [
    // Hulu (North)
    { x: 135, y: 70, tipe: 'Kualitas Air', nama: 'Sungai Samba Hulu', keterangan: 'Pemantauan IKA 68.10 (Baku Mutu)', color: '#0ea5e9' },
    { x: 155, y: 110, tipe: 'Titik Pengawasan', nama: 'TN Bukit Baka Bukit Raya', keterangan: 'Pengawasan Vegetasi & Konservasi', color: '#eab308' },
    // Tengah (Middle)
    { x: 140, y: 170, tipe: 'Limbah B3', nama: 'PKS PT. Katingan Indah Utama', keterangan: 'TPS LB3 Berizin & Pengolahan Sludge', color: '#dc2626' },
    { x: 115, y: 195, tipe: 'Kualitas Udara', nama: 'Kawasan Pasar Kereng Pangi', keterangan: 'Uji Ambien PM10 & SO2 (Baik)', color: '#f97316' },
    { x: 160, y: 220, tipe: 'Persampahan', nama: 'TPS 3R Kasongan Sejahtera', keterangan: 'Pengurangan 3R & Pengangkutan', color: '#16a34a' },
    // Kasongan / Hilir
    { x: 125, y: 245, tipe: 'Kualitas Air', nama: 'Jembatan Kasongan Hilir', keterangan: 'Titik Pantau Utama Sungai Katingan', color: '#0ea5e9' },
    { x: 145, y: 255, tipe: 'Kualitas Udara', nama: 'Kawasan Perkantoran Kasongan', keterangan: 'IKU 91.20 (Sangat Baik)', color: '#f97316' },
    { x: 165, y: 280, tipe: 'Titik Pengawasan', nama: 'Posko Patroli Gambut Hampalit', keterangan: 'Pengawasan Karhutla Terpadu', color: '#eab308' },
    // Kamipang & Mendawai (South)
    { x: 140, y: 320, tipe: 'Persampahan', nama: 'TPA Telangkah Sanitary Landfill', keterangan: 'Volume Masuk 1.250 M³/Bulan', color: '#16a34a' },
    { x: 175, y: 350, tipe: 'Titik Pengawasan', nama: 'Titik Pantau Rawa Kamipang', keterangan: 'Satelit Groundcheck Karhutla', color: '#eab308' },
    { x: 150, y: 395, tipe: 'Limbah B3', nama: 'RSUD Mas Amsyar Kasongan', keterangan: 'TPS Limbah Medis B3 Berizin', color: '#dc2626' },
  ];

  return (
    <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-2">
      {/* Map Graphic representing Kabupaten Katingan silhouette */}
      <div className="relative w-full max-w-[280px] h-[360px] flex items-center justify-center">
        <svg viewBox="0 0 260 440" className="w-full h-full drop-shadow-sm select-none" fill="none">
          {/* Subtle Outer Glow / Shadow */}
          <path
            d="M 120 20 
               C 150 15, 175 35, 180 65 
               C 185 95, 195 120, 185 150 
               C 180 170, 190 200, 180 230 
               C 175 255, 185 280, 175 310 
               C 165 340, 180 375, 170 410 
               C 155 425, 135 430, 115 415 
               C 95 395, 105 360, 95 330 
               C 85 305, 95 270, 90 240 
               C 85 210, 100 180, 95 150 
               C 90 120, 105 85, 95 55 
               C 95 35, 105 20, 120 20 Z"
            fill="#4ade80"
            opacity="0.3"
            transform="scale(1.02) translate(-3, -3)"
          />

          {/* Kabupaten Katingan Shape (Green Polygon / Path) */}
          <path
            d="M 120 20 
               C 150 15, 175 35, 180 65 
               C 185 95, 195 120, 185 150 
               C 180 170, 190 200, 180 230 
               C 175 255, 185 280, 175 310 
               C 165 340, 180 375, 170 410 
               C 155 425, 135 430, 115 415 
               C 95 395, 105 360, 95 330 
               C 85 305, 95 270, 90 240 
               C 85 210, 100 180, 95 150 
               C 90 120, 105 85, 95 55 
               C 95 35, 105 20, 120 20 Z"
            fill="#22c55e"
            stroke="#15803d"
            strokeWidth="3"
            strokeLinejoin="round"
          />

          {/* Internal sub-district division lines (soft dashed) */}
          <path d="M 100 90 Q 140 85 180 95" stroke="#16a34a" strokeWidth="1.5" strokeDasharray="3 3" />
          <path d="M 95 160 Q 140 155 185 170" stroke="#16a34a" strokeWidth="1.5" strokeDasharray="3 3" />
          <path d="M 90 235 Q 135 240 180 230" stroke="#16a34a" strokeWidth="1.5" strokeDasharray="3 3" />
          <path d="M 95 310 Q 135 305 175 320" stroke="#16a34a" strokeWidth="1.5" strokeDasharray="3 3" />

          {/* Katingan River Vector Ribbon (Winding water artery) */}
          <path
            d="M 135 25 
               Q 145 60 140 90 
               T 135 150 
               Q 130 190 145 230 
               T 135 290 
               Q 125 340 145 380 
               L 142 418"
            stroke="#38bdf8"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
            opacity="0.9"
          />

          {/* District Name Watermarks matching screenshot */}
          <text x="145" y="100" fill="#14532d" fontSize="9" fontWeight="bold" opacity="0.6">Katingan Hulu</text>
          <text x="145" y="180" fill="#14532d" fontSize="9" fontWeight="bold" opacity="0.6">Katingan Tengah</text>
          <text x="150" y="248" fill="#14532d" fontSize="10" fontWeight="extrabold" opacity="0.75">Kasongan</text>
          <text x="148" y="260" fill="#14532d" fontSize="8" opacity="0.6">Tewang Sangalang</text>
          <text x="148" y="270" fill="#14532d" fontSize="8" opacity="0.6">Garing</text>
          <text x="155" y="380" fill="#14532d" fontSize="9" fontWeight="bold" opacity="0.6">Kamipang</text>

          {/* Markers / Pins */}
          {mapPoints.map((pt, idx) => (
            <g
              key={idx}
              className="cursor-pointer transition-transform hover:scale-125"
              onClick={() => setActivePin(pt)}
              onMouseEnter={() => setActivePin(pt)}
            >
              {/* Outer pin marker shape */}
              <circle cx={pt.x} cy={pt.y} r="8.5" fill={pt.color} stroke="#ffffff" strokeWidth="2" filter="drop-shadow(0 2px 3px rgba(0,0,0,0.3))" />
              <circle cx={pt.x} cy={pt.y} r="3" fill="#ffffff" />
            </g>
          ))}
        </svg>

        {/* Floating tooltip when pin clicked/hovered */}
        {activePin && (
          <div className="absolute bottom-2 left-2 right-2 bg-slate-900/95 text-white p-2.5 rounded-lg text-[11px] shadow-lg border border-slate-700 animate-in fade-in">
            <div className="flex items-center justify-between font-bold mb-0.5">
              <span style={{ color: activePin.color }}>{activePin.tipe}</span>
              <button onClick={() => setActivePin(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <div className="font-semibold text-white truncate">{activePin.nama}</div>
            <div className="text-slate-300 text-[10px]">{activePin.keterangan}</div>
          </div>
        )}
      </div>

      {/* Legend on the right side - matching reference screenshot exactly */}
      <div className="w-full md:w-48 space-y-2.5 text-xs">
        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
          Kategori Isu
        </div>

        {legendItems.map((item, idx) => (
          <div key={idx} className="flex items-center gap-2.5 text-slate-700 font-medium">
            <span
              className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-xs truncate">{item.label}</span>
          </div>
        ))}

        <div className="pt-3 border-t border-slate-100 text-[10px] text-slate-400">
          {selectedKecamatan !== 'Semua Kecamatan' ? `Kecamatan: ${selectedKecamatan}` : 'Seluruh DAS Sungai Katingan'}
        </div>
      </div>
    </div>
  );
};
