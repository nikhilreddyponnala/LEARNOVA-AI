# Learnova AI Security Rules Specification

## Data Invariants
1. Every document in `users/{userId}` can only be read or written by the authenticated, email-verified user whose `request.auth.uid == userId`.
2. Every document in `studyPacks/{packId}`, `quizAttempts/{attemptId}`, `revisionItems/{itemId}`, and `studyPlans/{planId}` must strictly have `userId == request.auth.uid` on create, read, list, and delete, and `userId` is immutable on update.
3. All document IDs (`userId`, `packId`, `attemptId`, `itemId`, `planId`) must match `^[a-zA-Z0-9_-]+$` and be <= 128 chars.
4. All string fields enforce explicit `.size()` bounds; all arrays enforce `.size()` bounds.
5. All `createdAt` and `updatedAt` timestamps must match `request.time` via Firestore `serverTimestamp()`.
6. Strict `hasOnly` / `hasAll` key checks prevent shadow/ghost fields on create and `affectedKeys().hasOnly(...)` restricts update actions.

## Adversarial Payloads Tested
- Shadow field injection (`isAdmin: true`, `role: "admin"`) -> DENIED
- Identity spoofing (`userId: "other-uid"`) -> DENIED
- Unverified email write (`email_verified: false`) -> DENIED
- Oversized ID / string poisoning (> maxLength) -> DENIED
- Blanket list query without `userId == request.auth.uid` -> DENIED
- Cross-user get/update/delete -> DENIED
- Client-forged `createdAt` / `updatedAt` timestamp -> DENIED
- Mutating immutable `userId` or `createdAt` -> DENIED
- Invalid difficulty or mode enum value -> DENIED
- Out-of-bounds quiz score (`score > totalQuestions` or `score < 0`) -> DENIED
- Negative `dailyMinutes` or `timeSpentSeconds` -> DENIED
- Unbounded array (> max size) -> DENIED
