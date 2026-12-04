import React, { useEffect, useState } from 'react';
import { Bell, Car, Heart, LogOut, MessageSquare, ShieldCheck, Trash2, User as UserIcon } from 'lucide-react';
import { Listing, MessageItem, NotificationItem } from '../types';
import { useApp } from '../context/AppContext';
import { formatKm, formatUzs, useTranslations } from '../i18n/translations';
import { UZBEKISTAN_REGIONS } from '../constants/uzbekistan';
import { ListingCard } from '../components/ListingCard';
import { VehicleImage } from '../components/VehicleImage';

export function AccountPage({
  initialTab = 'listings',
}: {
  initialTab?: 'profile' | 'listings' | 'favorites' | 'messages' | 'notifications';
}) {
  const { lang, user, token, logoutSession, refreshUser, navigate, setAuthModalOpen, setAuthModalMode } = useApp();
  const t = useTranslations(lang);

  const [tab, setTab] = useState<'profile' | 'listings' | 'favorites' | 'messages' | 'notifications'>(initialTab);
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [favorites, setFavorites] = useState<Listing[]>([]);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Profile form
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [region, setRegion] = useState(user?.region || UZBEKISTAN_REGIONS[0]);
  const [accountType, setAccountType] = useState<'private' | 'dealer'>(user?.account_type || 'private');
  const [profileSaved, setProfileSaved] = useState(false);

  // Reply state
  const [replyTarget, setReplyTarget] = useState<MessageItem | null>(null);
  const [replyBody, setReplyBody] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone);
      setRegion(user.region);
      setAccountType(user.account_type);
    }
  }, [user]);

  const loadAccountData = async () => {
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    const [lRes, fRes, mRes, nRes] = await Promise.all([
      fetch('/api/my/listings', { headers }).then((r) => r.json()),
      fetch('/api/favorites', { headers }).then((r) => r.json()),
      fetch('/api/messages', { headers }).then((r) => r.json()),
      fetch('/api/notifications', { headers }).then((r) => r.json()),
    ]);
    setMyListings(lRes.listings || []);
    setFavorites(fRes.listings || []);
    setMessages(mRes.messages || []);
    setNotifications(nRes.notifications || []);
  };

  useEffect(() => {
    loadAccountData();
  }, [token]);

  if (!token || !user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-8">
          <h1 className="font-display text-2xl font-bold text-[#0B192C]">{t.account.title}</h1>
          <p className="text-sm text-slate-600 mt-2">{t.sell.authRequiredDesc}</p>
          <button
            type="button"
            onClick={() => {
              setAuthModalMode('login');
              setAuthModalOpen(true);
            }}
            className="mt-6 px-6 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl cursor-pointer"
          >
            {t.auth.submitLogin}
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaved(false);
    const res = await fetch('/api/auth/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name, phone, region, account_type: accountType }),
    });
    if (res.ok) {
      await refreshUser();
      setProfileSaved(true);
    }
  };

  const handleMarkSold = async (listingId: number) => {
    await fetch(`/api/listings/${listingId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: 'sold' }),
    });
    loadAccountData();
  };

  const handleDeleteListing = async (listingId: number) => {
    await fetch(`/api/listings/${listingId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    loadAccountData();
  };

  const handleMarkNotificationsRead = async () => {
    await fetch('/api/notifications/read', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
    loadAccountData();
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyTarget || !replyBody.trim()) return;
    const otherUserId = replyTarget.sender_id === user.id ? replyTarget.receiver_id : replyTarget.sender_id;
    const res = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ listingId: replyTarget.listing_id, receiverId: otherUserId, body: replyBody }),
    });
    if (res.ok) {
      setReplyTarget(null);
      setReplyBody('');
      loadAccountData();
    }
  };

  const unreadNotifCount = notifications.filter((n) => n.is_read === 0).length;

  const statusLabel = (s: Listing['status']) => {
    if (s === 'approved') return t.account.statusApproved;
    if (s === 'rejected') return t.account.statusRejected;
    if (s === 'sold') return t.account.statusSold;
    return t.account.statusPending;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-3xl font-bold text-[#0B192C]">{user.name}</h1>
            {user.verified === 1 && <ShieldCheck className="w-5 h-5 text-blue-700" />}
          </div>
          <p className="text-sm text-slate-500 mt-1">
            {user.email} · {user.region} · {user.account_type === 'dealer' ? t.account.dealer : t.account.private}
          </p>
        </div>

        <button
          type="button"
          onClick={logoutSession}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-700 border border-slate-300 hover:border-red-400 hover:text-red-700 rounded-xl cursor-pointer w-fit"
        >
          <LogOut className="w-4 h-4" />
          <span>{t.account.logout}</span>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('listings')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border cursor-pointer ${
            tab === 'listings' ? 'bg-[#0B192C] text-white border-[#0B192C]' : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          <Car className="w-4 h-4" />
          <span>
            {t.account.listingsTab} ({myListings.length})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTab('favorites')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border cursor-pointer ${
            tab === 'favorites' ? 'bg-[#0B192C] text-white border-[#0B192C]' : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          <Heart className="w-4 h-4" />
          <span>
            {t.account.favoritesTab} ({favorites.length})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTab('messages')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border cursor-pointer ${
            tab === 'messages' ? 'bg-[#0B192C] text-white border-[#0B192C]' : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>
            {t.account.messagesTab} ({messages.length})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTab('notifications')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border cursor-pointer ${
            tab === 'notifications'
              ? 'bg-[#0B192C] text-white border-[#0B192C]'
              : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>
            {t.account.notificationsTab}
            {unreadNotifCount > 0 ? ` (${unreadNotifCount})` : ''}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTab('profile')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border cursor-pointer ${
            tab === 'profile' ? 'bg-[#0B192C] text-white border-[#0B192C]' : 'bg-white text-slate-700 border-slate-200'
          }`}
        >
          <UserIcon className="w-4 h-4" />
          <span>{t.account.profileTab}</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="mt-8">
        {tab === 'listings' && (
          <div>
            {myListings.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
                <p className="text-slate-600">{t.account.noListings}</p>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'sell' })}
                  className="mt-4 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-xl cursor-pointer"
                >
                  {t.nav.sellCar}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {myListings.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center justify-between"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div
                        onClick={() => navigate({ name: 'detail', id: item.id })}
                        className="w-28 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0 cursor-pointer"
                      >
                        <VehicleImage
                          src={item.images[0]}
                          alt={item.title}
                          categorySlug={item.category_slug}
                          bodyType={item.body_type}
                          color={item.color}
                          brand={item.brand}
                          model={item.model}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                          {statusLabel(item.status)}
                          {item.category_name_uz ? ` · ${lang === 'uz' ? item.category_name_uz : item.category_name_ru}` : ''}
                        </p>
                        <h3
                          onClick={() => navigate({ name: 'detail', id: item.id })}
                          className="font-display text-lg font-bold text-[#0B192C] truncate cursor-pointer hover:text-blue-700"
                        >
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                          {formatUzs(item.price_uzs, lang)} · {item.year} ·{' '}
                          {item.category_slug === 'special' && item.specs?.working_hours !== undefined
                            ? `${new Intl.NumberFormat('ru-RU').format(Number(item.specs.working_hours))} ${lang === 'uz' ? 'soat' : 'м/ч'}`
                            : formatKm(item.mileage_km, lang)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => navigate({ name: 'sell', editListing: item })}
                        className="px-3.5 py-2 text-xs font-semibold text-slate-700 border border-slate-300 hover:border-blue-600 rounded-lg cursor-pointer"
                      >
                        {t.account.edit}
                      </button>
                      {item.status !== 'sold' && (
                        <button
                          type="button"
                          onClick={() => handleMarkSold(item.id)}
                          className="px-3.5 py-2 text-xs font-semibold text-blue-700 border border-blue-200 hover:bg-blue-50 rounded-lg cursor-pointer"
                        >
                          {t.account.markSold}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteListing(item.id)}
                        className="p-2 text-red-600 border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                        aria-label={t.account.delete}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'favorites' && (
          <div>
            {favorites.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-600">
                {t.account.noFavorites}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {favorites.map((item) => (
                  <ListingCard key={item.id} listing={item} />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'messages' && (
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-600">
                {t.account.noMessages}
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      <strong className="text-[#0B192C]">{m.sender_name}</strong> →{' '}
                      <strong className="text-[#0B192C]">{m.receiver_name}</strong> ·{' '}
                      <button
                        type="button"
                        onClick={() => navigate({ name: 'detail', id: m.listing_id })}
                        className="text-blue-700 hover:underline cursor-pointer"
                      >
                        {m.listing_title}
                      </button>
                    </span>
                    <span className="font-mono">{new Date(m.created_at).toLocaleString()}</span>
                  </div>
                  <p className="mt-2.5 text-sm text-slate-800">{m.body}</p>
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => setReplyTarget(m)}
                      className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      {t.account.reply}
                    </button>
                  </div>
                </div>
              ))
            )}

            {replyTarget && (
              <form onSubmit={handleSendReply} className="bg-white border border-blue-300 rounded-2xl p-5 space-y-3">
                <p className="text-xs font-semibold text-[#0B192C]">
                  {t.account.reply}: {replyTarget.listing_title}
                </p>
                <textarea
                  rows={3}
                  required
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg cursor-pointer"
                  >
                    {t.detail.sendMessage}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReplyTarget(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg cursor-pointer"
                  >
                    {t.sell.prev}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {tab === 'notifications' && (
          <div className="space-y-4">
            {notifications.length > 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleMarkNotificationsRead}
                  className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  {t.account.markAllRead}
                </button>
              </div>
            )}
            {notifications.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-600">
                {t.account.noNotifications}
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`bg-white border rounded-2xl p-5 ${
                    n.is_read === 0 ? 'border-blue-300 bg-blue-50/30' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-[#0B192C] text-sm">
                      {lang === 'uz' ? n.title_uz : n.title_ru}
                    </h3>
                    <span className="text-xs font-mono text-slate-400">
                      {new Date(n.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{lang === 'uz' ? n.body_uz : n.body_ru}</p>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'profile' && (
          <form onSubmit={handleSaveProfile} className="max-w-xl bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.account.name}</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.account.phone}</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.account.region}</label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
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
              <select
                value={accountType}
                onChange={(e) => setAccountType(e.target.value as 'private' | 'dealer')}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
              >
                <option value="private">{t.account.private}</option>
                <option value="dealer">{t.account.dealer}</option>
              </select>
            </div>
            {profileSaved && <p className="text-xs font-semibold text-emerald-700">{t.account.profileSaved}</p>}
            <button
              type="submit"
              className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl cursor-pointer"
            >
              {t.account.saveProfile}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
