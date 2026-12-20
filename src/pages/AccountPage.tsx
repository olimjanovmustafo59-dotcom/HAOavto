import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Car,
  ChevronRight,
  Globe,
  Heart,
  LogOut,
  MessageSquare,
  RotateCcw,
  Scale,
  Shield,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { Listing, MessageItem, NotificationItem } from '../types';
import { useApp } from '../context/AppContext';
import { formatKm, formatRelativeTime, formatUzs, useTranslations } from '../i18n/translations';
import { UZBEKISTAN_REGIONS } from '../constants/uzbekistan';
import { ListingCard } from '../components/ListingCard';
import { VehicleImage } from '../components/VehicleImage';
import {
  deleteListingDoc,
  fetchFavoriteIds,
  fetchListingsByIds,
  fetchMyListings,
  fetchNotifications,
  fetchUserMessages,
  markAllNotificationsRead,
  sendMessage,
  updateListingOwner,
  updateUserProfile,
} from '../services/firebaseMarketplace';
import { formatFirestoreErrorMessage } from '../firebase';

export function AccountPage({
  initialTab = 'profile',
}: {
  initialTab?: 'profile' | 'listings' | 'favorites' | 'messages' | 'notifications';
}) {
  const {
    lang,
    setLang,
    firebaseUser,
    user,
    logoutSession,
    refreshUser,
    navigate,
    favoriteIds,
    compareIds,
    setAuthModalOpen,
    setAuthModalMode,
    bumpListingsVersion,
    listingsVersion,
  } = useApp();
  const t = useTranslations(lang);

  const [tab, setTab] = useState<'profile' | 'listings' | 'favorites' | 'messages' | 'notifications'>(initialTab);
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [favorites, setFavorites] = useState<Listing[]>([]);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [accountError, setAccountError] = useState<string | null>(null);

  // Profile form
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [telegram, setTelegram] = useState(user?.telegram || '');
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
      setTelegram(user.telegram || '');
      setRegion(user.region);
      setAccountType(user.account_type);
    }
  }, [user]);

  const loadAccountData = async () => {
    if (!firebaseUser) return;
    setAccountError(null);
    try {
      const [myList, favIds, msgList, notifList] = await Promise.all([
        fetchMyListings(firebaseUser.uid),
        fetchFavoriteIds(firebaseUser.uid),
        fetchUserMessages(firebaseUser.uid),
        fetchNotifications(firebaseUser.uid),
      ]);
      const favListings = await fetchListingsByIds(favIds);
      setMyListings(myList);
      setFavorites(favListings);
      setMessages(msgList);
      setNotifications(notifList);
    } catch (err) {
      setAccountError(formatFirestoreErrorMessage(err, lang));
    }
  };

  useEffect(() => {
    loadAccountData();
  }, [firebaseUser, listingsVersion]);

  // Guest Mobile Profile / Messages Hub
  if (!firebaseUser || !user) {
    return (
      <div className="max-w-3xl mx-auto px-3.5 sm:px-6 pt-4 pb-24 space-y-4">
        <div className="bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white rounded-2xl p-6 shadow-md shadow-blue-600/15">
          <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center mb-3">
            <UserIcon className="w-6 h-6 text-white" />
          </div>
          <h1 className="font-display text-xl font-extrabold">
            {tab === 'messages' ? t.account.messagesTab : t.account.title}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1 leading-relaxed">{t.sell.authRequiredDesc}</p>
          <div className="mt-5 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setAuthModalMode('login');
                setAuthModalOpen(true);
              }}
              className="flex-1 py-2.5 px-4 text-xs sm:text-sm font-bold bg-white text-[#0F172A] rounded-xl cursor-pointer"
            >
              {t.auth.submitLogin}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthModalMode('register');
                setAuthModalOpen(true);
              }}
              className="flex-1 py-2.5 px-4 text-xs sm:text-sm font-bold bg-white/15 hover:bg-white/25 text-white border border-white/25 rounded-xl cursor-pointer"
            >
              {t.auth.submitRegister}
            </button>
          </div>
        </div>

        {/* App Settings & Quick Links available to guests */}
        <div className="bg-white border border-slate-200/80 rounded-2xl divide-y divide-slate-100 overflow-hidden">
          <button
            type="button"
            onClick={() => navigate({ name: 'favorites' })}
            className="w-full px-4 py-3.5 flex items-center justify-between text-sm font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Heart className="w-4.5 h-4.5 text-violet-600" />
              <span>{t.nav.favorites}</span>
            </span>
            <span className="flex items-center gap-1.5 text-xs font-mono text-slate-500">
              <span>{favoriteIds.length}</span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate({ name: 'compare' })}
            className="w-full px-4 py-3.5 flex items-center justify-between text-sm font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Scale className="w-4.5 h-4.5 text-blue-600" />
              <span>{t.mobile.openCompare}</span>
            </span>
            <span className="flex items-center gap-1.5 text-xs font-mono text-slate-500">
              <span>{compareIds.length}</span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </span>
          </button>

          <div className="px-4 py-3.5 flex items-center justify-between text-sm font-semibold text-[#0F172A]">
            <span className="flex items-center gap-3">
              <Globe className="w-4.5 h-4.5 text-blue-600" />
              <span>{t.mobile.languageLabel}</span>
            </span>
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setLang('uz')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  lang === 'uz' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500'
                }`}
              >
                O'zbek
              </button>
              <button
                type="button"
                onClick={() => setLang('ru')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  lang === 'ru' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500'
                }`}
              >
                Русский
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate({ name: 'admin' })}
            className="w-full px-4 py-3.5 flex items-center justify-between text-sm font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Shield className="w-4.5 h-4.5 text-violet-600" />
              <span>{t.mobile.adminShortcut}</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaved(false);
    setAccountError(null);
    try {
      await updateUserProfile(firebaseUser.uid, {
        name,
        phone,
        telegram,
        region,
        account_type: accountType,
      });
      await refreshUser();
      setProfileSaved(true);
    } catch (err) {
      setAccountError(formatFirestoreErrorMessage(err, lang));
    }
  };

  const handleMarkSold = async (listingId: string) => {
    setAccountError(null);
    try {
      await updateListingOwner(listingId, user, { status: 'sold' });
      bumpListingsVersion();
      loadAccountData();
    } catch (err) {
      setAccountError(formatFirestoreErrorMessage(err, lang));
    }
  };

  const handleDeleteListing = async (listingId: string) => {
    setAccountError(null);
    try {
      await deleteListingDoc(listingId);
      bumpListingsVersion();
      loadAccountData();
    } catch (err) {
      setAccountError(formatFirestoreErrorMessage(err, lang));
    }
  };

  const handleMarkNotificationsRead = async () => {
    setAccountError(null);
    try {
      await markAllNotificationsRead(firebaseUser.uid);
      loadAccountData();
    } catch (err) {
      setAccountError(formatFirestoreErrorMessage(err, lang));
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyTarget || !replyBody.trim()) return;
    setAccountError(null);
    const otherUserId = replyTarget.sender_id === user.id ? replyTarget.receiver_id : replyTarget.sender_id;
    const otherUserName =
      replyTarget.sender_id === user.id ? replyTarget.receiver_name : replyTarget.sender_name;
    try {
      await sendMessage({
        listingId: replyTarget.listing_id,
        listingTitle: replyTarget.listing_title,
        sender: user,
        receiverUid: otherUserId,
        receiverName: otherUserName,
        body: replyBody,
      });
      setReplyTarget(null);
      setReplyBody('');
      loadAccountData();
    } catch (err) {
      setAccountError(formatFirestoreErrorMessage(err, lang));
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
    <div className="max-w-5xl mx-auto px-3.5 sm:px-6 pt-4 pb-24">
      {/* Compact Profile Header Card */}
      <div className="bg-gradient-to-br from-[#0F172A] via-slate-900 to-indigo-950 text-white rounded-2xl p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-500 flex items-center justify-center font-display font-extrabold text-xl shrink-0">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="font-display text-lg sm:text-xl font-extrabold truncate">{user.name}</h1>
              {user.verified === 1 && <ShieldCheck className="w-4.5 h-4.5 text-blue-400 shrink-0" />}
            </div>
            <p className="text-xs text-slate-300 truncate mt-0.5">
              {user.email} · {user.region}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={logoutSession}
          aria-label={t.account.logout}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-white/10 hover:bg-red-500/80 rounded-xl cursor-pointer shrink-0 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">{t.account.logout}</span>
        </button>
      </div>

      {/* Horizontal Scrollable Account Tabs */}
      <div className="mt-4 flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            { key: 'profile', label: t.account.profileTab, icon: UserIcon },
            { key: 'listings', label: `${t.account.listingsTab} (${myListings.length})`, icon: Car },
            { key: 'favorites', label: `${t.account.favoritesTab} (${favorites.length})`, icon: Heart },
            { key: 'messages', label: `${t.account.messagesTab} (${messages.length})`, icon: MessageSquare },
            {
              key: 'notifications',
              label: `${t.account.notificationsTab}${unreadNotifCount > 0 ? ` (${unreadNotifCount})` : ''}`,
              icon: Bell,
            },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white border-transparent shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-5 space-y-4">
        {accountError && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-red-800">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{accountError}</span>
            </div>
            <button
              type="button"
              onClick={loadAccountData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'uz' ? 'Qayta urinish' : 'Повторить'}</span>
            </button>
          </div>
        )}
        {tab === 'listings' && (
          <div>
            {myListings.length === 0 ? (
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-8 text-center">
                <p className="text-sm text-slate-600">{t.account.noListings}</p>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'sell' })}
                  className="mt-4 px-5 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 rounded-xl cursor-pointer"
                >
                  {t.nav.sellCar}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {myListings.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200/80 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 w-full sm:w-auto">
                      <div
                        onClick={() => navigate({ name: 'detail', id: item.id })}
                        className="w-24 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0 cursor-pointer"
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
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-[11px] font-bold uppercase tracking-wider ${
                            item.status === 'approved'
                              ? 'text-emerald-600'
                              : item.status === 'rejected'
                                ? 'text-red-600'
                                : 'text-violet-600'
                          }`}
                        >
                          {statusLabel(item.status)}
                          {item.category_name_uz ? ` · ${lang === 'uz' ? item.category_name_uz : item.category_name_ru}` : ''}
                        </p>
                        <h3
                          onClick={() => navigate({ name: 'detail', id: item.id })}
                          className="font-display text-base font-bold text-[#0F172A] truncate cursor-pointer hover:text-blue-600"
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

                    <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                      <button
                        type="button"
                        onClick={() => navigate({ name: 'sell', editListing: item })}
                        className="px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-200 hover:border-blue-500 rounded-xl cursor-pointer"
                      >
                        {t.account.edit}
                      </button>
                      {item.status !== 'sold' && (
                        <button
                          type="button"
                          onClick={() => handleMarkSold(item.id)}
                          className="px-3 py-2 text-xs font-semibold text-blue-700 border border-blue-200 bg-blue-50/50 rounded-xl cursor-pointer"
                        >
                          {t.account.markSold}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteListing(item.id)}
                        className="p-2 text-red-600 border border-red-200 hover:bg-red-50 rounded-xl cursor-pointer"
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
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-8 text-center text-sm text-slate-600">
                {t.account.noFavorites}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {favorites.map((item) => (
                  <ListingCard key={item.id} listing={item} />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'messages' && (
          <div className="space-y-3">
            {messages.length === 0 ? (
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-8 text-center text-sm text-slate-600">
                {t.account.noMessages}
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="bg-white border border-slate-200/80 rounded-2xl p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      <strong className="text-[#0F172A]">{m.sender_name}</strong> →{' '}
                      <strong className="text-[#0F172A]">{m.receiver_name}</strong> ·{' '}
                      <button
                        type="button"
                        onClick={() => navigate({ name: 'detail', id: m.listing_id })}
                        className="text-blue-600 hover:underline cursor-pointer font-semibold"
                      >
                        {m.listing_title}
                      </button>
                    </span>
                    <span className="font-mono">{formatRelativeTime(m.created_at, lang)}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-800">{m.body}</p>
                  <div className="mt-2.5">
                    <button
                      type="button"
                      onClick={() => setReplyTarget(m)}
                      className="text-xs font-bold text-violet-600 hover:underline cursor-pointer"
                    >
                      {t.account.reply}
                    </button>
                  </div>
                </div>
              ))
            )}

            {replyTarget && (
              <form onSubmit={handleSendReply} className="bg-white border border-blue-300 rounded-2xl p-4 space-y-3">
                <p className="text-xs font-bold text-[#0F172A]">
                  {t.account.reply}: {replyTarget.listing_title}
                </p>
                <textarea
                  rows={3}
                  required
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 rounded-xl cursor-pointer"
                  >
                    {t.detail.sendMessage}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReplyTarget(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-xl cursor-pointer"
                  >
                    {t.selectors.cancel}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {tab === 'notifications' && (
          <div className="space-y-3">
            {notifications.length > 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleMarkNotificationsRead}
                  className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  {t.account.markAllRead}
                </button>
              </div>
            )}
            {notifications.length === 0 ? (
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-8 text-center text-sm text-slate-600">
                {t.account.noNotifications}
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`bg-white border rounded-2xl p-4 ${
                    n.is_read === 0 ? 'border-blue-300 bg-blue-50/30' : 'border-slate-200/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-[#0F172A] text-sm">
                      {lang === 'uz' ? n.title_uz : n.title_ru}
                    </h3>
                    <span className="text-xs font-mono text-slate-400">
                      {formatRelativeTime(n.created_at, lang)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{lang === 'uz' ? n.body_uz : n.body_ru}</p>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <form
              onSubmit={handleSaveProfile}
              className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t.account.name}</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t.account.phone}</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t.mobile.telegramLabel}</label>
                  <input
                    type="text"
                    value={telegram}
                    onChange={(e) => setTelegram(e.target.value.replace(/^@+/, ''))}
                    placeholder={t.mobile.telegramPlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t.account.region}</label>
                  <select
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {UZBEKISTAN_REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t.account.accountType}</label>
                  <select
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value as 'private' | 'dealer')}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="private">{t.account.private}</option>
                    <option value="dealer">{t.account.dealer}</option>
                  </select>
                </div>
              </div>
              {profileSaved && <p className="text-xs font-semibold text-emerald-700">{t.account.profileSaved}</p>}
              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-violet-600 rounded-xl cursor-pointer"
              >
                {t.account.saveProfile}
              </button>
            </form>

            {/* Quick Mobile App Menu */}
            <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl divide-y divide-slate-100 overflow-hidden">
              <div className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {t.mobile.settingsSection}
              </div>

              <button
                type="button"
                onClick={() => navigate({ name: 'compare' })}
                className="w-full px-4 py-3.5 flex items-center justify-between text-sm font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <Scale className="w-4.5 h-4.5 text-blue-600" />
                  <span>{t.mobile.openCompare}</span>
                </span>
                <span className="flex items-center gap-1.5 text-xs font-mono text-slate-500">
                  <span>{compareIds.length}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </span>
              </button>

              <div className="px-4 py-3.5 flex items-center justify-between text-sm font-semibold text-[#0F172A]">
                <span className="flex items-center gap-3">
                  <Globe className="w-4.5 h-4.5 text-blue-600" />
                  <span>{t.mobile.languageLabel}</span>
                </span>
                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setLang('uz')}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                      lang === 'uz' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    O'zbek
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('ru')}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                      lang === 'ru' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    Русский
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate({ name: 'admin' })}
                className="w-full px-4 py-3.5 flex items-center justify-between text-sm font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <Shield className="w-4.5 h-4.5 text-violet-600" />
                  <span>{t.mobile.adminShortcut}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
