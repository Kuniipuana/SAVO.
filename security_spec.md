# Security Specification — SAVO Firestore Rules

## 1. Data Invariants
1. **Strict Ownership & Email Verification**: Every user document, monthly budget, and financial movement belongs exclusively to one authenticated, email-verified user (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. **PII Isolation**: `/users/{userId}` contains private user information (`email`, `displayName`) and forbids `allow list` globally and `allow get` by any user other than the owner.
3. **Master Gate Relational Integrity**: Budgets and movements under `/users/{userId}/budgets/{monthId}` require the parent `/users/{userId}` document to exist via `exists(...)` on writes.
4. **Strict Schemas & Shadow Field Prevention**: Every `create` checks `keys().hasAll(...) && keys().hasOnly(...)` and every `update` constrains `affectedKeys().hasOnly(...)` plus immutable ownership/timestamp fields.
5. **Temporal Integrity**: `createdAt` and `updatedAt` must strictly equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated read/write to `/users/{uid}`.
2. Authenticated read of another user's `/users/{otherUid}`.
3. Unverified email user (`email_verified: false`) writing `/users/{uid}`.
4. Listing `/users` collection to scrape user emails.
5. Shadow field injection (`isAdmin: true` or `role: "admin"`) on `/users/{uid}` create.
6. Oversized document ID (>128 chars or invalid chars) on `/users/{uid}/budgets/nov-2026/movements/{badId}`.
7. Negative or zero `amount` on `BudgetMovement`.
8. Oversized `description` (>120 chars) on `BudgetMovement`.
9. Client-forged `createdAt` timestamp not equal to `request.time`.
10. Cross-user `userId` spoofing inside `BudgetMovement` payload.
11. Mutating immutable `uid` or `createdAt` during profile update.
12. Querying `movements` subcollection without verified owner identity.
