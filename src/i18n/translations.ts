import { Language } from '../types/expense';

export const LANG_STORAGE_KEY = 'duitku_lang_v1';

export function loadLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'ms') return saved;
  } catch {
    // ignore storage errors
  }
  return 'ms';
}

export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
}

export const MONTHS_BY_LANG: Record<Language, string[]> = {
  ms: [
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
  ],
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
};

export const MONTHS_SHORT_BY_LANG: Record<Language, string[]> = {
  ms: ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

const translations = {
  ms: {
    // Nav & Header
    navToday: 'Hari Ini',
    navAdd: 'Tambah Belanja',
    navAddShort: 'Tambah',
    navYearly: 'Tahun Ini',
    navAdmin: 'Admin',
    signIn: 'Log Masuk',
    connecting: 'Menyambung...',
    signOut: 'Keluar',
    notifications: 'Notifikasi',
    summaryAndAccount: 'Ringkasan & Akaun',
    cloudSynced: 'Disegerakkan ke Firestore',
    localMode: 'Mod Storan Tempatan',
    edit: 'Edit',
    editProfileTooltip: 'Edit gambar & nama profil',
    todayTxRecorded: (n: number) =>
      n > 0 ? `${n} transaksi direkodkan hari ini` : 'Tiada perbelanjaan direkodkan hari ini',
    currentTotal: 'Jumlah semasa:',
    priorityRatio: 'Nisbah Keutamaan',
    highNonEssentialAlert: (pct: string) =>
      `${pct}% belanja hari ini ialah Tak Penting. Kawal perbelanjaan kehendak.`,
    goodDisciplineAlert: (pct: string) =>
      `Disiplin baik! Hanya ${pct}% perbelanjaan Tak Penting hari ini.`,
    loadSampleData: 'Muat data contoh',
    clearAllData: 'Kosongkan data',
    confirmClearAll: 'Sahkan kosongkan?',
    defaultUserName: 'Pengguna Duitku',

    // Common Priority Labels
    penting: 'Penting',
    takPenting: 'Tak Penting',
    all: 'Semua',

    // Hari Ini
    active: 'Aktif',
    txRecordedCount: (n: number) => `${n} transaksi direkodkan`,
    cumulativeAnnualTotal: 'Jumlah kumulatif tahunan',
    todayBreakdown: 'Pecahan Hari Ini',
    pctEssential: (pct: string) => `${pct}% Penting`,
    todayExpenses: 'Perbelanjaan Hari Ini',
    itemCount: (n: number) => `${n} item`,
    noTodayExpenses: 'Tiada perbelanjaan hari ini',
    emptyCloudHint:
      'Akaun awan anda masih kosong. Anda boleh muatkan data contoh atau mula rekod transaksi pertama.',
    emptyLocalHint: 'Tekan butang Tambah Belanja untuk mula merekod.',
    loadSampleBtn: 'Muat Data Contoh',
    loading: 'Memuatkan...',
    firstEntryBtn: 'Rekod Pertama',
    viewReceiptTitle: 'Lihat resit dilampirkan',
    togglePriorityTitle: 'Ketik untuk tukar kategori keutamaan',
    deleteTxTitle: 'Padam transaksi',

    // Tambah Belanja
    addExpenseTitle: 'Tambah Belanja',
    addExpenseSubtitle: 'Rekod perbelanjaan dengan pantas',
    expenseAmount: 'Jumlah Perbelanjaan',
    pickDate: 'Pilih Tarikh',
    priorityCategory: 'Kategori Keutamaan',
    noteLabel: 'Nota',
    notePlaceholder: 'Nota ringkas...',
    receiptAndRecord: 'Resit & Rekod',
    takeReceiptPhoto: 'Ambil Gambar Resit',
    attachedForPersonal: 'Dilampirkan untuk rekod peribadi',
    noReceiptAttached: 'Tiada resit dilampirkan.',
    useSampleReceipt: 'Guna resit contoh',
    removeReceiptLabel: 'Buang resit',
    saveExpense: 'Simpan Belanja',
    saved: 'Tersimpan',
    viewTodayList: 'Lihat senarai Hari Ini',
    viewThisYear: 'Lihat Tahun Ini',
    errInvalidAmount: 'Sila masukkan jumlah perbelanjaan yang sah antara RM 0.01 hingga RM 10,000,000.',
    errReceiptTooLarge: 'Saiz gambar resit terlalu besar. Sila pilih gambar yang lebih kecil.',
    errReceiptProcess: 'Tidak dapat memproses gambar resit tersebut.',
    errQuotaExceeded: 'Had kuota harian Firestore telah dicapai. Sila cuba lagi esok.',
    errSaveExpense: 'Gagal menyimpan perbelanjaan. Sila cuba lagi.',
    defaultEssentialNote: 'Perbelanjaan penting',
    defaultDailyNote: 'Perbelanjaan harian',

    // Tahun Ini
    financialSummaryYear: (year: number) => `Ringkasan Kewangan ${year}`,
    totalAnnualSpending: 'Jumlah Perbelanjaan Tahunan',
    monthlyAvgAcross: (avg: string, n: number) =>
      `Purata ${avg} / bulan merentasi ${n} transaksi`,
    lowerThanLastYear: '6.4% lebih rendah berbanding tahun lalu',
    essentialVsNonEssential: 'Penting vs Tak Penting',
    annualDisciplineRatio: 'Nisbah disiplin perbelanjaan tahunan',
    essentialDesc: 'Keperluan, bil & makan',
    nonEssentialDesc: 'Hiburan & kehendak',
    monthlyRecords: 'Rekod Bulanan',
    noFilteredMonthly: 'Tiada rekod bulanan untuk kategori penapis ini.',
    receiptsSavedCount: (n: number) => `${n} resit disimpan`,

    // Profile Modal
    editProfile: 'Edit Profil',
    savedToCloud: 'Disimpan ke akaun awan Firestore',
    savedToBrowser: 'Disimpan dalam pelayar peranti anda',
    changePhoto: 'Tukar Gambar',
    removePhoto: 'Buang',
    displayName: 'Nama Paparan',
    enterNamePlaceholder: 'Masukkan nama anda...',
    cancel: 'Batal',
    saveProfile: 'Simpan Profil',
    saving: 'Menyimpan...',
    errEmptyName: 'Sila masukkan nama anda.',
    errImageTooLarge: 'Saiz gambar terlalu besar. Sila pilih gambar yang lebih kecil.',
    errImageProcess: 'Tidak dapat memproses gambar profil tersebut.',
    errSaveProfile: 'Gagal menyimpan profil. Sila cuba lagi.',

    // Receipt Modal
    receiptPreviewLabel: 'Pratonton Resit',
    receiptFor: (name: string) => `Resit untuk ${name}`,
    receiptAttachmentFallback: 'Resit lampiran',

    // Admin View
    adminAccessTitle: 'Akses Admin Dashboard',
    adminSetupTitle: 'Tetapkan Kata Laluan Admin',
    adminAccessDesc: 'Masukkan kata laluan untuk melihat rekod semua pengguna.',
    adminSetupDesc:
      'Tetapkan kata laluan pentadbir pertama kali untuk melindungi papan pemuka.',
    checkingServerSecurity: 'Menyemak status keselamatan pelayan...',
    adminPasscodeLabel: 'Kata Laluan Admin',
    adminPasscodePlaceholder: 'Masukkan kata laluan admin...',
    adminSetupPlaceholder: 'Cipta kata laluan admin...',
    unlockAdminDashboard: 'Buka Admin Dashboard',
    setAndUnlockDashboard: 'Tetapkan & Buka Dashboard',
    verifying: 'Mengesahkan...',
    errEnterPasscode: 'Sila masukkan kata laluan admin.',
    errInvalidPasscode: 'Kata laluan admin tidak sah.',
    errServerVerify: 'Gagal mengesahkan kata laluan dengan pelayan.',
    protectedAdminMode: 'Mod Pentadbir Dilindungi',
    adminDashboard: 'Admin Dashboard',
    refresh: 'Muat Semula',
    lockAgain: 'Kunci Semula',
    localDeviceOnlyTitle: 'Memaparkan data tempatan peranti ini sahaja',
    localDeviceOnlyDesc:
      'Semua profil dan rekod perbelanjaan kini disimpan secara tempatan pada peranti ini.',
    adminSignInBtn: 'Log Masuk Pentadbir',
    totalUsers: 'Jumlah Pengguna',
    txRecordsCount: (n: number) => `${n} rekod transaksi`,
    totalSpendAllUsers: 'Jumlah Belanja Semua Pengguna',
    combinedAllRecords: 'Gabungan keseluruhan rekod',
    globalEssentialRatio: 'Nisbah Penting Global',
    prioritySpending: 'Perbelanjaan berkeutamaan',
    userDirectory: 'Senarai Pengguna',
    userCountLabel: (n: number) => `${n} pengguna`,
    searchUserPlaceholder: 'Cari nama pengguna...',
    loadingUsers: 'Memuatkan senarai pengguna...',
    noUsersFound: 'Tiada pengguna ditemui.',
    selectUserPrompt: 'Pilih pengguna di sebelah untuk melihat rekod perbelanjaan terperinci.',
    userNoExpenses: 'Pengguna ini belum mempunyai sebarang rekod perbelanjaan.',
    thisDeviceSuffix: '(Peranti Ini)',
    errAdminPermission:
      'Akses data semua pengguna di Firestore hanya dibenarkan untuk akaun Google pentadbir. Sila log masuk dengan akaun pentadbir.',
    errAdminLoadUsers: 'Tidak dapat memuatkan senarai pengguna daripada Firestore buat masa ini.',
    errAuthCancelled: 'Log masuk Google dibatalkan atau gagal. Sila cuba lagi.',
    errOfflineSync:
      'Sambungan awan terhad buat sementara waktu. Data akan disegerakkan apabila talian pulih.',
  },
  en: {
    // Nav & Header
    navToday: 'Today',
    navAdd: 'Add Expense',
    navAddShort: 'Add',
    navYearly: 'This Year',
    navAdmin: 'Admin',
    signIn: 'Sign In',
    connecting: 'Connecting...',
    signOut: 'Sign Out',
    notifications: 'Notifications',
    summaryAndAccount: 'Summary & Account',
    cloudSynced: 'Synced to Firestore',
    localMode: 'Local Browser Storage',
    edit: 'Edit',
    editProfileTooltip: 'Edit profile photo & name',
    todayTxRecorded: (n: number) =>
      n > 0 ? `${n} transactions recorded today` : 'No expenses recorded today',
    currentTotal: 'Current total:',
    priorityRatio: 'Priority Ratio',
    highNonEssentialAlert: (pct: string) =>
      `${pct}% of today's spending is Non-Essential. Keep discretionary spending in check.`,
    goodDisciplineAlert: (pct: string) =>
      `Great discipline! Only ${pct}% Non-Essential spending today.`,
    loadSampleData: 'Load sample data',
    clearAllData: 'Clear all data',
    confirmClearAll: 'Confirm clear?',
    defaultUserName: 'Duitku User',

    // Common Priority Labels
    penting: 'Essential',
    takPenting: 'Non-Essential',
    all: 'All',

    // Hari Ini
    active: 'Active',
    txRecordedCount: (n: number) => `${n} transactions recorded`,
    cumulativeAnnualTotal: 'Cumulative annual total',
    todayBreakdown: "Today's Breakdown",
    pctEssential: (pct: string) => `${pct}% Essential`,
    todayExpenses: "Today's Expenses",
    itemCount: (n: number) => `${n} items`,
    noTodayExpenses: 'No expenses recorded today',
    emptyCloudHint:
      'Your cloud account is currently empty. You can load sample records or log your first expense.',
    emptyLocalHint: 'Tap Add Expense to start recording your spending.',
    loadSampleBtn: 'Load Sample Data',
    loading: 'Loading...',
    firstEntryBtn: 'First Entry',
    viewReceiptTitle: 'View attached receipt',
    togglePriorityTitle: 'Click to switch priority category',
    deleteTxTitle: 'Delete transaction',

    // Tambah Belanja
    addExpenseTitle: 'Add Expense',
    addExpenseSubtitle: 'Record your expenses quickly',
    expenseAmount: 'Expense Amount',
    pickDate: 'Pick Date',
    priorityCategory: 'Priority Category',
    noteLabel: 'Note',
    notePlaceholder: 'Short note...',
    receiptAndRecord: 'Receipt & Record',
    takeReceiptPhoto: 'Attach Receipt Photo',
    attachedForPersonal: 'Attached for personal records',
    noReceiptAttached: 'No receipt attached.',
    useSampleReceipt: 'Use sample receipt',
    removeReceiptLabel: 'Remove receipt',
    saveExpense: 'Save Expense',
    saved: 'Saved',
    viewTodayList: "View Today's list",
    viewThisYear: 'View This Year',
    errInvalidAmount: 'Please enter a valid expense amount between RM 0.01 and RM 10,000,000.',
    errReceiptTooLarge: 'Receipt image is too large. Please choose a smaller image.',
    errReceiptProcess: 'Unable to process the selected receipt image.',
    errQuotaExceeded: 'Daily Firestore quota limit reached. Please try again tomorrow.',
    errSaveExpense: 'Failed to save expense. Please try again.',
    defaultEssentialNote: 'Essential expense',
    defaultDailyNote: 'Daily expense',

    // Tahun Ini
    financialSummaryYear: (year: number) => `${year} Financial Summary`,
    totalAnnualSpending: 'Total Annual Spending',
    monthlyAvgAcross: (avg: string, n: number) =>
      `Avg ${avg} / month across ${n} transactions`,
    lowerThanLastYear: '6.4% lower than last year',
    essentialVsNonEssential: 'Essential vs Non-Essential',
    annualDisciplineRatio: 'Annual spending discipline ratio',
    essentialDesc: 'Necessities, bills & meals',
    nonEssentialDesc: 'Entertainment & wants',
    monthlyRecords: 'Monthly Records',
    noFilteredMonthly: 'No monthly records match this filter.',
    receiptsSavedCount: (n: number) => `${n} receipts saved`,

    // Profile Modal
    editProfile: 'Edit Profile',
    savedToCloud: 'Saved to Firestore cloud account',
    savedToBrowser: 'Saved in your browser storage',
    changePhoto: 'Change Photo',
    removePhoto: 'Remove',
    displayName: 'Display Name',
    enterNamePlaceholder: 'Enter your name...',
    cancel: 'Cancel',
    saveProfile: 'Save Profile',
    saving: 'Saving...',
    errEmptyName: 'Please enter your name.',
    errImageTooLarge: 'Image size is too large. Please choose a smaller image.',
    errImageProcess: 'Unable to process the selected profile photo.',
    errSaveProfile: 'Failed to save profile. Please try again.',

    // Receipt Modal
    receiptPreviewLabel: 'Receipt Preview',
    receiptFor: (name: string) => `Receipt for ${name}`,
    receiptAttachmentFallback: 'Attached receipt',

    // Admin View
    adminAccessTitle: 'Admin Dashboard Access',
    adminSetupTitle: 'Set Admin Passcode',
    adminAccessDesc: 'Enter the admin passcode to view records for all users.',
    adminSetupDesc: 'Set a first-time administrator passcode to protect the dashboard.',
    checkingServerSecurity: 'Checking server security status...',
    adminPasscodeLabel: 'Admin Passcode',
    adminPasscodePlaceholder: 'Enter admin passcode...',
    adminSetupPlaceholder: 'Create admin passcode...',
    unlockAdminDashboard: 'Unlock Admin Dashboard',
    setAndUnlockDashboard: 'Set & Unlock Dashboard',
    verifying: 'Verifying...',
    errEnterPasscode: 'Please enter the admin passcode.',
    errInvalidPasscode: 'Invalid admin passcode.',
    errServerVerify: 'Failed to verify passcode with the server.',
    protectedAdminMode: 'Protected Admin Mode',
    adminDashboard: 'Admin Dashboard',
    refresh: 'Refresh',
    lockAgain: 'Lock',
    localDeviceOnlyTitle: 'Showing local device data only',
    localDeviceOnlyDesc:
      'All user profiles and expense records are stored locally on this device.',
    adminSignInBtn: 'Admin Sign In',
    totalUsers: 'Total Users',
    txRecordsCount: (n: number) => `${n} transactions`,
    totalSpendAllUsers: 'Total Spend Across Users',
    combinedAllRecords: 'Combined across all records',
    globalEssentialRatio: 'Global Essential Ratio',
    prioritySpending: 'Priority spending share',
    userDirectory: 'User Directory',
    userCountLabel: (n: number) => `${n} users`,
    searchUserPlaceholder: 'Search user name...',
    loadingUsers: 'Loading users...',
    noUsersFound: 'No users found.',
    selectUserPrompt: 'Select a user on the left to inspect detailed expense records.',
    userNoExpenses: 'This user has no recorded expenses yet.',
    thisDeviceSuffix: '(This Device)',
    errAdminPermission:
      'Reading all users in Firestore is restricted to the administrator Google account. Please sign in as the admin.',
    errAdminLoadUsers: 'Unable to load user directory from Firestore right now.',
    errAuthCancelled: 'Google sign-in was cancelled or failed. Please try again.',
    errOfflineSync:
      'Cloud connection is temporarily limited. Data will sync once connectivity recovers.',
  },
} as const;

export type TranslationDict = (typeof translations)['ms'];

export function getT(lang: Language): TranslationDict {
  return translations[lang] as TranslationDict;
}
