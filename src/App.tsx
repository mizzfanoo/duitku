import { useEffect, useMemo, useState } from 'react';
import { AppView, ExpenseItem, ExpenseReceipt, Language, UserProfileData } from './types/expense';
import {
  buildMonthlySummaries,
  getLocalDateString,
  loadExpenses,
  loadLocalProfile,
  resetToSampleExpenses,
  saveExpenses,
  saveLocalProfile,
} from './data/expenseStore';
import { loadLanguage, saveLanguage } from './i18n/translations';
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
  const [expenses, setExpenses] = useState<ExpenseItem[]>(() => loadExpenses());
  const [profile, setProfile] = useState<UserProfileData>(() => loadLocalProfile());
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [previewTarget, setPreviewTarget] = useState<{
    receipt: ExpenseReceipt;
    note: string;
  } | null>(null);

  useEffect(() => {
    saveLanguage(lang);
    document.documentElement.lang = lang;
    document.title =
      lang === 'en'
        ? 'Duitku — Daily Expense Tracker'
        : 'Duitku — Penjejak Perbelanjaan Harian';
  }, [lang]);

  useEffect(() => {
    saveExpenses(expenses);
  }, [expenses]);

  useEffect(() => {
    saveLocalProfile(profile);
  }, [profile]);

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

  const handleSaveProfile = (updated: UserProfileData) => {
    setProfile(updated);
  };

  const handleAddExpense = (newItem: ExpenseItem) => {
    setExpenses((prev) => [newItem, ...prev]);
  };

  const handleTogglePriority = (id: string) => {
    setExpenses((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              priority: item.priority === 'penting' ? 'tak-penting' : 'penting',
            }
          : item
      )
    );
  };

  const handleDeleteExpense = (id: string) => {
    setExpenses((prev) => prev.filter((item) => item.id !== id));
  };

  const handleResetSample = () => {
    setExpenses(resetToSampleExpenses());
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
        onOpenProfileModal={() => setProfileModalOpen(true)}
        onResetSample={handleResetSample}
      />

      {activeView === 'today' && (
        <main className="flex-1 w-full">
          <HariIniView
            lang={lang}
            todayItems={todayItems}
            todayTotal={todayTotal}
            yearlyTotal={yearlyTotal}
            todayPentingTotal={todayPentingTotal}
            todayTakPentingTotal={todayTakPentingTotal}
            onNavigate={handleNavigate}
            onTogglePriority={handleTogglePriority}
            onDeleteExpense={handleDeleteExpense}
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
          onDeleteExpense={handleDeleteExpense}
          onPreviewReceipt={(receipt, note) => setPreviewTarget({ receipt, note })}
        />
      )}

      {activeView === 'admin' && (
        <AdminView
          lang={lang}
          localProfile={profile}
          localExpenses={expenses}
          adminToken={adminToken}
          onSetAdminToken={setAdminToken}
          onPreviewReceipt={(receipt, note) => setPreviewTarget({ receipt, note })}
        />
      )}

      <ProfileModal
        lang={lang}
        open={profileModalOpen}
        profile={profile}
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
