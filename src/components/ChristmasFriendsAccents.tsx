import React from 'react';

/**
 * Minimalist champagne-gold line-art Christmas tree & sweeping ribbon curve
 * displayed softly on the left canvas margin of the "Mis Amigos" social page.
 */
export const ChristmasGoldTreeBackground: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none select-none hidden lg:block fixed left-0 top-[155px] w-[220px] xl:w-[270px] z-0 opacity-85"
  >
    <svg
      viewBox="0 0 260 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto"
    >
      {/* Top 5-point star */}
      <path
        d="M141 26L143.6 31.8L150 32.5L145.1 36.7L146.5 43L141 39.7L135.5 43L136.9 36.7L132 32.5L138.4 31.8L141 26Z"
        fill="#D8B36A"
      />
      {/* Stylized layered Christmas tree line art */}
      <path
        d="M141 44C135 55 127 65 117 72C126 73 134 73 141 72C148 73 156 73 165 72C155 65 147 55 141 44Z"
        stroke="#CFA55B"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M126 72C119 84 109 94 97 101C113 102 127 101 141 100C155 101 169 102 185 101C173 94 163 84 156 72"
        stroke="#CFA55B"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M112 101C103 114 91 124 78 131C100 133 121 132 141 130C161 132 182 133 204 131C191 124 179 114 170 101"
        stroke="#CFA55B"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Tree trunk */}
      <path
        d="M135 131V144M147 131V144"
        stroke="#CFA55B"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Graceful sweeping golden ribbon swoosh */}
      <path
        d="M-6 172C42 150 92 156 144 155C184 154 214 143 230 124"
        stroke="url(#goldSwooshGrad)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <defs>
        <linearGradient id="goldSwooshGrad" x1="-6" y1="172" x2="230" y2="124" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E4C687" stopOpacity="0.35" />
          <stop offset="55%" stopColor="#CFA55B" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#D8B36A" stopOpacity="0.7" />
        </linearGradient>
      </defs>
    </svg>
  </div>
);

/**
 * Dimensional Santa hat + delicate champagne-gold 4-point stars draped over the
 * top-right corner of the "Mis Amigos" header card.
 */
export const ChristmasSantaHatOverlay: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none select-none absolute -top-7 -right-4 sm:-right-8 z-20 flex items-start"
  >
    <svg
      width="124"
      height="96"
      viewBox="0 0 124 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-[96px] sm:w-[118px] h-auto drop-shadow-[0_6px_12px_rgba(15,23,42,0.12)]"
    >
      <defs>
        <linearGradient id="santaRedGrad" x1="20" y1="14" x2="78" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E62429" />
          <stop offset="55%" stopColor="#C8141E" />
          <stop offset="100%" stopColor="#940B14" />
        </linearGradient>
        <linearGradient id="santaRedHighlight" x1="24" y1="16" x2="60" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF6B6B" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#C8141E" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="furTrimGrad" x1="6" y1="30" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#F5F7FA" />
          <stop offset="100%" stopColor="#DCE2EA" />
        </linearGradient>
        <radialGradient id="pomGrad" cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#EFF2F6" />
          <stop offset="100%" stopColor="#D3DBE4" />
        </radialGradient>
      </defs>

      {/* Main curved red velvet hat body */}
      <path
        d="M18 33C26 13 48 9 62 21C73 30 78 46 77 61C71 58 64 56 59 57C56 44 48 35 37 33C29 31 23 32 18 33Z"
        fill="url(#santaRedGrad)"
      />
      {/* Soft top sheen on hat */}
      <path
        d="M24 27C32 14 48 12 60 22C65 26 69 32 71 39C62 28 49 21 35 23C30 24 26 25 24 27Z"
        fill="url(#santaRedHighlight)"
      />

      {/* Fluffy white fur brim hugging top-right card corner */}
      <path
        d="M11 32C15 24 27 25 39 30C51 35 61 44 65 53C67 58 63 63 57 62C46 59 35 52 24 46C15 41 8 38 11 32Z"
        fill="url(#furTrimGrad)"
        stroke="#E6EBF1"
        strokeWidth="1"
      />

      {/* Fluffy white pom-pom hanging on the right */}
      <circle cx="77" cy="65" r="10.5" fill="url(#pomGrad)" stroke="#E3E8EF" strokeWidth="0.9" />

      {/* Two delicate champagne-gold 4-point stars */}
      <path
        d="M99 20L101.4 27.6L109 30L101.4 32.4L99 40L96.6 32.4L89 30L96.6 27.6L99 20Z"
        fill="#E0BA6D"
      />
      <path
        d="M114 45L115.8 50.6L121.4 52.4L115.8 54.2L114 59.8L112.2 54.2L106.6 52.4L112.2 50.6L114 45Z"
        fill="#E0BA6D"
      />
    </svg>
  </div>
);
