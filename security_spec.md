# txtPrepare Security Specification (Firestore User Profiles)

## 1. Data Invariants
1. Firestore stores only private user profiles at `/users/{userId}`. All other collections are denied by the global catch-all safety net (`match /{document=**} { allow read, write: if false; }`).
2. Every `/users/{userId}` document belongs strictly to a single authenticated Firebase Auth user (`userId == request.auth.uid` and `data.userId == request.auth.uid`).
3. All write operations (`create`, `update`, `delete`) require an authenticated, verified account (`request.auth != null && request.auth.token.email_verified == true`).
4. Document IDs must match `^[a-zA-Z0-9_\-]+$` (1..128 characters).
5. `displayName` must be a non-empty string bounded to 1..60 characters.
6. `createdAt` is immutable after creation and must equal `request.time` on `create`; `updatedAt` must equal `request.time` on both `create` and `update`.
7. Shadow fields (e.g., `role`, `isAdmin`, `emailVerified`) are rejected via strict `keys().hasAll(...) && keys().hasOnly(...)` and `affectedKeys().hasOnly(['displayName', 'updatedAt'])`.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Get**: `get /users/victim_uid` while signed out.
2. **Cross-User Read**: `get /users/victim_uid` while signed in as `attacker_uid`.
3. **Unfiltered List Query**: `list /users` without `where('userId', '==', request.auth.uid)`.
4. **Identity Spoofing on Create**: `create /users/attacker_uid` with `userId: "victim_uid"`.
5. **Cross-User Create**: `create /users/victim_uid` while signed in as `attacker_uid`.
6. **Shadow Field Injection**: `create /users/attacker_uid` including extra field `isAdmin: true`.
7. **Unverified Account Write**: `create /users/attacker_uid` with `email_verified: false`.
8. **Backdated Timestamp Tampering**: `create /users/attacker_uid` with client-provided `createdAt != request.time`.
9. **Oversized Display Name**: `create /users/attacker_uid` with `displayName` longer than 60 characters.
10. **Empty Display Name**: `update /users/attacker_uid` with `displayName: ""`.
11. **Immutable Field Mutation**: `update /users/attacker_uid` attempting to change `createdAt` or `userId`.
12. **Legacy Collection Access**: Any read/write on `/marked_papers/{id}`, `/overall_feedback/{id}`, or `/prescriptions/{id}`.
