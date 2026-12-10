import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Network from 'expo-network';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import { emptyGroup } from '@/data/demoData';
import { useStoredState } from '@/hooks/useStoredState';
import {
  authApi,
  dataApi,
  groupsApi,
  loadStoredSession,
  notificationsApi,
  saveStoredSession,
  subscribeApiSession,
  transactionsApi,
  type ApiSession,
} from '@/lib/api';
import {
  registerForPushNotificationsAsync,
  subscribePushNotifications,
} from '@/lib/pushNotifications';
import type {
  DraftTx,
  Group,
  GroupStats,
  InvitationPreview,
  Notice,
  Tx,
  UserProfile,
} from '@/types/finlife';
import {
  dateAt,
  formatDots,
  generateId,
  parseNumber,
  personalBalance,
  totals,
} from '@/utils/format';

type SaveTxResult =
  | { ok: true; item: Tx; destination: 'stored' | 'history' | 'saved' }
  | { ok: false; error: string };

type AuthResult =
  | { ok: true; needsConfirmation?: boolean }
  | { ok: false; error: string };

type SimpleResult = { ok: true } | { ok: false; error: string };

type FinLifeContextValue = {
  hydrated: boolean;
  loadingData: boolean;
  syncError: string;
  session: string;
  userId: string;
  profile: UserProfile;
  groups: Group[];
  group: Group;
  groupId: string;
  setGroupId: (id: string) => void;
  stats: GroupStats;
  myBalance: number;
  allGroupsBalance: number;
  allMyBalance: number;
  tx: Tx[];
  selectedTxId: string;
  setSelectedTxId: (id: string) => void;
  currentTx: Tx | undefined;
  notices: Notice[];
  unreadCount: number;
  pending: Tx[];
  failedCount: number;
  sentCount: number;
  simulate: boolean;
  setSimulate: (next: boolean) => void;
  online: boolean;
  offline: boolean;
  syncing: boolean;
  lastSync: number;
  resetEmail: string;
  resetDone: boolean;
  setResetDone: (done: boolean) => void;
  selectedMember: string;
  setSelectedMember: (name: string) => void;
  recipient: string;
  setRecipient: (name: string) => void;
  invitationPreview: InvitationPreview | null;
  setInvitationPreview: (preview: InvitationPreview | null) => void;
  filter: string;
  setFilter: (filter: string) => void;
  metric: string;
  setMetric: (metric: string) => void;
  sorted: boolean;
  setSorted: (sorted: boolean) => void;
  draft: DraftTx;
  setDraft: React.Dispatch<React.SetStateAction<DraftTx>>;
  startDraft: (kind: 'deposit' | 'expense', item?: Tx) => boolean;
  saveTransaction: (mode: 'deposit' | 'expense' | 'edit') => Promise<SaveTxResult>;
  deleteTransaction: (txId: string) => Promise<boolean>;
  login: (email: string, password: string) => Promise<AuthResult>;
  signup: (params: {
    name: string;
    username: string;
    email: string;
    password: string;
  }) => Promise<AuthResult>;
  requestPasswordReset: (email: string) => Promise<AuthResult>;
  confirmPasswordReset: (params: {
    otp: string;
    password: string;
    confirm: string;
  }) => Promise<AuthResult>;
  logout: () => Promise<void>;
  updateProfile: (params: { name: string; username: string }) => Promise<SimpleResult>;
  changePassword: (params: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => Promise<SimpleResult>;
  createGroup: (
    name: string,
    description: string
  ) => Promise<{ ok: true; group: Group } | { ok: false; error: string }>;
  updateGroup: (
    groupId: string,
    name: string,
    description: string
  ) => Promise<SimpleResult>;
  deleteGroup: (groupId: string) => Promise<SimpleResult>;
  removeGroupMember: (groupId: string, memberId: string) => Promise<SimpleResult>;
  previewInvitation: (params: {
    code?: string;
    groupId?: string;
    noticeId?: string;
  }) => Promise<{ ok: true; preview: InvitationPreview } | { ok: false; error: string }>;
  acceptInvitation: (groupId: string, noticeId?: string) => Promise<SimpleResult>;
  rejectInvitation: (noticeId?: string) => Promise<void>;
  searchInviteUsers: (query: string, groupId: string) => Promise<UserProfile[]>;
  inviteUserToGroup: (groupId: string, target: UserProfile) => Promise<SimpleResult>;
  markNoticeRead: (noticeId: string) => Promise<void>;
  sendReminder: (memberName: string) => Promise<SimpleResult>;
  retrySyncNow: () => Promise<string | null>;
  refreshAll: () => Promise<void>;
  getGroupStats: (g: Group) => GroupStats;
};

const FinLifeContext = createContext<FinLifeContextValue | null>(null);

function isNetworkConnected(state: Network.NetworkState): boolean {
  if (state.isConnected === false) return false;
  if (state.isInternetReachable === false) return false;
  return true;
}

export function FinLifeProvider({ children }: { children: ReactNode }) {
  const [authSession, setAuthSession] = useState<ApiSession | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [syncError, setSyncError] = useState('');

  const [profile, setProfile] = useState<UserProfile>({
    id: '',
    email: '',
    name: '',
    username: '',
  });
  const [serverGroups, setServerGroups] = useState<Group[]>([]);
  const [serverTx, setServerTx] = useState<Tx[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);

  const [pendingQueue, setPendingQueue, queueLoaded] = useStoredState<Tx[]>(
    'sb-pending-queue',
    []
  );
  const [sentCount, setSentCount, sentLoaded] = useStoredState<number>('sb-sent-count', 0);
  const [simulate, setSimulate, simulateLoaded] = useStoredState('simulate', false);
  const [lastSync, setLastSync, syncTimeLoaded] = useStoredState('sync-time', 0);

  const networkState = Network.useNetworkState();
  const online = isNetworkConnected(networkState);
  const offline = simulate || !online;

  const [groupId, setGroupId] = useState('');
  const [selectedTxId, setSelectedTxId] = useState('');
  const [selectedMember, setSelectedMember] = useState('');
  const [recipient, setRecipient] = useState('');
  const [invitationPreview, setInvitationPreview] = useState<InvitationPreview | null>(null);
  const [filter, setFilter] = useState('Semua');
  const [metric, setMetric] = useState('Setoran');
  const [sorted, setSorted] = useState(false);
  const [syncActive, setSyncActive] = useState(false);
  const [syncTick, setSyncTick] = useState(0);
  const [resetEmail, setResetEmail] = useState('');
  const [resetDone, setResetDone] = useState(false);
  const [draft, setDraft] = useState<DraftTx>({
    title: '',
    amount: '',
    date: dateAt(),
    who: '',
    custom: false,
    members: [],
    shares: {},
  });

  const user = authSession?.user ?? null;
  const userId = user?.id ?? '';
  const sessionEmail = user?.email ?? profile.email ?? '';

  const hydrated =
    authReady && queueLoaded && sentLoaded && simulateLoaded && syncTimeLoaded;

  const cacheKey = userId ? `finlife-sb-cache-${userId}` : '';

  const saveCache = useCallback(
    async (payload: {
      profile: UserProfile;
      groups: Group[];
      tx: Tx[];
      notices: Notice[];
    }) => {
      if (!cacheKey) return;
      try {
        await AsyncStorage.setItem(cacheKey, JSON.stringify(payload));
      } catch {
        // Ignore cache write errors
      }
    },
    [cacheKey]
  );

  const loadCache = useCallback(async (uid: string) => {
    try {
      const raw = await AsyncStorage.getItem(`finlife-sb-cache-${uid}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        profile?: UserProfile;
        groups?: Group[];
        tx?: Tx[];
        notices?: Notice[];
      };
      if (parsed.profile) setProfile(parsed.profile);
      if (parsed.groups) setServerGroups(parsed.groups);
      if (parsed.tx) setServerTx(parsed.tx);
      if (parsed.notices) setNotices(parsed.notices);
    } catch {
      // Ignore invalid cache
    }
  }, []);

  const refreshAll = useCallback(async () => {
    if (!authSession?.user?.id) return;

    setLoadingData(true);
    try {
      const res = await dataApi.getBootstrap();
      if (!res.ok) {
        setSyncError(res.error);
        return;
      }

      setSyncError('');
      setProfile(res.profile);
      setServerGroups(res.groups);
      setServerTx(res.tx);
      setNotices(res.notices);

      await saveCache({
        profile: res.profile,
        groups: res.groups,
        tx: res.tx,
        notices: res.notices,
      });
    } catch {
      setSyncError('Gagal menyinkronkan data dari server.');
    } finally {
      setLoadingData(false);
    }
  }, [authSession?.user?.id, saveCache]);

  // Listen to persisted backend API session
  useEffect(() => {
    let mounted = true;
    loadStoredSession()
      .then((session) => {
        if (!mounted) return;
        setAuthSession(session);
        if (session?.user) {
          void loadCache(session.user.id);
        }
      })
      .finally(() => {
        if (mounted) setAuthReady(true);
      });

    const unsubscribe = subscribeApiSession((nextSession) => {
      setAuthSession(nextSession);
      if (nextSession?.user) {
        void loadCache(nextSession.user.id);
      } else {
        setProfile({ id: '', email: '', name: '', username: '' });
        setServerGroups([]);
        setServerTx([]);
        setNotices([]);
        setGroupId('');
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [loadCache]);

  // Refresh data on login, foreground resume, and periodic background poll
  const refreshRef = useRef(refreshAll);
  useEffect(() => {
    refreshRef.current = refreshAll;
  }, [refreshAll]);

  useEffect(() => {
    if (!userId) return;
    void refreshRef.current();

    const intervalId = setInterval(() => {
      if (!offline) {
        void refreshRef.current();
      }
    }, 15000);

    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && !offline) {
        void refreshRef.current();
      }
    });

    return () => {
      clearInterval(intervalId);
      appStateSub.remove();
    };
  }, [userId, offline]);

  // Register Expo Push Token & refresh on incoming push notifications
  useEffect(() => {
    if (!userId || offline) return;

    let active = true;
    void registerForPushNotificationsAsync().then((token) => {
      if (active && token) {
        void notificationsApi.registerPushToken(token);
      }
    });

    const unsubPush = subscribePushNotifications(() => {
      void refreshRef.current();
    });

    return () => {
      active = false;
      unsubPush();
    };
  }, [userId, offline]);

  const groups = serverGroups;

  const tx = useMemo(() => {
    const queueMap = new Map(pendingQueue.map((item) => [item.id, item]));
    const merged = serverTx.map((item) => queueMap.get(item.id) ?? item);
    for (const qItem of pendingQueue) {
      if (!merged.some((m) => m.id === qItem.id)) {
        merged.unshift(qItem);
      }
    }
    return merged.sort((a, b) => b.date.localeCompare(a.date));
  }, [serverTx, pendingQueue]);

  const group = useMemo(
    () => groups.find((g) => g.id === groupId) ?? groups[0] ?? emptyGroup,
    [groups, groupId]
  );

  const stats = useMemo(() => totals(group, tx), [group, tx]);
  const myBalance = useMemo(
    () => personalBalance(group, tx, profile.name),
    [group, tx, profile.name]
  );
  const allGroupsBalance = useMemo(
    () => groups.reduce((sum, item) => sum + totals(item, tx).balance, 0),
    [groups, tx]
  );
  const allMyBalance = useMemo(
    () =>
      groups.reduce((sum, item) => sum + personalBalance(item, tx, profile.name), 0),
    [groups, tx, profile.name]
  );
  const currentTx = useMemo(() => tx.find((t) => t.id === selectedTxId), [tx, selectedTxId]);
  const pending = useMemo(
    () => pendingQueue.filter((t) => t.sync === 'pending' || t.sync === 'failed'),
    [pendingQueue]
  );
  const failedCount = useMemo(
    () => pending.filter((t) => t.sync === 'failed').length,
    [pending]
  );
  const unreadCount = useMemo(
    () => notices.filter((n) => !n.read).length,
    [notices]
  );

  const pushTxToServer = useCallback(
    async (item: Tx): Promise<boolean> => {
      if (!userId) return false;
      const targetGroup = groups.find((g) => g.id === item.group);
      const memberList = targetGroup?.memberList ?? [];
      const findMemberId = (name: string) =>
        memberList.find((m) => m.name === name)?.id ?? userId;

      if (item.op === 'delete') {
        const res = await transactionsApi.remove(item.id, item.kind);
        return res.ok;
      }

      const isDeposit = item.kind === 'Setoran';
      let splitById: Record<string, number> | undefined;
      if (!isDeposit) {
        splitById = {};
        for (const [memberName, shareAmt] of Object.entries(item.split ?? {})) {
          const uid = findMemberId(memberName);
          splitById[uid] = (splitById[uid] ?? 0) + shareAmt;
        }
      }

      const whoId = item.whoId ?? findMemberId(item.who);
      const payload = { ...item, whoId, splitById };

      if (item.op === 'edit') {
        const res = await transactionsApi.update(item.id, payload);
        return res.ok;
      }

      const res = await transactionsApi.create(payload);
      return res.ok;
    },
    [userId, groups]
  );

  // Sync queued offline transactions when online
  const shouldSync = Boolean(userId && !offline && pending.length);
  const syncing = shouldSync && syncActive;

  useEffect(() => {
    if (!shouldSync) return;
    const startTimer = setTimeout(() => setSyncActive(true), 0);
    const timer = setTimeout(async () => {
      let connected: boolean = online;
      try {
        const latestState = await Network.getNetworkStateAsync();
        connected = isNetworkConnected(latestState);
      } catch {
        // Fallback to current hook state
      }

      if (!connected) {
        setPendingQueue((prev) =>
          prev.map((t) => ({ ...t, sync: 'failed' }))
        );
        setSyncActive(false);
        return;
      }

      const remaining: Tx[] = [];
      let succeeded = 0;
      for (const item of pending) {
        const ok = await pushTxToServer(item);
        if (ok) {
          succeeded += 1;
        } else {
          remaining.push({ ...item, sync: 'failed' });
        }
      }

      setPendingQueue(remaining);
      if (succeeded > 0) {
        setSentCount((c) => c + succeeded);
        setLastSync(Date.now());
        await refreshRef.current();
      }
      setSyncActive(false);
    }, 650);

    return () => {
      clearTimeout(startTimer);
      clearTimeout(timer);
    };
  }, [
    shouldSync,
    syncTick,
    online,
    pending,
    pushTxToServer,
    setPendingQueue,
    setSentCount,
    setLastSync,
  ]);

  const startDraft = useCallback(
    (kind: 'deposit' | 'expense', item?: Tx): boolean => {
      if (!group.id && !item) {
        return false;
      }
      const targetGroup = item
        ? groups.find((g) => g.id === item.group) ?? group
        : group;
      if (item) {
        setGroupId(item.group);
        setSelectedTxId(item.id);
      }
      setDraft({
        title: item?.title ?? '',
        amount: item ? formatDots(item.amount) : kind === 'deposit' ? '500.000' : '68.000',
        date: item?.date ?? dateAt(),
        who: item?.who ?? profile.name,
        custom: item?.custom ?? false,
        members: item?.split ? Object.keys(item.split) : targetGroup.members,
        shares: item?.split ?? {},
      });
      return true;
    },
    [group, groups, profile.name]
  );

  const saveTransaction = useCallback(
    async (mode: 'deposit' | 'expense' | 'edit'): Promise<SaveTxResult> => {
      const amount = parseNumber(draft.amount);
      const isExpense =
        mode === 'expense' || (mode === 'edit' && currentTx?.kind === 'Pengeluaran');
      if (!amount || !Number.isSafeInteger(amount)) {
        return {
          ok: false,
          error: `Nominal ${isExpense ? 'pengeluaran' : 'setoran'} harus lebih dari Rp 0`,
        };
      }
      if (!draft.date || !/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) {
        return { ok: false, error: 'Pilih tanggal transaksi (YYYY-MM-DD).' };
      }
      if (isExpense && !draft.members.length) {
        return { ok: false, error: 'Pilih minimal 1 anggota.' };
      }

      const split = isExpense
        ? Object.fromEntries(
            draft.members.map((name, i) => [
              name,
              draft.custom
                ? draft.shares[name] ?? 0
                : Math.floor(amount / draft.members.length) +
                  (i < amount % draft.members.length ? 1 : 0),
            ])
          )
        : undefined;

      if (
        draft.custom &&
        split &&
        Object.values(split).reduce((s, n) => s + n, 0) !== amount
      ) {
        return {
          ok: false,
          error: 'Jumlah pembagian harus sama dengan total nominal.',
        };
      }

      const trimmedTitle = draft.title.trim();
      if (isExpense && !trimmedTitle) {
        return { ok: false, error: 'Isi nama pengeluaran.' };
      }

      const isEdit = mode === 'edit' && Boolean(currentTx);
      const whoName = draft.who || profile.name;
      const whoMember = group.memberList?.find((m) => m.name === whoName);

      const item: Tx = {
        id: isEdit && currentTx ? currentTx.id : generateId(),
        group: group.id,
        kind: isExpense ? 'Pengeluaran' : 'Setoran',
        title: isExpense ? trimmedTitle : trimmedTitle || `Setoran ${profile.name}`,
        amount,
        who: whoName,
        whoId: whoMember?.id ?? userId,
        createdById: userId,
        date: draft.date,
        split,
        custom: draft.custom,
        edited: isEdit,
        op: isEdit ? 'edit' : 'create',
        sync: offline ? 'pending' : undefined,
      };

      setSelectedTxId(item.id);

      if (offline) {
        setPendingQueue((prev) => [item, ...prev.filter((t) => t.id !== item.id)]);
        return { ok: true, item, destination: 'stored' };
      }

      const ok = await pushTxToServer(item);
      if (!ok) {
        const queuedItem: Tx = { ...item, sync: 'pending' };
        setPendingQueue((prev) => [
          queuedItem,
          ...prev.filter((t) => t.id !== queuedItem.id),
        ]);
        return { ok: true, item: queuedItem, destination: 'stored' };
      }

      setLastSync(Date.now());
      await refreshAll();
      return {
        ok: true,
        item,
        destination: item.edited ? 'history' : 'saved',
      };
    },
    [
      draft,
      currentTx,
      group.id,
      group.memberList,
      profile.name,
      userId,
      offline,
      setPendingQueue,
      pushTxToServer,
      setLastSync,
      refreshAll,
    ]
  );

  const deleteTransaction = useCallback(
    async (txId: string): Promise<boolean> => {
      const target = tx.find((t) => t.id === txId);
      const isOwner =
        target &&
        (target.createdById
          ? target.createdById === userId
          : target.who === profile.name);
      if (!target || !isOwner || target.deleted) return false;

      const updated: Tx = {
        ...target,
        deleted: true,
        op: 'delete',
        sync: offline ? 'pending' : undefined,
      };

      setFilter('Semua');

      if (offline) {
        setPendingQueue((prev) => [updated, ...prev.filter((t) => t.id !== updated.id)]);
        return true;
      }

      const ok = await pushTxToServer(updated);
      if (!ok) {
        setPendingQueue((prev) => [
          { ...updated, sync: 'pending' },
          ...prev.filter((t) => t.id !== updated.id),
        ]);
        return true;
      }

      await refreshAll();
      return true;
    },
    [tx, userId, profile.name, offline, setPendingQueue, pushTxToServer, refreshAll]
  );

  const login = useCallback(
    async (rawEmail: string, password: string): Promise<AuthResult> => {
      const email = rawEmail.trim().toLowerCase();
      if (!email || !password) {
        return { ok: false, error: 'Masukkan email dan kata sandi.' };
      }

      const res = await authApi.login(email, password);
      if (!res.ok) {
        return { ok: false, error: res.error };
      }

      setProfile(res.profile);
      await saveStoredSession({
        accessToken: res.session.accessToken,
        refreshToken: res.session.refreshToken,
        expiresAt: res.session.expiresAt,
        user: res.user,
      });
      setResetDone(false);
      return { ok: true };
    },
    []
  );

  const signup = useCallback(
    async ({
      name,
      username,
      email,
      password,
    }: {
      name: string;
      username: string;
      email: string;
      password: string;
    }): Promise<AuthResult> => {
      const cleanName = name.trim();
      const cleanUser = username.trim().toLowerCase();
      const cleanEmail = email.trim().toLowerCase();
      const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail);

      if (!cleanName) return { ok: false, error: 'Masukkan nama lengkap.' };
      if (!/^[a-z0-9_.]{3,24}$/.test(cleanUser)) {
        return {
          ok: false,
          error: 'Gunakan 3–24 huruf, angka, titik, atau garis bawah untuk username.',
        };
      }

      const problems = [
        !validEmail && 'Format email tidak valid',
        password.length < 8 && 'Kata sandi minimal 8 karakter',
      ].filter(Boolean);
      if (problems.length) {
        return { ok: false, error: problems.join(' · ') };
      }

      const res = await authApi.signup({
        name: cleanName,
        username: cleanUser,
        email: cleanEmail,
        password,
      });

      if (!res.ok) {
        return { ok: false, error: res.error };
      }

      if (res.needsConfirmation || !res.session || !res.user) {
        return { ok: true, needsConfirmation: true };
      }

      if (res.profile) {
        setProfile(res.profile);
      }
      await saveStoredSession({
        accessToken: res.session.accessToken,
        refreshToken: res.session.refreshToken,
        expiresAt: res.session.expiresAt,
        user: res.user,
      });

      return { ok: true };
    },
    []
  );

  const requestPasswordReset = useCallback(
    async (rawEmail: string): Promise<AuthResult> => {
      const cleanEmail = rawEmail.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return { ok: false, error: 'Format email tidak valid' };
      }
      const res = await authApi.forgotPassword(cleanEmail);
      if (!res.ok) {
        return { ok: false, error: res.error };
      }
      setResetEmail(cleanEmail);
      return { ok: true };
    },
    []
  );

  const confirmPasswordReset = useCallback(
    async ({
      otp,
      password,
      confirm,
    }: {
      otp: string;
      password: string;
      confirm: string;
    }): Promise<AuthResult> => {
      const cleanOtp = otp.replace(/[^\d]/g, '').trim();
      if (cleanOtp.length !== 6) {
        return { ok: false, error: 'Masukkan 6 digit kode OTP dari email.' };
      }
      if (password.length < 8) {
        return { ok: false, error: 'Kata sandi minimal 8 karakter' };
      }
      if (password !== confirm) {
        return { ok: false, error: 'Kata sandi tidak sama.' };
      }
      if (!resetEmail) {
        return {
          ok: false,
          error: 'Email reset tidak ditemukan. Ulangi dari layar Lupa Kata Sandi.',
        };
      }

      const res = await authApi.resetPassword({
        email: resetEmail,
        otp: cleanOtp,
        password,
        confirm,
      });

      if (!res.ok) {
        return { ok: false, error: res.error };
      }

      await saveStoredSession(null);
      setResetDone(true);
      return { ok: true };
    },
    [resetEmail]
  );

  const logout = useCallback(async () => {
    await notificationsApi.unregisterPushToken().catch(() => {});
    await authApi.logout();
    await saveStoredSession(null);
  }, []);

  const updateProfile = useCallback(
    async ({ name, username }: { name: string; username: string }): Promise<SimpleResult> => {
      const cleanName = name.trim();
      const cleanUser = username.trim().toLowerCase();
      if (!cleanName) {
        return { ok: false, error: 'Nama lengkap wajib diisi.' };
      }
      if (!/^[a-z0-9_.]{3,24}$/.test(cleanUser)) {
        return {
          ok: false,
          error: 'Gunakan 3–24 huruf, angka, titik, atau garis bawah untuk username.',
        };
      }

      const res = await authApi.updateProfile({ name: cleanName, username: cleanUser });
      if (!res.ok) {
        return { ok: false, error: res.error };
      }

      setProfile(res.profile);
      await refreshAll();
      return { ok: true };
    },
    [refreshAll]
  );

  const changePassword = useCallback(
    async ({
      currentPassword,
      newPassword,
      confirmPassword,
    }: {
      currentPassword: string;
      newPassword: string;
      confirmPassword: string;
    }): Promise<SimpleResult> => {
      if (!currentPassword) {
        return { ok: false, error: 'Masukkan kata sandi saat ini.' };
      }
      if (newPassword.length < 8) {
        return { ok: false, error: 'Kata sandi baru minimal 8 karakter.' };
      }
      if (newPassword !== confirmPassword) {
        return { ok: false, error: 'Konfirmasi kata sandi tidak sama.' };
      }

      const res = await authApi.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      if (!res.ok) {
        return { ok: false, error: res.error };
      }
      return { ok: true };
    },
    []
  );

  const createGroup = useCallback(
    async (rawName: string, rawDescription: string) => {
      const cleanName = rawName.trim();
      if (!cleanName) {
        return { ok: false as const, error: 'Nama grup wajib diisi.' };
      }
      if (!userId) {
        return { ok: false as const, error: 'Sesi belum aktif. Silakan masuk ulang.' };
      }

      const res = await groupsApi.create(cleanName, rawDescription.trim());
      if (!res.ok) {
        return { ok: false as const, error: res.error };
      }

      setGroupId(res.group.id);
      await refreshAll();
      return { ok: true as const, group: res.group };
    },
    [userId, refreshAll]
  );

  const updateGroup = useCallback(
    async (
      targetGroupId: string,
      rawName: string,
      rawDescription: string
    ): Promise<SimpleResult> => {
      const cleanName = rawName.trim();
      if (!cleanName) {
        return { ok: false, error: 'Nama grup wajib diisi.' };
      }
      const res = await groupsApi.update(targetGroupId, cleanName, rawDescription.trim());
      if (!res.ok) {
        return { ok: false, error: res.error };
      }
      await refreshAll();
      return { ok: true };
    },
    [refreshAll]
  );

  const deleteGroup = useCallback(
    async (targetGroupId: string): Promise<SimpleResult> => {
      const res = await groupsApi.remove(targetGroupId);
      if (!res.ok) {
        return { ok: false, error: res.error };
      }
      if (groupId === targetGroupId) {
        setGroupId('');
      }
      await refreshAll();
      return { ok: true };
    },
    [groupId, refreshAll]
  );

  const removeGroupMember = useCallback(
    async (targetGroupId: string, memberId: string): Promise<SimpleResult> => {
      const res = await groupsApi.removeMember(targetGroupId, memberId);
      if (!res.ok) {
        return { ok: false, error: res.error };
      }
      await refreshAll();
      return { ok: true };
    },
    [refreshAll]
  );

  const previewInvitation = useCallback(
    async ({
      code,
      groupId: targetGroupId,
      noticeId,
    }: {
      code?: string;
      groupId?: string;
      noticeId?: string;
    }) => {
      const res = await groupsApi.previewInvitation({
        code: code ? code.trim().toUpperCase() : undefined,
        groupId: targetGroupId,
      });

      if (!res.ok) {
        return { ok: false as const, error: res.error };
      }

      const preview: InvitationPreview = {
        ...res.preview,
        notice_id: noticeId,
      };
      setInvitationPreview(preview);
      return { ok: true as const, preview };
    },
    []
  );

  const acceptInvitation = useCallback(
    async (targetGroupId: string, noticeId?: string): Promise<SimpleResult> => {
      const res = await groupsApi.acceptInvitation(targetGroupId, noticeId);
      if (!res.ok) {
        return { ok: false, error: res.error };
      }
      setGroupId(targetGroupId);
      await refreshAll();
      return { ok: true };
    },
    [refreshAll]
  );

  const rejectInvitation = useCallback(async (noticeId?: string) => {
    if (!noticeId) return;
    setNotices((prev) =>
      prev.map((n) => (n.id === noticeId ? { ...n, read: true } : n))
    );
    await notificationsApi.markRead(noticeId);
  }, []);

  const searchInviteUsers = useCallback(
    async (query: string, targetGroupId: string): Promise<UserProfile[]> => {
      const clean = query.replace(/^@/, '').trim();
      if (!clean) return [];

      const res = await groupsApi.searchInviteUsers(targetGroupId, clean);
      return res.ok ? res.users : [];
    },
    []
  );

  const inviteUserToGroup = useCallback(
    async (targetGroupId: string, target: UserProfile): Promise<SimpleResult> => {
      const res = await groupsApi.inviteUser(targetGroupId, target.id);
      if (!res.ok) {
        return { ok: false, error: res.error };
      }
      setRecipient(target.name);
      return { ok: true };
    },
    []
  );

  const markNoticeRead = useCallback(async (noticeId: string) => {
    setNotices((prev) =>
      prev.map((n) => (n.id === noticeId ? { ...n, read: true } : n))
    );
    await notificationsApi.markRead(noticeId);
  }, []);

  const sendReminder = useCallback(
    async (memberName: string): Promise<SimpleResult> => {
      if (!userId || !group.id) {
        return { ok: false, error: 'Sesi atau grup tidak aktif.' };
      }
      const m = stats.members.find((item) => item.name === memberName);
      const dueAmount = m && m.balance < 0 ? -m.balance : 0;
      const targetUser = group.memberList?.find((item) => item.name === memberName);
      if (!targetUser) {
        return { ok: false, error: 'Anggota tidak ditemukan.' };
      }

      const res = await notificationsApi.sendReminder({
        groupId: group.id,
        groupName: group.name,
        targetUserId: targetUser.id,
        memberName,
        dueAmount,
      });

      if (!res.ok) {
        return { ok: false, error: res.error };
      }

      await refreshAll();
      return { ok: true };
    },
    [userId, group.id, group.name, group.memberList, stats.members, refreshAll]
  );

  const retrySyncNow = useCallback(async (): Promise<string | null> => {
    if (simulate) {
      setSimulate(false);
    }
    let connected: boolean = online;
    try {
      const state = await Network.getNetworkStateAsync();
      connected = isNetworkConnected(state);
    } catch {
      // Fallback to hook state
    }
    if (!connected) {
      setPendingQueue((prev) => prev.map((t) => ({ ...t, sync: 'failed' })));
      return 'Belum ada koneksi internet. Data tetap tersedia di perangkat.';
    }
    setSyncTick((k) => k + 1);
    return null;
  }, [simulate, setSimulate, online, setPendingQueue]);

  const getGroupStats = useCallback((g: Group) => totals(g, tx), [tx]);

  const value: FinLifeContextValue = {
    hydrated,
    loadingData,
    syncError,
    session: sessionEmail,
    userId,
    profile,
    groups,
    group,
    groupId: group.id,
    setGroupId,
    stats,
    myBalance,
    allGroupsBalance,
    allMyBalance,
    tx,
    selectedTxId,
    setSelectedTxId,
    currentTx,
    notices,
    unreadCount,
    pending,
    failedCount,
    sentCount,
    simulate,
    setSimulate,
    online,
    offline,
    syncing,
    lastSync,
    resetEmail,
    resetDone,
    setResetDone,
    selectedMember,
    setSelectedMember,
    recipient,
    setRecipient,
    invitationPreview,
    setInvitationPreview,
    filter,
    setFilter,
    metric,
    setMetric,
    sorted,
    setSorted,
    draft,
    setDraft,
    startDraft,
    saveTransaction,
    deleteTransaction,
    login,
    signup,
    requestPasswordReset,
    confirmPasswordReset,
    logout,
    updateProfile,
    changePassword,
    createGroup,
    updateGroup,
    deleteGroup,
    removeGroupMember,
    previewInvitation,
    acceptInvitation,
    rejectInvitation,
    searchInviteUsers,
    inviteUserToGroup,
    markNoticeRead,
    sendReminder,
    retrySyncNow,
    refreshAll,
    getGroupStats,
  };

  return <FinLifeContext.Provider value={value}>{children}</FinLifeContext.Provider>;
}

export function useFinLife(): FinLifeContextValue {
  const ctx = useContext(FinLifeContext);
  if (!ctx) {
    throw new Error('useFinLife must be used inside FinLifeProvider');
  }
  return ctx;
}
