# txtPrepare Firestore Security Specification

## 1. Data Invariants
1. Every document in `/marked_papers/{paperId}` belongs exclusively to a single verified Firebase Auth user (`userId == request.auth.uid`). No cross-user reads, lists, updates, or deletes are allowed.
2. Every document in `/prescriptions/{userId}` has document ID strictly equal to `request.auth.uid` and `data.userId == request.auth.uid`.
3. `userId` and `createdAt` on `/marked_papers/{paperId}` are immutable after creation.
4. `createdAt` (on create) and `updatedAt` (on create/update) must strictly match `request.time`.
5. All string fields enforce explicit `.size()` bounds; all arrays enforce explicit `.size()` caps (`weakChapters <= 25`, `questionBreakdown <= 60`, `priorityChapters <= 15`, `recurringHabits <= 15`) and first-element type validation when non-empty.
6. All document IDs (`paperId`, `userId`) must satisfy `^[a-zA-Z0-9_\-]+$` and length `<= 128` on single-document operations (`get`, `create`, `update`, `delete`).
7. Strict key whitelisting (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update) prevents shadow fields and privilege injection.

## 2. The Dirty Dozen Adversarial Payloads
1. **Unauthenticated Read/List**: Anonymous request to `list /marked_papers` -> `PERMISSION_DENIED`.
2. **Cross-User Read (IDOR)**: User B calling `get /marked_papers/{paperOwnedByA}` -> `PERMISSION_DENIED`.
3. **Cross-User Query Scraping**: User B calling `list /marked_papers` without `where('userId', '==', uidB)` -> `PERMISSION_DENIED`.
4. **Identity Spoofing on Create**: User A creating `/marked_papers/p1` with `userId: "user-b-uid"` -> `PERMISSION_DENIED`.
5. **Unverified Email Write**: Authenticated user with `email_verified: false` creating `/marked_papers/p1` -> `PERMISSION_DENIED`.
6. **Shadow Field Injection**: User A creating `/marked_papers/p1` with extra key `isAdmin: true` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: User A creating `/marked_papers/bad$id!with..spaces` or a 200-char ID -> `PERMISSION_DENIED`.
8. **Backdated Timestamp Forgery**: User A creating `/marked_papers/p1` with client timestamp != `request.time` -> `PERMISSION_DENIED`.
9. **Out-of-Bounds Difficulty / Score Poisoning**: User A creating `/marked_papers/p1` with `difficultyWeight: 99` or `percentage: 150` -> `PERMISSION_DENIED`.
10. **Denial-of-Wallet String/Array Overflow**: User A creating `/marked_papers/p1` with `strictFeedback` > 4000 chars or `weakChapters.size() > 25` -> `PERMISSION_DENIED`.
11. **Immutable Field Tampering on Update**: User A updating `/marked_papers/p1` to change `userId` or `createdAt` -> `PERMISSION_DENIED`.
12. **Prescription Cross-User Overwrite**: User B writing to `/prescriptions/{uidA}` -> `PERMISSION_DENIED`.
