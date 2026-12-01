import React, { useState } from 'react';

interface KatinganEmblemProps {
  className?: string;
  alt?: string;
}

export const KatinganEmblem: React.FC<KatinganEmblemProps> = ({
  className = 'w-10 h-12',
  alt = 'Lambang Resmi Kabupaten Katingan'
}) => {
  const [hasError, setHasError] = useState(false);

  // Path to the authentic official emblem with transparent background
  const logoSrc = '/assets/aistudio/Lambang_Kabupaten_Katingan_transparan.png';

  if (hasError) {
    // Elegant SVG fallback in case of loading issues
    return (
      <div className={`relative flex items-center justify-center shrink-0 ${className}`}>
        <svg viewBox="0 0 100 120" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M50 3 C80 3 95 18 95 40 C95 78 50 115 50 115 C50 115 5 78 5 40 C5 18 20 3 50 3 Z"
            fill="#0d5c3a"
            stroke="#facc15"
            strokeWidth="4"
          />
          <path
            d="M50 10 C75 10 88 22 88 42 C88 73 50 105 50 105 C50 105 12 73 12 42 C12 22 25 10 50 10 Z"
            fill="#dc2626"
            stroke="#facc15"
            strokeWidth="2.5"
          />
          <path d="M50 22 L65 48 L58 48 L65 72 L35 72 L42 48 L35 48 Z" fill="#facc15" />
          <circle cx="50" cy="46" r="6" fill="#ffffff" />
        </svg>
      </div>
    );
  }

  return (
    <div className={`relative flex items-center justify-center shrink-0 ${className}`}>
      <img
        src={logoSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="w-full h-full object-contain filter drop-shadow-md select-none"
      />
    </div>
  );
};
