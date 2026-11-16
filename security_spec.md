# Security Specification — Ispitna Skripta (UserProgress)

## 1. Data Invariants
1. Every document in `/users/{userId}` belongs strictly to the authenticated, email-verified user whose `request.auth.uid == userId` and `data.uid == request.auth.uid`.
2. Users cannot list `/users` (`allow list: if false;`), nor read, create, update, or delete another user's `/users/{otherUid}` document.
3. No ghost/shadow fields may exist on `/users/{userId}` (`keys().hasAll(...) && keys().hasOnly(...)`).
4. `uid` and `createdAt` are immutable after creation; `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. Bounded collections: `bookmarkedIds` (max 500 ints), `learnedIds` (max 500 ints), `notes` (max 500 entries), `recentHistory` (max 50 session objects).
6. All `stats` counters (`xp`, `quizzesCompleted`, `totalQuestionsAnswered`, `totalCorrect`, `bestScorePercent`, `longestStreak`) must be non-negative integers within strict upper bounds.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read**: `get(/users/alice)` with `auth = null`.
2. **Cross-User Read**: `get(/users/alice)` signed in as `bob`.
3. **Collection Enumeration**: `list(/users)` signed in as `alice`.
4. **Unverified Email Create**: `create(/users/alice)` with `email_verified: false`.
5. **Identity Spoofing on Create**: `create(/users/alice, { uid: "bob", ... })` signed in as `alice`.
6. **Shadow / Ghost Field Injection**: `create(/users/alice, { ..., isAdmin: true })` signed in as `alice`.
7. **Client-Spoofed Timestamp**: `create(/users/alice, { ..., createdAt: "2020-01-01T00:00:00Z" })`.
8. **Immutable Field Tampering**: `update(/users/alice, { createdAt: request.time, updatedAt: request.time })`.
9. **Unauthorized Field Group Mutation**: `update(/users/alice, { uid: "other", updatedAt: request.time })`.
10. **Negative / Overflow XP Poisoning**: `update(/users/alice, { stats: { xp: -50, ... }, recentHistory: [], updatedAt: request.time })`.
11. **Oversized Array Denial-of-Wallet**: `update(/users/alice, { learnedIds: [501 items], updatedAt: request.time })`.
12. **Invalid Document ID Path Poisoning**: `get(/users/alice$invalid..path)` or 200-char ID.
