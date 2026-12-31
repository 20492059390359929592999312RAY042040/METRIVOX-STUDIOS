# Metrivox Studios — Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every path not explicitly matched is denied for both reads and writes.
2. **Admin Verification**: Administrative control requires a verified Google account (`request.auth != null && request.auth.token.email_verified == true`) matching either the bootstrapped studio owner email (`laytonvarnell344@gmail.com`) or an existing `/admins/{uid}` document.
3. **Private Mailbox Isolation (Split Collection)**: Unmoderated visitor submissions live exclusively in `/mailbox_messages/{msgId}` (public create-only, initial `status == 'pending'`, admin-only read/list/update/delete). Publicly visible approved messages are explicitly copied to `/featured_messages/{msgId}` by an admin.
4. **Community Hamster Integrity**: `/hamster_state/main` allows public visitors ONLY action-scoped updates (`feed`, `pet`, `play`) with exact `+1` counter increments, bounded `mood`, cooldown enforced via `request.time`, and zero ability to alter `name`, `customNote`, `unlockedDecorations`, or decrement counters.
5. **Strict Timestamps**: Every `createdAt`, `updatedAt`, and `featuredAt` written by clients must equal `request.time`.
6. **No Shadow Fields & Strict Size Bounds**: Every `create` verifies `keys().hasAll(...) && keys().hasOnly(...)`. Every `update` validates the full incoming document with `isValid[Entity](incoming())` AND restricts modified keys via `diff(existing()).affectedKeys().hasOnly(...)`. Every string and list enforces a `.size()` limit.
7. **Immutable Fields**: `createdAt`, `authorId`, `createdBy`, `featuredBy` cannot change after creation.
8. **Secure List Queries**: `/studio_updates` list enforces `resource.data.published == true || isAdmin()`. `/mailbox_messages` list is strictly `isAdmin()`.
9. **Path ID Poisoning Guard**: Every single-document `get`/`create`/`update`/`delete` validates IDs with `isValidId()` (`<= 128` chars, `^[a-zA-Z0-9_\\-]+$`).

## 2. The "Dirty Dozen" Attack Payloads
1. **Admin Email Spoof**: Write `/studio_signal/current` with `email == 'laytonvarnell344@gmail.com'` and `email_verified == false` -> **DENIED**.
2. **Mailbox Inbox Leak**: Public/non-admin `get` or `list` on `/mailbox_messages` -> **DENIED**.
3. **Mailbox Auto-Feature Injection**: Public create on `/mailbox_messages/m1` with `status: 'approved'` -> **DENIED**.
4. **Mailbox Shadow Field**: Public create on `/mailbox_messages/m2` with extra field `isAdmin: true` -> **DENIED**.
5. **Hamster Counter Inflation**: Public update on `/hamster_state/main` setting `totalFeeds: existing + 999` -> **DENIED**.
6. **Hamster Rename Hijack**: Public update on `/hamster_state/main` changing `name: 'Hacked'` -> **DENIED**.
7. **Hamster Cooldown Bypass**: Public feed within 15 seconds of `lastFedAt` -> **DENIED**.
8. **Timestamp Backdating**: Create `/arcade_scores/s1` with client-forged `createdAt` in the past -> **DENIED**.
9. **Value Poisoning**: Create `/arcade_scores/s2` with `score: 999999999` or 2KB `initials` -> **DENIED**.
10. **ID Poisoning**: Create `/mailbox_messages/bad id with spaces!!!` -> **DENIED**.
11. **Draft Update Scraping**: Public `list` on `/studio_updates` without `where('published', '==', true)` -> **DENIED**.
12. **Poll Multi-Vote Jump**: Public update on `/polls/naming` incrementing `v0` by `+5` or altering `options` -> **DENIED**.
