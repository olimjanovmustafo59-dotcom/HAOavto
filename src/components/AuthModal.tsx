import { useEffect, useState } from 'react';
import { Loader2, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTranslations } from '../i18n/translations';

function localizeFirebaseAuthError(error: unknown, lang: 'uz' | 'ru'): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const message = error instanceof Error ? error.message : String(error);

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return lang === 'uz'
      ? 'Kirish oynasi yopildi. Qaytadan urinib ko‘ring.'
      : 'Окно входа было закрыто. Попробуйте ещё раз.';
  }
  if (code === 'auth/popup-blocked') {
    return lang === 'uz'
      ? 'Brauzer kirish oynasini blokladi. Pop-up oynalariga ruxsat bering.'
      : 'Браузер заблокировал всплывающее окно. Разрешите pop-up и повторите.';
  }
  if (code === 'auth/unauthorized-domain') {
    return lang === 'uz'
      ? `Ushbu domen (${window.location.hostname}) Firebase ruxsat etilgan domenlar ro‘yxatiga qo‘shilmagan. Firebase Console → Authentication → Settings → Authorized domains bo‘limiga qo‘shing.`
      : `Домен (${window.location.hostname}) не добавлен в Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/network-request-failed') {
    return lang === 'uz'
      ? "Internet bilan aloqa yo'q. Qaytadan urinib ko‘ring."
      : 'Нет соединения с интернетом. Попробуйте ещё раз.';
  }
  return (
    message ||
    (lang === 'uz' ? 'Google orqali kirishda xatolik yuz berdi.' : 'Ошибка входа через Google.')
  );
}

export function AuthModal() {
  const { lang, authModalOpen, setAuthModalOpen, signInWithGoogle } = useApp();
  const t = useTranslations(lang);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setError('');
    setLoading(false);
  }, [authModalOpen]);

  if (!authModalOpen) return null;

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(localizeFirebaseAuthError(err, lang));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs sm:p-4">
      <div className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl w-full max-w-md p-6 sm:p-8 relative shadow-xl">
        <button
          type="button"
          onClick={() => setAuthModalOpen(false)}
          className="absolute top-4 right-4 p-2 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center mb-4">
          <ShieldCheck className="w-6 h-6" />
        </div>

        <h2 className="font-display text-2xl font-bold text-[#0F172A]">
          {t.auth.loginTitle}
        </h2>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          {lang === 'uz'
            ? "E'lon joylashtirish, sevimlilarni saqlash va sotuvchilar bilan yozishish uchun Google hisobingiz bilan kiring."
            : 'Войдите через Google аккаунт, чтобы публиковать объявления, сохранять избранное и писать продавцам.'}
        </p>

        {error && (
          <div className="mt-4 p-3 text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl break-words">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleLogin}
          className="mt-6 w-full py-3.5 px-4 text-sm font-bold text-[#0F172A] bg-white hover:bg-slate-50 border border-slate-300 rounded-xl transition-all flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60 shadow-2xs"
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          ) : (
            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
          )}
          <span>{lang === 'uz' ? 'Google bilan kirish' : 'Войти через Google'}</span>
        </button>

        <p className="mt-4 text-[11px] text-center text-slate-400">
          {lang === 'uz'
            ? "Barcha e'lonlar barcha qurilmalar va sayt foydalanuvchilariga bir zumda ko'rinadi."
            : 'Все объявления сразу отображаются для всех пользователей на всех устройствах.'}
        </p>
      </div>
    </div>
  );
}
