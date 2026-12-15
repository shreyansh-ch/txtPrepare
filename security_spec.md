# txtPrepare Security Specification (E Maths & A Maths Platform)

## 1. Data Invariants
1. Every document in `/users/{userId}`, `/marked_papers/{paperId}`, `/overall_feedback/{feedbackId}`, and legacy `/prescriptions/{userId}` belongs strictly to a single authenticated Firebase Auth user (`userId == request.auth.uid`).
2. `MarkedPaper.subject` MUST strictly be either `'E Maths'` or `'A Maths'` — no other subjects are permitted.
3. All write operations require an authenticated, verified account (`request.auth != null && request.auth.token.email_verified == true`).
4. All document IDs must match `^[a-zA-Z0-9_\-]+$` (1..128 chars).
5. `createdAt` is immutable after creation and must equal `request.time` on create; `updatedAt` must equal `request.time` on create/update.
6. Every string has explicit `.size()` bounds and every array has strict `.size()` and index-0 structural checks to prevent resource exhaustion.
7. `allow list` never delegates filtering to the client; it explicitly requires `resource.data.userId == request.auth.uid`.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. **Identity Spoofing on Create**: `marked_papers/p1` with `userId: "victim_uid"` while signed in as `attacker_uid`.
2. **Non-Math Subject Injection**: `marked_papers/p2` with `subject: "Pure Physics"` (must reject; only `'E Maths'` and `'A Maths'` allowed).
3. **Shadow Field Injection**: `marked_papers/p3` including extra key `isAdmin: true`.
4. **Backdated Timestamp Tampering**: `marked_papers/p4` with client-provided `createdAt` != `request.time`.
5. **Cross-User Read**: `get /marked_papers/victim_paper` by non-owner `attacker_uid`.
6. **Unfiltered List Query**: `list /marked_papers` without `where('userId', '==', request.auth.uid)`.
7. **Unverified Account Write**: `create /marked_papers/p5` with `email_verified: false`.
8. **ID Poisoning**: `create /marked_papers/<200-char-invalid-id>` or special characters.
9. **Oversized Breakdown Array**: `questionBreakdown` with 61+ entries.
10. **Marks Bounds Violation**: `maxMarks: 0` or `percentage: 140`.
11. **Profile Immutable Field Mutation**: Updating `createdAt` or `userId` on `/users/{uid}`.
12. **Cross-User Overall Feedback Write**: Writing `/overall_feedback/victim_uid_combined` as `attacker_uid`.
