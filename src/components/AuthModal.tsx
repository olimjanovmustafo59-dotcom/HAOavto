import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTranslations } from '../i18n/translations';
import { UZBEKISTAN_REGIONS } from '../constants/uzbekistan';
import { apiFetch } from '../services/apiClient';

export function AuthModal() {
  const { lang, authModalOpen, setAuthModalOpen, authModalMode, setAuthModalMode, loginSession } = useApp();
  const t = useTranslations(lang);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [telegram, setTelegram] = useState('');
  const [password, setPassword] = useState('');
  const [region, setRegion] = useState<string>(UZBEKISTAN_REGIONS[0]);
  const [accountType, setAccountType] = useState<'private' | 'dealer'>('private');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = authModalMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        authModalMode === 'login'
          ? { email, password }
          : { name, email, phone, telegram, password, region, accountType };

      const res = await apiFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed');
        setLoading(false);
        return;
      }
      loginSession(data.token, data.user);
    } catch {
      setError(lang === 'uz' ? "Server bilan aloqa xatosi" : 'Ошибка соединения с сервером');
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

        {error && (
          <div className="mt-4 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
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
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-blue-600"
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
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.uz"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.auth.password}</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
            />
          </div>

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
