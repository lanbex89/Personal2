export const BRAND_LOGO_URL =
  '/assets/aistudio/file_00000000cc5092109e8068b93c244047_0e9331c5.png';

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export function BrandLogo({ className = 'h-9 w-9', alt = 'لوگوی Lanbex VPN' }: BrandLogoProps) {
  return (
    <img
      src={BRAND_LOGO_URL}
      alt={alt}
      referrerPolicy="no-referrer"
      className={`shrink-0 rounded-[22%] object-cover shadow-md shadow-red-950/25 ring-1 ring-white/15 ${className}`}
    />
  );
}
