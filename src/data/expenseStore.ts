import { ExpenseItem, ExpensePriority, Language, MonthlySummary, UserProfileData } from '../types/expense';
import { MONTHS_BY_LANG, MONTHS_SHORT_BY_LANG } from '../i18n/translations';

export const SAMPLE_RECEIPT_IMAGE = '/src/assets/images/sample_receipt_1797318448502.jpg';
const STORAGE_KEY = 'duitku_expenses_v3';
const LEGACY_STORAGE_KEYS = ['duitku_expenses_v1', 'duitku_expenses_v2'];
const PROFILE_STORAGE_KEY = 'duitku_profile_v1';

export function loadLocalProfile(): UserProfileData {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.displayName === 'string') {
        return {
          displayName: parsed.displayName.trim() || 'Pengguna Duitku',
          avatarUrl: typeof parsed.avatarUrl === 'string' && parsed.avatarUrl ? parsed.avatarUrl : null,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    displayName: 'Pengguna Duitku',
    avatarUrl: null,
  };
}

export function saveLocalProfile(profile: UserProfileData): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore quota errors
  }
}

export const MALAY_MONTHS = [
  'Januari',
  'Februari',
  'Mac',
  'April',
  'Mei',
  'Jun',
  'Julai',
  'Ogos',
  'September',
  'Oktober',
  'November',
  'Disember',
];

export const MALAY_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mac',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Ogos',
  'Sep',
  'Okt',
  'Nov',
  'Dis',
];

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatTime12h(date: Date = new Date()): string {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatRM(amount: number): string {
  return `RM ${amount.toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatReadableDateMs(dateStr: string, lang: Language = 'ms'): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return `${d} ${MONTHS_BY_LANG[lang][m - 1]} ${y}`;
}

export function inferExpenseIcon(note: string, priority: ExpensePriority): string {
  const lower = note.toLowerCase();
  if (/makan|nasi|lunch|dinner|sarapan|restoran|kedai makan|lauk/.test(lower)) {
    return 'restaurant';
  }
  if (/kopi|kafe|cafe|teh|boba|minum|hiburan|wayang|netflix|spotify|gajet/.test(lower)) {
    return 'local_cafe';
  }
  if (/petrol|minyak|tol|parking|servis|kereta|motor|grab/.test(lower)) {
    return 'local_gas_station';
  }
  if (/sewa|rumah|bil|elektrik|air|internet|unifi|utiliti/.test(lower)) {
    return 'home';
  }
  if (/beli|shopping|baju|kasut|kedai|pasar|dapur|runcit/.test(lower)) {
    return 'shopping_bag';
  }
  if (/stok|pembungkus|pejabat|alatan|kerja/.test(lower)) {
    return 'inventory_2';
  }
  return priority === 'penting' ? 'verified' : 'local_cafe';
}

export function makeSeedExpenses(): ExpenseItem[] {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0..11
  const todayStr = getLocalDateString(now);

  // Build dates distributed across the current year up to currentMonth so totals start at RM 14,820.00
  // Today: RM 38.50 (RM 26.00 Penting + RM 12.50 Tak Penting)
  // Historical items in currentYear: RM 11,214.00 Penting + RM 3,567.50 Tak Penting = RM 14,781.50
  const m0 = currentMonth;
  const prevMonth = (offset: number) => {
    const m = Math.max(0, m0 - offset);
    const day = Math.min(24, Math.max(2, 26 - offset * 2));
    return `${currentYear}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  };

  const sampleReceipt = {
    name: 'Resit_Kedai_01.jpg',
    dataUrl: SAMPLE_RECEIPT_IMAGE,
  };

  const seeded: ExpenseItem[] = [
    // Today's 2 items matching Stitch Hari Ini screen
    {
      id: 'seed-today-1',
      amount: 12.5,
      note: 'Makan tengah hari',
      priority: 'tak-penting',
      date: todayStr,
      time: '12:45 PM',
      icon: 'restaurant',
      receipt: null,
      createdAt: now.getTime() - 1000 * 60 * 60,
    },
    {
      id: 'seed-today-2',
      amount: 26.0,
      note: 'Stok pembungkus',
      priority: 'penting',
      date: todayStr,
      time: '09:15 AM',
      icon: 'inventory_2',
      receipt: sampleReceipt,
      createdAt: now.getTime() - 1000 * 60 * 60 * 4,
    },
    // Current month earlier entries
    {
      id: 'seed-m0-1',
      amount: 1120.0,
      note: 'Sewa Rumah & Penyelenggaraan',
      priority: 'penting',
      date: `${currentYear}-${String(m0 + 1).padStart(2, '0')}-01`,
      time: '08:30 AM',
      icon: 'home',
      receipt: sampleReceipt,
      createdAt: now.getTime() - 1000 * 60 * 60 * 24 * 5,
    },
    {
      id: 'seed-m0-2',
      amount: 481.5,
      note: 'Bil Elektrik, Air & Barangan Dapur',
      priority: 'penting',
      date: `${currentYear}-${String(m0 + 1).padStart(2, '0')}-03`,
      time: '06:20 PM',
      icon: 'calendar_month',
      receipt: sampleReceipt,
      createdAt: now.getTime() - 1000 * 60 * 60 * 24 * 4,
    },
    // 1 month ago (dominant Tak Penting)
    {
      id: 'seed-m1-1',
      amount: 940.0,
      note: 'Kopi Harian, Gajet & Langganan Hiburan',
      priority: 'tak-penting',
      date: prevMonth(1),
      time: '04:15 PM',
      icon: 'shopping_bag',
      receipt: sampleReceipt,
      createdAt: now.getTime() - 1000 * 60 * 60 * 24 * 32,
    },
    {
      id: 'seed-m1-2',
      amount: 580.0,
      note: 'Keperluan Harian & Pengangkutan',
      priority: 'penting',
      date: `${currentYear}-${String(Math.max(0, m0 - 1) + 1).padStart(2, '0')}-05`,
      time: '10:00 AM',
      icon: 'inventory_2',
      receipt: null,
      createdAt: now.getTime() - 1000 * 60 * 60 * 24 * 38,
    },
    // 2 months ago (dominant Penting)
    {
      id: 'seed-m2-1',
      amount: 1095.0,
      note: 'Petrol, Servis Kenderaan & Internet',
      priority: 'penting',
      date: prevMonth(2),
      time: '11:40 AM',
      icon: 'local_gas_station',
      receipt: sampleReceipt,
      createdAt: now.getTime() - 1000 * 60 * 60 * 24 * 64,
    },
    {
      id: 'seed-m2-2',
      amount: 290.0,
      note: 'Makan Luar Hujung Minggu',
      priority: 'tak-penting',
      date: `${currentYear}-${String(Math.max(0, m0 - 2) + 1).padStart(2, '0')}-08`,
      time: '08:10 PM',
      icon: 'restaurant',
      receipt: null,
      createdAt: now.getTime() - 1000 * 60 * 60 * 24 * 70,
    },
    // 3 months ago
    {
      id: 'seed-m3-1',
      amount: 1620.0,
      note: 'Sewa Rumah, Insurans & Barang Runcit',
      priority: 'penting',
      date: prevMonth(3),
      time: '09:05 AM',
      icon: 'home',
      receipt: sampleReceipt,
      createdAt: now.getTime() - 1000 * 60 * 60 * 24 * 95,
    },
    {
      id: 'seed-m3-2',
      amount: 465.0,
      note: 'Percutian Singkat & Cenderahati',
      priority: 'tak-penting',
      date: `${currentYear}-${String(Math.max(0, m0 - 3) + 1).padStart(2, '0')}-12`,
      time: '03:20 PM',
      icon: 'local_cafe',
      receipt: null,
      createdAt: now.getTime() - 1000 * 60 * 60 * 24 * 100,
    },
    // 4 months ago
    {
      id: 'seed-m4-1',
      amount: 1490.0,
      note: 'Bil Utiliti, Sewa & Keperluan Keluarga',
      priority: 'penting',
      date: prevMonth(4),
      time: '01:30 PM',
      icon: 'calendar_month',
      receipt: sampleReceipt,
      createdAt: now.getTime() - 1000 * 60 * 60 * 24 * 125,
    },
    {
      id: 'seed-m4-2',
      amount: 510.0,
      note: 'Hobi, Buku & Langganan Digital',
      priority: 'tak-penting',
      date: `${currentYear}-${String(Math.max(0, m0 - 4) + 1).padStart(2, '0')}-14`,
      time: '05:45 PM',
      icon: 'shopping_bag',
      receipt: null,
      createdAt: now.getTime() - 1000 * 60 * 60 * 24 * 130,
    },
    // 5 months ago
    {
      id: 'seed-m5-1',
      amount: 1710.0,
      note: 'Sewa Rumah, Petrol & Barangan Dapur',
      priority: 'penting',
      date: prevMonth(5),
      time: '09:00 AM',
      icon: 'home',
      receipt: sampleReceipt,
      createdAt: now.getTime() - 1000 * 60 * 60 * 24 * 155,
    },
    {
      id: 'seed-m5-2',
      amount: 420.0,
      note: 'Aktiviti Santai & Kopi Istimewa',
      priority: 'tak-penting',
      date: `${currentYear}-${String(Math.max(0, m0 - 5) + 1).padStart(2, '0')}-19`,
      time: '04:00 PM',
      icon: 'local_cafe',
      receipt: null,
      createdAt: now.getTime() - 1000 * 60 * 60 * 24 * 160,
    },
    // 6+ months ago (spread across early year)
    {
      id: 'seed-m6-1',
      amount: 1580.0,
      note: 'Keperluan Asas, Bil & Pengangkutan',
      priority: 'penting',
      date: `${currentYear}-03-15`,
      time: '10:20 AM',
      icon: 'local_gas_station',
      receipt: sampleReceipt,
      createdAt: now.getTime() - 1000 * 60 * 60 * 24 * 210,
    },
    {
      id: 'seed-m7-1',
      amount: 1537.5,
      note: 'Sewa Awal Tahun & Perbelanjaan Dapur',
      priority: 'penting',
      date: `${currentYear}-01-10`,
      time: '11:00 AM',
      icon: 'calendar_month',
      receipt: sampleReceipt,
      createdAt: now.getTime() - 1000 * 60 * 60 * 24 * 270,
    },
    {
      id: 'seed-m7-2',
      amount: 942.5,
      note: 'Belanja Perayaan & Makan Bersama',
      priority: 'tak-penting',
      date: `${currentYear}-02-14`,
      time: '07:30 PM',
      icon: 'restaurant',
      receipt: null,
      createdAt: now.getTime() - 1000 * 60 * 60 * 24 * 245,
    },
  ];

  // Ensure exact yearly seed check:
  // Penting: 26 + 1120 + 481.5 + 580 + 1095 + 1620 + 1490 + 1710 + 1580 + 1537.5 = 11240.00
  // Tak Penting: 12.5 + 940 + 290 + 465 + 510 + 420 + 942.5 = 3580.00
  // Total = 14820.00
  return seeded;
}

export function loadExpenses(): ExpenseItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      for (const oldKey of LEGACY_STORAGE_KEYS) {
        localStorage.removeItem(oldKey);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveExpenses(expenses: ExpenseItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  } catch {
    // ignore quota errors
  }
}

export function clearAllExpenses(): ExpenseItem[] {
  saveExpenses([]);
  return [];
}

export function resetToSampleExpenses(): ExpenseItem[] {
  const seeded = makeSeedExpenses();
  saveExpenses(seeded);
  return seeded;
}

export function buildMonthlySummaries(
  expenses: ExpenseItem[],
  year: number,
  lang: Language = 'ms'
): MonthlySummary[] {
  const yearItems = expenses.filter((item) => item.date.startsWith(`${year}-`));
  const byMonth = new Map<number, ExpenseItem[]>();

  for (const item of yearItems) {
    const monthPart = Number(item.date.split('-')[1]);
    if (!monthPart || monthPart < 1 || monthPart > 12) continue;
    const idx = monthPart - 1;
    const list = byMonth.get(idx) ?? [];
    list.push(item);
    byMonth.set(idx, list);
  }

  const summaries: MonthlySummary[] = [];
  for (const [monthIndex, items] of byMonth.entries()) {
    const sorted = [...items].sort((a, b) => b.createdAt - a.createdAt);
    const pentingTotal = sorted
      .filter((i) => i.priority === 'penting')
      .reduce((acc, i) => acc + i.amount, 0);
    const takPentingTotal = sorted
      .filter((i) => i.priority === 'tak-penting')
      .reduce((acc, i) => acc + i.amount, 0);
    const total = pentingTotal + takPentingTotal;
    const dominantCategory: ExpensePriority =
      takPentingTotal > pentingTotal ? 'tak-penting' : 'penting';
    const receiptCount = sorted.filter((i) => Boolean(i.receipt)).length;
    const summaryText = sorted
      .slice(0, 2)
      .map((i) => i.note)
      .join(' · ');
    const leadIcon = sorted[0]?.icon ?? 'calendar_month';

    summaries.push({
      monthIndex,
      year,
      monthLabel: `${MONTHS_BY_LANG[lang][monthIndex]} ${year}`,
      shortRangeLabel: MONTHS_SHORT_BY_LANG[lang][monthIndex],
      total,
      pentingTotal,
      takPentingTotal,
      dominantCategory,
      receiptCount,
      summaryText,
      icon: leadIcon,
      items: sorted,
    });
  }

  return summaries.sort((a, b) => b.monthIndex - a.monthIndex);
}
