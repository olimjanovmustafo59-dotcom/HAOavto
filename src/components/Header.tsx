import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTranslations } from '../i18n/translations';

export function Header() {
  const { lang, setLang, route, navigate, user, compareIds, setAuthModalOpen, setAuthModalMode } = useApp();
  const t = useTranslations(lang);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (action: () => void) => {
    setMobileOpen(false);
    action();
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleNav(() => navigate({ name: 'home' }))}
          className="font-display text-2xl font-bold tracking-tight text-[#0B192C] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
        >
          HAOavto
        </button>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => navigate({ name: 'catalog' })}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              route.name === 'catalog'
                ? 'border-blue-700 text-[#0B192C] font-semibold'
                : 'border-transparent hover:text-[#0B192C]'
            }`}
          >
            {t.nav.catalog}
          </button>

          <button
            type="button"
            onClick={() => navigate({ name: 'compare' })}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              route.name === 'compare'
                ? 'border-blue-700 text-[#0B192C] font-semibold'
                : 'border-transparent hover:text-[#0B192C]'
            }`}
          >
            {compareIds.length > 0 ? `${t.nav.compare} (${compareIds.length})` : t.nav.compare}
          </button>

          <button
            type="button"
            onClick={() => {
              if (user) {
                navigate({ name: 'account' });
              } else {
                setAuthModalMode('login');
                setAuthModalOpen(true);
              }
            }}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              route.name === 'account'
                ? 'border-blue-700 text-[#0B192C] font-semibold'
                : 'border-transparent hover:text-[#0B192C]'
            }`}
          >
            {user ? user.name.split(' ')[0] : t.nav.signIn}
          </button>

          <button
            type="button"
            onClick={() => navigate({ name: 'admin' })}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              route.name === 'admin'
                ? 'border-blue-700 text-[#0B192C] font-semibold'
                : 'border-transparent hover:text-[#0B192C]'
            }`}
          >
            {t.nav.admin}
          </button>

          <button
            type="button"
            onClick={() => setLang(lang === 'uz' ? 'ru' : 'uz')}
            className="whitespace-nowrap shrink-0 py-1 text-slate-500 hover:text-blue-700 transition-colors cursor-pointer font-mono text-xs uppercase tracking-wider"
            aria-label="Switch language"
          >
            {lang === 'uz' ? "O'Z / RU" : "RU / O'Z"}
          </button>
        </nav>

        {/* Zone 3: 1 primary CTA action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav(() => navigate({ name: 'sell' }))}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.nav.sellCar}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2.5 text-slate-700 hover:text-[#0B192C] rounded-lg border border-slate-200 cursor-pointer"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleNav(() => navigate({ name: 'catalog' }))}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 rounded-lg"
          >
            {t.nav.catalog}
          </button>
          <button
            type="button"
            onClick={() => handleNav(() => navigate({ name: 'compare' }))}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 rounded-lg"
          >
            {compareIds.length > 0 ? `${t.nav.compare} (${compareIds.length})` : t.nav.compare}
          </button>
          <button
            type="button"
            onClick={() =>
              handleNav(() => {
                if (user) {
                  navigate({ name: 'account' });
                } else {
                  setAuthModalMode('login');
                  setAuthModalOpen(true);
                }
              })
            }
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 rounded-lg"
          >
            {user ? `${t.nav.account} (${user.name})` : t.nav.signIn}
          </button>
          <button
            type="button"
            onClick={() => handleNav(() => navigate({ name: 'admin' }))}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 rounded-lg"
          >
            {t.nav.admin}
          </button>
          <button
            type="button"
            onClick={() => {
              setLang(lang === 'uz' ? 'ru' : 'uz');
              setMobileOpen(false);
            }}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-blue-700 hover:bg-slate-50 rounded-lg"
          >
            {lang === 'uz' ? "Русский язык (RU)" : "O'zbek tili (O'Z)"}
          </button>
          <button
            type="button"
            onClick={() => handleNav(() => navigate({ name: 'sell' }))}
            className="block w-full text-center px-4 py-3 text-sm font-semibold text-white bg-blue-700 rounded-lg mt-2"
          >
            {t.nav.sellCar}
          </button>
        </div>
      )}
    </header>
  );
}
