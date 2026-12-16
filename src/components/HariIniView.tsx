import { AppView, ExpenseItem, ExpenseReceipt, Language } from '../types/expense';
import { formatRM } from '../data/expenseStore';
import { getT } from '../i18n/translations';

interface HariIniViewProps {
  lang: Language;
  todayItems: ExpenseItem[];
  todayTotal: number;
  yearlyTotal: number;
  todayPentingTotal: number;
  todayTakPentingTotal: number;
  isCloudSynced: boolean;
  loadingCloud: boolean;
  onNavigate: (view: AppView) => void;
  onTogglePriority: (id: string) => void;
  onDeleteExpense: (id: string) => void;
  onPreviewReceipt: (receipt: ExpenseReceipt, note: string) => void;
}

export function HariIniView({
  lang,
  todayItems,
  todayTotal,
  yearlyTotal,
  todayPentingTotal,
  todayTakPentingTotal,
  isCloudSynced,
  loadingCloud,
  onNavigate,
  onTogglePriority,
  onDeleteExpense,
  onPreviewReceipt,
}: HariIniViewProps) {
  const t = getT(lang);
  const pentingPct = todayTotal > 0 ? (todayPentingTotal / todayTotal) * 100 : 0;
  const takPentingPct = todayTotal > 0 ? 100 - pentingPct : 0;

  return (
    <div className="w-full max-w-5xl mx-auto px-space-md md:px-space-lg pt-space-sm pb-28 md:pb-space-xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-md lg:gap-space-lg items-start">
        <div className="lg:col-span-5 space-y-space-md">
          <section
            aria-label={t.navToday}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-space-md"
          >
            <div className="bg-surface-container rounded-xl border border-outline-variant p-space-md flex flex-col justify-between relative overflow-hidden">
              <div className="flex items-center justify-between mb-space-sm">
                <span className="text-xs font-semibold tracking-wide text-on-surface-variant">
                  {t.navToday}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-primary-container/15 border border-primary-container/30 text-primary text-[11px] font-medium">
                  {t.active}
                </span>
              </div>
              <div className="font-display text-[32px] leading-[40px] font-bold text-on-surface tabular-nums tracking-tight">
                {formatRM(todayTotal)}
              </div>
              <p className="text-xs text-on-surface-variant mt-1 tabular-nums">
                {t.txRecordedCount(todayItems.length)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('yearly')}
              className="text-left bg-surface-container rounded-xl border border-outline-variant p-space-md flex flex-col justify-between hover:border-primary/50 hover:bg-surface-container-high/40 active:scale-[0.99] transition-all duration-150"
            >
              <div className="flex items-center justify-between w-full mb-space-sm">
                <span className="text-xs font-semibold tracking-wide text-on-surface-variant">
                  {t.navYearly}
                </span>
                <span className="material-symbols-outlined text-lg text-on-surface-variant">
                  trending_up
                </span>
              </div>
              <div className="font-display text-[28px] leading-[36px] font-semibold text-on-surface tabular-nums tracking-tight">
                {formatRM(yearlyTotal)}
              </div>
              <p className="text-xs text-on-surface-variant mt-1">
                {t.cumulativeAnnualTotal}
              </p>
            </button>
          </section>

          <section
            aria-label={t.todayBreakdown}
            className="bg-surface-container rounded-xl border border-outline-variant p-space-md"
          >
            <div className="flex items-center justify-between mb-space-sm">
              <h2 className="font-display text-[18px] leading-6 font-semibold text-on-surface">
                {t.todayBreakdown}
              </h2>
              <span className="text-[11px] font-medium text-on-surface-variant tabular-nums">
                {t.pctEssential(pentingPct.toFixed(1))}
              </span>
            </div>

            <div className="w-full h-2.5 bg-surface-container-highest rounded-full overflow-hidden flex mb-space-md">
              <div
                className="h-full bg-primary-container transition-all duration-300"
                style={{ width: `${todayTotal > 0 ? pentingPct : 50}%` }}
              />
              <div
                className="h-full bg-secondary-container transition-all duration-300"
                style={{ width: `${todayTotal > 0 ? takPentingPct : 50}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-space-sm">
              <div className="bg-surface-container-low rounded-lg p-space-sm border border-outline-variant/60 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-primary whitespace-nowrap">
                  {t.penting}
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {formatRM(todayPentingTotal)}
                </span>
              </div>
              <div className="bg-surface-container-low rounded-lg p-space-sm border border-outline-variant/60 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-secondary whitespace-nowrap">
                  {t.takPenting}
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {formatRM(todayTakPentingTotal)}
                </span>
              </div>
            </div>
          </section>

          <div className="hidden lg:block pt-space-xs">
            <button
              type="button"
              onClick={() => onNavigate('add')}
              className="w-full min-h-[48px] bg-primary-container hover:bg-primary text-on-primary-container font-semibold text-sm rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-all duration-150"
            >
              <span className="material-symbols-outlined text-xl">add_circle</span>
              <span>{t.navAdd}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-space-sm">
          <section aria-label={t.todayExpenses} className="space-y-space-sm">
            <div className="flex items-center justify-between px-1">
              <h2 className="font-display text-[18px] leading-6 font-semibold text-on-surface">
                {t.todayExpenses}
              </h2>
              <span className="text-xs font-medium text-on-surface-variant tabular-nums">
                {t.itemCount(todayItems.length)}
              </span>
            </div>

            {todayItems.length === 0 ? (
              <div className="bg-surface-container rounded-xl border border-outline-variant p-8 text-center space-y-4">
                <div className="w-12 h-12 rounded-xl bg-surface-container-high border border-outline-variant flex items-center justify-center mx-auto text-primary">
                  <span className="material-symbols-outlined text-2xl">receipt_long</span>
                </div>
                <div>
                  <p className="font-display text-base font-semibold text-on-surface">
                    {loadingCloud ? t.loading : t.noTodayExpenses}
                  </p>
                  <p className="text-xs text-on-surface-variant mt-1">
                    {isCloudSynced ? t.emptyCloudHint : t.emptyLocalHint}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('add')}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-semibold hover:brightness-110 transition-all"
                  >
                    {t.firstEntryBtn}
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-surface-container rounded-xl border border-outline-variant divide-y divide-outline-variant/60 overflow-hidden">
                {todayItems.map((item) => {
                  const isPenting = item.priority === 'penting';
                  return (
                    <div
                      key={item.id}
                      className="p-space-md flex items-center justify-between gap-space-sm hover:bg-surface-container-high/40 transition-colors"
                    >
                      <div className="flex items-center gap-space-sm min-w-0">
                        <div
                          className={`w-10 h-10 rounded-lg bg-surface-container-high border border-outline-variant flex items-center justify-center shrink-0 ${
                            isPenting ? 'text-primary' : 'text-secondary'
                          }`}
                        >
                          <span className="material-symbols-outlined text-xl">{item.icon}</span>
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
                                title={t.viewReceiptTitle}
                                aria-label={t.receiptFor(item.note)}
                                className="inline-flex items-center justify-center w-6 h-6 rounded bg-surface-container-highest text-primary hover:bg-primary-container/20 transition-colors shrink-0"
                              >
                                <span className="material-symbols-outlined text-[14px]">
                                  receipt_long
                                </span>
                              </button>
                            )}
                          </div>
                          <p className="text-xs text-on-surface-variant">{item.time}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-sm font-semibold text-on-surface tabular-nums">
                            {formatRM(item.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onTogglePriority(item.id)}
                            title={t.togglePriorityTitle}
                            className={`text-[11px] font-medium px-2 py-0.5 rounded-md border transition-colors ${
                              isPenting
                                ? 'bg-primary-container/15 border-primary-container/30 text-primary hover:bg-primary-container/25'
                                : 'bg-secondary-container/15 border-secondary-container/30 text-secondary hover:bg-secondary-container/25'
                            }`}
                          >
                            {isPenting ? t.penting : t.takPenting}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onDeleteExpense(item.id)}
                          aria-label={`${t.deleteTxTitle}: ${item.note}`}
                          title={t.deleteTxTitle}
                          className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-on-surface-variant/70 hover:text-error hover:bg-surface-container-high transition-colors"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <div className="lg:hidden pt-space-xs">
            <button
              type="button"
              onClick={() => onNavigate('add')}
              className="w-full min-h-[48px] bg-primary-container hover:bg-primary text-on-primary-container font-semibold text-sm rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-all duration-150"
            >
              <span className="material-symbols-outlined text-xl">add_circle</span>
              <span>{t.navAdd}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
