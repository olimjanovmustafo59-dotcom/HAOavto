import { useApp } from '../context/AppContext';
import { useTranslations } from '../i18n/translations';
import { UZBEKISTAN_REGIONS } from '../constants/uzbekistan';

export function Footer() {
  const { lang, setLang, navigate, brands } = useApp();
  const t = useTranslations(lang);

  return (
    <footer className="bg-[#0B192C] text-slate-300 border-t border-slate-800 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <button
              type="button"
              onClick={() => navigate({ name: 'home' })}
              className="font-display text-2xl font-bold text-white tracking-tight cursor-pointer"
            >
              HAOavto
            </button>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed max-w-xs">
              {lang === 'uz'
                ? "O'zbekistonning zamonaviy avtomobil bozori. Rasmiy avtosalonlar va xususiy sotuvchilarning ishonchli e'lonlari."
                : 'Современный автомобильный маркетплейс Узбекистана. Проверенные объявления от автосалонов и частных лиц.'}
            </p>
            <div className="mt-5 flex items-center gap-4 text-xs font-mono">
              <button
                type="button"
                onClick={() => setLang('uz')}
                className={`cursor-pointer ${lang === 'uz' ? 'text-white font-semibold underline underline-offset-4' : 'text-slate-400 hover:text-white'}`}
              >
                O&apos;zbekcha
              </button>
              <span className="text-slate-600">/</span>
              <button
                type="button"
                onClick={() => setLang('ru')}
                className={`cursor-pointer ${lang === 'ru' ? 'text-white font-semibold underline underline-offset-4' : 'text-slate-400 hover:text-white'}`}
              >
                Русский
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">{t.home.popularBrands}</h3>
            <ul className="space-y-2.5 text-sm">
              {brands.slice(0, 6).map((b) => (
                <li key={b.id}>
                  <button
                    type="button"
                    onClick={() => navigate({ name: 'catalog', initialFilters: { brand: b.name } })}
                    className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    {b.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">{t.home.browseByRegion}</h3>
            <ul className="space-y-2.5 text-sm">
              {UZBEKISTAN_REGIONS.slice(0, 6).map((region) => (
                <li key={region}>
                  <button
                    type="button"
                    onClick={() => navigate({ name: 'catalog', initialFilters: { region } })}
                    className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    {region}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">{t.nav.catalog}</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'catalog' })}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  {t.home.viewAllCatalog}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'sell' })}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.sellCar}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'compare' })}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.compare}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'admin' })}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.admin}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} HAOavto Uzbekistan. {lang === 'uz' ? 'Barcha huquqlar himoyalangan.' : 'Все права защищены.'}</p>
          <p className="font-mono">Toshkent · Samarqand · Buxoro · Farg&apos;ona</p>
        </div>
      </div>
    </footer>
  );
}
