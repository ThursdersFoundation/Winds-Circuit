import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSafeUserSyncPatch,
  buildUserProfileDocPayload,
  extractIsoTimestamp,
  mapFirebaseAuthError,
  mergeUserProjectsOnAuthChange,
  normalizeAndValidateProfileInput,
  resetPrivateProjectsOnSignOut,
  resolveUserProjectDocId,
  sanitizePhotoUrl,
} from './authSync';
import type { EngineeringProjectRecord } from '../data/catalog';

const SAMPLE_STARTERS: EngineeringProjectRecord[] = [
  {
    id: 'proj-3d-arduino-motor',
    name: 'Arduino LED + Motor Starter',
    moduleType: 'universe3d',
    description: 'Starter rig',
    version: 1,
    updatedAt: '2026-01-01T00:00:00.000Z',
    storageSource: 'local',
    payload: {},
  },
  {
    id: 'proj-pcb-esp32',
    name: 'ESP32 Sensor Carrier',
    moduleType: 'pcb',
    description: 'Starter PCB',
    version: 1,
    updatedAt: '2026-01-01T00:00:00.000Z',
    storageSource: 'local',
    payload: {},
  },
];

test('sanitizePhotoUrl rejects >512 char URLs and javascript: schemes instead of corrupting URL', () => {
  const longUrl = `https://lh3.googleusercontent.com/a/${'x'.repeat(520)}`;
  assert.equal(sanitizePhotoUrl(longUrl), '');
  assert.equal(sanitizePhotoUrl('javascript:alert(1)'), '');
  assert.equal(
    sanitizePhotoUrl('https://lh3.googleusercontent.com/a/avatar123=s96-c'),
    'https://lh3.googleusercontent.com/a/avatar123=s96-c',
  );
});

test('buildUserProfileDocPayload guarantees Firestore schema bounds even for blank Google fields', () => {
  const payload = buildUserProfileDocPayload(
    {
      uid: 'uid_google_123',
      email: '',
      displayName: '   ',
      photoURL: `https://example.com/${'a'.repeat(530)}`,
      emailVerified: true,
    },
    'dark',
  );

  assert.equal(payload.uid, 'uid_google_123');
  assert.equal(payload.email, 'engineer@windscircuit.app');
  assert.equal(payload.displayName, 'WindsCircuit Engineer');
  assert.equal(payload.photoURL, '');
  assert.equal(payload.role, 'engineer');
  assert.equal('username' in payload, false);
});

test('buildSafeUserSyncPatch preserves existing profile fields and only backfills missing displayName/photoURL', () => {
  const noOp = buildSafeUserSyncPatch(
    {
      displayName: 'Custom Engineer Name',
      photoURL: 'https://example.com/custom.png',
      defaultModule: 'universe3d',
    },
    {
      uid: 'u1',
      email: 'a@b.com',
      displayName: 'Google Name',
      photoURL: 'https://google.com/pic.png',
      emailVerified: true,
    },
  );
  assert.equal(noOp, null);

  const backfill = buildSafeUserSyncPatch(
    { displayName: '', photoURL: '' },
    {
      uid: 'u1',
      email: 'a@b.com',
      displayName: 'Google Name',
      photoURL: 'https://google.com/pic.png',
      emailVerified: true,
    },
  );
  assert.deepEqual(backfill, {
    displayName: 'Google Name',
    photoURL: 'https://google.com/pic.png',
  });
});

test('normalizeAndValidateProfileInput enforces username regex, preserves joinedAt, and blocks unsafe URLs', () => {
  const { record, publicDocFields } = normalizeAndValidateProfileInput(
    'uid_1',
    {
      username: 'Tesla_Lab01',
      displayName: 'Nikola Tesla',
      photoURL: '',
      bio: 'High-voltage coils',
      location: 'Jakarta',
      skills: ['PCB Design', 'ESP32'],
      engineeringInterests: ['Power'],
      website: 'javascript:alert(1)',
      githubUrl: 'https://github.com/ThursdersFoundation',
      linkedinUrl: '',
      isPublic: true,
      showSavedProjects: false,
    },
    'https://lh3.googleusercontent.com/a/photo=s96-c',
    '2025-11-10T00:00:00.000Z',
  );

  assert.equal(record.username, 'tesla_lab01');
  assert.equal(record.joinedAt, '2025-11-10T00:00:00.000Z');
  assert.equal(record.website, '');
  assert.equal(record.githubUrl, 'https://github.com/ThursdersFoundation');
  assert.equal(publicDocFields.photoURL, 'https://lh3.googleusercontent.com/a/photo=s96-c');
});

test('resolveUserProjectDocId scopes starter projects per user so accounts never collide in Firestore', () => {
  const starterIds = new Set(SAMPLE_STARTERS.map((s) => s.id));
  const idUserA = resolveUserProjectDocId('proj-3d-arduino-motor', 'userAlpha123456', starterIds);
  const idUserB = resolveUserProjectDocId('proj-3d-arduino-motor', 'userBeta987654', starterIds);

  assert.notEqual(idUserA, idUserB);
  assert.match(idUserA, /^[a-zA-Z0-9_-]{1,128}$/);
  assert.equal(resolveUserProjectDocId(idUserA, 'userAlpha123456', starterIds), idUserA);
  // Re-scoping a different user's prefix prevents cross-user overwrite
  assert.equal(resolveUserProjectDocId(idUserA, 'userBeta987654', starterIds), idUserB);
});

test('mergeUserProjectsOnAuthChange preserves cloud projects and isolates cross-account data on switch/sign-out', () => {
  const userACloud: EngineeringProjectRecord = {
    id: 'u_userAlpha123_proj-3d-arduino-motor',
    name: 'User A Custom Rig',
    moduleType: 'universe3d',
    description: 'Saved by A',
    version: 3,
    updatedAt: '2026-02-01T00:00:00.000Z',
    storageSource: 'cloud',
    payload: {},
  };

  // User A logs in -> replaces raw starter proj-3d-arduino-motor with scoped cloud project, keeps other starter
  const mergedA = mergeUserProjectsOnAuthChange(
    [userACloud],
    SAMPLE_STARTERS,
    'userAlpha123456',
    null,
    SAMPLE_STARTERS,
  );
  assert.equal(mergedA.length, 2);
  assert.equal(mergedA[0].id, userACloud.id);
  assert.equal(mergedA[1].id, 'proj-pcb-esp32');

  // Switch to User B -> User A cloud project is stripped cleanly!
  const mergedB = mergeUserProjectsOnAuthChange(
    [],
    mergedA,
    'userBeta987654',
    'userAlpha123456',
    SAMPLE_STARTERS,
  );
  assert.equal(mergedB.some((p) => p.id === userACloud.id), false);
  assert.equal(mergedB[0].id, 'proj-pcb-esp32');

  // Sign out -> removes cloud items, falls back safely to local/starter projects
  const afterSignOut = resetPrivateProjectsOnSignOut([userACloud], SAMPLE_STARTERS);
  assert.equal(afterSignOut.length, 2);
  assert.equal(afterSignOut[0].storageSource, 'local');
});

test('extractIsoTimestamp handles Firestore Timestamp objects and mapFirebaseAuthError diagnoses domain issues', () => {
  const iso = extractIsoTimestamp({ toDate: () => new Date('2026-05-01T12:00:00.000Z') });
  assert.equal(iso, '2026-05-01T12:00:00.000Z');

  const diag = mapFirebaseAuthError(
    { code: 'auth/unauthorized-domain', message: 'Firebase: Error (auth/unauthorized-domain).' },
    'thunders-corporation.site.je',
  );
  assert.equal(diag.isDomainIssue, true);
  assert.match(diag.message, /thunders-corporation\.site\.je/);
});
