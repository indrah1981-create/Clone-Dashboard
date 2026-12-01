import React from 'react';

export type MapMarkerCategory = 'air' | 'hotspot' | 'sampah';

/**
 * Pure SVG markup strings for Leaflet L.divIcon and HTML popups.
 */
export function getMapCategorySvgString(category: MapMarkerCategory, size = 24): string {
  if (category === 'sampah') {
    // Gambar Truk Sampah (Garbage Truck)
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32" fill="none">
      <!-- Compactor body -->
      <rect x="2" y="9" width="17" height="12" rx="2" fill="#059669" stroke="#064e3b" stroke-width="1.3"/>
      <path d="M5 12H16M5 15.5H16" stroke="#a7f3d0" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M2 18.5H19" stroke="#047857" stroke-width="1.4"/>
      <!-- Truck cab -->
      <path d="M19 12H25.2C26.1 12 26.9 12.5 27.3 13.3L29.5 17.3C29.8 17.8 30 18.4 30 19V21H19V12Z" fill="#10b981" stroke="#064e3b" stroke-width="1.3" stroke-linejoin="round"/>
      <!-- Windshield -->
      <path d="M21 13.8H25L27.2 17.5H21V13.8Z" fill="#e0f2fe" stroke="#065f46" stroke-width="0.9" stroke-linejoin="round"/>
      <!-- Headlight -->
      <rect x="28.2" y="18.3" width="1.6" height="1.5" rx="0.5" fill="#fde047"/>
      <!-- Chassis bar -->
      <rect x="2.5" y="21" width="27" height="2" rx="1" fill="#334155"/>
      <!-- Wheels -->
      <circle cx="8" cy="23.5" r="3" fill="#0f172a" stroke="#ffffff" stroke-width="1.1"/>
      <circle cx="8" cy="23.5" r="1.1" fill="#cbd5e1"/>
      <circle cx="24" cy="23.5" r="3" fill="#0f172a" stroke="#ffffff" stroke-width="1.1"/>
      <circle cx="24" cy="23.5" r="1.1" fill="#cbd5e1"/>
    </svg>`;
  }

  if (category === 'air') {
    // Gambar Tetesan Air (Water Droplet)
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32" fill="none">
      <!-- Outer ripple -->
      <ellipse cx="16" cy="26.5" rx="8.5" ry="2.2" fill="#bae6fd" stroke="#0284c7" stroke-width="1"/>
      <!-- Main droplet -->
      <path d="M16 4C16 4 7.5 14 7.5 19.5C7.5 24.2 11.3 27.5 16 27.5C20.7 27.5 24.5 24.2 24.5 19.5C24.5 14 16 4 16 4Z" fill="#0284c7" stroke="#075985" stroke-width="1.4" stroke-linejoin="round"/>
      <!-- Inner gradient layer -->
      <path d="M16 7.5C16 7.5 10.2 14.8 10.2 19.3C10.2 22.5 12.8 24.8 16 24.8C19.2 24.8 21.8 22.5 21.8 19.3C21.8 14.8 16 7.5 16 7.5Z" fill="#38bdf8"/>
      <!-- Gloss highlight -->
      <path d="M12.3 18.2C12.3 15.8 13.7 13.4 14.9 11.8" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="12.5" cy="21" r="1.1" fill="#e0f2fe"/>
    </svg>`;
  }

  // Titik Api (Titik bulat warna Orange saja)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32" fill="none">
    <circle cx="16" cy="16" r="11" fill="#f97316" stroke="#ffffff" stroke-width="2.5" />
    <circle cx="16" cy="16" r="11" stroke="#c2410c" stroke-width="1" />
  </svg>`;
}

interface MapCategoryIconProps {
  category: MapMarkerCategory;
  size?: number;
  className?: string;
}

export const MapCategoryIcon: React.FC<MapCategoryIconProps> = ({
  category,
  size = 24,
  className = ''
}) => {
  if (category === 'sampah') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        className={className}
        aria-label="Ikon Truk Sampah"
      >
        <rect x="2" y="9" width="17" height="12" rx="2" fill="#059669" stroke="#064e3b" strokeWidth="1.3" />
        <path d="M5 12H16M5 15.5H16" stroke="#a7f3d0" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M2 18.5H19" stroke="#047857" strokeWidth="1.4" />
        <path
          d="M19 12H25.2C26.1 12 26.9 12.5 27.3 13.3L29.5 17.3C29.8 17.8 30 18.4 30 19V21H19V12Z"
          fill="#10b981"
          stroke="#064e3b"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path
          d="M21 13.8H25L27.2 17.5H21V13.8Z"
          fill="#e0f2fe"
          stroke="#065f46"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <rect x="28.2" y="18.3" width="1.6" height="1.5" rx="0.5" fill="#fde047" />
        <rect x="2.5" y="21" width="27" height="2" rx="1" fill="#334155" />
        <circle cx="8" cy="23.5" r="3" fill="#0f172a" stroke="#ffffff" strokeWidth="1.1" />
        <circle cx="8" cy="23.5" r="1.1" fill="#cbd5e1" />
        <circle cx="24" cy="23.5" r="3" fill="#0f172a" stroke="#ffffff" strokeWidth="1.1" />
        <circle cx="24" cy="23.5" r="1.1" fill="#cbd5e1" />
      </svg>
    );
  }

  if (category === 'air') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        className={className}
        aria-label="Ikon Tetesan Air"
      >
        <ellipse cx="16" cy="26.5" rx="8.5" ry="2.2" fill="#bae6fd" stroke="#0284c7" strokeWidth="1" />
        <path
          d="M16 4C16 4 7.5 14 7.5 19.5C7.5 24.2 11.3 27.5 16 27.5C20.7 27.5 24.5 24.2 24.5 19.5C24.5 14 16 4 16 4Z"
          fill="#0284c7"
          stroke="#075985"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M16 7.5C16 7.5 10.2 14.8 10.2 19.3C10.2 22.5 12.8 24.8 16 24.8C19.2 24.8 21.8 22.5 21.8 19.3C21.8 14.8 16 7.5 16 7.5Z"
          fill="#38bdf8"
        />
        <path
          d="M12.3 18.2C12.3 15.8 13.7 13.4 14.9 11.8"
          stroke="#ffffff"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="12.5" cy="21" r="1.1" fill="#e0f2fe" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-label="Titik Api Orange"
    >
      <circle cx="16" cy="16" r="11" fill="#f97316" stroke="#ffffff" strokeWidth="2.5" />
      <circle cx="16" cy="16" r="11" stroke="#c2410c" strokeWidth="1" />
    </svg>
  );
};
