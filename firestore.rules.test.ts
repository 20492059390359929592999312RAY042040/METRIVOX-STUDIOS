/**
 * Security rules verification checklist for Metrivox Studios (Dirty Dozen payloads).
 * Run with @firebase/rules-unit-testing against the Firestore emulator when configured.
 */
export interface RuleTestCase {
  id: string;
  description: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: RuleTestCase[] = [
  {
    id: 'dd-01-email-spoof',
    description: 'Spoofed admin email without email_verified == true cannot update studio_signal',
    operation: 'update',
    path: '/studio_signal/current',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'Offline' },
  },
  {
    id: 'dd-02-mailbox-read',
    description: 'Public visitor cannot read or list private mailbox_messages',
    operation: 'list',
    path: '/mailbox_messages',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'dd-03-mailbox-auto-approve',
    description: 'Public mailbox submission cannot set status to approved',
    operation: 'create',
    path: '/mailbox_messages/m1',
    expected: 'PERMISSION_DENIED',
    payload: { displayName: 'Guest', body: 'Hello!', status: 'approved' },
  },
  {
    id: 'dd-04-mailbox-shadow-field',
    description: 'Mailbox submission containing extra ghost field is rejected',
    operation: 'create',
    path: '/mailbox_messages/m2',
    expected: 'PERMISSION_DENIED',
    payload: { displayName: 'Guest', body: 'Hello!', status: 'pending', isAdmin: true },
  },
  {
    id: 'dd-05-hamster-inflate',
    description: 'Public cannot jump totalFeeds by more than +1',
    operation: 'update',
    path: '/hamster_state/main',
    expected: 'PERMISSION_DENIED',
    payload: { totalFeeds: 99999, totalInteractions: 99999 },
  },
  {
    id: 'dd-06-hamster-rename',
    description: 'Public cannot rename hamster directly outside poll/admin',
    operation: 'update',
    path: '/hamster_state/main',
    expected: 'PERMISSION_DENIED',
    payload: { name: 'Injected' },
  },
  {
    id: 'dd-07-hamster-cooldown',
    description: 'Public cannot feed hamster before server cooldown elapses',
    operation: 'update',
    path: '/hamster_state/main',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'dd-08-backdated-timestamp',
    description: 'Client cannot forge createdAt != request.time',
    operation: 'create',
    path: '/arcade_scores/s1',
    expected: 'PERMISSION_DENIED',
    payload: { initials: 'MVX', score: 1200, stage: 2, dotsCollected: 40, hamsterSeen: false, createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 'dd-09-arcade-value-poison',
    description: 'Arcade score exceeding max bound is rejected',
    operation: 'create',
    path: '/arcade_scores/s2',
    expected: 'PERMISSION_DENIED',
    payload: { initials: 'HACK', score: 999999999, stage: 999, dotsCollected: 99999, hamsterSeen: true },
  },
  {
    id: 'dd-10-id-poisoning',
    description: 'Document ID containing whitespace or symbols is rejected',
    operation: 'create',
    path: '/mailbox_messages/bad id !!!',
    expected: 'PERMISSION_DENIED',
    payload: { displayName: 'Guest', body: 'Hello', status: 'pending' },
  },
  {
    id: 'dd-11-draft-updates-list',
    description: 'Unpublished studio_updates cannot be listed by public visitors',
    operation: 'list',
    path: '/studio_updates',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'dd-12-poll-multi-vote',
    description: 'Public vote cannot add +5 or modify poll options array',
    operation: 'update',
    path: '/polls/hamster-name',
    expected: 'PERMISSION_DENIED',
    payload: { v0: 5, totalVotes: 5 },
  },
];
