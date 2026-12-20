import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTranslations } from '../i18n/translations';

function localizeFirebaseAuthError(error: unknown, lang: 'uz' | 'ru'): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const message = error instanceof Error ? error.message : String(error);

  if (code === 'auth/email-already-in-use') {
    return lang === 'uz'
      ? "Bu email bilan hisob allaqachon mavjud. Kirish bo'limidan foydalaning."
      : 'Аккаунт с этим email уже существует. Войдите в систему.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return lang === 'uz'
      ? "Email yoki parol noto'g'ri."
      : 'Неверный email или пароль.';
  }
  if (code === 'auth/invalid-email') {
    return lang === 'uz'
      ? "To'g'ri email manzilini kiriting (masalan: ism@gmail.com)."
      : 'Введите корректный email (например: name@gmail.com).';
  }
  if (code === 'auth/weak-password') {
    return lang === 'uz'
      ? 'Parol kamida 6 ta belgidan iborat bo‘lishi kerak.'
      : 'Пароль должен содержать минимум 6 символов.';
  }
  if (code === 'auth/operation-not-allowed') {
    return lang === 'uz'
      ? 'Email/Parol bilan kirish Firebase Console → Authentication → Sign-in method bo‘limida yoqilmagan. Hozircha Google bilan kirishingiz mumkin.'
      : 'Вход по Email/паролю не включён в Firebase Console → Authentication → Sign-in method. Пока можно войти через Google.';
  }
  if (code === 'auth/too-many-requests') {
    return lang === 'uz'
      ? "Juda ko'p urinish bo'ldi. Birozdan so'ng qayta urinib ko'ring."
      : 'Слишком много попыток. Попробуйте немного позже.';
  }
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
    (lang === 'uz' ? "Kirishda xatolik yuz berdi." : 'Ошибка при входе.')
  );
}

export function AuthModal() {
  const {
    lang,
    authModalOpen,
    setAuthModalOpen,
    authModalMode,
    setAuthModalMode,
    signInWithEmail,
    registerWithEmail,
    signInWithGoogle,
  } = useApp();
  const t = useTranslations(lang);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isDuplicateEmail, setIsDuplicateEmail] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    setError('');
    setIsDuplicateEmail(false);
    setLoading(false);
    setGoogleLoading(false);
  }, [authModalOpen, authModalMode]);

  if (!authModalOpen) return null;

  const validateClient = (): string | null => {
    if (authModalMode === 'register') {
      if (name.trim().length < 2) {
        return lang === 'uz'
          ? 'Ismingizni kiriting (kamida 2 ta harf)'
          : 'Введите ваше имя (минимум 2 символа)';
      }
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 9 || phone.trim().length < 9) {
        return lang === 'uz'
          ? "To'g'ri telefon raqamini kiriting (masalan: +998 90 123 45 67)"
          : 'Введите корректный номер телефона (например: +998 90 123 45 67)';
      }
    }
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return lang === 'uz'
        ? "To'g'ri email manzilini kiriting (masalan: ism@gmail.com)"
        : 'Введите корректный email (например: name@gmail.com)';
    }
    if (password.length < 6) {
      return lang === 'uz'
        ? 'Parol kamida 6 ta belgidan iborat bo‘lishi kerak'
        : 'Пароль должен содержать минимум 6 символов';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsDuplicateEmail(false);

    const validationError = validateClient();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      if (authModalMode === 'login') {
        await signInWithEmail(email, password);
      } else {
        await registerWithEmail({ name, phone, email, password });
      }
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (code === 'auth/email-already-in-use') {
        setIsDuplicateEmail(true);
      }
      setError(localizeFirebaseAuthError(err, lang));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setIsDuplicateEmail(false);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(localizeFirebaseAuthError(err, lang));
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs sm:p-4">
      <div className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl w-full max-w-md p-6 sm:p-8 relative shadow-xl max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={() => setAuthModalOpen(false)}
          className="absolute top-4 right-4 p-2 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="font-display text-2xl font-bold text-[#0F172A]">
          {authModalMode === 'login' ? t.auth.loginTitle : t.auth.registerTitle}
        </h2>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {authModalMode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.account.name} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Sardorbek Alimov"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.account.phone} <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+998 90 123 45 67"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t.account.email} <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              required
              autoCapitalize="none"
              autoCorrect="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@gmail.com"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t.auth.password} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label="Toggle password visibility"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl space-y-1.5 break-words">
              <p>{error}</p>
              {isDuplicateEmail && authModalMode === 'register' && (
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setIsDuplicateEmail(false);
                    setAuthModalMode('login');
                  }}
                  className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
                >
                  {t.auth.submitLogin} →
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full py-3 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{authModalMode === 'login' ? t.auth.submitLogin : t.auth.submitRegister}</span>
          </button>
        </form>

        <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200" />
          <span>{lang === 'uz' ? 'yoki' : 'или'}</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <button
          type="button"
          disabled={loading || googleLoading}
          onClick={handleGoogleLogin}
          className="w-full py-2.5 px-4 text-sm font-semibold text-[#0F172A] bg-white hover:bg-slate-50 border border-slate-300 rounded-xl transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
        >
          {googleLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
          ) : (
            <svg viewBox="0 0 24 24" className="w-4.5 h-4.5 shrink-0" aria-hidden="true">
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

        <div className="mt-5 pt-4 border-t border-slate-100 text-center text-sm text-slate-600">
          {authModalMode === 'login' ? (
            <>
              {t.auth.noAccount}{' '}
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setAuthModalMode('register');
                }}
                className="font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                {t.auth.submitRegister}
              </button>
            </>
          ) : (
            <>
              {t.auth.haveAccount}{' '}
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setAuthModalMode('login');
                }}
                className="font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                {t.auth.submitLogin}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
