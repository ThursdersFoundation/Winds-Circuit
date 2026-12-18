import type { EngineeringProjectRecord, UserProfileRecord } from '../data/catalog';

export interface MinimalFirebaseUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
}

export interface AuthErrorDiagnosis {
  code: string;
  title: string;
  message: string;
  isDomainIssue: boolean;
  isPopupBlocked: boolean;
  canRetryWithRedirect: boolean;
}

const VALID_MODULES = new Set([
  'dashboard',
  'universe3d',
  'pcb',
  'iot',
  'arduino',
  'plc',
  'circuit',
]);

export function sanitizeIdSegment(raw: string, maxLen = 128): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, maxLen);
  return cleaned || 'item';
}

export function sanitizeHttpUrl(raw: string, maxLen = 240): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    const serialized = parsed.toString();
    return serialized.length <= maxLen ? serialized : '';
  } catch {
    return '';
  }
}

export function sanitizePhotoUrl(raw: string | null | undefined, maxLen = 512): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    return trimmed.length <= maxLen ? trimmed : '';
  } catch {
    return '';
  }
}

export function sanitizeEmail(raw: string | null | undefined): string {
  const trimmed = (raw ?? '').trim().slice(0, 254);
  if (trimmed.length >= 3 && trimmed.includes('@')) {
    return trimmed;
  }
  return 'engineer@windscircuit.app';
}

export function sanitizeDisplayName(raw: string | null | undefined): string {
  const trimmed = (raw ?? '').trim().slice(0, 120);
  return trimmed.length >= 1 ? trimmed : 'WindsCircuit Engineer';
}

export function extractIsoTimestamp(value: unknown, fallbackIso?: string): string {
  const fallback = fallbackIso ?? new Date().toISOString();
  if (!value) return fallback;
  if (typeof value === 'string') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? fallback : d.toISOString();
  }
  if (typeof value === 'object') {
    const maybe = value as { toDate?: () => Date; seconds?: number };
    if (typeof maybe.toDate === 'function') {
      const d = maybe.toDate();
      return Number.isNaN(d.getTime()) ? fallback : d.toISOString();
    }
    if (typeof maybe.seconds === 'number') {
      return new Date(maybe.seconds * 1000).toISOString();
    }
  }
  return fallback;
}

/**
 * Builds the initial private /users/{uid} Firestore payload adhering strictly
 * to firestore.rules and firebase-blueprint.json invariants.
 */
export function buildUserProfileDocPayload(
  firebaseUser: MinimalFirebaseUser,
  theme: 'dark' | 'light',
) {
  return {
    uid: sanitizeIdSegment(firebaseUser.uid, 128),
    email: sanitizeEmail(firebaseUser.email),
    displayName: sanitizeDisplayName(firebaseUser.displayName),
    photoURL: sanitizePhotoUrl(firebaseUser.photoURL, 512),
    role: 'engineer' as const,
    theme: theme === 'light' ? ('light' as const) : ('dark' as const),
    defaultModule: 'dashboard' as const,
    autoSaveIntervalSec: 30,
    profileCompleted: false,
    isProfilePublic: true,
    showSavedProjects: false,
  };
}

/**
 * Builds safe profile fields to backfill or sync when an existing /users/{uid} doc
 * is read on subsequent logins without touching immutable fields (uid, email, role, createdAt).
 */
export function buildSafeUserSyncPatch(
  existingData: Record<string, unknown>,
  firebaseUser: MinimalFirebaseUser,
): Record<string, unknown> | null {
  const patch: Record<string, unknown> = {};
  const existingName = typeof existingData.displayName === 'string' ? existingData.displayName.trim() : '';
  const googleName = (firebaseUser.displayName ?? '').trim().slice(0, 120);
  if (!existingName && googleName) {
    patch.displayName = googleName;
  }

  const existingPhoto = typeof existingData.photoURL === 'string' ? existingData.photoURL : '';
  const googlePhoto = sanitizePhotoUrl(firebaseUser.photoURL, 512);
  if (!existingPhoto && googlePhoto) {
    patch.photoURL = googlePhoto;
  }

  if (typeof existingData.defaultModule === 'string' && !VALID_MODULES.has(existingData.defaultModule)) {
    patch.defaultModule = 'dashboard';
  }

  return Object.keys(patch).length > 0 ? patch : null;
}

export function normalizeAndValidateProfileInput(
  uid: string,
  input: Omit<UserProfileRecord, 'uid' | 'joinedAt' | 'updatedAt' | 'profileCompleted'>,
  fallbackPhotoUrl: string | null,
  existingJoinedAt?: string,
): {
  record: UserProfileRecord;
  publicDocFields: {
    uid: string;
    username: string;
    displayName: string;
    photoURL: string;
    bio: string;
    location: string;
    skills: string[];
    engineeringInterests: string[];
    website: string;
    githubUrl: string;
    linkedinUrl: string;
    isPublic: boolean;
    profileCompleted: boolean;
  };
} {
  const normalizedUsername = input.username
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_');

  if (!/^[a-z0-9_]{3,32}$/.test(normalizedUsername)) {
    throw new Error(
      'Username must be 3–32 characters using lowercase letters, numbers, or underscores.',
    );
  }
  const cleanDisplayName = input.displayName.trim().slice(0, 120);
  if (cleanDisplayName.length < 2) {
    throw new Error('Display name must be at least 2 characters.');
  }

  const cleanSkills = input.skills
    .map((s) => s.trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, 15);
  if (cleanSkills.length === 0) {
    throw new Error('Add at least one engineering skill to complete your profile.');
  }

  const cleanInterests = input.engineeringInterests
    .map((s) => s.trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, 15);

  const safePhoto = sanitizePhotoUrl(input.photoURL || fallbackPhotoUrl, 512);
  const nowIso = new Date().toISOString();

  const record: UserProfileRecord = {
    uid,
    username: normalizedUsername,
    displayName: cleanDisplayName,
    photoURL: safePhoto,
    bio: input.bio.trim().slice(0, 600),
    location: input.location.trim().slice(0, 120),
    skills: cleanSkills,
    engineeringInterests: cleanInterests,
    website: sanitizeHttpUrl(input.website, 240),
    githubUrl: sanitizeHttpUrl(input.githubUrl, 240),
    linkedinUrl: sanitizeHttpUrl(input.linkedinUrl, 240),
    isPublic: Boolean(input.isPublic),
    showSavedProjects: Boolean(input.showSavedProjects),
    profileCompleted: true,
    joinedAt: existingJoinedAt ?? nowIso,
    updatedAt: nowIso,
  };

  return {
    record,
    publicDocFields: {
      uid: sanitizeIdSegment(uid, 128),
      username: record.username,
      displayName: record.displayName,
      photoURL: record.photoURL,
      bio: record.bio,
      location: record.location,
      skills: record.skills,
      engineeringInterests: record.engineeringInterests,
      website: record.website,
      githubUrl: record.githubUrl,
      linkedinUrl: record.linkedinUrl,
      isPublic: record.isPublic,
      profileCompleted: true,
    },
  };
}

/**
 * Prevents multiple users from colliding on shared starter project IDs (e.g. proj-3d-arduino-motor)
 * in the top-level /projects/{projectId} Firestore collection.
 */
export function resolveUserProjectDocId(
  projectId: string,
  uid: string,
  starterIds: ReadonlySet<string>,
): string {
  const shortUid = sanitizeIdSegment(uid, 20).slice(0, 12);
  const userPrefix = `u_${shortUid}_`;

  if (projectId.startsWith(userPrefix)) {
    return sanitizeIdSegment(projectId, 128);
  }

  // If projectId belongs to a different user prefix (u_<other>_...), strip and re-scope
  const otherScopedMatch = /^u_[a-zA-Z0-9_-]{1,20}_(.+)$/.exec(projectId);
  if (otherScopedMatch) {
    return sanitizeIdSegment(`${userPrefix}${otherScopedMatch[1]}`, 128);
  }

  if (starterIds.has(projectId)) {
    return sanitizeIdSegment(`${userPrefix}${projectId}`, 128);
  }

  return sanitizeIdSegment(projectId, 128);
}

/**
 * Safely merges cloud projects into the active user's workspace without leaking another
 * user's cloud records across sign-out / account switches.
 */
export function mergeUserProjectsOnAuthChange(
  cloudProjects: EngineeringProjectRecord[],
  currentProjects: EngineeringProjectRecord[],
  currentUid: string,
  previousUid: string | null,
  starterProjects: EngineeringProjectRecord[],
): EngineeringProjectRecord[] {
  const shortUid = sanitizeIdSegment(currentUid, 20).slice(0, 12);
  const userPrefix = `u_${shortUid}_`;
  const switchedAccount = Boolean(previousUid && previousUid !== currentUid);

  // Strip cloud projects from previous account if user switched accounts
  const retainedLocal = switchedAccount
    ? currentProjects.filter((p) => p.storageSource === 'local' && !p.id.startsWith('u_'))
    : currentProjects.filter((p) => {
        if (p.storageSource === 'local') return true;
        // Keep only cloud projects owned by current scope or matching newly fetched cloud IDs
        return !p.id.startsWith('u_') || p.id.startsWith(userPrefix);
      });

  const cloudIds = new Set(cloudProjects.map((p) => p.id));
  // If user already saved a scoped copy of a starter project in cloud, avoid showing duplicate un-scoped starter
  const shadowedStarterIds = new Set(
    cloudProjects
      .map((p) => (p.id.startsWith(userPrefix) ? p.id.slice(userPrefix.length) : null))
      .filter((id): id is string => Boolean(id)),
  );

  const merged = [
    ...cloudProjects,
    ...retainedLocal.filter((p) => !cloudIds.has(p.id) && !shadowedStarterIds.has(p.id)),
  ];

  if (merged.length === 0) {
    return [...starterProjects];
  }
  return merged;
}

export function resetPrivateProjectsOnSignOut(
  currentProjects: EngineeringProjectRecord[],
  starterProjects: EngineeringProjectRecord[],
): EngineeringProjectRecord[] {
  const localOnly = currentProjects.filter((p) => p.storageSource === 'local' && !p.id.startsWith('u_'));
  return localOnly.length > 0 ? localOnly : [...starterProjects];
}

export function extractFirebaseErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string') {
    return (err as { code: string }).code;
  }
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const match = /\((auth\/[a-z0-9-]+)\)/i.exec(msg);
  if (match) return match[1];
  const bareMatch = /(auth\/[a-z0-9-]+)/i.exec(msg);
  return bareMatch ? bareMatch[1] : '';
}

export function mapFirebaseAuthError(err: unknown, hostname: string): AuthErrorDiagnosis {
  const code = extractFirebaseErrorCode(err);
  const rawMessage = err instanceof Error ? err.message : String(err ?? 'Authentication error');
  const host = hostname || 'domain ini';

  switch (code) {
    case 'auth/unauthorized-domain':
      return {
        code,
        title: 'Domain belum terdaftar di Firebase Authorized Domains',
        message: `Domain "${host}" belum diizinkan untuk Google Sign-In di Firebase Authentication. Tambahkan "${host}" pada Firebase Console -> Authentication -> Settings -> Authorized domains, atau buka aplikasi menggunakan URL hosting AI Studio yang sudah terdaftar.`,
        isDomainIssue: true,
        isPopupBlocked: false,
        canRetryWithRedirect: false,
      };
    case 'auth/popup-blocked':
      return {
        code,
        title: 'Popup login diblokir oleh browser',
        message:
          'Browser memblokir jendela popup Google Sign-In. Izinkan popup untuk situs ini atau gunakan tombol login mode redirect.',
        isDomainIssue: false,
        isPopupBlocked: true,
        canRetryWithRedirect: true,
      };
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return {
        code,
        title: 'Popup Google Sign-In ditutup sebelum selesai',
        message:
          'Jendela login Google ditutup sebelum proses verifikasi selesai. Silakan klik Continue with Google lagi dan pilih akun Google Anda.',
        isDomainIssue: false,
        isPopupBlocked: false,
        canRetryWithRedirect: false,
      };
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        title: 'Email sudah terdaftar dengan metode login berbeda',
        message:
          'Alamat email ini sudah memiliki akun menggunakan metode login lain (mis. Email/Password). Masuk menggunakan metode sebelumnya terlebih dahulu.',
        isDomainIssue: false,
        isPopupBlocked: false,
        canRetryWithRedirect: false,
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        title: 'Metode login belum diaktifkan di Firebase Console',
        message:
          'Provider login yang dipilih belum diaktifkan di Firebase Console -> Authentication -> Sign-in method.',
        isDomainIssue: false,
        isPopupBlocked: false,
        canRetryWithRedirect: false,
      };
    case 'auth/network-request-failed':
      return {
        code,
        title: 'Koneksi jaringan ke layanan Google/Firebase gagal',
        message:
          'Gagal menghubungi server autentikasi Google/Firebase. Periksa koneksi internet, pemblokir iklan/pelacak, atau coba lagi.',
        isDomainIssue: false,
        isPopupBlocked: false,
        canRetryWithRedirect: false,
      };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        code,
        title: 'Email atau kata sandi tidak valid',
        message: 'Email atau kata sandi tidak cocok, atau akun belum terdaftar.',
        isDomainIssue: false,
        isPopupBlocked: false,
        canRetryWithRedirect: false,
      };
    case 'auth/email-already-in-use':
      return {
        code,
        title: 'Email sudah digunakan',
        message: 'Akun dengan alamat email tersebut sudah terdaftar. Silakan masuk atau gunakan Continue with Google.',
        isDomainIssue: false,
        isPopupBlocked: false,
        canRetryWithRedirect: false,
      };
    case 'auth/too-many-requests':
      return {
        code,
        title: 'Terlalu banyak percobaan login',
        message: 'Permintaan login sementara dibatasi karena terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.',
        isDomainIssue: false,
        isPopupBlocked: false,
        canRetryWithRedirect: false,
      };
    default:
      return {
        code: code || 'auth/unknown',
        title: 'Autentikasi tidak dapat diselesaikan',
        message: rawMessage,
        isDomainIssue: false,
        isPopupBlocked: false,
        canRetryWithRedirect: false,
      };
  }
}
