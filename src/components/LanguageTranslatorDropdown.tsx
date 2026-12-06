import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import {
  SupportedLanguage,
  LANGUAGE_OPTIONS,
  LANGUAGE_CHANGE_EVENT,
  getStoredLanguage,
  notifyLanguageChange,
} from '../utils/pageTranslator';

interface LanguageTranslatorDropdownProps {
  compact?: boolean;
}

function LanguageFlagIcon({ code, className = 'w-5 h-3.5' }: { code: SupportedLanguage; className?: string }) {
  if (code === 'es') {
    return (
      <svg
        viewBox="0 0 24 16"
        className={`${className} rounded-[3px] shadow-[0_0_0_1px_rgba(15,23,42,0.12)] shrink-0`}
        aria-hidden="true"
      >
        <rect width="24" height="16" fill="#AA151B" />
        <rect y="4" width="24" height="8" fill="#F1BF00" />
        {/* Stylized Spanish coat of arms */}
        <g transform="translate(5.2, 5.4)">
          <rect x="0.8" y="1.1" width="2.8" height="3.2" rx="0.9" fill="#AA151B" />
          <rect x="0.8" y="1.1" width="1.4" height="1.6" fill="#C60B1E" />
          <rect x="2.2" y="1.1" width="1.4" height="1.6" fill="#F8FAFC" />
          <rect x="0.8" y="2.7" width="1.4" height="1.5" fill="#F1BF00" />
          <rect x="2.2" y="2.7" width="1.4" height="1.5" fill="#C60B1E" />
          <circle cx="2.2" cy="2.7" r="0.55" fill="#1D4ED8" />
          <rect x="0.1" y="1.3" width="0.45" height="3" fill="#CBD5E1" />
          <rect x="3.85" y="1.3" width="0.45" height="3" fill="#CBD5E1" />
          <path d="M1.1 1.0 L2.2 0.2 L3.3 1.0 Z" fill="#D97706" />
        </g>
      </svg>
    );
  }

  if (code === 'en') {
    return (
      <svg
        viewBox="0 0 24 16"
        className={`${className} rounded-[3px] shadow-[0_0_0_1px_rgba(15,23,42,0.12)] shrink-0`}
        aria-hidden="true"
      >
        <rect width="24" height="16" fill="#012169" />
        <path d="M0 0 L24 16 M24 0 L0 16" stroke="#FFFFFF" strokeWidth="3.2" />
        <path d="M0 0 L24 16 M24 0 L0 16" stroke="#C8102E" strokeWidth="1.6" />
        <path d="M12 0 V16 M0 8 H24" stroke="#FFFFFF" strokeWidth="5" />
        <path d="M12 0 V16 M0 8 H24" stroke="#C8102E" strokeWidth="3" />
      </svg>
    );
  }

  if (code === 'fr') {
    return (
      <svg
        viewBox="0 0 24 16"
        className={`${className} rounded-[3px] shadow-[0_0_0_1px_rgba(15,23,42,0.12)] shrink-0`}
        aria-hidden="true"
      >
        <rect width="8" height="16" fill="#002395" />
        <rect x="8" width="8" height="16" fill="#FFFFFF" />
        <rect x="16" width="8" height="16" fill="#ED2939" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 16"
      className={`${className} rounded-[3px] shadow-[0_0_0_1px_rgba(15,23,42,0.12)] shrink-0`}
      aria-hidden="true"
    >
      <rect width="24" height="5.33" fill="#000000" />
      <rect y="5.33" width="24" height="5.34" fill="#DD0000" />
      <rect y="10.67" width="24" height="5.33" fill="#FFCE00" />
    </svg>
  );
}

export default function LanguageTranslatorDropdown({ compact = false }: LanguageTranslatorDropdownProps) {
  const [currentLang, setCurrentLang] = useState<SupportedLanguage>(() => getStoredLanguage());
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleSync = (e: Event) => {
      const detailLang = (e as CustomEvent<{ lang?: SupportedLanguage }>).detail?.lang;
      if (detailLang) {
        setCurrentLang(detailLang);
      } else {
        setCurrentLang(getStoredLanguage());
      }
    };
    window.addEventListener(LANGUAGE_CHANGE_EVENT, handleSync);
    return () => window.removeEventListener(LANGUAGE_CHANGE_EVENT, handleSync);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const activeOption = LANGUAGE_OPTIONS.find((opt) => opt.code === currentLang) || LANGUAGE_OPTIONS[1];

  const handleSelect = (code: SupportedLanguage) => {
    setCurrentLang(code);
    setIsOpen(false);
    notifyLanguageChange(code);
  };

  return (
    <div ref={containerRef} className="relative shrink-0" data-no-translate="true">
      <button
        type="button"
        id="btn-header-language-translator"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`bg-white hover:bg-pink-50/60 border border-slate-200/90 hover:border-pink-300 text-slate-700 hover:text-pink-600 rounded-xl transition-all cursor-pointer shadow-3xs flex items-center justify-center gap-1.5 shrink-0 active:scale-95 ${
          compact ? 'px-2 py-1.5 text-[11px]' : 'px-2.5 sm:px-3 py-2 sm:py-2.5 text-xs'
        }`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={`Idioma: ${activeOption.nativeName}`}
        title="Inglés / Español / Francés / Alemán"
      >
        <LanguageFlagIcon code={activeOption.code} className={compact ? 'w-5 h-3.5' : 'w-6 h-4'} />
        <ChevronDown
          className={`w-3 h-3 text-slate-400 transition-transform duration-150 ${isOpen ? 'rotate-180 text-pink-500' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Languages"
          className="absolute right-0 mt-2 w-48 bg-white rounded-2xl border border-pink-200/80 shadow-xl shadow-pink-500/10 py-1.5 z-[250] animate-fade-in overflow-hidden"
        >
          <div className="px-3 py-1.5 border-b border-slate-100 flex items-center justify-between">
            <span className="text-[9.5px] font-mono font-bold uppercase tracking-wider text-slate-400">
              Idioma / Language
            </span>
          </div>
          <div className="py-1">
            {LANGUAGE_OPTIONS.map((opt) => {
              const isSelected = opt.code === currentLang;
              return (
                <button
                  key={opt.code}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(opt.code)}
                  className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-pink-50 text-pink-700 font-bold'
                      : 'text-slate-700 hover:bg-slate-50 font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <LanguageFlagIcon code={opt.code} className="w-5 h-3.5" />
                    <span className="flex flex-col leading-tight">
                      <span className="text-xs">{opt.nativeName}</span>
                      <span className="text-[9.5px] text-slate-400 font-normal">{opt.label}</span>
                    </span>
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-pink-600 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
