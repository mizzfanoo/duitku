import { useRef, useState } from 'react';
import { AppView, ExpenseItem, ExpensePriority, ExpenseReceipt, Language } from '../types/expense';
import {
  SAMPLE_RECEIPT_IMAGE,
  formatReadableDateMs,
  formatTime12h,
  getLocalDateString,
  inferExpenseIcon,
} from '../data/expenseStore';
import { compressImageToDataUrl } from '../utils/imageCompress';
import { getT } from '../i18n/translations';

interface TambahBelanjaViewProps {
  lang: Language;
  onAddExpense: (item: ExpenseItem) => Promise<void> | void;
  onNavigate: (view: AppView) => void;
  onPreviewReceipt: (receipt: ExpenseReceipt, note: string) => void;
}

export function TambahBelanjaView({
  lang,
  onAddExpense,
  onNavigate,
  onPreviewReceipt,
}: TambahBelanjaViewProps) {
  const t = getT(lang);
  const todayStr = getLocalDateString();
  const [amountInput, setAmountInput] = useState('45.00');
  const [dateMode, setDateMode] = useState<'today' | 'custom'>('today');
  const [customDate, setCustomDate] = useState(todayStr);
  const [priority, setPriority] = useState<ExpensePriority>('penting');
  const [note, setNote] = useState('');
  const [receipt, setReceipt] = useState<ExpenseReceipt | null>({
    name: 'Resit_Kedai_01.jpg',
    dataUrl: SAMPLE_RECEIPT_IMAGE,
  });
  const [errorMsg, setErrorMsg] = useState('');
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleAmountChange = (val: string) => {
    const cleaned = val.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    if (parts.length > 2) return;
    if (parts[1] && parts[1].length > 2) return;
    setAmountInput(cleaned);
    if (errorMsg) setErrorMsg('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressedDataUrl = await compressImageToDataUrl(file, {
        maxDim: 900,
        maxChars: 175000,
      });
      if (compressedDataUrl.length > 180000) {
        setErrorMsg(t.errReceiptTooLarge);
        return;
      }
      setReceipt({
        name: file.name.slice(0, 120),
        dataUrl: compressedDataUrl,
      });
    } catch {
      setErrorMsg(t.errReceiptProcess);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const numericAmount = parseFloat(amountInput);
    if (Number.isNaN(numericAmount) || numericAmount <= 0 || numericAmount > 10000000) {
      setErrorMsg(t.errInvalidAmount);
      return;
    }

    const finalNote = (
      note.trim() || (priority === 'penting' ? t.defaultEssentialNote : t.defaultDailyNote)
    ).slice(0, 160);
    const selectedDate = dateMode === 'today' ? todayStr : customDate || todayStr;
    const now = new Date();

    const newItem: ExpenseItem = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      amount: Math.round(numericAmount * 100) / 100,
      note: finalNote,
      priority,
      date: selectedDate,
      time: formatTime12h(now),
      icon: inferExpenseIcon(finalNote, priority),
      receipt,
      createdAt: now.getTime(),
    };

    setSaving(true);
    setErrorMsg('');
    try {
      await onAddExpense(newItem);
      setSavedFeedback(true);
      setAmountInput('');
      setNote('');

      setTimeout(() => {
        setSavedFeedback(false);
      }, 2200);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(
        msg.includes('Quota exceeded') ? t.errQuotaExceeded : t.errSaveExpense
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="flex-1 w-full max-w-[1200px] mx-auto px-space-md md:px-space-lg lg:px-space-xl pt-space-md pb-28 md:pb-space-xl">
      <div className="max-w-xl mx-auto flex flex-col gap-space-md">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-lg md:text-[22px] md:leading-7 font-semibold text-on-surface">
              {t.addExpenseTitle}
            </h1>
            <p className="text-xs text-on-surface-variant">{t.addExpenseSubtitle}</p>
          </div>
          <span className="px-2.5 py-1 rounded-md bg-surface-container border border-outline-variant text-[11px] font-medium text-on-surface-variant">
            MYR
          </span>
        </div>

        <form className="flex flex-col gap-space-md" onSubmit={handleSubmit}>
          <section className="bg-surface-container border border-outline-variant rounded-xl p-space-md md:p-space-lg flex flex-col gap-space-md">
            <label
              className="text-xs font-semibold tracking-wide text-on-surface-variant"
              htmlFor="amount-input"
            >
              {t.expenseAmount}
            </label>
            <div className="flex items-baseline gap-space-sm border-b border-outline-variant pb-space-sm focus-within:border-primary transition-colors">
              <span className="font-display text-[22px] font-semibold text-primary">
                RM
              </span>
              <input
                aria-label={t.expenseAmount}
                className="w-full bg-transparent border-0 p-0 font-display text-[32px] leading-[40px] md:text-[40px] md:leading-[48px] font-bold text-on-surface tabular-nums focus:ring-0 focus:outline-none placeholder:text-on-surface-variant/40"
                id="amount-input"
                inputMode="decimal"
                placeholder="0.00"
                type="text"
                value={amountInput}
                onChange={(e) => handleAmountChange(e.target.value)}
              />
            </div>

            {errorMsg && (
              <p role="alert" className="text-xs font-medium text-error">
                {errorMsg}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-space-sm pt-space-xs">
              <button
                type="button"
                onClick={() => setDateMode('today')}
                className={`min-h-[44px] px-space-md py-space-sm rounded-full text-sm font-semibold flex items-center gap-1.5 active:scale-95 transition-all duration-150 ${
                  dateMode === 'today'
                    ? 'bg-primary-container/15 text-primary border border-primary-container/40'
                    : 'bg-surface-container-low text-on-surface-variant border border-outline-variant hover:bg-surface-container-high hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
                <span>{t.navToday}</span>
              </button>

              {dateMode === 'custom' ? (
                <div className="min-h-[44px] px-space-md py-1.5 rounded-full bg-primary-container/15 text-primary border border-primary-container/40 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px]">calendar_today</span>
                  <input
                    type="date"
                    aria-label={t.pickDate}
                    value={customDate}
                    max={todayStr}
                    onChange={(e) => {
                      if (e.target.value) {
                        setCustomDate(e.target.value);
                      }
                    }}
                    className="bg-transparent border-0 p-0 text-sm font-semibold text-primary focus:ring-0 focus:outline-none cursor-pointer"
                  />
                  <span className="sr-only">{formatReadableDateMs(customDate, lang)}</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setDateMode('custom')}
                  className="min-h-[44px] px-space-md py-space-sm rounded-full text-sm font-semibold flex items-center gap-1.5 active:scale-95 transition-all duration-150 bg-surface-container-low text-on-surface-variant border border-outline-variant hover:bg-surface-container-high hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-[18px]">calendar_today</span>
                  <span>{t.pickDate}</span>
                </button>
              )}
            </div>
          </section>

          <section className="bg-surface-container border border-outline-variant rounded-xl p-space-md flex flex-col gap-space-sm">
            <span className="text-xs font-semibold tracking-wide text-on-surface-variant">
              {t.priorityCategory}
            </span>
            <div
              aria-label={t.priorityCategory}
              className="grid grid-cols-2 gap-space-sm"
              role="radiogroup"
            >
              <button
                type="button"
                role="radio"
                aria-checked={priority === 'penting'}
                onClick={() => setPriority('penting')}
                className={`min-h-[44px] px-space-md py-space-sm rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-all duration-150 ${
                  priority === 'penting'
                    ? 'bg-primary-container/15 text-primary border border-primary-container/40'
                    : 'bg-surface-container-low text-on-surface-variant border border-outline-variant hover:bg-surface-container-high hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">verified</span>
                <span>{t.penting}</span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={priority === 'tak-penting'}
                onClick={() => setPriority('tak-penting')}
                className={`min-h-[44px] px-space-md py-space-sm rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-all duration-150 ${
                  priority === 'tak-penting'
                    ? 'bg-secondary-container/15 text-secondary border border-secondary-container/40'
                    : 'bg-surface-container-low text-on-surface-variant border border-outline-variant hover:bg-surface-container-high hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">local_cafe</span>
                <span>{t.takPenting}</span>
              </button>
            </div>
          </section>

          <section className="bg-surface-container border border-outline-variant rounded-xl p-space-md flex flex-col gap-space-sm">
            <label
              className="text-xs font-semibold tracking-wide text-on-surface-variant"
              htmlFor="note-input"
            >
              {t.noteLabel}
            </label>
            <div className="relative flex items-center">
              <span className="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-3 pointer-events-none">
                edit_note
              </span>
              <input
                className="w-full min-h-[44px] bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-space-md py-space-sm text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-0 focus:outline-none transition-colors"
                id="note-input"
                placeholder={t.notePlaceholder}
                type="text"
                maxLength={120}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </section>

          <section className="bg-surface-container border border-outline-variant rounded-xl p-space-md flex flex-col gap-space-md">
            <div className="flex items-center justify-between gap-space-sm">
              <span className="text-xs font-semibold tracking-wide text-on-surface-variant">
                {t.receiptAndRecord}
              </span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] px-space-md py-space-sm rounded-lg text-sm font-semibold bg-surface-container-low text-on-surface border border-outline-variant hover:bg-surface-container-high flex items-center gap-1.5 active:scale-95 transition-all duration-150"
              >
                <span className="material-symbols-outlined text-[18px] text-primary">
                  photo_camera
                </span>
                <span>{t.takeReceiptPhoto}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                onChange={handleFileChange}
              />
            </div>

            {receipt ? (
              <div className="flex items-center justify-between gap-space-md p-space-sm rounded-lg bg-surface-container-low border border-outline-variant">
                <button
                  type="button"
                  onClick={() =>
                    onPreviewReceipt(receipt, note || t.receiptAttachmentFallback)
                  }
                  className="flex items-center gap-space-md min-w-0 text-left hover:opacity-90 transition-opacity"
                >
                  <img
                    alt={t.receiptPreviewLabel}
                    referrerPolicy="no-referrer"
                    src={receipt.dataUrl}
                    className="w-14 h-14 rounded-lg object-cover border border-outline-variant shrink-0 bg-surface-container-high"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-on-surface truncate">
                      {receipt.name}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {t.attachedForPersonal}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  aria-label={t.removeReceiptLabel}
                  onClick={() => setReceipt(null)}
                  className="min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-surface-container-high active:scale-95 transition-all duration-150 shrink-0"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-surface-container-low border border-dashed border-outline-variant text-xs text-on-surface-variant">
                <span>{t.noReceiptAttached}</span>
                <button
                  type="button"
                  onClick={() =>
                    setReceipt({
                      name: 'Resit_Kedai_01.jpg',
                      dataUrl: SAMPLE_RECEIPT_IMAGE,
                    })
                  }
                  className="text-primary font-semibold hover:underline"
                >
                  {t.useSampleReceipt}
                </button>
              </div>
            )}
          </section>

          <div className="pt-space-xs space-y-2">
            <button
              type="submit"
              disabled={saving}
              className={`w-full min-h-[52px] px-space-lg py-space-md rounded-xl text-sm font-semibold flex items-center justify-center gap-2 active:scale-95 transition-all duration-150 disabled:opacity-60 ${
                savedFeedback
                  ? 'bg-primary text-on-primary'
                  : 'bg-primary-container text-on-primary-container hover:brightness-110'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">
                {savedFeedback ? 'check_circle' : 'check'}
              </span>
              <span>
                {saving ? t.saving : savedFeedback ? t.saved : t.saveExpense}
              </span>
            </button>

            {savedFeedback && (
              <div className="flex items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('today')}
                  className="text-xs font-semibold text-primary hover:underline py-1"
                >
                  {t.viewTodayList}
                </button>
                <span className="text-outline-variant" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('yearly')}
                  className="text-xs font-semibold text-on-surface-variant hover:text-on-surface py-1"
                >
                  {t.viewThisYear}
                </button>
              </div>
            )}
          </div>
        </form>
      </div>
    </main>
  );
}
