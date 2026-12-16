import { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AdminUserRecord,
  ExpenseItem,
  ExpensePriority,
  ExpenseReceipt,
  UserProfileData,
} from '../types/expense';

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const ICON_REGEX = /^[a-z0-9_]+$/;
const MAX_ID_LEN = 128;
const MAX_DISPLAY_NAME_LEN = 100;
const MAX_AVATAR_URL_LEN = 200000;
const MAX_NOTE_LEN = 160;
const MAX_TIME_LEN = 32;
const MAX_ICON_LEN = 64;
const MAX_RECEIPT_NAME_LEN = 120;
const MAX_RECEIPT_DATAURL_LEN = 200000;
const MAX_EXPENSE_AMOUNT = 10000000;

function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, MAX_ID_LEN);
  if (cleaned && ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now()}`;
}

function sanitizeDisplayName(raw: string): string {
  const trimmed = raw.trim().slice(0, MAX_DISPLAY_NAME_LEN);
  return trimmed || 'Pengguna Duitku';
}

function sanitizeAvatarUrl(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  if (raw.length > MAX_AVATAR_URL_LEN) return null;
  return raw;
}

function sanitizeReceipt(receipt: ExpenseReceipt | null | undefined): ExpenseReceipt | null {
  if (!receipt || typeof receipt.dataUrl !== 'string' || !receipt.dataUrl) {
    return null;
  }
  if (receipt.dataUrl.length > MAX_RECEIPT_DATAURL_LEN) {
    throw new Error('Receipt image exceeds maximum allowed size.');
  }
  const cleanName = (receipt.name || 'resit.jpg').trim().slice(0, MAX_RECEIPT_NAME_LEN) || 'resit.jpg';
  return {
    name: cleanName,
    dataUrl: receipt.dataUrl,
  };
}

function toTimestampMillis(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (val && typeof (val as { toMillis?: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function docToExpenseItem(id: string, data: Record<string, unknown>): ExpenseItem {
  const rawReceipt = data.receipt as { name?: unknown; dataUrl?: unknown } | null | undefined;
  const receipt: ExpenseReceipt | null =
    rawReceipt && typeof rawReceipt.dataUrl === 'string'
      ? {
          name: typeof rawReceipt.name === 'string' ? rawReceipt.name : 'Resit.jpg',
          dataUrl: rawReceipt.dataUrl,
        }
      : null;

  return {
    id,
    amount: typeof data.amount === 'number' ? data.amount : 0,
    note: typeof data.note === 'string' ? data.note : '',
    priority: data.priority === 'tak-penting' ? 'tak-penting' : 'penting',
    date: typeof data.date === 'string' ? data.date : '',
    time: typeof data.time === 'string' ? data.time : '',
    icon: typeof data.icon === 'string' ? data.icon : 'receipt_long',
    receipt,
    createdAt: toTimestampMillis(data.createdAt),
  };
}

export async function ensureUserProfile(user: User): Promise<UserProfileData> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (snap.exists()) {
    const data = snap.data();
    return {
      displayName:
        typeof data.displayName === 'string' && data.displayName.trim()
          ? data.displayName
          : sanitizeDisplayName(user.displayName || 'Pengguna Duitku'),
      avatarUrl: typeof data.avatarUrl === 'string' && data.avatarUrl ? data.avatarUrl : null,
    };
  }

  const initialProfile: UserProfileData = {
    displayName: sanitizeDisplayName(user.displayName || user.email?.split('@')[0] || 'Pengguna Duitku'),
    avatarUrl: sanitizeAvatarUrl(user.photoURL),
  };

  try {
    await setDoc(userRef, {
      uid: sanitizeId(user.uid, 'user'),
      displayName: initialProfile.displayName,
      avatarUrl: initialProfile.avatarUrl,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return initialProfile;
}

export async function saveUserProfileToFirestore(
  uid: string,
  profile: UserProfileData
): Promise<UserProfileData> {
  const path = `users/${uid}`;
  const cleanProfile: UserProfileData = {
    displayName: sanitizeDisplayName(profile.displayName),
    avatarUrl: sanitizeAvatarUrl(profile.avatarUrl),
  };

  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: cleanProfile.displayName,
      avatarUrl: cleanProfile.avatarUrl,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return cleanProfile;
}

export function subscribeUserExpenses(
  uid: string,
  onData: (items: ExpenseItem[]) => void,
  onError: (err: unknown) => void
): () => void {
  const path = `users/${uid}/expenses`;
  const q = query(collection(db, 'users', uid, 'expenses'), where('userId', '==', uid), limit(200));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => docToExpenseItem(d.id, d.data({ serverTimestamps: 'estimate' })))
        .sort((a, b) => b.createdAt - a.createdAt);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrappedError) {
        onError(wrappedError);
      }
    }
  );
}

function buildValidatedExpensePayload(uid: string, item: ExpenseItem) {
  const cleanId = sanitizeId(item.id, 'exp');
  const cleanUid = sanitizeId(uid, 'user');
  const roundedAmount = Math.round(item.amount * 100) / 100;
  if (!Number.isFinite(roundedAmount) || roundedAmount <= 0 || roundedAmount > MAX_EXPENSE_AMOUNT) {
    throw new Error('Invalid expense amount.');
  }
  const cleanNote = (item.note || 'Perbelanjaan').trim().slice(0, MAX_NOTE_LEN) || 'Perbelanjaan';
  const cleanPriority: ExpensePriority = item.priority === 'tak-penting' ? 'tak-penting' : 'penting';
  const cleanDate = DATE_REGEX.test(item.date) ? item.date : new Date().toISOString().slice(0, 10);
  const cleanTime = (item.time || '12:00 PM').trim().slice(0, MAX_TIME_LEN) || '12:00 PM';
  const cleanIcon =
    ICON_REGEX.test(item.icon) && item.icon.length <= MAX_ICON_LEN ? item.icon : 'receipt_long';
  const cleanReceipt = sanitizeReceipt(item.receipt);

  return {
    id: cleanId,
    userId: cleanUid,
    amount: roundedAmount,
    note: cleanNote,
    priority: cleanPriority,
    date: cleanDate,
    time: cleanTime,
    icon: cleanIcon,
    receipt: cleanReceipt,
  };
}

export async function addExpenseToFirestore(uid: string, item: ExpenseItem): Promise<void> {
  const payload = buildValidatedExpensePayload(uid, item);
  const path = `users/${uid}/expenses/${payload.id}`;

  try {
    await setDoc(doc(db, 'users', uid, 'expenses', payload.id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExpensePriorityInFirestore(
  uid: string,
  expenseId: string,
  priority: ExpensePriority
): Promise<void> {
  const path = `users/${uid}/expenses/${expenseId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'expenses', expenseId), {
      priority,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExpenseFromFirestore(uid: string, expenseId: string): Promise<void> {
  const path = `users/${uid}/expenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllUserExpensesInFirestore(uid: string): Promise<void> {
  const path = `users/${uid}/expenses`;
  let snap;
  try {
    snap = await getDocs(
      query(collection(db, 'users', uid, 'expenses'), where('userId', '==', uid), limit(200))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }

  if (snap.empty) return;

  try {
    const batch = writeBatch(db);
    for (const d of snap.docs) {
      batch.delete(d.ref);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleExpensesToFirestore(
  uid: string,
  sampleItems: ExpenseItem[]
): Promise<void> {
  const path = `users/${uid}/expenses`;
  // Guard demo seeding to <= 10 docs via explicit user action
  const boundedItems = sampleItems.slice(0, 10);
  if (boundedItems.length === 0) return;

  try {
    const batch = writeBatch(db);
    for (const item of boundedItems) {
      const payload = buildValidatedExpensePayload(uid, item);
      batch.set(doc(db, 'users', uid, 'expenses', payload.id), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAllUsersForAdmin(): Promise<AdminUserRecord[]> {
  const usersPath = 'users';
  let userSnaps;
  try {
    userSnaps = await getDocs(query(collection(db, 'users'), limit(50)));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, usersPath);
  }

  const records: AdminUserRecord[] = [];
  for (const userDoc of userSnaps.docs) {
    const data = userDoc.data();
    const uid = userDoc.id;
    const expPath = `users/${uid}/expenses`;
    let expSnaps;
    try {
      expSnaps = await getDocs(query(collection(db, 'users', uid, 'expenses'), limit(200)));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, expPath);
    }

    const expenses = expSnaps.docs
      .map((d) => docToExpenseItem(d.id, d.data({ serverTimestamps: 'estimate' })))
      .sort((a, b) => b.createdAt - a.createdAt);

    const pentingTotal = expenses
      .filter((e) => e.priority === 'penting')
      .reduce((sum, e) => sum + e.amount, 0);
    const takPentingTotal = expenses
      .filter((e) => e.priority === 'tak-penting')
      .reduce((sum, e) => sum + e.amount, 0);

    records.push({
      uid,
      displayName:
        typeof data.displayName === 'string' && data.displayName.trim()
          ? data.displayName
          : 'Pengguna Duitku',
      avatarUrl: typeof data.avatarUrl === 'string' && data.avatarUrl ? data.avatarUrl : null,
      expenses,
      totalSpent: pentingTotal + takPentingTotal,
      pentingTotal,
      takPentingTotal,
    });
  }

  return records;
}
