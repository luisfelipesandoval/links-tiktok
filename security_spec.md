# Security Specification — ClipCopy TikTok Cloud Sync

## 1. Data Invariants
1. **Authentication & Verified Email**: Every read and write to `/clips/{clipId}` requires an authenticated Google user (`request.auth != null && request.auth.token.email_verified == true`).
2. **Ownership Isolation**: Every clip document in `/clips/{clipId}` has an immutable `ownerId` matching `request.auth.uid`. Users can only `get`, `list`, `create`, `update`, or `delete` documents where `ownerId == request.auth.uid`.
3. **Path Variable Hardening**: `clipId` must match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
4. **Strict Schema Blueprint (`isValidClip`)**:
   - Required & allowed keys: `['ownerId', 'number', 'title', 'description', 'hashtags', 'copiedCount', 'createdAt', 'updatedAt']`.
   - `ownerId`: string, `1..128`, matches `^[a-zA-Z0-9_\-]+$`, equals `request.auth.uid`.
   - `number`: string, `1..32`.
   - `title`: string, `1..200`.
   - `description`: string, `1..4000`.
   - `hashtags`: list, `1..10` items, `hashtags[0] is string && hashtags[0].size() <= 100`.
   - `copiedCount`: int/number `>= 0 && <= 1000000`.
   - `createdAt` & `updatedAt`: timestamps (`request.time` enforced on create/update).

## 2. The "Dirty Dozen" Payloads
1. **Unauthenticated Write**: `auth = null`, valid payload -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: `auth.uid = 'user1'`, `email_verified = false` -> `PERMISSION_DENIED`.
3. **Identity Spoofing on Create**: `auth.uid = 'user1'`, `payload.ownerId = 'user2'` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Create**: Valid payload + `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection on Update**: Valid update + `hacked: 'yes'` -> `PERMISSION_DENIED`.
6. **Owner Hijack on Update**: Changing `ownerId` from `'user1'` to `'user2'` -> `PERMISSION_DENIED`.
7. **Immortal `createdAt` Tampering on Update**: Modifying `createdAt` during an update -> `PERMISSION_DENIED`.
8. **Forged Client Timestamp on Create**: Setting `createdAt` to a past timestamp (`!= request.time`) -> `PERMISSION_DENIED`.
9. **Denial-of-Wallet Oversized Description**: `description` with 5000 chars (`> 4000`) -> `PERMISSION_DENIED`.
10. **Array Overflow Attack**: `hashtags` list with 25 elements (`> 10`) -> `PERMISSION_DENIED`.
11. **Path ID Poisoning**: Creating `/clips/invalid$id!with@spaces` -> `PERMISSION_DENIED`.
12. **Unauthorized Cross-Tenant List/Get**: `user2` querying or reading `user1`'s clip -> `PERMISSION_DENIED`.
