import { Heart, Home, MessageCircle, Plus, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTranslations } from '../i18n/translations';

export function BottomNavBar() {
  const { lang, route, navigate, favoriteIds } = useApp();
  const t = useTranslations(lang);

  // Full-screen car detail uses a dedicated fixed Call + Telegram action bar
  if (route.name === 'detail') return null;

  const isHomeActive = route.name === 'home' || route.name === 'catalog';
  const isFavActive = route.name === 'favorites';
  const isSellActive = route.name === 'sell';
  const isMessagesActive = route.name === 'account' && route.tab === 'messages';
  const isProfileActive =
    (route.name === 'account' && route.tab !== 'messages') || route.name === 'admin' || route.name === 'compare';

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 inset-x-0 z-40 pointer-events-none"
    >
      <div className="max-w-6xl mx-auto md:px-6 pointer-events-auto">
        <div className="h-[60px] bg-white/95 backdrop-blur-md border-t border-slate-200/80 md:max-w-xl md:mx-auto md:rounded-t-2xl md:border-x md:shadow-[0_-6px_24px_rgba(15,23,42,0.06)] grid grid-cols-5 items-center px-1">
          {/* 1. Asosiy */}
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className={`flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer transition-colors ${
              isHomeActive ? 'text-blue-600' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Home className={`w-5 h-5 ${isHomeActive ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
            <span className={`text-[11px] leading-tight ${isHomeActive ? 'font-bold' : 'font-medium'}`}>
              {t.nav.mobileHome}
            </span>
          </button>

          {/* 2. Sevimlilar */}
          <button
            type="button"
            onClick={() => navigate({ name: 'favorites' })}
            className={`relative flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer transition-colors ${
              isFavActive ? 'text-violet-600' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <div className="relative">
              <Heart className={`w-5 h-5 ${isFavActive ? 'fill-violet-600 stroke-violet-600' : 'stroke-[1.8]'}`} />
              {favoriteIds.length > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-violet-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {favoriteIds.length > 99 ? '99+' : favoriteIds.length}
                </span>
              )}
            </div>
            <span className={`text-[11px] leading-tight ${isFavActive ? 'font-bold' : 'font-medium'}`}>
              {t.nav.favorites}
            </span>
          </button>

          {/* 3. E'lon berish (+ Action) */}
          <button
            type="button"
            onClick={() => navigate({ name: 'sell' })}
            className="flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer group"
          >
            <span
              className={`w-9 h-9 rounded-xl flex items-center justify-center text-white transition-transform duration-150 group-active:scale-95 shadow-md ${
                isSellActive
                  ? 'bg-[#0F172A] shadow-slate-900/20'
                  : 'bg-gradient-to-tr from-blue-600 to-violet-600 shadow-violet-600/25'
              }`}
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </span>
            <span className={`text-[10px] leading-tight ${isSellActive ? 'font-bold text-[#0F172A]' : 'font-semibold text-blue-700'}`}>
              {t.nav.sellShort}
            </span>
          </button>

          {/* 4. Xabarlar */}
          <button
            type="button"
            onClick={() => navigate({ name: 'account', tab: 'messages' })}
            className={`flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer transition-colors ${
              isMessagesActive ? 'text-blue-600' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <MessageCircle className={`w-5 h-5 ${isMessagesActive ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
            <span className={`text-[11px] leading-tight ${isMessagesActive ? 'font-bold' : 'font-medium'}`}>
              {t.nav.messages}
            </span>
          </button>

          {/* 5. Profil */}
          <button
            type="button"
            onClick={() => navigate({ name: 'account', tab: 'profile' })}
            className={`flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer transition-colors ${
              isProfileActive ? 'text-blue-600' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <User className={`w-5 h-5 ${isProfileActive ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
            <span className={`text-[11px] leading-tight ${isProfileActive ? 'font-bold' : 'font-medium'}`}>
              {t.nav.profile}
            </span>
          </button>
        </div>
      </div>
    </nav>
  );
}
