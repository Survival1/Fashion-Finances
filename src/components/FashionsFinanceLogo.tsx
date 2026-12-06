import React from 'react';

interface FashionsFinanceLogoProps {
  className?: string; // Sizing of the icon wrapper (e.g., "w-10 h-10")
  mode?: 'light' | 'dark';
  withText?: boolean;
  inlineText?: boolean;
  textClassName?: string;
  subTextClassName?: string;
}

export default function FashionsFinanceLogo({
  className = "w-12 h-12",
  mode = "light",
  withText = false,
  inlineText = false,
  textClassName = "text-slate-900",
  subTextClassName = "text-rose-600"
}: FashionsFinanceLogoProps) {
  
  const logoIcon = (
    <div
      className={`shrink-0 rounded-xl p-[1px] flex items-center justify-center border transition-all overflow-hidden ${className} ${
        mode === 'dark'
          ? 'bg-slate-950/60 border-slate-800 shadow-inner'
          : 'bg-white border-slate-200/80 shadow-xs'
      }`}
    >
      <img
        src="/assets/aistudio/ff_gold_crown_logo.png"
        alt="Fashion Finances Logo"
        referrerPolicy="no-referrer"
        className={`w-full h-full object-contain select-none ${
          mode === 'dark'
            ? 'drop-shadow-[0_0_4px_rgba(234,179,8,0.28)]'
            : 'drop-shadow-[0_1px_1.5px_rgba(120,72,12,0.2)]'
        }`}
      />
    </div>
  );

  if (!withText) {
    return logoIcon;
  }

  if (inlineText) {
    return (
      <div className="flex items-center gap-2.5">
        {logoIcon}
        <div className="flex flex-col min-w-0">
          <span className={`font-display font-black text-sm tracking-widest leading-none ${textClassName}`}>
            FASHIONS
          </span>
          <span className={`font-display font-medium text-[9px] tracking-widest font-sans leading-none uppercase mt-0.5 ${subTextClassName}`}>
            FINANCE
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="text-center flex flex-col items-center justify-center">
      {logoIcon}
      <div className="mt-2.5">
        <h1 className={`font-display font-black text-base tracking-widest leading-none ${textClassName}`}>
          FASHIONS
        </h1>
        <h2 className={`font-display font-medium text-[10px] tracking-widest font-sans leading-none uppercase mt-1 ${subTextClassName}`}>
          FINANCE
        </h2>
      </div>
    </div>
  );
}
