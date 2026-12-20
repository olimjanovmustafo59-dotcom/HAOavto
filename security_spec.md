# HAOavto Firestore Security Specification

## Data Invariants
1. User profiles (`/users/{userId}`) contain PII (`email`, `phone`) and are strictly readable only by the owning user or a verified admin.
2. Users cannot self-assign `role: "admin"`, `verified: 1`, or `banned: 0 -> 1` overrides.
3. Public marketplace listings (`/listings/{listingId}`) are readable by anyone (including unauthenticated visitors) ONLY when `status == "approved"`. Draft/rejected/sold listings are readable only by their owner (`sellerUid`) or an admin.
4. Creating a listing requires a verified Google Auth account (`email_verified == true`), `sellerUid == request.auth.uid`, `status == "approved"`, `is_premium == 0`, `is_recommended == 0`, `views_count == 0`, and server timestamps (`request.time`).
5. Listing updates/deletions are strictly limited to the owner (`sellerUid == request.auth.uid`) or a verified admin (`admins/{uid}` or verified admin email). Owners cannot change `sellerUid`, `createdAt`, `is_premium`, `is_recommended`, `seller_verified`, or `views_count`.
6. Messages (`/messages/{messageId}`) are readable only by `senderUid`, `receiverUid`, or an admin, and must reference an existing listing.
7. Favorites (`/users/{userId}/favorites/{listingId}`) and Notifications (`/users/{userId}/notifications/{notificationId}`) are strictly scoped to `userId` (or admin for moderation notifications).
8. Document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars) and all strings/arrays have explicit length bounds.

## Adversarial Payloads ("Dirty Dozen")
1. Self-elevate user role: `{ role: "admin" }` on `/users/{uid}` create/update -> DENIED.
2. Self-verify user: `{ verified: 1 }` on `/users/{uid}` create/update -> DENIED.
3. Read another user's profile: `get /users/{otherUid}` -> DENIED.
4. Spoof listing owner: `{ sellerUid: "other_uid" }` on `/listings/{id}` create -> DENIED.
5. Self-promote listing to premium: `{ is_premium: 1 }` on `/listings/{id}` create/update by owner -> DENIED.
6. Ghost/shadow field injection: `{ isAdmin: true, hacker: 1 }` on `/listings/{id}` create -> DENIED (`hasOnly`).
7. Invalid ID poisoning: `doc /listings/{150-char-junk}` -> DENIED (`isValidId`).
8. Unauthenticated listing creation: `create /listings/{id}` with `auth == null` -> DENIED.
9. Account B editing/deleting Account A's listing: `update/delete /listings/{aId}` by `uidB` -> DENIED.
10. Unverified admin email spoof: `{ email: "olimjanovmustafo59@gmail.com", email_verified: false }` -> DENIED.
11. Read another user's private messages: `get /messages/{msgId}` where caller is neither sender nor receiver -> DENIED.
12. Fake client timestamp: `{ createdAt: "2020-01-01" }` on create -> DENIED (`request.time`).
