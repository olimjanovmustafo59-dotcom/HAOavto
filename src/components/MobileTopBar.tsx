import { useState } from 'react';
import { ChevronDown, MapPin, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTranslations } from '../i18n/translations';
import { UZBEKISTAN_REGIONS } from '../constants/uzbekistan';

export function MobileTopBar() {
  const { lang, setLang, navigate, selectedRegion, setSelectedRegion } = useApp();
  const t = useTranslations(lang);
  const [regionSheetOpen, setRegionSheetOpen] = useState(false);

  const shortRegionLabel = selectedRegion
    ? selectedRegion.replace(' shahri', '').replace(' viloyati', '')
    : lang === 'uz'
      ? "O'zbekiston"
      : 'Узбекистан';

  return (
    <>
      <header className="sticky top-0 z-40 h-[52px] bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-6xl mx-auto h-full px-3.5 sm:px-6 flex items-center justify-between gap-2">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="flex items-center gap-2 cursor-pointer shrink-0 min-h-[44px]"
          >
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center shadow-xs shadow-violet-600/20">
              <svg viewBox="0 0 24 24" className="w-4.5 h-4.5 text-white" fill="none" stroke="currentColor" strokeWidth="2.1">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 14l2-5.5A2 2 0 0 1 7.9 7h8.2A2 2 0 0 1 18 8.5L20 14" />
                <rect x="3" y="13" width="18" height="5" rx="2" />
                <circle cx="7.5" cy="18" r="1.5" fill="currentColor" stroke="none" />
                <circle cx="16.5" cy="18" r="1.5" fill="currentColor" stroke="none" />
              </svg>
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-[#0F172A]">
              HAO<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-violet-600">avto</span>
            </span>
          </button>

          {/* Compact Controls: Location Selector + Language Switch + Admin Shortcut */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setRegionSheetOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100/80 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors cursor-pointer min-h-[36px] max-w-[140px] sm:max-w-none"
            >
              <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="truncate">{shortRegionLabel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>

            <div className="flex items-center bg-slate-100 rounded-xl p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setLang('uz')}
                className={`px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                  lang === 'uz' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                O'Z
              </button>
              <button
                type="button"
                onClick={() => setLang('ru')}
                className={`px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                  lang === 'ru' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                RU
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate({ name: 'admin' })}
              title={t.nav.admin}
              aria-label={t.nav.admin}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:text-violet-700 hover:bg-violet-50 transition-colors cursor-pointer shrink-0"
            >
              <ShieldCheck className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Location Picker Bottom Sheet */}
      {regionSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/50 backdrop-blur-[2px]"
          onClick={() => setRegionSheetOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full md:max-w-md bg-white rounded-t-3xl md:rounded-2xl max-h-[80vh] flex flex-col shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0F172A]">{t.mobile.chooseLocation}</h2>
              <button
                type="button"
                onClick={() => setRegionSheetOpen(false)}
                className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 overflow-y-auto divide-y divide-slate-100">
              <button
                type="button"
                onClick={() => {
                  setSelectedRegion('');
                  setRegionSheetOpen(false);
                }}
                className={`w-full px-3.5 py-3 text-left text-sm font-semibold rounded-xl flex items-center justify-between cursor-pointer ${
                  selectedRegion === '' ? 'bg-blue-50 text-blue-700' : 'text-slate-800 hover:bg-slate-50'
                }`}
              >
                <span>{t.mobile.allUzbekistan}</span>
                {selectedRegion === '' && <span className="w-2 h-2 rounded-full bg-blue-600" />}
              </button>

              {UZBEKISTAN_REGIONS.map((reg) => {
                const active = selectedRegion === reg;
                return (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => {
                      setSelectedRegion(reg);
                      setRegionSheetOpen(false);
                    }}
                    className={`w-full px-3.5 py-3 text-left text-sm font-medium rounded-xl flex items-center justify-between cursor-pointer ${
                      active ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{reg}</span>
                    {active && <span className="w-2 h-2 rounded-full bg-blue-600" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
