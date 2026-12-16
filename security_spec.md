# Security Specification — Duitku Firestore Rules

## 1. Data Invariants
1. **Identity Binding**: A `/users/{userId}` document can only be created or updated by an email-verified authenticated user whose `request.auth.uid == userId`, and `uid` in the document must equal `request.auth.uid`.
2. **Master Gate (Orphan Prevention)**: An expense document under `/users/{userId}/expenses/{expenseId}` cannot be created unless the parent `/users/{userId}` document exists in Firestore and `userId == request.auth.uid == data.userId`.
3. **Immutable Ownership & Creation Time**: `uid`, `id`, `userId`, and `createdAt` are immutable after document creation. `createdAt` and `updatedAt` must always equal `request.time` on create, and `updatedAt` must equal `request.time` on update.
4. **Strict Key & Size Boundaries**: Every string, number, enum, and nested receipt map is strictly validated (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update) with explicit `.size()` and regex bounds matching `firebase-blueprint.json`.
5. **Admin Isolation & Email Verification**: Listing all `/users` or reading another user's `/users/{userId}/expenses` is strictly denied unless `isAdmin()` is true (`email_verified == true` for bootstrapped admin or trusted `/admins/{uid}` marker). `/admins/{adminUid}` is client-immutable (`allow write: if false`).
6. **Zero Blanket Reads / List Queries**: `allow list` on `/users/{userId}/expenses` explicitly checks `(isOwner(userId) && existing().userId == request.auth.uid) || isAdmin()`, and `allow list` on `/users` explicitly requires `isAdmin()`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on User Create**: `{ uid: "u1", displayName: "Ali", isAdmin: true, createdAt: serverTime, updatedAt: serverTime }` -> Rejected (`hasOnly` blocks `isAdmin`).
2. **Identity Spoofing on User Create**: User `u2` creates `/users/u1` with `{ uid: "u1", ... }` -> Rejected (`isOwner(userId)` & `data.uid == request.auth.uid`).
3. **Unverified Email Bypass**: Admin email with `email_verified: false` attempts to list `/users` -> Rejected (`request.auth.token.email_verified == true` required).
4. **Cross-User Expense Injection**: User `u2` creates `/users/u1/expenses/exp1` with `{ userId: "u2", ... }` -> Rejected (`isOwner(userId)`).
5. **Orphaned Expense Create**: User `u1` creates `/users/u1/expenses/exp1` when `/users/u1` does not exist -> Rejected (`exists(/databases/$(database)/documents/users/$(userId))`).
6. **Negative / Zero / Overflow Amount**: `{ ..., amount: -50 }` or `{ ..., amount: 999999999 }` -> Rejected (`amount > 0 && amount <= 10000000`).
7. **Invalid Priority Enum**: `{ ..., priority: "super-urgent" }` -> Rejected (`priority in ['penting', 'tak-penting']`).
8. **Malformed Date / ID Poisoning**: Document ID `"bad/id$123"` or 500-char ID, or `date: "2026/12/15"` -> Rejected (`isValidId()` & `date.matches('^\\d{4}-\\d{2}-\\d{2}$')`).
9. **Oversized Receipt / Note DoS**: `note` > 160 chars or `receipt.dataUrl` > 200,000 chars -> Rejected (`.size()` checks).
10. **Client Timestamp Forgery**: `{ ..., createdAt: Timestamp(2020-01-01) }` -> Rejected (`data.createdAt == request.time`).
11. **Update-Gap Shadow / Ownership Mutation**: Update on `/users/u1/expenses/exp1` modifying `userId` or `createdAt` -> Rejected (`affectedKeys().hasOnly(['priority', 'updatedAt'])` + `isValidExpense`).
12. **Client Self-Promotion to Admin**: User `u1` writes `/admins/u1` -> Rejected (`allow write: if false`).
