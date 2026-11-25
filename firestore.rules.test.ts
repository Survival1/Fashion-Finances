/**
 * Security Rules Verification Spec for Fashion Finances Authentication Collections.
 * Verifies the "Dirty Dozen" adversarial payloads against firestore.rules.
 */
export const DIRTY_DOZEN_CASES = [
  { name: 'Unauthenticated read on private PII', path: '/users/uid1/private/info', op: 'get', auth: null, expected: 'PERMISSION_DENIED' },
  { name: 'Cross-user PII read', path: '/users/uid1/private/info', op: 'get', auth: { uid: 'uid2', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Identity spoofing on create', path: '/users/uid1', op: 'create', auth: { uid: 'uid2', email_verified: true }, data: { uid: 'uid2' }, expected: 'PERMISSION_DENIED' },
  { name: 'Shadow field injection (isAdmin)', path: '/users/uid1', op: 'create', auth: { uid: 'uid1', email_verified: true }, data: { uid: 'uid1', isAdmin: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Privilege escalation via role=admin', path: '/users/uid1', op: 'create', auth: { uid: 'uid1', email_verified: true }, data: { uid: 'uid1', role: 'admin' }, expected: 'PERMISSION_DENIED' },
  { name: 'Role mutation on update', path: '/users/uid1', op: 'update', auth: { uid: 'uid1', email_verified: true }, data: { role: 'model' }, expected: 'PERMISSION_DENIED' },
  { name: 'Immutable createdAt tampering', path: '/users/uid1', op: 'update', auth: { uid: 'uid1', email_verified: true }, data: { createdAt: '1999-01-01T00:00:00Z' }, expected: 'PERMISSION_DENIED' },
  { name: 'Forged client timestamp on create', path: '/users/uid1', op: 'create', auth: { uid: 'uid1', email_verified: true }, data: { createdAt: '2020-01-01T00:00:00Z' }, expected: 'PERMISSION_DENIED' },
  { name: 'Oversized displayName poisoning', path: '/users/uid1', op: 'create', auth: { uid: 'uid1', email_verified: true }, data: { displayName: 'A'.repeat(2048) }, expected: 'PERMISSION_DENIED' },
  { name: 'Malformed path ID poisoning', path: '/users/bad$id!!', op: 'create', auth: { uid: 'bad$id!!', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Orphaned private doc without parent user', path: '/users/uid1/private/info', op: 'create', auth: { uid: 'uid1', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Unscoped list query on private PII', path: '/users/uid1/private', op: 'list', auth: { uid: 'uid2', email_verified: true }, expected: 'PERMISSION_DENIED' }
] as const;
