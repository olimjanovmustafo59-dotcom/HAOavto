import { useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { CarDetailPage } from './pages/CarDetailPage';
import { SellCarPage } from './pages/SellCarPage';
import { AccountPage } from './pages/AccountPage';
import { ComparePage } from './pages/ComparePage';
import { AdminPage } from './pages/AdminPage';

function MainRouter() {
  const { route, lang } = useApp();

  useEffect(() => {
    if (route.name !== 'detail') {
      document.title =
        lang === 'uz'
          ? "HAOavto — O'zbekiston Avtomobil Bozori | Sotish va Sotib Olish"
          : 'HAOavto — Автомобильный маркетплейс Узбекистана';
    }
  }, [route.name, lang]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header />
      <main className="flex-1">
        {route.name === 'home' && <HomePage />}
        {route.name === 'catalog' && <CatalogPage initialFilters={route.initialFilters} />}
        {route.name === 'detail' && <CarDetailPage id={route.id} />}
        {route.name === 'sell' && <SellCarPage editListing={route.editListing} />}
        {route.name === 'account' && <AccountPage initialTab={route.tab} />}
        {route.name === 'compare' && <ComparePage />}
        {route.name === 'admin' && <AdminPage />}
      </main>
      <Footer />
      <AuthModal />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainRouter />
    </AppProvider>
  );
}
