import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTranslations } from '../i18n/translations';
import { UZBEKISTAN_REGIONS } from '../constants/uzbekistan';
import { apiFetch } from '../services/apiClient';

function localizeAuthError(rawError: string, status: number, lang: 'uz' | 'ru'): string {
  const lower = rawError.toLowerCase();
  if (status === 409 || lower.includes('already exists')) {
    return lang === 'uz'
      ? "Bu email manzili bilan hisob allaqachon ro'yxatdan o'tgan. Kirish tugmasini bosing."
      : 'Аккаунт с этим email уже зарегистрирован. Нажмите «Войти».';
  }
  if (lower.includes('invalid email or password')) {
    return lang === 'uz'
      ? "Email yoki parol noto'g'ri"
      : 'Неверный email или пароль';
  }
  if (lower.includes('invalid email')) {
    return lang === 'uz'
      ? "To'g'ri email manzilini kiriting (masalan: ism@gmail.com)"
      : 'Введите корректный email адрес (например: name@gmail.com)';
  }
  if (lower.includes('invalid phone')) {
    return lang === 'uz'
      ? "To'g'ri telefon raqamini kiriting (kamida 9 ta belgi, masalan: +998 90 123 45 67)"
      : 'Введите корректный номер телефона (например: +998 90 123 45 67)';
  }
  if (lower.includes('password must be')) {
    return lang === 'uz'
      ? 'Parol kamida 6 ta belgidan iborat bo‘lishi kerak'
      : 'Пароль должен содержать минимум 6 символов';
  }
  if (lower.includes('name must be')) {
    return lang === 'uz'
      ? 'Ism kamida 2 ta belgidan iborat bo‘lishi kerak'
      : 'Имя должно содержать минимум 2 символа';
  }
  if (lower.includes('suspended') || lower.includes('banned')) {
    return lang === 'uz'
      ? 'Ushbu hisob administrator tomonidan bloklangan'
      : 'Этот аккаунт заблокирован администратором';
  }
  if (lower.includes('required fields') || lower.includes('required')) {
    return lang === 'uz'
      ? "Iltimos, barcha majburiy maydonlarni to'ldiring"
      : 'Пожалуйста, заполните все обязательные поля';
  }
  if (status === 503 || lower.includes('not reachable on this host') || lower.includes('shared marketplace server')) {
    return lang === 'uz'
      ? "Ushbu havolada umumiy server ulanmagan. Iltimos, asosiy HAOavto ilovasi orqali kiring."
      : 'На этом адресе не подключён общий сервер. Пожалуйста, откройте основное приложение HAOavto.';
  }
  if (status >= 500 || lower.includes('internal server error')) {
    return lang === 'uz'
      ? "Serverda vaqtinchalik xatolik yuz berdi. Birozdan so'ng qayta urinib ko'ring."
      : 'Временная ошибка сервера. Попробуйте еще раз чуть позже.';
  }
  return rawError || (lang === 'uz' ? "Ro'yxatdan o'tishda xatolik yuz berdi" : 'Ошибка при регистрации');
}

export function AuthModal() {
  const { lang, authModalOpen, setAuthModalOpen, authModalMode, setAuthModalMode, loginSession } = useApp();
  const t = useTranslations(lang);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [telegram, setTelegram] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [region, setRegion] = useState<string>(UZBEKISTAN_REGIONS[0]);
  const [accountType, setAccountType] = useState<'private' | 'dealer'>('private');
  const [error, setError] = useState('');
  const [isDuplicateEmail, setIsDuplicateEmail] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setError('');
    setIsDuplicateEmail(false);
    setLoading(false);
  }, [authModalOpen, authModalMode]);

  if (!authModalOpen) return null;

  const validateClient = (): string | null => {
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return lang === 'uz'
        ? "To'g'ri email manzilini kiriting (masalan: ism@gmail.com)"
        : 'Введите корректный email адрес (например: name@gmail.com)';
    }
    if (password.length < 6) {
      return lang === 'uz'
        ? 'Parol kamida 6 ta belgidan iborat bo‘lishi kerak'
        : 'Пароль должен содержать минимум 6 символов';
    }
    if (authModalMode === 'register') {
      if (name.trim().length < 2) {
        return lang === 'uz'
          ? 'Ismingizni kiriting (kamida 2 ta harf)'
          : 'Введите ваше имя (минимум 2 символа)';
      }
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 7 || phone.trim().length < 7) {
        return lang === 'uz'
          ? "To'g'ri telefon raqamini kiriting (masalan: +998 90 123 45 67)"
          : 'Введите корректный номер телефона (например: +998 90 123 45 67)';
      }
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsDuplicateEmail(false);

    const clientError = validateClient();
    if (clientError) {
      setError(clientError);
      return;
    }

    setLoading(true);
    try {
      const endpoint = authModalMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        authModalMode === 'login'
          ? { email: email.trim().toLowerCase(), password }
          : {
              name: name.trim(),
              email: email.trim().toLowerCase(),
              phone: phone.trim(),
              telegram: telegram.trim(),
              password,
              region: region || UZBEKISTAN_REGIONS[0],
              accountType,
            };

      const res = await apiFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const rawText = await res.text();
      let data: { token?: string; user?: any; error?: string } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }

      if (!res.ok || !data.token || !data.user) {
        if (res.status === 409) setIsDuplicateEmail(true);
        setError(localizeAuthError(String(data.error || ''), res.status, lang));
        return;
      }

      loginSession(data.token, data.user);
    } catch {
      setError(
        lang === 'uz'
          ? "Server bilan aloqa o'rnatilmadi. Internetni tekshirib qayta urinib ko'ring."
          : 'Не удалось связаться с сервером. Проверьте подключение и попробуйте снова.'
      );
    } finally {
      setLoading(false);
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
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.account.name}</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Sardorbek Alimov"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.account.phone}</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+998 90 123 45 67"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.mobile.telegramLabel}</label>
                  <input
                    type="text"
                    value={telegram}
                    onChange={(e) => setTelegram(e.target.value.replace(/^@+/, ''))}
                    placeholder={t.mobile.telegramPlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.account.region}</label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-blue-600"
                >
                  {UZBEKISTAN_REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.account.accountType}</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAccountType('private')}
                    className={`px-3 py-2 text-xs font-semibold rounded-xl border cursor-pointer ${
                      accountType === 'private'
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {t.account.private}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccountType('dealer')}
                    className={`px-3 py-2 text-xs font-semibold rounded-xl border cursor-pointer ${
                      accountType === 'dealer'
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {t.account.dealer}
                  </button>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.account.email}</label>
            <input
              type="email"
              required
              autoCapitalize="none"
              autoCorrect="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.uz"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.auth.password}</label>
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
            <div className="p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl space-y-1.5">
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
            disabled={loading}
            className="w-full py-3 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 rounded-xl transition-all cursor-pointer disabled:opacity-60"
          >
            {loading ? '...' : authModalMode === 'login' ? t.auth.submitLogin : t.auth.submitRegister}
          </button>
        </form>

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
