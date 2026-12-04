interface BrandLogoProps {
  brand: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function BrandLogo({ brand, size = 'md', className = '' }: BrandLogoProps) {
  const dim = size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-9 h-9' : 'w-6 h-6';
  const key = brand.trim().toLowerCase();

  if (key === 'chevrolet') {
    return (
      <svg viewBox="0 0 36 24" className={`${dim} shrink-0 ${className}`} aria-hidden="true">
        <path
          d="M2 10h9l2-4h10l2 4h9l-2 4h-9l-2 4H11l-2-4H2l2-4z"
          fill="#D97706"
          stroke="#0B192C"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M13 8.5h10l1.2 3.5-1.2 3.5H13L11.8 12 13 8.5z" fill="#FBBF24" />
      </svg>
    );
  }

  if (key === 'bmw' || key === 'bmw motorrad') {
    return (
      <svg viewBox="0 0 32 32" className={`${dim} shrink-0 ${className}`} aria-hidden="true">
        <circle cx="16" cy="16" r="14" fill="#0B192C" stroke="#94A3B8" strokeWidth="1.5" />
        <circle cx="16" cy="16" r="9.5" fill="#FFFFFF" stroke="#0B192C" strokeWidth="1" />
        <path d="M16 6.5 A9.5 9.5 0 0 0 6.5 16 L16 16 Z" fill="#1D4ED8" />
        <path d="M16 25.5 A9.5 9.5 0 0 0 25.5 16 L16 16 Z" fill="#1D4ED8" />
        <line x1="16" y1="6.5" x2="16" y2="25.5" stroke="#0B192C" strokeWidth="1" />
        <line x1="6.5" y1="16" x2="25.5" y2="16" stroke="#0B192C" strokeWidth="1" />
      </svg>
    );
  }

  if (key === 'mercedes-benz') {
    return (
      <svg viewBox="0 0 32 32" className={`${dim} shrink-0 ${className}`} aria-hidden="true">
        <circle cx="16" cy="16" r="13.5" fill="#F8FAFC" stroke="#0B192C" strokeWidth="2" />
        <path d="M16 3 L18 15 L27.5 23 L16 18 L4.5 23 L14 15 Z" fill="#0B192C" />
      </svg>
    );
  }

  if (key === 'byd') {
    return (
      <svg viewBox="0 0 36 24" className={`${dim} shrink-0 ${className}`} aria-hidden="true">
        <rect x="1.5" y="3" width="33" height="18" rx="9" fill="#0B192C" stroke="#2563EB" strokeWidth="1.5" />
        <text x="18" y="15.5" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700" fontFamily="sans-serif" letterSpacing="1">
          BYD
        </text>
      </svg>
    );
  }

  if (key === 'toyota') {
    return (
      <svg viewBox="0 0 36 24" className={`${dim} shrink-0 ${className}`} aria-hidden="true">
        <ellipse cx="18" cy="12" rx="15" ry="10" fill="none" stroke="#B91C1C" strokeWidth="2" />
        <ellipse cx="18" cy="12" rx="4.5" ry="9" fill="none" stroke="#B91C1C" strokeWidth="1.8" />
        <ellipse cx="18" cy="8.5" rx="9" ry="3.2" fill="none" stroke="#B91C1C" strokeWidth="1.8" />
      </svg>
    );
  }

  if (key === 'kia') {
    return (
      <svg viewBox="0 0 36 24" className={`${dim} shrink-0 ${className}`} aria-hidden="true">
        <rect x="1.5" y="3" width="33" height="18" rx="4" fill="#0B192C" />
        <path d="M8 17 V7 M8 12 L14 7 M10.5 10.5 L15 17 M18 7 V17 M21 17 L25 7 L29 17" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (key === 'hyundai') {
    return (
      <svg viewBox="0 0 36 24" className={`${dim} shrink-0 ${className}`} aria-hidden="true">
        <ellipse cx="18" cy="12" rx="15.5" ry="9.5" fill="#1E3A8A" stroke="#0B192C" strokeWidth="1.5" />
        <path d="M11 17 L14.5 7 M21.5 17 L25 7 M12.5 12.5 C16 11 20 13 23.5 11.5" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (key === 'volkswagen') {
    return (
      <svg viewBox="0 0 32 32" className={`${dim} shrink-0 ${className}`} aria-hidden="true">
        <circle cx="16" cy="16" r="13.5" fill="#1E3A8A" stroke="#0B192C" strokeWidth="1.5" />
        <path d="M9.5 7.5 L14 17 L16 13 L18 17 L22.5 7.5 M8.5 12 L13.5 24.5 L16 18.5 L18.5 24.5 L23.5 12" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (key === 'audi') {
    return (
      <svg viewBox="0 0 40 20" className={`${dim} shrink-0 ${className}`} aria-hidden="true">
        <circle cx="8.5" cy="10" r="5" fill="none" stroke="#0B192C" strokeWidth="1.7" />
        <circle cx="16" cy="10" r="5" fill="none" stroke="#0B192C" strokeWidth="1.7" />
        <circle cx="23.5" cy="10" r="5" fill="none" stroke="#0B192C" strokeWidth="1.7" />
        <circle cx="31" cy="10" r="5" fill="none" stroke="#0B192C" strokeWidth="1.7" />
      </svg>
    );
  }

  if (key === 'caterpillar') {
    return (
      <svg viewBox="0 0 36 24" className={`${dim} shrink-0 ${className}`} aria-hidden="true">
        <rect x="1.5" y="3" width="33" height="18" rx="4" fill="#0B192C" />
        <polygon points="18,14 14,20 22,20" fill="#FACC15" />
        <text x="18" y="13.5" textAnchor="middle" fill="#FACC15" fontSize="9" fontWeight="800" fontFamily="sans-serif">
          CAT
        </text>
      </svg>
    );
  }

  if (key === 'jcb') {
    return (
      <svg viewBox="0 0 36 24" className={`${dim} shrink-0 ${className}`} aria-hidden="true">
        <rect x="1.5" y="3" width="33" height="18" rx="4" fill="#EAB308" stroke="#0B192C" strokeWidth="1.5" />
        <text x="18" y="15.5" textAnchor="middle" fill="#0B192C" fontSize="9.5" fontWeight="800" fontFamily="sans-serif">
          JCB
        </text>
      </svg>
    );
  }

  if (key === 'man' || key === 'scania' || key === 'daf' || key === 'volvo') {
    return (
      <svg viewBox="0 0 36 24" className={`${dim} shrink-0 ${className}`} aria-hidden="true">
        <rect x="1.5" y="3" width="33" height="18" rx="4" fill="#1E293B" stroke="#3B82F6" strokeWidth="1.2" />
        <text x="18" y="15" textAnchor="middle" fill="#FFFFFF" fontSize="7.5" fontWeight="700" fontFamily="sans-serif">
          {brand.slice(0, 5).toUpperCase()}
        </text>
      </svg>
    );
  }

  if (key === 'tesla') {
    return (
      <svg viewBox="0 0 32 32" className={`${dim} shrink-0 ${className}`} aria-hidden="true">
        <circle cx="16" cy="16" r="13.5" fill="#B91C1C" />
        <path d="M8 10 C12 8.5 20 8.5 24 10 L23 12.5 C19.5 11.5 18 11.5 17.5 12 L16 25 L14.5 12 C14 11.5 12.5 11.5 9 12.5 Z" fill="#FFFFFF" />
      </svg>
    );
  }

  if (key === 'honda' || key === 'yamaha') {
    return (
      <svg viewBox="0 0 32 32" className={`${dim} shrink-0 ${className}`} aria-hidden="true">
        <rect x="3" y="3" width="26" height="26" rx="6" fill={key === 'honda' ? '#B91C1C' : '#1D4ED8'} />
        <text x="16" y="20.5" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="800" fontFamily="sans-serif">
          {key === 'honda' ? 'H' : 'Y'}
        </text>
      </svg>
    );
  }

  // Fallback geometric monogram for other brands
  const initials =
    key === 'other brands'
      ? '••'
      : brand
          .trim()
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
          .slice(0, 2)
          .toUpperCase() || 'HA';

  return (
    <span
      className={`${dim} rounded-md bg-slate-100 border border-slate-300 text-[#0B192C] font-mono text-[10px] font-bold inline-flex items-center justify-center shrink-0 ${className}`}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
