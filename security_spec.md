# WindsCircuit Firestore Security Specification

## Data Invariants
1. Every private document in `users`, `users/*/bookmarks`, `projects`, `projects/*/versions`, `simulations`, `errorLogs`, and `notificationSettings` is strictly scoped to an authenticated, email-verified owner (`request.auth.uid`), with PII (`email`) isolated from all public reads.
2. Public creator profiles live in `/publicProfiles/{userId}` with zero PII fields (`email` forbidden) and obey the creator's `isPublic` privacy setting (`isPublic == true || isOwner || isAdmin`).
3. Publishing to `/publishedProjects/{projectId}` is strictly gated at the rules layer: the creator MUST have `email_verified == true`, `ownerId == request.auth.uid`, and an existing `/publicProfiles/$(request.auth.uid)` document with `profileCompleted == true`.
4. Project comments (`/publishedProjects/{projectId}/comments/{commentId}`) and likes (`/publishedProjects/{projectId}/likes/{userId}`) verify parent project existence (`exists(...)`) and readable visibility (`public` or `unlisted` or owner).
5. Users cannot escalate privileges (`role: 'admin'`) when creating or updating their own profile.
6. All document IDs match `^[a-zA-Z0-9_\-]+$` and <= 128 characters. Array fields (`skills`, `engineeringInterests`, `tags`) are strictly bounded (`<= 15` or `<= 10`) with element type guards.
7. Immutable ownership and timestamp fields (`ownerId`, `uid`, `authorUid`, `followerUid`, `createdAt`) cannot be reassigned after creation, and timestamps must match `request.time`.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read on `/users/{uid}` -> PERMISSION_DENIED
2. Cross-user read on `/users/otherUid` -> PERMISSION_DENIED
3. Self-escalation `{ role: "admin" }` on `/users/{uid}` create -> PERMISSION_DENIED
4. Publishing to `/publishedProjects/{id}` before completing `/publicProfiles/{uid}` (`profileCompleted != true`) -> PERMISSION_DENIED
5. Shadow field `{ email: "leak@example.com" }` on `/publicProfiles/{uid}` -> PERMISSION_DENIED
6. Spoofed `ownerId` (`ownerId: "victim"`) on `/projects/{id}` or `/publishedProjects/{id}` create -> PERMISSION_DENIED
7. Oversized 2KB ID injection on `/publishedProjects/{id}` -> PERMISSION_DENIED
8. Unverified email claim (`email_verified: false`) trying to write `/publicProfiles/{uid}` -> PERMISSION_DENIED
9. Blanket `list` on `/publishedProjects` exposing `private` or `unlisted` projects -> PERMISSION_DENIED
10. Overwriting another user's comment or writing comment on non-existent project -> PERMISSION_DENIED
11. Injecting 500 tags into `/publishedProjects/{id}` -> PERMISSION_DENIED
12. Creating follow edge where `followerUid != request.auth.uid` or `followerUid == targetUid` -> PERMISSION_DENIED
