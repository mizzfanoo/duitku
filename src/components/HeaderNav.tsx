import { useState } from 'react';
import { AppView, Language, UserProfileData } from '../types/expense';
import { formatRM } from '../data/expenseStore';
import { getT } from '../i18n/translations';

interface HeaderNavProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  todayTotal: number;
  todayTakPentingPct: number;
  todayCount: number;
  profile: UserProfileData;
  isSignedIn: boolean;
  authLoading: boolean;
  userEmail: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenProfileModal: () => void;
  onResetSample: () => void;
  onClearAll: () => void;
}

export function HeaderNav({
  lang,
  onChangeLang,
  activeView,
  onNavigate,
  todayTotal,
  todayTakPentingPct,
  todayCount,
  profile,
  isSignedIn,
  authLoading,
  userEmail,
  onSignIn,
  onSignOut,
  onOpenProfileModal,
  onResetSample,
  onClearAll,
}: HeaderNavProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const t = getT(lang);

  const navItems: { id: AppView; label: string; shortLabel?: string; icon: string }[] = [
    { id: 'today', label: t.navToday, icon: 'today' },
    { id: 'add', label: t.navAdd, shortLabel: t.navAddShort, icon: 'add_circle' },
    { id: 'yearly', label: t.navYearly, icon: 'bar_chart' },
    { id: 'admin', label: t.navAdmin, icon: 'admin_panel_settings' },
  ];

  const displayName = profile.displayName || t.defaultUserName;
  const userInitial = displayName.charAt(0).toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-surface/95 backdrop-blur-md border-b border-outline-variant/40">
        <div className="max-w-5xl mx-auto flex justify-between items-center w-full px-space-md md:px-space-lg h-16 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('today')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 rounded-xl py-1 pr-1 hover:opacity-90 transition-opacity"
          >
            <span className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary border border-outline-variant shrink-0">
              <span className="material-symbols-outlined text-xl">account_balance_wallet</span>
            </span>
            <span className="font-display text-[22px] leading-7 font-bold tracking-tight text-on-surface">
              Duitku
            </span>
          </button>

          <nav aria-label="Main Navigation" className="hidden md:flex items-center gap-1.5">
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`px-3.5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-all duration-150 active:scale-95 ${
                    isActive
                      ? 'bg-primary-container text-on-primary-container'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[19px] ${
                      isActive ? 'material-symbols-filled' : ''
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0 relative">
            {/* Bilingual BM / EN switcher */}
            <div
              role="group"
              aria-label="Pilihan Bahasa / Language"
              className="flex items-center p-0.5 rounded-xl bg-surface-container border border-outline-variant/80 shrink-0"
            >
              <button
                type="button"
                onClick={() => onChangeLang('ms')}
                aria-pressed={lang === 'ms'}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors ${
                  lang === 'ms'
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                BM
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                aria-pressed={lang === 'en'}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors ${
                  lang === 'en'
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                EN
              </button>
            </div>

            {/* Profile chip: Avatar next to Name */}
            <button
              type="button"
              onClick={onOpenProfileModal}
              aria-label={t.editProfile}
              title={t.editProfileTooltip}
              className="min-h-[40px] px-2 sm:px-2.5 py-1.5 rounded-xl bg-surface-container border border-outline-variant/80 flex items-center gap-2 text-xs font-semibold text-on-surface hover:bg-surface-container-high hover:border-primary/40 transition-colors whitespace-nowrap shrink-0"
            >
              <span className="w-7 h-7 rounded-full bg-primary-container/20 border border-primary/40 text-primary flex items-center justify-center text-[11px] font-bold overflow-hidden shrink-0">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  userInitial
                )}
              </span>
              <span className="hidden sm:inline max-w-[110px] truncate">
                {displayName}
              </span>
              <span className="hidden sm:inline material-symbols-outlined text-[14px] text-on-surface-variant">
                edit
              </span>
            </button>

            {!isSignedIn && (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authLoading}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-primary-container text-on-primary-container text-xs font-semibold hover:brightness-110 active:scale-95 transition-all whitespace-nowrap shrink-0 disabled:opacity-60 flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">login</span>
                <span className="hidden sm:inline">
                  {authLoading ? t.connecting : t.signIn}
                </span>
              </button>
            )}

            <button
              type="button"
              aria-label={t.notifications}
              aria-expanded={notifOpen}
              onClick={() => {
                setConfirmClear(false);
                setNotifOpen((prev) => !prev);
              }}
              className="relative min-h-[44px] min-w-[44px] rounded-xl bg-surface-container border border-outline-variant/60 flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface active:scale-95 transition-all duration-150"
            >
              <span className="material-symbols-outlined text-xl">notifications</span>
            </button>

            {notifOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => {
                    setNotifOpen(false);
                    setConfirmClear(false);
                  }}
                  aria-hidden="true"
                />
                <div className="absolute right-0 top-14 z-50 w-80 bg-surface-container border border-outline-variant rounded-xl shadow-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-semibold text-on-surface">
                      {t.summaryAndAccount}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      aria-label={t.cancel}
                      className="text-on-surface-variant hover:text-on-surface p-1 rounded-lg"
                    >
                      <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                  </div>

                  <div className="p-3 rounded-lg bg-surface-container-low border border-outline-variant/60 flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-full bg-primary-container/20 border border-primary/40 text-primary flex items-center justify-center text-xs font-bold overflow-hidden shrink-0">
                        {profile.avatarUrl ? (
                          <img
                            src={profile.avatarUrl}
                            alt={displayName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          userInitial
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-on-surface truncate">
                          {displayName}
                        </p>
                        <p className="text-[11px] text-on-surface-variant truncate">
                          {isSignedIn ? `${t.cloudSynced}${userEmail ? ` · ${userEmail}` : ''}` : t.localMode}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          onOpenProfileModal();
                        }}
                        className="text-[11px] font-semibold text-primary hover:underline whitespace-nowrap"
                      >
                        {t.edit}
                      </button>
                      {isSignedIn ? (
                        <button
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            onSignOut();
                          }}
                          className="text-[11px] font-semibold text-on-surface-variant hover:text-error whitespace-nowrap"
                        >
                          {t.signOut}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            onSignIn();
                          }}
                          disabled={authLoading}
                          className="text-[11px] font-semibold text-primary hover:underline whitespace-nowrap"
                        >
                          {t.signIn}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="p-3 rounded-lg bg-surface-container-low border border-outline-variant/60">
                      <p className="font-semibold text-on-surface">
                        {t.todayTxRecorded(todayCount)}
                      </p>
                      <p className="text-on-surface-variant mt-1 tabular-nums">
                        {t.currentTotal} {formatRM(todayTotal)}
                      </p>
                    </div>

                    <div className="p-3 rounded-lg bg-surface-container-low border border-outline-variant/60">
                      <p className="font-semibold text-on-surface">{t.priorityRatio}</p>
                      <p className="text-on-surface-variant mt-1 tabular-nums">
                        {todayTakPentingPct > 40
                          ? t.highNonEssentialAlert(todayTakPentingPct.toFixed(1))
                          : t.goodDisciplineAlert(todayTakPentingPct.toFixed(1))}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-outline-variant/60 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          onResetSample();
                          setConfirmClear(false);
                          setNotifOpen(false);
                        }}
                        className="text-xs font-medium text-on-surface-variant hover:text-primary transition-colors py-1"
                      >
                        {t.loadSampleData}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!confirmClear) {
                            setConfirmClear(true);
                            return;
                          }
                          onClearAll();
                          setConfirmClear(false);
                          setNotifOpen(false);
                        }}
                        className={`text-xs font-medium transition-colors py-1 ${
                          confirmClear
                            ? 'text-error font-semibold underline'
                            : 'text-on-surface-variant hover:text-error'
                        }`}
                      >
                        {confirmClear ? t.confirmClearAll : t.clearAllData}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmClear(false);
                        setNotifOpen(false);
                        onNavigate('add');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-container text-xs font-semibold hover:brightness-110 transition-all"
                    >
                      {t.navAdd}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 w-full z-40 bg-surface-container/95 backdrop-blur-md border-t border-outline-variant/60 grid grid-cols-4 items-center px-1 py-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.35)]"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl px-2 py-1 active:scale-95 transition-all duration-150 ${
                isActive
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[21px] ${
                  isActive ? 'material-symbols-filled' : ''
                }`}
              >
                {item.icon}
              </span>
              <span className="text-[11px] leading-[14px] font-medium mt-0.5 whitespace-nowrap">
                {item.shortLabel || item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
