import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  db,
  doc,
  collection,
  query,
  where,
  limit,
  getDoc,
  getDocs,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  signInWithGoogle,
  signInWithGoogleRedirect,
  consumeGoogleRedirectResult,
  fetchAuthDomainDiagnostic,
  signOutUser,
  testFirestoreConnection,
  handleFirestoreError,
  OperationType,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
} from '../lib/firebase';
import {
  CURATED_COMMUNITY_PROJECTS,
  INITIAL_ERROR_LOGS,
  INITIAL_SIMULATION_HISTORY,
  STARTER_PROJECTS,
  type CommunityCategory,
  type EngineeringProjectRecord,
  type ErrorLogRecord,
  type ModuleType,
  type ProjectCommentRecord,
  type ProjectVersionRecord,
  type PublishedProjectRecord,
  type SimulationHistoryRecord,
  type UserProfileRecord,
} from '../data/catalog';
import { DEFAULT_UNIVERSE_WORKSPACES, type WorkspaceState3D } from '../engines/universeGraph';
import {
  buildSafeUserSyncPatch,
  buildUserProfileDocPayload,
  extractIsoTimestamp,
  mergeUserProjectsOnAuthChange,
  normalizeAndValidateProfileInput,
  resetPrivateProjectsOnSignOut,
  resolveUserProjectDocId,
  sanitizePhotoUrl,
} from '../engines/authSync';

const STARTER_PROJECT_IDS = new Set(STARTER_PROJECTS.map((p) => p.id));

export type NavSection =
  | 'home'
  | 'dashboard'
  | 'universe3d'
  | 'pcb'
  | 'iot'
  | 'arduino'
  | 'plc'
  | 'circuit'
  | 'library'
  | 'projects'
  | 'community'
  | 'profile'
  | 'docs'
  | 'settings'
  | 'account';

export interface NotificationPrefs {
  channel: 'telegram' | 'whatsapp' | 'sms';
  destination: string;
  minSeverity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  enabled: boolean;
}

export interface ServerProviderStatus {
  telegram: boolean;
  whatsapp: boolean;
  sms: boolean;
}

export interface PublishProjectInput {
  sourceProjectId?: string;
  title: string;
  summary: string;
  instructions: string;
  category: CommunityCategory;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  visibility: 'public' | 'unlisted' | 'private';
  tags: string[];
  moduleType: ModuleType;
  payload: Record<string, unknown>;
}

interface WorkspaceContextValue {
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  user: User | null;
  authReady: boolean;
  firestoreConnected: boolean;
  accountSyncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  accountSyncMessage: string | null;
  domainAuthDiagnostic: {
    checked: boolean;
    authorized: boolean;
    authorizedDomains: string[];
  } | null;
  signIn: () => Promise<void>;
  signInWithRedirectFallback: () => Promise<void>;
  refreshAuthSession: () => Promise<void>;
  resyncAccountData: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string, displayName: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  userProfile: UserProfileRecord | null;
  isProfileComplete: boolean;
  saveUserProfile: (input: Omit<UserProfileRecord, 'uid' | 'joinedAt' | 'updatedAt' | 'profileCompleted'>) => Promise<UserProfileRecord>;
  fetchPublicProfile: (uid: string) => Promise<UserProfileRecord | null>;
  projects: EngineeringProjectRecord[];
  activeProjectId: string | null;
  setActiveProjectId: (id: string | null) => void;
  activeUniverseWorkspace: WorkspaceState3D;
  setActiveUniverseWorkspace: (ws: WorkspaceState3D) => void;
  saveStatus: 'saved' | 'saving' | 'error';
  saveError: string | null;
  saveProject: (proj: Omit<EngineeringProjectRecord, 'updatedAt' | 'storageSource'>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  projectVersions: Record<string, ProjectVersionRecord[]>;
  saveProjectVersion: (projectId: string, note: string, payload: Record<string, unknown>) => Promise<ProjectVersionRecord>;
  listProjectVersions: (projectId: string) => Promise<ProjectVersionRecord[]>;
  restoreProjectVersion: (projectId: string, version: ProjectVersionRecord) => Promise<void>;
  publishedProjects: PublishedProjectRecord[];
  selectedCommunityProjectId: string | null;
  setSelectedCommunityProjectId: (id: string | null) => void;
  publishProject: (input: PublishProjectInput) => Promise<PublishedProjectRecord>;
  likedProjectIds: string[];
  savedProjectIds: string[];
  followingUids: string[];
  followerUids: string[];
  toggleLikeProject: (projectId: string) => Promise<void>;
  toggleBookmarkProject: (projectId: string) => Promise<void>;
  toggleFollowCreator: (targetUid: string) => Promise<void>;
  listComments: (projectId: string) => Promise<ProjectCommentRecord[]>;
  addComment: (projectId: string, body: string) => Promise<ProjectCommentRecord>;
  submitReport: (projectId: string, reason: 'unsafe_wiring' | 'spam' | 'misleading' | 'harassment' | 'copyright', details: string) => Promise<void>;
  simulations: SimulationHistoryRecord[];
  recordSimulation: (run: Omit<SimulationHistoryRecord, 'id' | 'createdAt'>) => Promise<void>;
  errorLogs: ErrorLogRecord[];
  reportError: (entry: {
    category: ErrorLogRecord['category'];
    severity: ErrorLogRecord['severity'];
    module: string;
    affectedFile: string;
    message: string;
  }) => Promise<{ notified: boolean; detail: string }>;
  resolveError: (id: string) => Promise<void>;
  notificationPrefs: NotificationPrefs;
  saveNotificationPrefs: (prefs: NotificationPrefs) => Promise<void>;
  serverProviders: ServerProviderStatus;
  refreshServerHealth: () => Promise<void>;
  exportBackupJson: () => string;
  restoreBackupJson: (jsonText: string) => { ok: boolean; message: string };
}

const LOCAL_PROJECTS_KEY = 'windscircuit_projects_v1';
const LOCAL_VERSIONS_KEY = 'windscircuit_versions_v1';
const LOCAL_PROFILE_KEY = 'windscircuit_profile_v1';
const LOCAL_PUBLISHED_KEY = 'windscircuit_published_v1';
const LOCAL_LIKED_KEY = 'windscircuit_liked_v1';
const LOCAL_SAVED_KEY = 'windscircuit_saved_v1';
const LOCAL_FOLLOWING_KEY = 'windscircuit_following_v1';
const LOCAL_COMMENTS_KEY = 'windscircuit_comments_v1';
const LOCAL_SIMS_KEY = 'windscircuit_sims_v1';
const LOCAL_ERRORS_KEY = 'windscircuit_errors_v1';
const LOCAL_PREFS_KEY = 'windscircuit_notif_prefs_v1';
const LOCAL_THEME_KEY = 'windscircuit_theme_v1';

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function evaluateProfileCompletion(profile: Partial<UserProfileRecord> | null): boolean {
  if (!profile) return false;
  const usernameOk = typeof profile.username === 'string' && /^[a-z0-9_]{3,32}$/.test(profile.username);
  const nameOk = typeof profile.displayName === 'string' && profile.displayName.trim().length >= 2;
  const skillsOk = Array.isArray(profile.skills) && profile.skills.length >= 1;
  return usernameOk && nameOk && skillsOk;
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [activeNav, setActiveNav] = useState<NavSection>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('project')) return 'community';
    if (params.get('autostart') === '1') return 'circuit';
    return 'home';
  });
  const [selectedCommunityProjectId, setSelectedCommunityProjectId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('project');
  });
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    loadLocal<'dark' | 'light'>(LOCAL_THEME_KEY, 'dark'),
  );
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [firestoreConnected, setFirestoreConnected] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfileRecord | null>(() =>
    loadLocal<UserProfileRecord | null>(LOCAL_PROFILE_KEY, null),
  );
  const [projects, setProjects] = useState<EngineeringProjectRecord[]>(() =>
    loadLocal(LOCAL_PROJECTS_KEY, STARTER_PROJECTS),
  );
  const [activeProjectId, setActiveProjectId] = useState<string | null>(
    STARTER_PROJECTS[0]?.id ?? null,
  );
  const [activeUniverseWorkspace, setActiveUniverseWorkspace] = useState<WorkspaceState3D>(
    DEFAULT_UNIVERSE_WORKSPACES.arduino_led_motor,
  );
  const [projectVersions, setProjectVersions] = useState<Record<string, ProjectVersionRecord[]>>(() =>
    loadLocal(LOCAL_VERSIONS_KEY, {}),
  );
  const [publishedProjects, setPublishedProjects] = useState<PublishedProjectRecord[]>(() => {
    const stored = loadLocal<PublishedProjectRecord[]>(LOCAL_PUBLISHED_KEY, []);
    const storedIds = new Set(stored.map((p) => p.id));
    return [...stored, ...CURATED_COMMUNITY_PROJECTS.filter((c) => !storedIds.has(c.id))];
  });
  const [likedProjectIds, setLikedProjectIds] = useState<string[]>(() =>
    loadLocal(LOCAL_LIKED_KEY, []),
  );
  const [savedProjectIds, setSavedProjectIds] = useState<string[]>(() =>
    loadLocal(LOCAL_SAVED_KEY, []),
  );
  const [followingUids, setFollowingUids] = useState<string[]>(() =>
    loadLocal(LOCAL_FOLLOWING_KEY, []),
  );
  const [followerUids, setFollowerUids] = useState<string[]>([]);
  const [simulations, setSimulations] = useState<SimulationHistoryRecord[]>(() =>
    loadLocal(LOCAL_SIMS_KEY, INITIAL_SIMULATION_HISTORY),
  );
  const [errorLogs, setErrorLogs] = useState<ErrorLogRecord[]>(() =>
    loadLocal(LOCAL_ERRORS_KEY, INITIAL_ERROR_LOGS),
  );
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPrefs>(() =>
    loadLocal<NotificationPrefs>(LOCAL_PREFS_KEY, {
      channel: 'telegram',
      destination: '',
      minSeverity: 'HIGH',
      enabled: false,
    }),
  );
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [accountSyncStatus, setAccountSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [accountSyncMessage, setAccountSyncMessage] = useState<string | null>(null);
  const [domainAuthDiagnostic, setDomainAuthDiagnostic] = useState<{
    checked: boolean;
    authorized: boolean;
    authorizedDomains: string[];
  } | null>(null);
  const [serverProviders, setServerProviders] = useState<ServerProviderStatus>({
    telegram: false,
    whatsapp: false,
    sms: false,
  });

  const previousUidRef = useRef<string | null>(null);
  const themeRef = useRef(theme);

  useEffect(() => {
    themeRef.current = theme;
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(LOCAL_THEME_KEY, JSON.stringify(theme));
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const refreshServerHealth = useCallback(async () => {
    try {
      const resp = await fetch('/api/health');
      if (resp.ok) {
        const data = await resp.json();
        if (data.notificationProviders) {
          setServerProviders(data.notificationProviders);
        }
      }
    } catch {
      // Offline / dev restart tolerant
    }
  }, []);

  const fetchCommunityFeed = useCallback(async () => {
    try {
      const pubQ = query(
        collection(db, 'publishedProjects'),
        where('visibility', '==', 'public'),
        limit(40),
      );
      const snap = await getDocs(pubQ);
      if (!snap.empty) {
        const cloudPubs: PublishedProjectRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id),
            sourceProjectId: data.sourceProjectId ? String(data.sourceProjectId) : undefined,
            ownerId: String(data.ownerId),
            authorUsername: String(data.authorUsername),
            authorDisplayName: String(data.authorDisplayName),
            authorPhotoUrl: data.authorPhotoUrl ? String(data.authorPhotoUrl) : undefined,
            title: String(data.title),
            summary: String(data.summary),
            instructions: String(data.instructions || ''),
            category: data.category as CommunityCategory,
            difficulty: (data.difficulty as PublishedProjectRecord['difficulty']) || 'Intermediate',
            visibility: (data.visibility as PublishedProjectRecord['visibility']) || 'public',
            tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
            moduleType: data.moduleType as ModuleType,
            payload: (data.payload as Record<string, unknown>) || {},
            likesCount: Number(data.likesCount || 0),
            bookmarksCount: Number(data.bookmarksCount || 0),
            commentsCount: Number(data.commentsCount || 0),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        });
        setPublishedProjects((prev) => {
          const cloudIds = new Set(cloudPubs.map((p) => p.id));
          const merged = [...cloudPubs, ...prev.filter((p) => !cloudIds.has(p.id))];
          localStorage.setItem(LOCAL_PUBLISHED_KEY, JSON.stringify(merged.filter((m) => !m.isCuratedTemplate)));
          return merged;
        });
      }
    } catch {
      // Fall back to curated + local cached published list if unconfigured/offline
    }
  }, []);

  useEffect(() => {
    void testFirestoreConnection().then(setFirestoreConnected);
    void refreshServerHealth();
    void fetchCommunityFeed();
    void fetchAuthDomainDiagnostic(window.location.hostname).then(setDomainAuthDiagnostic);
  }, [refreshServerHealth, fetchCommunityFeed]);

  const clearPrivateSessionState = useCallback(() => {
    setUserProfile(null);
    setSavedProjectIds([]);
    setLikedProjectIds([]);
    setFollowingUids([]);
    setFollowerUids([]);
    localStorage.removeItem(LOCAL_PROFILE_KEY);
    localStorage.removeItem(LOCAL_SAVED_KEY);
    localStorage.removeItem(LOCAL_LIKED_KEY);
    localStorage.removeItem(LOCAL_FOLLOWING_KEY);
    setProjects((prev) => {
      const next = resetPrivateProjectsOnSignOut(prev, STARTER_PROJECTS);
      localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const syncUserAndCloudData = useCallback(
    async (firebaseUser: User, prevUid: string | null) => {
      setAccountSyncStatus('syncing');
      setAccountSyncMessage(null);
      let hadSyncWarning = false;

      // 1. Ensure private /users/{uid} record exists cleanly without ever overwriting role/createdAt
      const userRef = doc(db, 'users', firebaseUser.uid);
      let userPrivateData: Record<string, unknown> | null = null;
      try {
        const existingSnap = await getDoc(userRef);
        if (!existingSnap.exists() && firebaseUser.emailVerified) {
          const initialPayload = buildUserProfileDocPayload(
            {
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              displayName: firebaseUser.displayName,
              photoURL: firebaseUser.photoURL,
              emailVerified: firebaseUser.emailVerified,
            },
            themeRef.current,
          );
          await setDoc(userRef, {
            ...initialPayload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          userPrivateData = initialPayload;
        } else if (existingSnap.exists()) {
          userPrivateData = existingSnap.data();
          if (userPrivateData.theme === 'light' || userPrivateData.theme === 'dark') {
            setTheme(userPrivateData.theme);
          }
          const safePatch = buildSafeUserSyncPatch(userPrivateData, {
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            photoURL: firebaseUser.photoURL,
            emailVerified: firebaseUser.emailVerified,
          });
          if (safePatch && firebaseUser.emailVerified) {
            await updateDoc(userRef, {
              ...safePatch,
              updatedAt: serverTimestamp(),
            }).catch(() => undefined);
          }
        }
      } catch (err) {
        hadSyncWarning = true;
        console.warn('Private user doc sync notice (non-fatal):', err);
      }

      // 2. Hydrate public profile (/publicProfiles/{uid}) cleanly preserving existing data
      try {
        const pubRef = doc(db, 'publicProfiles', firebaseUser.uid);
        const pubSnap = await getDoc(pubRef);
        if (pubSnap.exists()) {
          const d = pubSnap.data();
          const hydrated: UserProfileRecord = {
            uid: String(d.uid || firebaseUser.uid),
            username: String(d.username || ''),
            displayName: String(d.displayName || firebaseUser.displayName || 'Engineer'),
            photoURL: String(d.photoURL || sanitizePhotoUrl(firebaseUser.photoURL, 512)),
            bio: String(d.bio || ''),
            location: String(d.location || ''),
            skills: Array.isArray(d.skills) ? d.skills.map(String) : [],
            engineeringInterests: Array.isArray(d.engineeringInterests)
              ? d.engineeringInterests.map(String)
              : [],
            website: String(d.website || ''),
            githubUrl: String(d.githubUrl || ''),
            linkedinUrl: String(d.linkedinUrl || ''),
            isPublic: Boolean(d.isPublic ?? true),
            showSavedProjects: Boolean(userPrivateData?.showSavedProjects ?? false),
            profileCompleted: Boolean(d.profileCompleted),
            joinedAt: extractIsoTimestamp(d.joinedAt),
            updatedAt: extractIsoTimestamp(d.updatedAt),
          };
          setUserProfile(hydrated);
          localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(hydrated));
        } else {
          const draftProfile: UserProfileRecord = {
            uid: firebaseUser.uid,
            username: typeof userPrivateData?.username === 'string' ? userPrivateData.username : '',
            displayName:
              (typeof userPrivateData?.displayName === 'string' && userPrivateData.displayName) ||
              firebaseUser.displayName ||
              '',
            photoURL: sanitizePhotoUrl(firebaseUser.photoURL, 512),
            bio: '',
            location: '',
            skills: [],
            engineeringInterests: [],
            website: '',
            githubUrl: '',
            linkedinUrl: '',
            isPublic: Boolean(userPrivateData?.isProfilePublic ?? true),
            showSavedProjects: Boolean(userPrivateData?.showSavedProjects ?? false),
            profileCompleted: false,
            joinedAt: extractIsoTimestamp(userPrivateData?.createdAt),
            updatedAt: new Date().toISOString(),
          };
          setUserProfile((prev) => (prev?.uid === firebaseUser.uid ? prev : draftProfile));
        }
      } catch (err) {
        hadSyncWarning = true;
        console.warn('Public profile sync notice:', err);
      }

      // 3. Load user-owned cloud projects and safely merge without leaking previous accounts
      try {
        const projQ = query(
          collection(db, 'projects'),
          where('ownerId', '==', firebaseUser.uid),
          limit(50),
        );
        const projSnap = await getDocs(projQ);
        const cloudProjects: EngineeringProjectRecord[] = projSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id),
            name: String(data.name),
            moduleType: data.moduleType as ModuleType,
            description: String(data.description || ''),
            version: Number(data.version || 1),
            updatedAt: extractIsoTimestamp(data.updatedAt),
            storageSource: 'cloud',
            payload: (data.payload as Record<string, unknown>) || {},
          };
        });
        setProjects((prev) => {
          const merged = mergeUserProjectsOnAuthChange(
            cloudProjects,
            prev,
            firebaseUser.uid,
            prevUid,
            STARTER_PROJECTS,
          );
          localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(merged));
          return merged;
        });
      } catch (err) {
        hadSyncWarning = true;
        console.warn('Projects sync notice:', err);
      }

      // 4. Load user own published projects (including unlisted & private)
      try {
        const myPubQ = query(
          collection(db, 'publishedProjects'),
          where('ownerId', '==', firebaseUser.uid),
          limit(40),
        );
        const myPubSnap = await getDocs(myPubQ);
        if (!myPubSnap.empty) {
          const myPubs: PublishedProjectRecord[] = myPubSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: String(data.id),
              sourceProjectId: data.sourceProjectId ? String(data.sourceProjectId) : undefined,
              ownerId: String(data.ownerId),
              authorUsername: String(data.authorUsername),
              authorDisplayName: String(data.authorDisplayName),
              authorPhotoUrl: data.authorPhotoUrl ? String(data.authorPhotoUrl) : undefined,
              title: String(data.title),
              summary: String(data.summary),
              instructions: String(data.instructions || ''),
              category: data.category as CommunityCategory,
              difficulty: (data.difficulty as PublishedProjectRecord['difficulty']) || 'Intermediate',
              visibility: (data.visibility as PublishedProjectRecord['visibility']) || 'public',
              tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
              moduleType: data.moduleType as ModuleType,
              payload: (data.payload as Record<string, unknown>) || {},
              likesCount: Number(data.likesCount || 0),
              bookmarksCount: Number(data.bookmarksCount || 0),
              commentsCount: Number(data.commentsCount || 0),
              createdAt: extractIsoTimestamp(data.createdAt),
              updatedAt: extractIsoTimestamp(data.updatedAt),
            };
          });
          setPublishedProjects((prev) => {
            const ids = new Set(myPubs.map((p) => p.id));
            return [...myPubs, ...prev.filter((p) => !ids.has(p.id))];
          });
        }
      } catch {
        // Non-fatal
      }

      // 5. Load user bookmarks
      try {
        const bmQ = query(
          collection(db, 'users', firebaseUser.uid, 'bookmarks'),
          where('uid', '==', firebaseUser.uid),
          limit(100),
        );
        const bmSnap = await getDocs(bmQ);
        const ids = bmSnap.docs.map((d) => String(d.data().projectId));
        setSavedProjectIds(ids);
        localStorage.setItem(LOCAL_SAVED_KEY, JSON.stringify(ids));
      } catch {
        // Non-fatal
      }

      // 6. Load following & followers
      try {
        const flwQ = query(
          collection(db, 'follows'),
          where('followerUid', '==', firebaseUser.uid),
          limit(100),
        );
        const flwSnap = await getDocs(flwQ);
        const followingIds = flwSnap.docs.map((d) => String(d.data().targetUid));
        setFollowingUids(followingIds);
        localStorage.setItem(LOCAL_FOLLOWING_KEY, JSON.stringify(followingIds));

        const flwrQ = query(
          collection(db, 'follows'),
          where('targetUid', '==', firebaseUser.uid),
          limit(100),
        );
        const flwrSnap = await getDocs(flwrQ);
        setFollowerUids(flwrSnap.docs.map((d) => String(d.data().followerUid)));
      } catch {
        // Non-fatal
      }

      // 7. Load error logs
      try {
        const errQ = query(
          collection(db, 'errorLogs'),
          where('ownerId', '==', firebaseUser.uid),
          limit(40),
        );
        const errSnap = await getDocs(errQ);
        if (!errSnap.empty) {
          const cloudErrors: ErrorLogRecord[] = errSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: String(data.id),
              category: data.category as ErrorLogRecord['category'],
              severity: data.severity as ErrorLogRecord['severity'],
              module: String(data.module),
              affectedFile: String(data.affectedFile || ''),
              message: String(data.message),
              status: (data.status as ErrorLogRecord['status']) || 'open',
              notified: Boolean(data.notified),
              createdAt: extractIsoTimestamp(data.createdAt),
            };
          });
          setErrorLogs((prev) => {
            const cloudIds = new Set(cloudErrors.map((e) => e.id));
            const merged = [...cloudErrors, ...prev.filter((e) => !cloudIds.has(e.id))];
            localStorage.setItem(LOCAL_ERRORS_KEY, JSON.stringify(merged));
            return merged;
          });
        }
      } catch {
        // Non-fatal
      }

      if (hadSyncWarning) {
        setAccountSyncStatus('error');
        setAccountSyncMessage(
          'Sebagian data cloud gagal disinkronkan sementara. Data lokal Anda tetap aman dan bisa disinkronkan ulang.',
        );
      } else {
        setAccountSyncStatus('synced');
        setAccountSyncMessage(null);
      }
    },
    [],
  );

  useEffect(() => {
    void consumeGoogleRedirectResult();
    const unsub = onAuthStateChanged(auth, (u) => {
      const prevUid = previousUidRef.current;
      setUser(u);
      setAuthReady(true);

      if (!u) {
        previousUidRef.current = null;
        setAccountSyncStatus('idle');
        setAccountSyncMessage(null);
        // Ensure signed-out visitors never retain private profile state from a prior account
        clearPrivateSessionState();
        return;
      }

      if (prevUid && prevUid !== u.uid) {
        // Switching accounts: clear prior account's private React/local state before hydrating new user
        clearPrivateSessionState();
      }
      previousUidRef.current = u.uid;
      void syncUserAndCloudData(u, prevUid);
    });
    return unsub;
  }, [clearPrivateSessionState, syncUserAndCloudData]);

  const signIn = useCallback(async () => {
    await signInWithGoogle();
  }, []);

  const signInWithRedirectFallback = useCallback(async () => {
    await signInWithGoogleRedirect();
  }, []);

  const refreshAuthSession = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    const refreshed = auth.currentUser;
    setUser(refreshed ? ({ ...refreshed } as User) : null);
    if (refreshed) {
      await syncUserAndCloudData(refreshed, previousUidRef.current);
    }
  }, [syncUserAndCloudData]);

  const resyncAccountData = useCallback(async () => {
    if (!auth.currentUser) return;
    await syncUserAndCloudData(auth.currentUser, previousUidRef.current);
  }, [syncUserAndCloudData]);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const registerWithEmail = useCallback(
    async (email: string, password: string, displayName: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (displayName.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim() });
      }
      await sendEmailVerification(cred.user);
    },
    [],
  );

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Sign in required.');
    await sendEmailVerification(auth.currentUser);
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
    previousUidRef.current = null;
    clearPrivateSessionState();
  }, [clearPrivateSessionState]);

  const isProfileComplete = evaluateProfileCompletion(userProfile);

  const saveUserProfile = useCallback(
    async (input: Omit<UserProfileRecord, 'uid' | 'joinedAt' | 'updatedAt' | 'profileCompleted'>) => {
      if (!user) {
        throw new Error('Authentication required before saving an engineer profile.');
      }

      const { record, publicDocFields } = normalizeAndValidateProfileInput(
        user.uid,
        input,
        user.photoURL,
        userProfile?.joinedAt,
      );

      if (user.emailVerified) {
        const pubRef = doc(db, 'publicProfiles', user.uid);
        const existingPub = await getDoc(pubRef);
        if (existingPub.exists()) {
          await updateDoc(pubRef, {
            ...publicDocFields,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(pubRef, {
            ...publicDocFields,
            joinedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        // Ensure /users/{uid} exists or is updated safely without overwriting immutable role/createdAt
        const privRef = doc(db, 'users', user.uid);
        const existingPriv = await getDoc(privRef);
        if (existingPriv.exists()) {
          await updateDoc(privRef, {
            displayName: record.displayName,
            username: record.username,
            photoURL: record.photoURL,
            profileCompleted: true,
            isProfilePublic: record.isPublic,
            showSavedProjects: record.showSavedProjects,
            updatedAt: serverTimestamp(),
          });
        } else {
          const initialPriv = buildUserProfileDocPayload(
            {
              uid: user.uid,
              email: user.email,
              displayName: record.displayName,
              photoURL: record.photoURL,
              emailVerified: user.emailVerified,
            },
            themeRef.current,
          );
          await setDoc(privRef, {
            ...initialPriv,
            username: record.username,
            profileCompleted: true,
            isProfilePublic: record.isPublic,
            showSavedProjects: record.showSavedProjects,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      // Only commit React state & local cache after Firestore succeeds (or in local draft mode)
      setUserProfile(record);
      localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(record));

      return record;
    },
    [user, userProfile?.joinedAt],
  );

  const fetchPublicProfile = useCallback(async (uid: string): Promise<UserProfileRecord | null> => {
    try {
      const snap = await getDoc(doc(db, 'publicProfiles', uid));
      if (!snap.exists()) return null;
      const d = snap.data();
      return {
        uid: String(d.uid),
        username: String(d.username),
        displayName: String(d.displayName),
        photoURL: String(d.photoURL || ''),
        bio: String(d.bio || ''),
        location: String(d.location || ''),
        skills: Array.isArray(d.skills) ? d.skills.map(String) : [],
        engineeringInterests: Array.isArray(d.engineeringInterests) ? d.engineeringInterests.map(String) : [],
        website: String(d.website || ''),
        githubUrl: String(d.githubUrl || ''),
        linkedinUrl: String(d.linkedinUrl || ''),
        isPublic: Boolean(d.isPublic),
        showSavedProjects: false,
        profileCompleted: Boolean(d.profileCompleted),
        joinedAt: extractIsoTimestamp(d.joinedAt),
        updatedAt: extractIsoTimestamp(d.updatedAt),
      };
    } catch {
      return null;
    }
  }, []);

  const saveProject = useCallback(
    async (proj: Omit<EngineeringProjectRecord, 'updatedAt' | 'storageSource'>) => {
      setSaveStatus('saving');
      setSaveError(null);
      const nowIso = new Date().toISOString();
      const targetId = user
        ? resolveUserProjectDocId(proj.id, user.uid, STARTER_PROJECT_IDS)
        : proj.id;

      const record: EngineeringProjectRecord = {
        ...proj,
        id: targetId,
        updatedAt: nowIso,
        storageSource: user ? 'cloud' : 'local',
      };

      setProjects((prev) => {
        const next = [record, ...prev.filter((p) => p.id !== targetId && p.id !== proj.id)];
        localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(next));
        return next;
      });
      if (targetId !== proj.id) {
        setActiveProjectId((curr) => (curr === proj.id ? targetId : curr));
      }

      if (user && user.emailVerified) {
        try {
          const docRef = doc(db, 'projects', targetId);
          const existingSnap = await getDoc(docRef);
          if (existingSnap.exists()) {
            await updateDoc(docRef, {
              name: proj.name.slice(0, 120),
              description: proj.description.slice(0, 1000),
              isPublic: false,
              payload: proj.payload,
              version: proj.version,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(docRef, {
              id: targetId,
              ownerId: user.uid,
              name: proj.name.slice(0, 120),
              moduleType: proj.moduleType,
              description: proj.description.slice(0, 1000),
              isPublic: false,
              payload: proj.payload,
              version: proj.version,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          setSaveStatus('saved');
        } catch (err) {
          setSaveStatus('error');
          setSaveError(err instanceof Error ? err.message : 'Cloud save failed; local cache preserved.');
        }
      } else {
        setSaveStatus('saved');
      }
    },
    [user],
  );

  const deleteProject = useCallback(
    async (id: string) => {
      const targetId = user
        ? resolveUserProjectDocId(id, user.uid, STARTER_PROJECT_IDS)
        : id;
      setProjects((prev) => {
        const next = prev.filter((p) => p.id !== id && p.id !== targetId);
        localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(next));
        return next;
      });
      if (user && user.emailVerified) {
        try {
          await deleteDoc(doc(db, 'projects', targetId));
        } catch {
          // Local deletion already applied
        }
      }
    },
    [user],
  );

  const saveProjectVersion = useCallback(
    async (projectId: string, note: string, payload: Record<string, unknown>) => {
      const targetProjectId = user
        ? resolveUserProjectDocId(projectId, user.uid, STARTER_PROJECT_IDS)
        : projectId;
      const existingList = projectVersions[targetProjectId] ?? projectVersions[projectId] ?? [];
      const nextVersionNum = (existingList[0]?.version ?? 0) + 1;
      const versionId = `ver-${nextVersionNum}-${Date.now()}`;
      const record: ProjectVersionRecord = {
        id: versionId,
        projectId: targetProjectId,
        version: nextVersionNum,
        note: note.trim().slice(0, 240) || `Snapshot v${nextVersionNum}`,
        payload,
        createdAt: new Date().toISOString(),
      };

      setProjectVersions((prev) => {
        const nextMap = {
          ...prev,
          [targetProjectId]: [record, ...(prev[targetProjectId] ?? [])].slice(0, 25),
        };
        localStorage.setItem(LOCAL_VERSIONS_KEY, JSON.stringify(nextMap));
        return nextMap;
      });

      if (user && user.emailVerified) {
        try {
          const projRef = doc(db, 'projects', targetProjectId);
          const projSnap = await getDoc(projRef);
          if (projSnap.exists()) {
            await setDoc(doc(db, 'projects', targetProjectId, 'versions', versionId), {
              id: versionId,
              projectId: targetProjectId,
              ownerId: user.uid,
              version: nextVersionNum,
              note: record.note,
              payload,
              createdAt: serverTimestamp(),
            });
          }
        } catch {
          // Local version snapshot preserved
        }
      }

      return record;
    },
    [projectVersions, user],
  );

  const listProjectVersions = useCallback(
    async (projectId: string): Promise<ProjectVersionRecord[]> => {
      const targetProjectId = user
        ? resolveUserProjectDocId(projectId, user.uid, STARTER_PROJECT_IDS)
        : projectId;
      if (user && user.emailVerified) {
        try {
          const q = query(
            collection(db, 'projects', targetProjectId, 'versions'),
            where('ownerId', '==', user.uid),
            limit(25),
          );
          const snap = await getDocs(q);
          if (!snap.empty) {
            const list: ProjectVersionRecord[] = snap.docs
              .map((d) => {
                const data = d.data();
                return {
                  id: String(data.id),
                  projectId: String(data.projectId),
                  version: Number(data.version || 1),
                  note: String(data.note || ''),
                  payload: (data.payload as Record<string, unknown>) || {},
                  createdAt: extractIsoTimestamp(data.createdAt),
                };
              })
              .sort((a, b) => b.version - a.version);
            setProjectVersions((prev) => {
              const nextMap = { ...prev, [targetProjectId]: list };
              localStorage.setItem(LOCAL_VERSIONS_KEY, JSON.stringify(nextMap));
              return nextMap;
            });
            return list;
          }
        } catch {
          // Fallback to local versions
        }
      }
      return projectVersions[targetProjectId] ?? projectVersions[projectId] ?? [];
    },
    [projectVersions, user],
  );

  const restoreProjectVersion = useCallback(
    async (projectId: string, version: ProjectVersionRecord) => {
      const target = projects.find((p) => p.id === projectId);
      if (!target) return;
      await saveProject({
        id: target.id,
        name: target.name,
        moduleType: target.moduleType,
        description: target.description,
        version: target.version + 1,
        payload: version.payload,
      });
      if (target.moduleType === 'universe3d' && Array.isArray(version.payload.components)) {
        setActiveUniverseWorkspace(version.payload as unknown as WorkspaceState3D);
      }
    },
    [projects, saveProject],
  );

  const publishProject = useCallback(
    async (input: PublishProjectInput): Promise<PublishedProjectRecord> => {
      if (!user) {
        throw new Error('Sign in with Google or email before publishing a project.');
      }
      if (!user.emailVerified) {
        throw new Error('Verify your email address before publishing projects.');
      }
      if (!userProfile || !evaluateProfileCompletion(userProfile)) {
        throw new Error('Complete your Engineer Profile (username, display name, and skills) before publishing.');
      }
      if (input.title.trim().length < 3) {
        throw new Error('Project title must be at least 3 characters.');
      }
      if (input.summary.trim().length < 10) {
        throw new Error('Project summary must be at least 10 characters.');
      }

      const id = `pub-${Date.now()}`;
      const nowIso = new Date().toISOString();
      const tags = input.tags
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 10);

      const record: PublishedProjectRecord = {
        id,
        sourceProjectId: input.sourceProjectId,
        ownerId: user.uid,
        authorUsername: userProfile.username,
        authorDisplayName: userProfile.displayName,
        authorPhotoUrl: userProfile.photoURL,
        title: input.title.trim().slice(0, 120),
        summary: input.summary.trim().slice(0, 600),
        instructions: input.instructions.trim().slice(0, 8000),
        category: input.category,
        difficulty: input.difficulty,
        visibility: input.visibility,
        tags,
        moduleType: input.moduleType,
        payload: input.payload,
        likesCount: 0,
        bookmarksCount: 0,
        commentsCount: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      await setDoc(doc(db, 'publishedProjects', id), {
        id: record.id,
        ...(record.sourceProjectId ? { sourceProjectId: record.sourceProjectId } : {}),
        ownerId: user.uid,
        authorUsername: record.authorUsername,
        authorDisplayName: record.authorDisplayName,
        authorPhotoUrl: record.authorPhotoUrl || '',
        title: record.title,
        summary: record.summary,
        instructions: record.instructions,
        category: record.category,
        difficulty: record.difficulty,
        visibility: record.visibility,
        tags: record.tags,
        moduleType: record.moduleType,
        payload: record.payload,
        likesCount: 0,
        bookmarksCount: 0,
        commentsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setPublishedProjects((prev) => {
        const next = [record, ...prev];
        localStorage.setItem(LOCAL_PUBLISHED_KEY, JSON.stringify(next.filter((m) => !m.isCuratedTemplate)));
        return next;
      });

      return record;
    },
    [user, userProfile],
  );

  const toggleLikeProject = useCallback(
    async (projectId: string) => {
      const alreadyLiked = likedProjectIds.includes(projectId);
      const nextLiked = alreadyLiked
        ? likedProjectIds.filter((id) => id !== projectId)
        : [projectId, ...likedProjectIds];
      setLikedProjectIds(nextLiked);
      localStorage.setItem(LOCAL_LIKED_KEY, JSON.stringify(nextLiked));

      const delta = alreadyLiked ? -1 : 1;
      setPublishedProjects((prev) =>
        prev.map((p) =>
          p.id === projectId ? { ...p, likesCount: Math.max(0, p.likesCount + delta) } : p,
        ),
      );

      if (user && user.emailVerified && !projectId.startsWith('comm-')) {
        try {
          const likeRef = doc(db, 'publishedProjects', projectId, 'likes', user.uid);
          if (alreadyLiked) {
            await deleteDoc(likeRef);
          } else {
            await setDoc(likeRef, {
              uid: user.uid,
              projectId,
              createdAt: serverTimestamp(),
            });
          }
          const projRef = doc(db, 'publishedProjects', projectId);
          const projSnap = await getDocFromServer(projRef);
          if (projSnap.exists()) {
            const cur = Number(projSnap.data().likesCount || 0);
            await updateDoc(projRef, {
              likesCount: Math.max(0, cur + delta),
              updatedAt: serverTimestamp(),
            });
          }
        } catch {
          // Graceful local fallback if curated or offline
        }
      }
    },
    [likedProjectIds, user],
  );

  const toggleBookmarkProject = useCallback(
    async (projectId: string) => {
      const alreadySaved = savedProjectIds.includes(projectId);
      const nextSaved = alreadySaved
        ? savedProjectIds.filter((id) => id !== projectId)
        : [projectId, ...savedProjectIds];
      setSavedProjectIds(nextSaved);
      localStorage.setItem(LOCAL_SAVED_KEY, JSON.stringify(nextSaved));

      const delta = alreadySaved ? -1 : 1;
      setPublishedProjects((prev) =>
        prev.map((p) =>
          p.id === projectId ? { ...p, bookmarksCount: Math.max(0, p.bookmarksCount + delta) } : p,
        ),
      );

      if (user && user.emailVerified && !projectId.startsWith('comm-')) {
        try {
          const bmRef = doc(db, 'users', user.uid, 'bookmarks', projectId);
          if (alreadySaved) {
            await deleteDoc(bmRef);
          } else {
            await setDoc(bmRef, {
              uid: user.uid,
              projectId,
              createdAt: serverTimestamp(),
            });
          }
        } catch {
          // Local bookmark preserved
        }
      }
    },
    [savedProjectIds, user],
  );

  const toggleFollowCreator = useCallback(
    async (targetUid: string) => {
      if (!user) throw new Error('Sign in required to follow creators.');
      if (targetUid === user.uid) return;
      const alreadyFollowing = followingUids.includes(targetUid);
      const next = alreadyFollowing
        ? followingUids.filter((id) => id !== targetUid)
        : [targetUid, ...followingUids];
      setFollowingUids(next);
      localStorage.setItem(LOCAL_FOLLOWING_KEY, JSON.stringify(next));

      if (user.emailVerified && !targetUid.startsWith('windscircuit') && !targetUid.startsWith('thunders')) {
        const followId = `${user.uid}_${targetUid}`;
        try {
          if (alreadyFollowing) {
            await deleteDoc(doc(db, 'follows', followId));
          } else {
            await setDoc(doc(db, 'follows', followId), {
              id: followId,
              followerUid: user.uid,
              targetUid,
              createdAt: serverTimestamp(),
            });
          }
        } catch {
          // Keep local cache updated
        }
      }
    },
    [followingUids, user],
  );

  const listComments = useCallback(async (projectId: string): Promise<ProjectCommentRecord[]> => {
    const localMap = loadLocal<Record<string, ProjectCommentRecord[]>>(LOCAL_COMMENTS_KEY, {});
    if (!projectId.startsWith('comm-')) {
      try {
        const q = query(
          collection(db, 'publishedProjects', projectId, 'comments'),
          where('projectId', '==', projectId),
          limit(50),
        );
        const snap = await getDocs(q);
        if (!snap.empty) {
          return snap.docs.map((d) => {
            const data = d.data();
            return {
              id: String(data.id),
              projectId: String(data.projectId),
              authorUid: String(data.authorUid),
              authorUsername: String(data.authorUsername),
              authorDisplayName: String(data.authorDisplayName),
              body: String(data.body),
              createdAt: new Date().toISOString(),
            };
          });
        }
      } catch {
        // Fallback to local
      }
    }
    return localMap[projectId] ?? [];
  }, []);

  const addComment = useCallback(
    async (projectId: string, body: string): Promise<ProjectCommentRecord> => {
      if (!user) throw new Error('Sign in required to post comments.');
      if (!userProfile || !evaluateProfileCompletion(userProfile)) {
        throw new Error('Complete your Engineer Profile before commenting.');
      }
      const trimmed = body.trim().slice(0, 1000);
      if (!trimmed) throw new Error('Comment cannot be empty.');
      const id = `cmt-${Date.now()}`;
      const comment: ProjectCommentRecord = {
        id,
        projectId,
        authorUid: user.uid,
        authorUsername: userProfile.username,
        authorDisplayName: userProfile.displayName,
        body: trimmed,
        createdAt: new Date().toISOString(),
      };

      const localMap = loadLocal<Record<string, ProjectCommentRecord[]>>(LOCAL_COMMENTS_KEY, {});
      localMap[projectId] = [comment, ...(localMap[projectId] ?? [])];
      localStorage.setItem(LOCAL_COMMENTS_KEY, JSON.stringify(localMap));

      setPublishedProjects((prev) =>
        prev.map((p) => (p.id === projectId ? { ...p, commentsCount: p.commentsCount + 1 } : p)),
      );

      if (user.emailVerified && !projectId.startsWith('comm-')) {
        try {
          await setDoc(doc(db, 'publishedProjects', projectId, 'comments', id), {
            id,
            projectId,
            authorUid: user.uid,
            authorUsername: userProfile.username,
            authorDisplayName: userProfile.displayName,
            body: trimmed,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Local comment preserved
        }
      }
      return comment;
    },
    [user, userProfile],
  );

  const submitReport = useCallback(
    async (
      projectId: string,
      reason: 'unsafe_wiring' | 'spam' | 'misleading' | 'harassment' | 'copyright',
      details: string,
    ) => {
      if (!user) throw new Error('Sign in required to report content.');
      const id = `rep-${Date.now()}`;
      if (user.emailVerified && !projectId.startsWith('comm-')) {
        await setDoc(doc(db, 'reports', id), {
          id,
          reporterUid: user.uid,
          projectId,
          reason,
          details: details.trim().slice(0, 600),
          status: 'open',
          createdAt: serverTimestamp(),
        });
      }
    },
    [user],
  );

  const recordSimulation = useCallback(
    async (run: Omit<SimulationHistoryRecord, 'id' | 'createdAt'>) => {
      const id = `sim-${Date.now()}`;
      const record: SimulationHistoryRecord = {
        ...run,
        id,
        createdAt: new Date().toISOString(),
      };
      setSimulations((prev) => {
        const next = [record, ...prev].slice(0, 40);
        localStorage.setItem(LOCAL_SIMS_KEY, JSON.stringify(next));
        return next;
      });

      if (user && user.emailVerified) {
        try {
          await setDoc(doc(db, 'simulations', id), {
            id,
            ownerId: user.uid,
            projectId: run.projectId.replace(/[^a-zA-Z0-9_-]/g, '_'),
            projectName: run.projectName.slice(0, 120),
            moduleType: run.moduleType,
            status: run.status,
            summary: run.summary.slice(0, 500),
            durationMs: run.durationMs,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Local log preserved
        }
      }
    },
    [user],
  );

  const reportError = useCallback(
    async (entry: {
      category: ErrorLogRecord['category'];
      severity: ErrorLogRecord['severity'];
      module: string;
      affectedFile: string;
      message: string;
    }) => {
      const id = `err-${Date.now()}`;
      let notified = false;
      let detail = 'Logged locally.';

      try {
        const resp = await fetch('/api/errors/report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...entry,
            channel: notificationPrefs.channel,
          }),
        });
        if (resp.ok) {
          const data = await resp.json();
          notified = Boolean(data.notified);
          detail = String(data.notificationDetail || detail);
        }
      } catch {
        detail = 'Server error API unreachable; recorded locally.';
      }

      const record: ErrorLogRecord = {
        id,
        ...entry,
        status: 'open',
        notified,
        createdAt: new Date().toISOString(),
      };
      setErrorLogs((prev) => {
        const next = [record, ...prev].slice(0, 50);
        localStorage.setItem(LOCAL_ERRORS_KEY, JSON.stringify(next));
        return next;
      });

      if (user && user.emailVerified) {
        try {
          await setDoc(doc(db, 'errorLogs', id), {
            id,
            ownerId: user.uid,
            category: entry.category,
            severity: entry.severity,
            module: entry.module.slice(0, 80),
            affectedFile: entry.affectedFile.slice(0, 160),
            message: entry.message.slice(0, 500),
            status: 'open',
            notified,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Fail gracefully
        }
      }

      return { notified, detail };
    },
    [notificationPrefs.channel, user],
  );

  const resolveError = useCallback(
    async (id: string) => {
      setErrorLogs((prev) => {
        const next = prev.map((e) => (e.id === id ? { ...e, status: 'resolved' as const } : e));
        localStorage.setItem(LOCAL_ERRORS_KEY, JSON.stringify(next));
        return next;
      });
      if (user && user.emailVerified) {
        try {
          const docRef = doc(db, 'errorLogs', id);
          const snap = await getDocFromServer(docRef);
          if (snap.exists()) {
            const d = snap.data();
            await setDoc(docRef, {
              ...d,
              status: 'resolved',
              updatedAt: serverTimestamp(),
            });
          }
        } catch {
          // Local resolved state preserved
        }
      }
    },
    [user],
  );

  const saveNotificationPrefs = useCallback(
    async (prefs: NotificationPrefs) => {
      setNotificationPrefs(prefs);
      localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(prefs));
      if (user && user.emailVerified) {
        try {
          await setDoc(doc(db, 'notificationSettings', user.uid), {
            ownerId: user.uid,
            channel: prefs.channel,
            destination: prefs.destination.slice(0, 120),
            minSeverity: prefs.minSeverity,
            enabled: prefs.enabled,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `notificationSettings/${user.uid}`);
        }
      }
    },
    [user],
  );

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(
      {
        platform: 'WindsCircuit',
        exportedAt: new Date().toISOString(),
        projects,
        projectVersions,
        simulations,
      },
      null,
      2,
    );
  }, [projects, projectVersions, simulations]);

  const restoreBackupJson = useCallback((jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText) as {
        projects?: EngineeringProjectRecord[];
        simulations?: SimulationHistoryRecord[];
      };
      if (!Array.isArray(parsed.projects)) {
        return { ok: false, message: 'Backup JSON must include a projects array.' };
      }
      setProjects(parsed.projects);
      localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(parsed.projects));
      if (Array.isArray(parsed.simulations)) {
        setSimulations(parsed.simulations);
        localStorage.setItem(LOCAL_SIMS_KEY, JSON.stringify(parsed.simulations));
      }
      return {
        ok: true,
        message: `Restored ${parsed.projects.length} project(s) into workspace.`,
      };
    } catch {
      return { ok: false, message: 'Invalid JSON backup file.' };
    }
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        activeNav,
        setActiveNav,
        theme,
        toggleTheme,
        user,
        authReady,
        firestoreConnected,
        accountSyncStatus,
        accountSyncMessage,
        domainAuthDiagnostic,
        signIn,
        signInWithRedirectFallback,
        refreshAuthSession,
        resyncAccountData,
        signInWithEmail,
        registerWithEmail,
        resendVerificationEmail,
        sendPasswordReset,
        signOut,
        userProfile,
        isProfileComplete,
        saveUserProfile,
        fetchPublicProfile,
        projects,
        activeProjectId,
        setActiveProjectId,
        activeUniverseWorkspace,
        setActiveUniverseWorkspace,
        saveStatus,
        saveError,
        saveProject,
        deleteProject,
        projectVersions,
        saveProjectVersion,
        listProjectVersions,
        restoreProjectVersion,
        publishedProjects,
        selectedCommunityProjectId,
        setSelectedCommunityProjectId,
        publishProject,
        likedProjectIds,
        savedProjectIds,
        followingUids,
        followerUids,
        toggleLikeProject,
        toggleBookmarkProject,
        toggleFollowCreator,
        listComments,
        addComment,
        submitReport,
        simulations,
        recordSimulation,
        errorLogs,
        reportError,
        resolveError,
        notificationPrefs,
        saveNotificationPrefs,
        serverProviders,
        refreshServerHealth,
        exportBackupJson,
        restoreBackupJson,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider');
  return ctx;
}
