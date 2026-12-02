/**
 * Security Rules Specification Verification Matrix (Dirty Dozen Payloads)
 * Maps each adversarial payload from security_spec.md to expected PERMISSION_DENIED behavior.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  expected: 'PERMISSION_DENIED';
  rationale: string;
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Profile Create',
    operation: 'create',
    path: '/users/victim_uid',
    expected: 'PERMISSION_DENIED',
    rationale: 'userId != request.auth.uid fails isOwner(userId).'
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Profile',
    operation: 'create',
    path: '/users/attacker_uid',
    expected: 'PERMISSION_DENIED',
    rationale: 'data.keys().hasOnly(...) rejects unapproved fields such as isAdmin.'
  },
  {
    id: 3,
    name: 'Unverified Email Bypass',
    operation: 'create',
    path: '/users/attacker_uid',
    expected: 'PERMISSION_DENIED',
    rationale: 'isVerifiedUser() requires request.auth.token.email_verified == true.'
  },
  {
    id: 4,
    name: 'PII Cross-User Read',
    operation: 'get',
    path: '/users/victim_uid/private/vault',
    expected: 'PERMISSION_DENIED',
    rationale: 'PrivateVault restricts get strictly to isOwner(userId).'
  },
  {
    id: 5,
    name: 'Blanket User Scraping',
    operation: 'list',
    path: '/users',
    expected: 'PERMISSION_DENIED',
    rationale: 'allow list requires resource.data.discoverable == true || resource.data.uid == request.auth.uid.'
  },
  {
    id: 6,
    name: 'Handle Enumeration',
    operation: 'list',
    path: '/handles',
    expected: 'PERMISSION_DENIED',
    rationale: 'allow list is explicitly false on /handles.'
  },
  {
    id: 7,
    name: 'Handle Hijacking',
    operation: 'delete',
    path: '/handles/alice',
    expected: 'PERMISSION_DENIED',
    rationale: 'allow delete verifies existing().uid == request.auth.uid.'
  },
  {
    id: 8,
    name: 'Conversation Intrusion',
    operation: 'get',
    path: '/conversations/alice_bob',
    expected: 'PERMISSION_DENIED',
    rationale: 'allow get verifies request.auth.uid in existing().participants.'
  },
  {
    id: 9,
    name: 'Participant List Bloating',
    operation: 'create',
    path: '/conversations/alice_bob',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidConversation enforces data.participants.size() == 2.'
  },
  {
    id: 10,
    name: 'Message Sender Spoofing',
    operation: 'create',
    path: '/conversations/alice_bob/messages/msg1',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidMessage enforces data.senderId == request.auth.uid.'
  },
  {
    id: 11,
    name: 'Oversized Payload / Denial of Wallet',
    operation: 'create',
    path: '/conversations/alice_bob/messages/msg2',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidMessage enforces ciphertext.size() <= 16384 and isValidId(messageId).'
  },
  {
    id: 12,
    name: 'Timestamp Tampering',
    operation: 'create',
    path: '/conversations/alice_bob/messages/msg3',
    expected: 'PERMISSION_DENIED',
    rationale: 'Enforces incoming().createdAt == request.time.'
  }
];
