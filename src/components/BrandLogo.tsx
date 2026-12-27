import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'lg';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({size = 'sm'}) => {
  // Enlarged another 20% from previous turn:
  // sm: 45px -> 54px icon, lg: 78px -> 94px icon
  const iconDim = size === 'lg' ? 94 : 54;
  const gradIdA = size === 'lg' ? 'spLogoGradALg' : 'spLogoGradASm';
  const gradIdB = size === 'lg' ? 'spLogoGradBLg' : 'spLogoGradBSm';

  return (
    <span
      className={`inline-flex items-center shrink-0 select-none ${
        size === 'lg' ? 'flex-col gap-3.5 text-center' : 'gap-2.5 sm:gap-3'
      }`}
    >
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0 drop-shadow-[0_4px_14px_rgba(91,141,239,0.28)]"
      >
        <defs>
          <linearGradient id={gradIdA} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5B8DEF" />
            <stop offset="100%" stopColor="#8B7CF6" />
          </linearGradient>
          <linearGradient id={gradIdB} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#5B8DEF" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="17" fill="#171A23" stroke={`url(#${gradIdA})`} strokeWidth="2.6" />
        <rect x="11" y="11" width="25" height="25" rx="6" fill={`url(#${gradIdA})`} />
        <rect x="26" y="26" width="27" height="27" rx="6" fill={`url(#${gradIdB})`} />
        <path d="M35.5 33L46 39.5L35.5 46V33Z" fill="#0F1117" />
        <circle cx="48" cy="15" r="3.5" fill="#38BDF8" />
      </svg>

      {size === 'lg' ? (
        <span className="flex flex-col items-center leading-none">
          <span className="text-[42px] sm:text-[50px] font-extrabold tracking-tight whitespace-nowrap">
            <span className="text-[#F3F5FA]">Slide</span>
            <span className="bg-gradient-to-r from-[#5B8DEF] via-[#8B7CF6] to-[#38BDF8] bg-clip-text text-transparent">
              Pulse
            </span>
          </span>
          <span className="mt-1.5 text-sm sm:text-base font-extrabold tracking-[0.26em] uppercase text-[#A6AFC4] whitespace-nowrap">
            Studio
          </span>
        </span>
      ) : (
        <span className="flex flex-col items-start justify-center leading-none min-w-0">
          <span className="text-[21px] sm:text-[24px] font-extrabold tracking-tight whitespace-nowrap">
            <span className="text-[#F3F5FA]">Slide</span>
            <span className="bg-gradient-to-r from-[#5B8DEF] via-[#8B7CF6] to-[#38BDF8] bg-clip-text text-transparent">
              Pulse
            </span>
          </span>
          <span className="mt-0.5 text-[11px] sm:text-[12px] font-extrabold tracking-[0.22em] uppercase text-[#A6AFC4] whitespace-nowrap">
            Studio
          </span>
        </span>
      )}
    </span>
  );
};
