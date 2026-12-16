import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AdminUserRecord,
  ExpenseItem,
  ExpenseReceipt,
  Language,
  UserProfileData,
} from '../types/expense';
import { formatRM, formatReadableDateMs } from '../data/expenseStore';
import { fetchAllUsersForAdmin } from '../services/firestoreService';
import { getT } from '../i18n/translations';

interface AdminViewProps {
  lang: Language;
  localProfile: UserProfileData;
  localExpenses: ExpenseItem[];
  isSignedIn: boolean;
  userEmail: string | null;
  adminToken: string | null;
  onSignIn: () => void;
  onSetAdminToken: (token: string | null) => void;
  onClearAll: () => void;
  onPreviewReceipt: (receipt: ExpenseReceipt, note: string) => void;
}

export function AdminView({
  lang,
  localProfile,
  localExpenses,
  isSignedIn,
  userEmail,
  adminToken,
  onSignIn,
  onSetAdminToken,
  onClearAll,
  onPreviewReceipt,
}: AdminViewProps) {
  const t = getT(lang);
  const [statusLoading, setStatusLoading] = useState(true);
  const [configured, setConfigured] = useState<boolean>(true);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [selectedUid, setSelectedUid] = useState<string>('local-device');
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [cloudUsers, setCloudUsers] = useState<AdminUserRecord[] | null>(null);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudError, setCloudError] = useState('');

  const checkAdminStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/admin/status');
      if (res.ok) {
        const data = (await res.json()) as { configured?: boolean };
        setConfigured(Boolean(data.configured));
      }
    } catch {
      // Keep default configured state if offline
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkAdminStatus();
  }, [checkAdminStatus]);

  useEffect(() => {
    if (!adminToken) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/admin/session', {
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (!res.ok && !cancelled) {
          onSetAdminToken(null);
        }
      } catch {
        // ignore transient network check
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [adminToken, onSetAdminToken]);

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const trimmed = passcodeInput.trim();
    if (!trimmed) {
      setAuthError(t.errEnterPasscode);
      return;
    }

    setSubmitting(true);
    setAuthError('');
    try {
      const endpoint = configured ? '/api/admin/verify' : '/api/admin/bootstrap';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: trimmed }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || t.errInvalidPasscode);
        return;
      }
      setConfigured(true);
      setPasscodeInput('');
      onSetAdminToken(data.token);
    } catch {
      setAuthError(t.errServerVerify);
    } finally {
      setSubmitting(false);
    }
  };

  const loadCloudUsers = useCallback(async () => {
    if (!adminToken || !isSignedIn) {
      setCloudUsers(null);
      setCloudError('');
      return;
    }
    setCloudLoading(true);
    setCloudError('');
    try {
      const records = await fetchAllUsersForAdmin();
      setCloudUsers(records);
      if (records.length > 0) {
        setSelectedUid(records[0].uid);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setCloudUsers(null);
      setCloudError(
        msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')
          ? t.errAdminPermission
          : t.errAdminLoadUsers
      );
    } finally {
      setCloudLoading(false);
    }
  }, [adminToken, isSignedIn, t.errAdminLoadUsers, t.errAdminPermission]);

  useEffect(() => {
    void loadCloudUsers();
  }, [loadCloudUsers]);

  const localRecord: AdminUserRecord = useMemo(() => {
    const pentingTotal = localExpenses
      .filter((e) => e.priority === 'penting')
      .reduce((sum, e) => sum + e.amount, 0);
    const takPentingTotal = localExpenses
      .filter((e) => e.priority === 'tak-penting')
      .reduce((sum, e) => sum + e.amount, 0);
    return {
      uid: 'local-device',
      displayName: `${localProfile.displayName} ${t.thisDeviceSuffix}`,
      avatarUrl: localProfile.avatarUrl,
      expenses: [...localExpenses].sort((a, b) => b.createdAt - a.createdAt),
      totalSpent: pentingTotal + takPentingTotal,
      pentingTotal,
      takPentingTotal,
    };
  }, [localExpenses, localProfile, t.thisDeviceSuffix]);

  const displayedUsers = useMemo(
    () => (cloudUsers && cloudUsers.length > 0 ? cloudUsers : [localRecord]),
    [cloudUsers, localRecord]
  );

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return displayedUsers;
    return displayedUsers.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
    );
  }, [displayedUsers, searchTerm]);

  const activeRecord =
    filteredUsers.find((u) => u.uid === selectedUid) || filteredUsers[0] || null;

  const globalTotals = useMemo(() => {
    const totalSpent = displayedUsers.reduce((sum, u) => sum + u.totalSpent, 0);
    const penting = displayedUsers.reduce((sum, u) => sum + u.pentingTotal, 0);
    const txCount = displayedUsers.reduce((sum, u) => sum + u.expenses.length, 0);
    return {
      userCount: displayedUsers.length,
      totalSpent,
      pentingPct: totalSpent > 0 ? (penting / totalSpent) * 100 : 0,
      txCount,
    };
  }, [displayedUsers]);

  if (!adminToken) {
    return (
      <main className="flex-1 w-full max-w-5xl mx-auto px-space-md md:px-space-lg pt-space-lg pb-28 md:pb-space-xl flex items-center justify-center">
        <div className="w-full max-w-md bg-surface-container border border-outline-variant rounded-2xl p-6 space-y-5 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-primary-container/15 border border-primary-container/40 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl">
                admin_panel_settings
              </span>
            </div>
            <div>
              <h1 className="font-display text-lg font-semibold text-on-surface">
                {configured ? t.adminAccessTitle : t.adminSetupTitle}
              </h1>
              <p className="text-xs text-on-surface-variant">
                {configured ? t.adminAccessDesc : t.adminSetupDesc}
              </p>
            </div>
          </div>

          {statusLoading ? (
            <div className="py-6 text-center text-xs text-on-surface-variant">
              {t.checkingServerSecurity}
            </div>
          ) : (
            <form onSubmit={handlePasscodeSubmit} className="space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor="admin-passcode-input"
                  className="block text-xs font-semibold text-on-surface-variant"
                >
                  {t.adminPasscodeLabel}
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-3 pointer-events-none">
                    lock
                  </span>
                  <input
                    id="admin-passcode-input"
                    type="password"
                    autoFocus
                    value={passcodeInput}
                    onChange={(e) => {
                      setPasscodeInput(e.target.value);
                      if (authError) setAuthError('');
                    }}
                    placeholder={
                      configured ? t.adminPasscodePlaceholder : t.adminSetupPlaceholder
                    }
                    className="w-full min-h-[44px] bg-surface-container-low border border-outline-variant rounded-xl pl-10 pr-4 py-2 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none transition-colors"
                  />
                </div>
              </div>

              {authError && (
                <p role="alert" className="text-xs font-medium text-error">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-xl bg-primary-container text-on-primary-container text-sm font-semibold hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[19px]">lock_open</span>
                <span>
                  {submitting
                    ? t.verifying
                    : configured
                    ? t.unlockAdminDashboard
                    : t.setAndUnlockDashboard}
                </span>
              </button>
            </form>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-space-md md:px-space-lg pt-space-sm pb-28 md:pb-space-xl space-y-space-md">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium text-primary">
            {t.protectedAdminMode}
          </p>
          <h1 className="font-display text-[28px] leading-[36px] font-semibold text-on-surface">
            {t.adminDashboard}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isSignedIn && (
            <button
              type="button"
              onClick={() => void loadCloudUsers()}
              disabled={cloudLoading}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-surface-container border border-outline-variant text-on-surface hover:bg-surface-container-high text-xs font-semibold active:scale-95 transition-all disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[18px]">refresh</span>
              <span>{cloudLoading ? t.loadingUsers : t.refresh}</span>
            </button>
          )}
          {localExpenses.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (!confirmClear) {
                  setConfirmClear(true);
                  return;
                }
                onClearAll();
                setConfirmClear(false);
              }}
              className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold active:scale-95 transition-all ${
                confirmClear
                  ? 'bg-error-container border-error text-on-error-container'
                  : 'bg-surface-container border-outline-variant text-on-surface-variant hover:text-error hover:border-error/40'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">delete_sweep</span>
              <span>{confirmClear ? t.confirmClearAll : t.clearAllData}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onSetAdminToken(null)}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-surface-container border border-outline-variant text-on-surface-variant hover:text-error hover:border-error/40 text-xs font-semibold active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">lock</span>
            <span>{t.lockAgain}</span>
          </button>
        </div>
      </section>

      {(!isSignedIn || cloudError) ? (
        <div className="bg-surface-container border border-outline-variant rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-on-surface">
              {cloudError ? t.errAdminLoadUsers : t.localDeviceOnlyTitle}
            </p>
            <p className="text-xs text-on-surface-variant mt-0.5">
              {cloudError || t.errAdminPermission}
              {userEmail ? ` (${userEmail})` : ''}
            </p>
          </div>
          {!isSignedIn && (
            <button
              type="button"
              onClick={onSignIn}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-semibold hover:brightness-110 active:scale-95 transition-all whitespace-nowrap shrink-0"
            >
              {t.adminSignInBtn}
            </button>
          )}
        </div>
      ) : (
        <div className="bg-surface-container border border-outline-variant rounded-xl p-4">
          <p className="text-xs font-semibold text-primary">
            {t.cloudSynced}
          </p>
          <p className="text-xs text-on-surface-variant mt-0.5">
            {userEmail || t.combinedAllRecords}
          </p>
        </div>
      )}

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-space-md">
        <div className="bg-surface-container border border-outline-variant rounded-xl p-space-md">
          <p className="text-xs font-semibold text-on-surface-variant">{t.totalUsers}</p>
          <p className="font-display text-2xl font-bold text-on-surface tabular-nums mt-1">
            {globalTotals.userCount}
          </p>
          <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
            {t.txRecordsCount(globalTotals.txCount)}
          </p>
        </div>

        <div className="bg-surface-container border border-outline-variant rounded-xl p-space-md">
          <p className="text-xs font-semibold text-on-surface-variant">
            {t.totalSpendAllUsers}
          </p>
          <p className="font-display text-2xl font-bold text-on-surface tabular-nums mt-1">
            {formatRM(globalTotals.totalSpent)}
          </p>
          <p className="text-xs text-on-surface-variant mt-0.5">
            {t.combinedAllRecords}
          </p>
        </div>

        <div className="bg-surface-container border border-outline-variant rounded-xl p-space-md">
          <p className="text-xs font-semibold text-on-surface-variant">
            {t.globalEssentialRatio}
          </p>
          <p className="font-display text-2xl font-bold text-primary tabular-nums mt-1">
            {globalTotals.pentingPct.toFixed(1)}%
          </p>
          <p className="text-xs text-on-surface-variant mt-0.5">
            {t.prioritySpending}
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-space-md items-start">
        <div className="lg:col-span-5 bg-surface-container border border-outline-variant rounded-xl overflow-hidden">
          <div className="p-space-md border-b border-outline-variant space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-on-surface">
                {t.userDirectory}
              </h2>
              <span className="text-xs text-on-surface-variant tabular-nums">
                {t.userCountLabel(filteredUsers.length)}
              </span>
            </div>
            <div className="relative flex items-center">
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 pointer-events-none">
                search
              </span>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t.searchUserPlaceholder}
                aria-label={t.searchUserPlaceholder}
                className="w-full min-h-[40px] bg-surface-container-low border border-outline-variant rounded-lg pl-9 pr-3 py-1.5 text-xs text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="divide-y divide-outline-variant/60 max-h-[460px] overflow-y-auto">
            {filteredUsers.length === 0 ? (
              <div className="p-6 text-center text-xs text-on-surface-variant">
                {t.noUsersFound}
              </div>
            ) : (
              filteredUsers.map((u) => {
                const isSelected = activeRecord?.uid === u.uid;
                const initial = u.displayName.charAt(0).toUpperCase();
                return (
                  <button
                    key={u.uid}
                    type="button"
                    onClick={() => setSelectedUid(u.uid)}
                    className={`w-full text-left p-space-md flex items-center justify-between gap-3 transition-colors ${
                      isSelected
                        ? 'bg-primary-container/15'
                        : 'hover:bg-surface-container-high/40'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-full bg-surface-container-high border border-outline-variant text-primary flex items-center justify-center text-sm font-bold overflow-hidden shrink-0">
                        {u.avatarUrl ? (
                          <img
                            src={u.avatarUrl}
                            alt={u.displayName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          initial
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-on-surface truncate">
                          {u.displayName}
                        </p>
                        <p className="text-[11px] text-on-surface-variant tabular-nums">
                          {t.txRecordsCount(u.expenses.length)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold text-on-surface tabular-nums">
                        {formatRM(u.totalSpent)}
                      </p>
                      <p className="text-[11px] text-primary tabular-nums">
                        {u.totalSpent > 0
                          ? t.pctEssential(((u.pentingTotal / u.totalSpent) * 100).toFixed(0))
                          : t.pctEssential('0')}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-surface-container border border-outline-variant rounded-xl overflow-hidden">
          {!activeRecord ? (
            <div className="p-8 text-center text-xs text-on-surface-variant">
              {t.selectUserPrompt}
            </div>
          ) : (
            <>
              <div className="p-space-md border-b border-outline-variant flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-11 h-11 rounded-full bg-primary-container/20 border border-primary/40 text-primary flex items-center justify-center text-sm font-bold overflow-hidden shrink-0">
                    {activeRecord.avatarUrl ? (
                      <img
                        src={activeRecord.avatarUrl}
                        alt={activeRecord.displayName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      activeRecord.displayName.charAt(0).toUpperCase()
                    )}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-semibold text-on-surface truncate">
                      {activeRecord.displayName}
                    </h2>
                    <p className="text-[11px] text-on-surface-variant truncate">
                      ID: {activeRecord.uid}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs tabular-nums">
                  <span className="text-primary font-semibold">
                    {t.penting}: {formatRM(activeRecord.pentingTotal)}
                  </span>
                  <span className="text-outline-variant" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-secondary font-semibold">
                    {t.takPenting}: {formatRM(activeRecord.takPentingTotal)}
                  </span>
                </div>
              </div>

              {activeRecord.expenses.length === 0 ? (
                <div className="p-8 text-center text-xs text-on-surface-variant">
                  {t.userNoExpenses}
                </div>
              ) : (
                <div className="divide-y divide-outline-variant/60 max-h-[460px] overflow-y-auto">
                  {activeRecord.expenses.map((item) => {
                    const isPenting = item.priority === 'penting';
                    return (
                      <div
                        key={item.id}
                        className="p-space-md flex items-center justify-between gap-3 hover:bg-surface-container-high/30 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-lg bg-surface-container-high border border-outline-variant flex items-center justify-center shrink-0 ${
                              isPenting ? 'text-primary' : 'text-secondary'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              {item.icon}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-sm font-medium text-on-surface truncate">
                                {item.note}
                              </p>
                              {item.receipt && (
                                <button
                                  type="button"
                                  onClick={() => onPreviewReceipt(item.receipt!, item.note)}
                                  aria-label={t.receiptFor(item.note)}
                                  className="inline-flex items-center justify-center w-6 h-6 rounded bg-surface-container-highest text-primary hover:bg-primary-container/20 transition-colors shrink-0"
                                >
                                  <span className="material-symbols-outlined text-[13px]">
                                    receipt_long
                                  </span>
                                </button>
                              )}
                            </div>
                            <p className="text-xs text-on-surface-variant">
                              {formatReadableDateMs(item.date, lang)} · {item.time}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="text-sm font-semibold text-on-surface tabular-nums">
                            {formatRM(item.amount)}
                          </p>
                          <span
                            className={`inline-block mt-0.5 text-[11px] font-medium ${
                              isPenting ? 'text-primary' : 'text-secondary'
                            }`}
                          >
                            {isPenting ? t.penting : t.takPenting}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
