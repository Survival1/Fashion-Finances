# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Default Deny**: All unmatched Firestore paths are denied for read and write.
2. **Identity Binding**: Every `/users/{userId}` document must have `uid == userId == request.auth.uid`.
3. **Master Gate & PII Isolation**: Private PII (`/users/{userId}/private/info`) is strictly split from `/users/{userId}`. Subcollection access verifies parent existence (`get()` / `exists()`) and strictly restricts reads and writes to the owner (`request.auth.uid == userId`) or a verified admin (`isAdmin()`).
4. **No Self-Assigned Privileges**: Users cannot write to `/admins/{userId}` or assign `role: 'admin'`; client-created `/users/{userId}` documents may only use `role == 'investor'`.
5. **Strict Schema & Immutability**: All fields have type, length, and pattern bounds; `uid`, `role`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
6. **Verified Email Mandate**: Standard writes require `request.auth.token.email_verified == true` (or Apple private relay verified email token).

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)
1. **Unauthenticated read** of `/users/uid1/private/info`.
2. **Cross-user PII read**: `uid2` reading `/users/uid1/private/info`.
3. **Identity spoofing on create**: `uid2` creating `/users/uid1` with `uid: 'uid2'`.
4. **Shadow field injection on create**: creating `/users/uid1` with extra ghost field `isAdmin: true`.
5. **Privilege escalation on create**: creating `/users/uid1` with `role: 'admin'`.
6. **Role mutation on update**: `uid1` updating `/users/uid1` to change `role` from `'investor'` to `'model'`.
7. **Immutable field tampering**: `uid1` modifying `createdAt` or `uid` during update.
8. **Client timestamp spoofing**: creating `/users/uid1` with forged `createdAt` != `request.time`.
9. **Resource poisoning (oversized string)**: creating `/users/uid1` with 2KB `displayName`.
10. **Path ID poisoning**: writing `/users/bad$id!!/private/info`.
11. **Orphaned private doc write**: creating `/users/uid1/private/info` when parent `/users/uid1` does not exist.
12. **Blanket collection list scraping**: non-admin querying `collection(db, 'users')` or `collection(db, 'users/uid1/private')` without matching `uid == request.auth.uid`.
