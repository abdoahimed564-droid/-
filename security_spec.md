# Security Specification & TDD Invariants

## 1. Data Invariants
1. **Identity & Ownership**: A `PublicProfile` (`/users/{userId}`) and `PrivateVault` (`/users/{userId}/private/vault`) can only be created or modified by the verified authenticated user matching `userId`.
2. **PII Isolation**: Email addresses and encrypted key backups reside exclusively in `/users/{userId}/private/vault`, readable only by `userId`. Public profiles contain zero PII.
3. **Directory Privacy**: Non-discoverable users (`discoverable: false`) cannot be returned in `/users` list queries; `allow list` strictly enforces `resource.data.discoverable == true || resource.data.uid == request.auth.uid`.
4. **Handle Uniqueness**: `/handles/{handle}` cannot be listed or reassigned; only exact `get` lookups are permitted by signed-in verified users, and deletion requires `existing().uid == request.auth.uid`.
5. **Conversation Membership**: Conversations are strictly 2-slot (`[participantA, participantB]`). Only participants in `participants` may read, list, update, or send messages.
6. **Zero-Plaintext Enforcement**: Messages and conversation previews store only bounded ciphertext, IV, public key JWK maps, and fingerprints. Messages are immutable once sent (only deletion by sender or participant cleanup is allowed).
7. **Temporal & ID Integrity**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and `createdAt`/`updatedAt` timestamps must strictly equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Profile Create**: Creating `/users/victim_uid` while signed in as `attacker_uid` (`uid: "victim_uid"`). -> `PERMISSION_DENIED`
2. **Shadow Field Injection on Profile**: Creating `/users/attacker_uid` with an extra `"isAdmin": true` ghost field. -> `PERMISSION_DENIED`
3. **Unverified Email Bypass**: Attempting any write with `request.auth.token.email_verified == false`. -> `PERMISSION_DENIED`
4. **PII Cross-User Read**: Reading `/users/victim_uid/private/vault` as `attacker_uid`. -> `PERMISSION_DENIED`
5. **Blanket User Scraping**: Listing `/users` without `where("discoverable", "==", true)` filter. -> `PERMISSION_DENIED`
6. **Handle Enumeration**: Listing `/handles` collection. -> `PERMISSION_DENIED`
7. **Handle Hijacking**: Deleting or overwriting `/handles/alice` owned by `victim_uid` as `attacker_uid`. -> `PERMISSION_DENIED`
8. **Conversation Intrusion**: Creating `/conversations/attacker_victim` with `createdBy: "victim_uid"` or reading a conversation where `attacker_uid` is not in `participants`. -> `PERMISSION_DENIED`
9. **Participant List Bloating**: Creating a conversation with 3 participants in `participants` array. -> `PERMISSION_DENIED`
10. **Message Sender Spoofing**: Creating `/conversations/{convId}/messages/{msgId}` with `senderId: "victim_uid"` while authenticated as `attacker_uid`. -> `PERMISSION_DENIED`
11. **Oversized Payload / Denial of Wallet**: Sending a message with `ciphertext` exceeding 16384 bytes or an ID over 128 chars. -> `PERMISSION_DENIED`
12. **Timestamp Tampering**: Creating a message or conversation with a forged past/future `createdAt` instead of `serverTimestamp()`. -> `PERMISSION_DENIED`
