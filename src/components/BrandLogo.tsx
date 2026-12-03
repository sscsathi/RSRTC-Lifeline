import React from 'react';

interface BrandLogoProps {
  /** Compact height in pixels for the icon badge (32–40px recommended) */
  size?: 'sm' | 'md';
  showSubtitle?: boolean;
  animateBadge?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showSubtitle = false,
  animateBadge = false,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const streakGradId = `qbStreakGrad-${uid}`;
  const badgeClipId = `qbBadgeClip-${uid}`;

  const iconHeightClass = size === 'sm' ? 'h-8 w-auto' : 'h-8 sm:h-9 w-auto';
  const titleSizeClass =
    size === 'sm' ? 'text-[17px] leading-none' : 'text-[18px] sm:text-[21px] leading-none';

  return (
    <span className="inline-flex items-center gap-1.5 sm:gap-2 select-none shrink-0">
      {/* Glowing White Badge Bus Emblem with Magenta & Gold Speed Streaks */}
      <svg
        viewBox="0 0 144 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconHeightClass} shrink-0 drop-shadow-[0_0_10px_rgba(255,224,178,0.55)]${animateBadge ? ' rsrtc-bus-drive-in' : ''}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={streakGradId} x1="0" y1="50" x2="34" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="0.98" />
          </linearGradient>
          <clipPath id={badgeClipId}>
            <rect x="18" y="8" width="118" height="80" rx="18" />
          </clipPath>
        </defs>

        {/* Outer Speed Streaks trailing on the left */}
        <path
          d="M6 41L24 39.5V42.5L6 41Z"
          fill={`url(#${streakGradId})`}
        />
        <path
          d="M1 52L24 50.2V53.8L1 52Z"
          fill={`url(#${streakGradId})`}
        />
        <path
          d="M8 62.5L24 61.2V63.8L8 62.5Z"
          fill={`url(#${streakGradId})`}
        />

        {/* Crisp White Rounded Badge with Subtle Border */}
        <rect
          x="18"
          y="8"
          width="118"
          height="80"
          rx="18"
          fill="#FFFFFF"
          stroke="#F8BBD0"
          strokeOpacity="0.7"
          strokeWidth="1.5"
        />

        {/* Deep Magenta/Crimson Bus Silhouette + Magenta/Gold Speed Dashes */}
        <g clipPath={`url(#${badgeClipId})`}>
          {/* Bus Outer Shell Outline */}
          <path
            d="M16 25H106C116 25 123 31 125 41L128.5 60C129.5 66 125.5 72 119 72H106"
            stroke="#B5125A"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Side Mirror Arm */}
          <path
            d="M123 36H129C131 36 132 37.5 132.5 40L133.5 46"
            stroke="#B5125A"
            strokeWidth="3.6"
            strokeLinecap="round"
          />

          {/* Bus Upper Window Band */}
          <path
            d="M23 33C23 30.8 24.8 29 27 29H54.5V45H27C24.8 45 23 43.2 23 41V33Z"
            fill="#BE185D"
          />
          <path
            d="M60.5 29H104C111.5 29 116.5 33 118.2 40.5L121.5 55.5C121.9 57.5 120.2 58.5 118.3 58C107 55 98 48 89 45.5H60.5V29Z"
            fill="#BE185D"
          />

          {/* Front Headlight Accent */}
          <path
            d="M116 63.5C119.5 64 122.5 63.2 124.5 61.5"
            stroke="#F59E0B"
            strokeWidth="3.4"
            strokeLinecap="round"
          />

          {/* Clean Horizontal Speed Lines in Magenta & Gold */}
          <path
            d="M18 50.5H46"
            stroke="#BE185D"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M20 56.5H68"
            stroke="#F59E0B"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <path
            d="M18 62.5H39"
            stroke="#B5125A"
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          {/* Lower Chassis Line Segments */}
          <path
            d="M18 72H27"
            stroke="#B5125A"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M47 72H86"
            stroke="#B5125A"
            strokeWidth="4.2"
            strokeLinecap="round"
          />

          {/* Rear Wheel */}
          <circle
            cx="37"
            cy="72"
            r="9.5"
            fill="#FFFFFF"
            stroke="#B5125A"
            strokeWidth="4.2"
          />
          <circle cx="37" cy="72" r="3.4" fill="#F59E0B" />

          {/* Front Wheel */}
          <circle
            cx="96"
            cy="72"
            r="9.5"
            fill="#FFFFFF"
            stroke="#B5125A"
            strokeWidth="4.2"
          />
          <circle cx="96" cy="72" r="3.4" fill="#F59E0B" />
        </g>
      </svg>

      {/* Brand Wordmark matching the attached typography */}
      <span className="flex flex-col justify-center min-w-0">
        <span className={`${titleSizeClass} tracking-tight whitespace-nowrap flex items-baseline gap-1.5`}>
          <span className="font-extrabold text-white">QuickBus</span>
          <span className="font-semibold text-[#FFB566]">India</span>
        </span>
        {showSubtitle && (
          <span className="text-[8.5px] sm:text-[9px] font-medium tracking-[0.22em] text-white/85 uppercase whitespace-nowrap mt-1 leading-none">
            TIMETABLE &amp; ROUTE GUIDE
          </span>
        )}
      </span>
    </span>
  );
};
