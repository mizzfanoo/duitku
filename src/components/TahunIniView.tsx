import { useState } from 'react';
import { AppView, ExpenseItem, ExpenseReceipt, Language, MonthlySummary } from '../types/expense';
import { formatRM, formatReadableDateMs } from '../data/expenseStore';
import { getT } from '../i18n/translations';

interface TahunIniViewProps {
  lang: Language;
  year: number;
  yearlyTotal: number;
  yearlyPentingTotal: number;
  yearlyTakPentingTotal: number;
  transactionCount: number;
  monthlySummaries: MonthlySummary[];
  onNavigate: (view: AppView) => void;
  onDeleteExpense: (id: string) => void;
  onPreviewReceipt: (receipt: ExpenseReceipt, note: string) => void;
}

type CategoryFilter = 'all' | 'penting' | 'tak-penting';

export function TahunIniView({
  lang,
  year,
  yearlyTotal,
  yearlyPentingTotal,
  yearlyTakPentingTotal,
  transactionCount,
  monthlySummaries,
  onNavigate,
  onDeleteExpense,
  onPreviewReceipt,
}: TahunIniViewProps) {
  const t = getT(lang);
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [expandedMonth, setExpandedMonth] = useState<number | null>(
    monthlySummaries[0]?.monthIndex ?? null
  );

  const pentingPct = yearlyTotal > 0 ? (yearlyPentingTotal / yearlyTotal) * 100 : 0;
  const takPentingPct = yearlyTotal > 0 ? 100 - pentingPct : 0;

  const activeMonthsCount = Math.max(1, monthlySummaries.length);
  const monthlyAvg = yearlyTotal / activeMonthsCount;
  const firstMonthLabel =
    monthlySummaries[monthlySummaries.length - 1]?.shortRangeLabel ?? 'Jan';
  const lastMonthLabel =
    monthlySummaries[0]?.shortRangeLabel ?? (lang === 'en' ? 'Dec' : 'Dis');
  const rangeLabel =
    firstMonthLabel === lastMonthLabel
      ? firstMonthLabel
      : `${firstMonthLabel} – ${lastMonthLabel}`;

  const filteredSummaries = monthlySummaries.filter((m) => {
    if (filter === 'all') return true;
    return m.dominantCategory === filter;
  });

  return (
    <main className="max-w-5xl mx-auto px-space-md md:px-space-lg pt-space-sm pb-28 md:pb-space-xl space-y-space-md">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium text-on-surface-variant">
            {t.financialSummaryYear(year)}
          </p>
          <h1 className="font-display text-[28px] leading-[36px] font-semibold text-on-surface">
            {t.navYearly}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('today')}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-surface-container border border-outline-variant text-on-surface text-xs font-semibold hover:bg-surface-container-high active:scale-95 transition-all duration-150 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-primary text-[18px]">today</span>
            <span>{t.navToday}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('add')}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-semibold hover:brightness-110 active:scale-95 transition-all duration-150 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>{t.navAdd}</span>
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-12 gap-space-md">
        <div className="md:col-span-5 bg-surface-container border border-outline-variant rounded-xl p-space-md md:p-space-lg flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-on-surface-variant">
              {t.totalAnnualSpending}
            </span>
            <span className="px-2.5 py-1 rounded-md bg-surface-container-high text-primary text-[11px] font-medium whitespace-nowrap">
              {rangeLabel}
            </span>
          </div>

          <div className="my-4">
            <p className="font-display text-[32px] leading-[40px] md:text-[40px] md:leading-[48px] font-bold text-on-surface tabular-nums">
              {formatRM(yearlyTotal)}
            </p>
            <p className="text-xs text-on-surface-variant mt-1 tabular-nums">
              {t.monthlyAvgAcross(formatRM(monthlyAvg), transactionCount)}
            </p>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-outline-variant">
            <div className="flex items-center gap-2 text-primary text-xs font-semibold">
              <span className="material-symbols-outlined text-[18px]">trending_down</span>
              <span>{t.lowerThanLastYear}</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-7 bg-surface-container border border-outline-variant rounded-xl p-space-md md:p-space-lg flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4 gap-2">
            <div>
              <h2 className="font-display text-[18px] leading-6 font-semibold text-on-surface">
                {t.essentialVsNonEssential}
              </h2>
              <p className="text-xs text-on-surface-variant">
                {t.annualDisciplineRatio}
              </p>
            </div>
            <span className="text-sm font-semibold text-primary tabular-nums whitespace-nowrap">
              {t.pctEssential(pentingPct.toFixed(1))}
            </span>
          </div>

          <div
            aria-label={`${t.penting} ${pentingPct.toFixed(1)}% / ${t.takPenting} ${takPentingPct.toFixed(1)}%`}
            className="w-full h-4 rounded-full bg-surface-container-low overflow-hidden flex p-0.5 border border-outline-variant mb-5"
            role="img"
          >
            <div
              className="h-full bg-primary-container rounded-l-full transition-all duration-500"
              style={{ width: `${yearlyTotal > 0 ? pentingPct : 50}%` }}
            />
            <div
              className="h-full bg-secondary-container rounded-r-full transition-all duration-500 ml-0.5"
              style={{ width: `${yearlyTotal > 0 ? takPentingPct : 50}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-3.5">
              <div className="flex items-center justify-between mb-1.5 gap-2">
                <span className="text-[11px] font-semibold text-primary">
                  {t.penting}
                </span>
                <span className="text-[11px] font-medium text-on-surface-variant tabular-nums">
                  {pentingPct.toFixed(1)}%
                </span>
              </div>
              <p className="font-display text-[18px] leading-6 font-semibold text-on-surface tabular-nums">
                {formatRM(yearlyPentingTotal)}
              </p>
              <p className="text-xs text-on-surface-variant mt-0.5">
                {t.essentialDesc}
              </p>
            </div>

            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-3.5">
              <div className="flex items-center justify-between mb-1.5 gap-2">
                <span className="text-[11px] font-semibold text-secondary">
                  {t.takPenting}
                </span>
                <span className="text-[11px] font-medium text-on-surface-variant tabular-nums">
                  {takPentingPct.toFixed(1)}%
                </span>
              </div>
              <p className="font-display text-[18px] leading-6 font-semibold text-on-surface tabular-nums">
                {formatRM(yearlyTakPentingTotal)}
              </p>
              <p className="text-xs text-on-surface-variant mt-0.5">
                {t.nonEssentialDesc}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-[18px] leading-6 font-semibold text-on-surface">
            {t.monthlyRecords}
          </h2>
          <div className="flex items-center gap-1.5 bg-surface-container border border-outline-variant rounded-xl p-1">
            {(
              [
                { id: 'all', label: t.all },
                { id: 'penting', label: t.penting },
                { id: 'tak-penting', label: t.takPenting },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all ${
                    active
                      ? 'bg-primary-container text-on-primary-container'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredSummaries.length === 0 ? (
          <div className="bg-surface-container border border-outline-variant rounded-xl p-6 text-center text-xs text-on-surface-variant">
            {t.noFilteredMonthly}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredSummaries.map((month) => {
              const isDominantPenting = month.dominantCategory === 'penting';
              const isExpanded = expandedMonth === month.monthIndex;

              return (
                <article
                  key={month.monthIndex}
                  className={`bg-surface-container border border-outline-variant rounded-xl transition-colors overflow-hidden ${
                    isDominantPenting
                      ? 'hover:border-primary/50'
                      : 'hover:border-secondary/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedMonth(isExpanded ? null : month.monthIndex)
                    }
                    aria-expanded={isExpanded}
                    className="w-full text-left p-space-md flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-xl bg-surface-container-high flex items-center justify-center shrink-0 ${
                          isDominantPenting ? 'text-primary' : 'text-secondary'
                        }`}
                      >
                        <span className="material-symbols-outlined">{month.icon}</span>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-display text-base font-semibold text-on-surface truncate">
                            {month.monthLabel}
                          </h3>
                          {month.receiptCount > 0 && (
                            <span
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-on-surface-variant tabular-nums"
                              title={t.receiptsSavedCount(month.receiptCount)}
                            >
                              <span
                                className={`material-symbols-outlined text-[14px] ${
                                  isDominantPenting ? 'text-primary' : 'text-secondary'
                                }`}
                              >
                                receipt_long
                              </span>
                              <span>{month.receiptCount}</span>
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-on-surface-variant truncate mt-0.5">
                          {month.summaryText}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 flex items-center gap-2">
                      <div>
                        <p className="text-sm font-semibold text-on-surface tabular-nums">
                          {formatRM(month.total)}
                        </p>
                        <span
                          className={`inline-block mt-1 px-2 py-0.5 rounded-md border text-[11px] font-medium ${
                            isDominantPenting
                              ? 'bg-primary-container/15 border-primary-container/30 text-primary'
                              : 'bg-secondary-container/15 border-secondary-container/30 text-secondary'
                          }`}
                        >
                          {isDominantPenting ? t.penting : t.takPenting}
                        </span>
                      </div>
                      <span
                        className={`material-symbols-outlined text-[20px] text-on-surface-variant transition-transform duration-150 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      >
                        expand_more
                      </span>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-outline-variant/60 bg-surface-container-low divide-y divide-outline-variant/40">
                      {month.items.map((item: ExpenseItem) => {
                        const isItemPenting = item.priority === 'penting';
                        return (
                          <div
                            key={item.id}
                            className="px-space-md py-3 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="text-xs font-medium text-on-surface truncate">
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
                              <p className="text-[11px] text-on-surface-variant">
                                {formatReadableDateMs(item.date, lang)} · {item.time}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <div className="text-right">
                                <p className="text-xs font-semibold text-on-surface tabular-nums">
                                  {formatRM(item.amount)}
                                </p>
                                <p
                                  className={`text-[10px] font-medium ${
                                    isItemPenting ? 'text-primary' : 'text-secondary'
                                  }`}
                                >
                                  {isItemPenting ? t.penting : t.takPenting}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => onDeleteExpense(item.id)}
                                aria-label={`${t.deleteTxTitle}: ${item.note}`}
                                className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-on-surface-variant/70 hover:text-error hover:bg-surface-container-high transition-colors"
                              >
                                <span className="material-symbols-outlined text-[17px]">
                                  delete
                                </span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
