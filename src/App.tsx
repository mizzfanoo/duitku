import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import { AppView, ExpenseItem, ExpenseReceipt, Language, UserProfileData } from './types/expense';
import {
  buildMonthlySummaries,
  clearAllExpenses,
  getLocalDateString,
  loadExpenses,
  loadLocalProfile,
  makeSeedExpenses,
  resetToSampleExpenses,
  saveExpenses,
  saveLocalProfile,
} from './data/expenseStore';
import {
  addExpenseToFirestore,
  clearAllUserExpensesInFirestore,
  deleteExpenseFromFirestore,
  ensureUserProfile,
  saveUserProfileToFirestore,
  seedSampleExpensesToFirestore,
  subscribeUserExpenses,
  updateExpensePriorityInFirestore,
} from './services/firestoreService';
import { getT, loadLanguage, saveLanguage } from './i18n/translations';
import { HeaderNav } from './components/HeaderNav';
import { HariIniView } from './components/HariIniView';
import { TambahBelanjaView } from './components/TambahBelanjaView';
import { TahunIniView } from './components/TahunIniView';
import { ReceiptModal } from './components/ReceiptModal';
import { ProfileModal } from './components/ProfileModal';
import { AdminView } from './components/AdminView';

export default function App() {
  const [lang, setLang] = useState<Language>(() => loadLanguage());
  const [activeView, setActiveView] = useState<AppView>('today');
  const [localExpenses, setLocalExpenses] = useState<ExpenseItem[]>(() => loadExpenses());
  const [localProfile, setLocalProfile] = useState<UserProfileData>(() => loadLocalProfile());
  const [cloudExpenses, setCloudExpenses] = useState<ExpenseItem[]>([]);
  const [cloudProfile, setCloudProfile] = useState<UserProfileData | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [syncNotice, setSyncNotice] = useState('');

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [previewTarget, setPreviewTarget] = useState<{
    receipt: ExpenseReceipt;
    note: string;
  } | null>(null);

  const t = getT(lang);

  useEffect(() => {
    saveLanguage(lang);
    document.documentElement.lang = lang;
    document.title =
      lang === 'en'
        ? 'Duitku — Daily Expense Tracker'
        : 'Duitku — Penjejak Perbelanjaan Harian';
  }, [lang]);

  useEffect(() => {
    saveExpenses(localExpenses);
  }, [localExpenses]);

  useEffect(() => {
    saveLocalProfile(localProfile);
  }, [localProfile]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
      if (!user) {
        setCloudExpenses([]);
        setCloudProfile(null);
        setCloudLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = currentUser?.uid ?? null;

  useEffect(() => {
    if (!authReady || !uid || !currentUser) return;

    let cancelled = false;
    let unsubscribeExpenses: (() => void) | null = null;
    setCloudLoading(true);
    setSyncNotice('');

    (async () => {
      try {
        const ensured = await ensureUserProfile(currentUser);
        if (cancelled) return;
        setCloudProfile(ensured);

        unsubscribeExpenses = subscribeUserExpenses(
          uid,
          (items) => {
            if (!cancelled) {
              setCloudExpenses(items);
              setCloudLoading(false);
            }
          },
          (err) => {
            if (!cancelled) {
              const msg = err instanceof Error ? err.message : String(err);
              setSyncNotice(
                msg.includes('Quota exceeded') ? t.errQuotaExceeded : t.errOfflineSync
              );
              setCloudLoading(false);
            }
          }
        );
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : String(err);
          setSyncNotice(
            msg.includes('Quota exceeded') ? t.errQuotaExceeded : t.errOfflineSync
          );
          setCloudLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (unsubscribeExpenses) {
        unsubscribeExpenses();
      }
    };
  }, [authReady, uid, currentUser, t.errOfflineSync, t.errQuotaExceeded]);

  const isSignedIn = Boolean(currentUser);
  const expenses = isSignedIn ? cloudExpenses : localExpenses;
  const profile: UserProfileData = isSignedIn
    ? cloudProfile ?? {
        displayName: currentUser?.displayName || t.defaultUserName,
        avatarUrl: currentUser?.photoURL || null,
      }
    : localProfile;

  const todayStr = getLocalDateString();
  const currentYear = new Date().getFullYear();

  const todayItems = useMemo(
    () =>
      expenses
        .filter((item) => item.date === todayStr)
        .sort((a, b) => b.createdAt - a.createdAt),
    [expenses, todayStr]
  );

  const todayPentingTotal = useMemo(
    () =>
      todayItems
        .filter((item) => item.priority === 'penting')
        .reduce((sum, item) => sum + item.amount, 0),
    [todayItems]
  );

  const todayTakPentingTotal = useMemo(
    () =>
      todayItems
        .filter((item) => item.priority === 'tak-penting')
        .reduce((sum, item) => sum + item.amount, 0),
    [todayItems]
  );

  const todayTotal = todayPentingTotal + todayTakPentingTotal;
  const todayTakPentingPct =
    todayTotal > 0 ? (todayTakPentingTotal / todayTotal) * 100 : 0;

  const yearItems = useMemo(
    () => expenses.filter((item) => item.date.startsWith(`${currentYear}-`)),
    [expenses, currentYear]
  );

  const yearlyPentingTotal = useMemo(
    () =>
      yearItems
        .filter((item) => item.priority === 'penting')
        .reduce((sum, item) => sum + item.amount, 0),
    [yearItems]
  );

  const yearlyTakPentingTotal = useMemo(
    () =>
      yearItems
        .filter((item) => item.priority === 'tak-penting')
        .reduce((sum, item) => sum + item.amount, 0),
    [yearItems]
  );

  const yearlyTotal = yearlyPentingTotal + yearlyTakPentingTotal;

  const monthlySummaries = useMemo(
    () => buildMonthlySummaries(expenses, currentYear, lang),
    [expenses, currentYear, lang]
  );

  const handleSignIn = async () => {
    if (authLoading) return;
    setAuthLoading(true);
    setSyncNotice('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setSyncNotice(t.errAuthCancelled);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setSyncNotice('');
    await signOut(auth);
  };

  const handleSaveProfile = async (updated: UserProfileData) => {
    if (uid) {
      const saved = await saveUserProfileToFirestore(uid, updated);
      setCloudProfile(saved);
    } else {
      setLocalProfile(updated);
    }
  };

  const handleAddExpense = async (newItem: ExpenseItem) => {
    if (uid) {
      await addExpenseToFirestore(uid, newItem);
    } else {
      setLocalExpenses((prev) => [newItem, ...prev]);
    }
  };

  const handleTogglePriority = async (id: string) => {
    const target = expenses.find((item) => item.id === id);
    if (!target) return;
    const nextPriority = target.priority === 'penting' ? 'tak-penting' : 'penting';
    if (uid) {
      await updateExpensePriorityInFirestore(uid, id, nextPriority);
    } else {
      setLocalExpenses((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, priority: nextPriority } : item
        )
      );
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (uid) {
      await deleteExpenseFromFirestore(uid, id);
    } else {
      setLocalExpenses((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const handleResetSample = async () => {
    if (uid) {
      await seedSampleExpensesToFirestore(uid, makeSeedExpenses());
    } else {
      setLocalExpenses(resetToSampleExpenses());
    }
  };

  const handleClearAll = async () => {
    if (uid) {
      await clearAllUserExpensesInFirestore(uid);
    } else {
      setLocalExpenses(clearAllExpenses());
    }
  };

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <HeaderNav
        lang={lang}
        onChangeLang={setLang}
        activeView={activeView}
        onNavigate={handleNavigate}
        todayTotal={todayTotal}
        todayTakPentingPct={todayTakPentingPct}
        todayCount={todayItems.length}
        profile={profile}
        isSignedIn={isSignedIn}
        authLoading={authLoading}
        userEmail={currentUser?.email ?? null}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        onOpenProfileModal={() => setProfileModalOpen(true)}
        onResetSample={() => void handleResetSample()}
        onClearAll={() => void handleClearAll()}
      />

      {syncNotice && (
        <div
          role="status"
          className="max-w-5xl w-full mx-auto px-space-md md:px-space-lg pt-space-sm"
        >
          <div className="bg-surface-container border border-error/40 text-error text-xs font-medium rounded-xl px-4 py-2.5 flex items-center justify-between gap-2">
            <span>{syncNotice}</span>
            <button
              type="button"
              onClick={() => setSyncNotice('')}
              aria-label={t.cancel}
              className="p-1 rounded-lg hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>
        </div>
      )}

      {activeView === 'today' && (
        <main className="flex-1 w-full">
          <HariIniView
            lang={lang}
            todayItems={todayItems}
            todayTotal={todayTotal}
            yearlyTotal={yearlyTotal}
            todayPentingTotal={todayPentingTotal}
            todayTakPentingTotal={todayTakPentingTotal}
            isCloudSynced={isSignedIn}
            loadingCloud={cloudLoading}
            onNavigate={handleNavigate}
            onTogglePriority={(id) => void handleTogglePriority(id)}
            onDeleteExpense={(id) => void handleDeleteExpense(id)}
            onPreviewReceipt={(receipt, note) => setPreviewTarget({ receipt, note })}
          />
        </main>
      )}

      {activeView === 'add' && (
        <TambahBelanjaView
          lang={lang}
          onAddExpense={handleAddExpense}
          onNavigate={handleNavigate}
          onPreviewReceipt={(receipt, note) => setPreviewTarget({ receipt, note })}
        />
      )}

      {activeView === 'yearly' && (
        <TahunIniView
          lang={lang}
          year={currentYear}
          yearlyTotal={yearlyTotal}
          yearlyPentingTotal={yearlyPentingTotal}
          yearlyTakPentingTotal={yearlyTakPentingTotal}
          transactionCount={yearItems.length}
          monthlySummaries={monthlySummaries}
          onNavigate={handleNavigate}
          onDeleteExpense={(id) => void handleDeleteExpense(id)}
          onPreviewReceipt={(receipt, note) => setPreviewTarget({ receipt, note })}
        />
      )}

      {activeView === 'admin' && (
        <AdminView
          lang={lang}
          localProfile={profile}
          localExpenses={expenses}
          isSignedIn={isSignedIn}
          userEmail={currentUser?.email ?? null}
          adminToken={adminToken}
          onSignIn={() => void handleSignIn()}
          onSetAdminToken={setAdminToken}
          onClearAll={() => void handleClearAll()}
          onPreviewReceipt={(receipt, note) => setPreviewTarget({ receipt, note })}
        />
      )}

      <ProfileModal
        lang={lang}
        open={profileModalOpen}
        profile={profile}
        isCloudSynced={isSignedIn}
        onSave={handleSaveProfile}
        onClose={() => setProfileModalOpen(false)}
      />

      <ReceiptModal
        lang={lang}
        receipt={previewTarget?.receipt ?? null}
        note={previewTarget?.note}
        onClose={() => setPreviewTarget(null)}
      />
    </div>
  );
}
