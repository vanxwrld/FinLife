import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session, User } from '@supabase/supabase-js';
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

import { emptyGroup } from '@/data/demoData';
import { useStoredState } from '@/hooks/useStoredState';
import { supabase } from '@/lib/supabase';
import type {
  DraftTx,
  Group,
  GroupMemberInfo,
  GroupStats,
  InvitationPreview,
  Notice,
  NoticeIconKey,
  NoticeTarget,
  Tx,
  UserProfile,
} from '@/types/finlife';
import type { Tone } from '@/constants/theme';
import {
  dateAt,
  formatDots,
  generateId,
  money,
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
  createGroup: (
    name: string,
    description: string
  ) => Promise<{ ok: true; group: Group } | { ok: false; error: string }>;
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
  sendReminder: (memberName: string) => Promise<void>;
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

function mapAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Email atau kata sandi salah';
  }
  if (lower.includes('email not confirmed')) {
    return 'Email belum dikonfirmasi. Cek kotak masuk atau folder spam.';
  }
  if (lower.includes('user already registered') || lower.includes('already exists')) {
    return 'Email sudah dipakai. Silakan masuk.';
  }
  if (lower.includes('password should be at least')) {
    return 'Kata sandi minimal 8 karakter';
  }
  if (lower.includes('different from the old password') || lower.includes('same_password')) {
    return 'Kata sandi baru harus berbeda dari kata sandi sebelumnya.';
  }
  if (lower.includes('rate limit') || lower.includes('security purposes') || lower.includes('seconds')) {
    return 'Terlalu sering meminta kode. Tunggu beberapa detik lalu coba lagi.';
  }
  if (lower.includes('expired')) {
    return 'Kode OTP sudah kedaluwarsa. Tekan "Kirim ulang kode" untuk meminta kode baru.';
  }
  if (lower.includes('otp') || lower.includes('token') || lower.includes('invalid')) {
    return 'Kode OTP salah atau sudah tidak berlaku. Periksa 6 digit kode di emailmu.';
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Gagal terhubung ke server. Periksa koneksi internetmu.';
  }
  return message;
}

type DbProfileRow = {
  id: string;
  email: string;
  name: string;
  username: string;
};

type DbGroupRow = {
  id: string;
  name: string;
  description: string;
  invite_code: string;
  created_by: string | null;
};

type DbGroupMemberRow = {
  group_id: string;
  user_id: string;
  role: 'admin' | 'member';
  profiles: DbProfileRow | DbProfileRow[] | null;
};

type DbDepositRow = {
  id: string;
  group_id: string;
  user_id: string;
  title: string;
  amount: number;
  date: string;
  edited: boolean;
  deleted: boolean;
};

type DbExpenseRow = {
  id: string;
  group_id: string;
  paid_by: string;
  created_by: string;
  title: string;
  amount: number;
  date: string;
  split: Record<string, number> | null;
  custom: boolean;
  edited: boolean;
  deleted: boolean;
};

type DbNoticeRow = {
  id: string;
  group_id: string | null;
  title: string;
  text: string;
  icon: NoticeIconKey;
  tone: Tone;
  target: NoticeTarget;
  ref: string | null;
  read: boolean;
  created_at: string;
};

function unwrapProfile(p: DbProfileRow | DbProfileRow[] | null): DbProfileRow | null {
  if (!p) return null;
  return Array.isArray(p) ? p[0] ?? null : p;
}

export function FinLifeProvider({ children }: { children: ReactNode }) {
  const [authSession, setAuthSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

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

  const user: User | null = authSession?.user ?? null;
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

  const loadCache = useCallback(
    async (uid: string) => {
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
    },
    []
  );

  const refreshAll = useCallback(async () => {
    const activeUser = authSession?.user;
    if (!activeUser) return;

    setLoadingData(true);
    try {
      const { data: profRow } = await supabase
        .from('profiles')
        .select('id, email, name, username')
        .eq('id', activeUser.id)
        .maybeSingle<DbProfileRow>();

      const fallbackName =
        (activeUser.user_metadata?.name as string | undefined) ||
        activeUser.email?.split('@')[0] ||
        'Pengguna';
      const fallbackUser =
        (activeUser.user_metadata?.username as string | undefined) ||
        activeUser.email?.split('@')[0]?.toLowerCase() ||
        'user';

      const resolvedProfile: UserProfile = profRow
        ? profRow
        : {
            id: activeUser.id,
            email: activeUser.email ?? '',
            name: fallbackName,
            username: fallbackUser,
          };

      if (!profRow) {
        await supabase.from('profiles').upsert(
          {
            id: activeUser.id,
            email: resolvedProfile.email,
            name: resolvedProfile.name,
            username: resolvedProfile.username,
          },
          { onConflict: 'id' }
        );
      }
      setProfile(resolvedProfile);

      const [groupsRes, membersRes, depositsRes, expensesRes, noticesRes] =
        await Promise.all([
          supabase
            .from('groups')
            .select('id, name, description, invite_code, created_by')
            .order('created_at', { ascending: true }),
          supabase
            .from('group_members')
            .select('group_id, user_id, role, profiles(id, email, name, username)'),
          supabase
            .from('deposits')
            .select('id, group_id, user_id, title, amount, date, edited, deleted')
            .order('date', { ascending: false }),
          supabase
            .from('expenses')
            .select(
              'id, group_id, paid_by, created_by, title, amount, date, split, custom, edited, deleted'
            )
            .order('date', { ascending: false }),
          supabase
            .from('notifications')
            .select('id, group_id, title, text, icon, tone, target, ref, read, created_at')
            .eq('user_id', activeUser.id)
            .order('created_at', { ascending: false }),
        ]);

      const groupRows = (groupsRes.data ?? []) as DbGroupRow[];
      const memberRows = (membersRes.data ?? []) as DbGroupMemberRow[];
      const depositRows = (depositsRes.data ?? []) as DbDepositRow[];
      const expenseRows = (expensesRes.data ?? []) as DbExpenseRow[];
      const noticeRows = (noticesRes.data ?? []) as DbNoticeRow[];

      const nameByUserId = new Map<string, string>();
      nameByUserId.set(resolvedProfile.id, resolvedProfile.name);

      const membersByGroup = new Map<string, GroupMemberInfo[]>();
      for (const row of memberRows) {
        const p = unwrapProfile(row.profiles);
        const memberName = p?.name ?? 'Anggota';
        const memberUsername = p?.username ?? 'anggota';
        nameByUserId.set(row.user_id, memberName);

        const list = membersByGroup.get(row.group_id) ?? [];
        if (!list.some((item) => item.id === row.user_id)) {
          list.push({
            id: row.user_id,
            name: memberName,
            username: memberUsername,
            role: row.role,
          });
        }
        membersByGroup.set(row.group_id, list);
      }

      const mappedGroups: Group[] = groupRows.map((g) => {
        const mList = membersByGroup.get(g.id) ?? [];
        const me = mList.find((m) => m.id === activeUser.id);
        return {
          id: g.id,
          name: g.name,
          description: g.description,
          inviteCode: g.invite_code,
          admin: me?.role === 'admin' || g.created_by === activeUser.id,
          memberList: mList,
          members: mList.map((m) => m.name),
        };
      });

      const mappedDeposits: Tx[] = depositRows.map((d) => ({
        id: d.id,
        group: d.group_id,
        kind: 'Setoran',
        title: d.title,
        amount: Number(d.amount),
        who: nameByUserId.get(d.user_id) ?? resolvedProfile.name,
        whoId: d.user_id,
        createdById: d.user_id,
        date: d.date,
        edited: d.edited,
        deleted: d.deleted,
      }));

      const mappedExpenses: Tx[] = expenseRows.map((e) => {
        const rawSplit = e.split ?? {};
        const splitByName: Record<string, number> = {};
        for (const [k, val] of Object.entries(rawSplit)) {
          const resolvedName = nameByUserId.get(k) ?? k;
          splitByName[resolvedName] = (splitByName[resolvedName] ?? 0) + Number(val);
        }
        return {
          id: e.id,
          group: e.group_id,
          kind: 'Pengeluaran',
          title: e.title,
          amount: Number(e.amount),
          who: nameByUserId.get(e.paid_by) ?? resolvedProfile.name,
          whoId: e.paid_by,
          createdById: e.created_by,
          date: e.date,
          split: splitByName,
          custom: e.custom,
          edited: e.edited,
          deleted: e.deleted,
        };
      });

      const mappedTx = [...mappedDeposits, ...mappedExpenses].sort((a, b) =>
        b.date.localeCompare(a.date)
      );

      const mappedNotices: Notice[] = noticeRows.map((n) => ({
        id: n.id,
        groupId: n.group_id ?? undefined,
        title: n.title,
        text: n.text,
        time: new Date(n.created_at).getTime(),
        icon: n.icon,
        tone: n.tone,
        target: n.target,
        ref: n.ref ?? undefined,
        read: n.read,
      }));

      setServerGroups(mappedGroups);
      setServerTx(mappedTx);
      setNotices(mappedNotices);
      await saveCache({
        profile: resolvedProfile,
        groups: mappedGroups,
        tx: mappedTx,
        notices: mappedNotices,
      });
    } catch {
      // Retain cached data when offline or temporarily unreachable
    } finally {
      setLoadingData(false);
    }
  }, [authSession?.user, saveCache]);

  // Listen to Supabase Auth session
  useEffect(() => {
    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setAuthSession(data.session ?? null);
        if (data.session?.user) {
          void loadCache(data.session.user.id);
        }
      })
      .finally(() => {
        if (mounted) setAuthReady(true);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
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
      sub.subscription.unsubscribe();
    };
  }, [loadCache]);

  // Refresh data and subscribe to Supabase Realtime when authenticated
  const refreshRef = useRef(refreshAll);
  useEffect(() => {
    refreshRef.current = refreshAll;
  }, [refreshAll]);

  useEffect(() => {
    if (!userId) return;
    void refreshRef.current();

    const channel = supabase
      .channel(`finlife-realtime-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'groups' },
        () => void refreshRef.current()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'group_members' },
        () => void refreshRef.current()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'deposits' },
        () => void refreshRef.current()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'expenses' },
        () => void refreshRef.current()
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        () => void refreshRef.current()
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);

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

  const pushTxToSupabase = useCallback(
    async (item: Tx): Promise<boolean> => {
      if (!userId) return false;
      const targetGroup = groups.find((g) => g.id === item.group);
      const memberList = targetGroup?.memberList ?? [];
      const findMemberId = (name: string) =>
        memberList.find((m) => m.name === name)?.id ?? userId;

      const isDeposit = item.kind === 'Setoran';

      if (item.op === 'delete') {
        const table = isDeposit ? 'deposits' : 'expenses';
        const { error } = await supabase
          .from(table)
          .update({ deleted: true })
          .eq('id', item.id);
        return !error;
      }

      if (isDeposit) {
        if (item.op === 'edit') {
          const { error } = await supabase
            .from('deposits')
            .update({
              title: item.title,
              amount: item.amount,
              date: item.date,
              edited: true,
            })
            .eq('id', item.id);
          if (error) return false;
        } else {
          const { error } = await supabase.from('deposits').upsert(
            {
              id: item.id,
              group_id: item.group,
              user_id: item.whoId ?? userId,
              title: item.title,
              amount: item.amount,
              date: item.date,
              edited: Boolean(item.edited),
              deleted: Boolean(item.deleted),
            },
            { onConflict: 'id' }
          );
          if (error) return false;
        }
      } else {
        const splitById: Record<string, number> = {};
        for (const [memberName, shareAmt] of Object.entries(item.split ?? {})) {
          const uid = findMemberId(memberName);
          splitById[uid] = (splitById[uid] ?? 0) + shareAmt;
        }
        const paidById = item.whoId ?? findMemberId(item.who);

        if (item.op === 'edit') {
          const { error } = await supabase
            .from('expenses')
            .update({
              paid_by: paidById,
              title: item.title,
              amount: item.amount,
              date: item.date,
              split: splitById,
              custom: Boolean(item.custom),
              edited: true,
            })
            .eq('id', item.id);
          if (error) return false;
        } else {
          const { error } = await supabase.from('expenses').upsert(
            {
              id: item.id,
              group_id: item.group,
              paid_by: paidById,
              created_by: item.createdById ?? userId,
              title: item.title,
              amount: item.amount,
              date: item.date,
              split: splitById,
              custom: Boolean(item.custom),
              edited: Boolean(item.edited),
              deleted: Boolean(item.deleted),
            },
            { onConflict: 'id' }
          );
          if (error) return false;
        }
      }

      // Send real-time notifications to group members
      const recipients = memberList.length
        ? memberList.map((m) => m.id)
        : [userId];
      const noticeTitle = item.edited
        ? 'Transaksi diedit'
        : isDeposit
          ? 'Setoran baru'
          : 'Pengeluaran baru';
      const noticeIcon: NoticeIconKey = item.edited
        ? 'edit'
        : isDeposit
          ? 'deposit'
          : 'expense';
      const noticeTone: Tone = item.edited
        ? 'violet'
        : isDeposit
          ? 'mint'
          : 'red';

      await supabase.from('notifications').insert(
        recipients.map((recipientId) => ({
          user_id: recipientId,
          group_id: item.group,
          actor_id: userId,
          title: noticeTitle,
          text: `${item.title} · ${money(item.amount)}`,
          icon: noticeIcon,
          tone: noticeTone,
          target: 'transaction',
          ref: item.id,
          read: recipientId === userId,
        }))
      );

      return true;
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
        const ok = await pushTxToSupabase(item);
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
    pushTxToSupabase,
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

      const ok = await pushTxToSupabase(item);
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
      pushTxToSupabase,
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

      const ok = await pushTxToSupabase(updated);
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
    [tx, userId, profile.name, offline, setPendingQueue, pushTxToSupabase, refreshAll]
  );

  const login = useCallback(
    async (rawEmail: string, password: string): Promise<AuthResult> => {
      const email = rawEmail.trim().toLowerCase();
      if (!email || !password) {
        return { ok: false, error: 'Masukkan email dan kata sandi.' };
      }
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        return { ok: false, error: mapAuthError(error.message) };
      }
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

      const { data: available, error: checkErr } = await supabase.rpc(
        'is_username_available',
        { p_username: cleanUser }
      );
      if (!checkErr && available === false) {
        return { ok: false, error: 'Username sudah dipakai. Username harus unik.' };
      }

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            name: cleanName,
            username: cleanUser,
          },
        },
      });

      if (error) {
        return { ok: false, error: mapAuthError(error.message) };
      }

      if (!data.session) {
        return { ok: true, needsConfirmation: true };
      }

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
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail);
      if (error) {
        return { ok: false, error: mapAuthError(error.message) };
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

      const { error: otpError } = await supabase.auth.verifyOtp({
        email: resetEmail,
        token: cleanOtp,
        type: 'recovery',
      });
      if (otpError) {
        return { ok: false, error: mapAuthError(otpError.message) };
      }

      const { error: updateErr } = await supabase.auth.updateUser({
        password,
      });
      if (updateErr) {
        return { ok: false, error: mapAuthError(updateErr.message) };
      }

      await supabase.auth.signOut();
      setResetDone(true);
      return { ok: true };
    },
    [resetEmail]
  );

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const createGroup = useCallback(
    async (rawName: string, rawDescription: string) => {
      const cleanName = rawName.trim();
      if (!cleanName) {
        return { ok: false as const, error: 'Nama grup wajib diisi.' };
      }
      if (!userId) {
        return { ok: false as const, error: 'Sesi belum aktif. Silakan masuk ulang.' };
      }
      const { data, error } = await supabase
        .from('groups')
        .insert({
          name: cleanName,
          description: rawDescription.trim(),
          created_by: userId,
        })
        .select('id, name, description, invite_code')
        .single<DbGroupRow>();

      if (error || !data) {
        return {
          ok: false as const,
          error: error ? mapAuthError(error.message) : 'Gagal membuat grup.',
        };
      }

      const created: Group = {
        id: data.id,
        name: data.name,
        description: data.description,
        inviteCode: data.invite_code,
        admin: true,
        members: [profile.name],
        memberList: [
          {
            id: userId,
            name: profile.name,
            username: profile.username,
            role: 'admin',
          },
        ],
      };

      setGroupId(data.id);
      await refreshAll();
      return { ok: true as const, group: created };
    },
    [userId, profile.name, profile.username, refreshAll]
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
      const { data, error } = await supabase.rpc('get_group_invitation_preview', {
        p_code: code ? code.trim().toUpperCase() : null,
        p_group_id: targetGroupId ?? null,
      });

      if (error || !data) {
        return { ok: false as const, error: 'Kode undangan tidak ditemukan.' };
      }

      const preview: InvitationPreview = {
        ...(data as InvitationPreview),
        notice_id: noticeId,
      };
      setInvitationPreview(preview);
      return { ok: true as const, preview };
    },
    []
  );

  const acceptInvitation = useCallback(
    async (targetGroupId: string, noticeId?: string): Promise<SimpleResult> => {
      const { error } = await supabase.rpc('accept_group_invitation', {
        p_group_id: targetGroupId,
        p_notice_id: noticeId ?? null,
      });
      if (error) {
        return { ok: false, error: mapAuthError(error.message) };
      }
      setGroupId(targetGroupId);
      await refreshAll();
      return { ok: true };
    },
    [refreshAll]
  );

  const rejectInvitation = useCallback(
    async (noticeId?: string) => {
      if (!noticeId) return;
      await supabase.from('notifications').update({ read: true }).eq('id', noticeId);
      setNotices((prev) =>
        prev.map((n) => (n.id === noticeId ? { ...n, read: true } : n))
      );
    },
    []
  );

  const searchInviteUsers = useCallback(
    async (query: string, targetGroupId: string): Promise<UserProfile[]> => {
      const clean = query.replace(/^@/, '').trim();
      if (!clean) return [];

      const targetGroup = groups.find((g) => g.id === targetGroupId);
      const existingIds = new Set((targetGroup?.memberList ?? []).map((m) => m.id));

      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, name, username')
        .or(`username.ilike.%${clean}%,name.ilike.%${clean}%`)
        .limit(12);

      if (error || !data) return [];
      return (data as DbProfileRow[]).filter((p) => !existingIds.has(p.id));
    },
    [groups]
  );

  const inviteUserToGroup = useCallback(
    async (targetGroupId: string, target: UserProfile): Promise<SimpleResult> => {
      const { error } = await supabase.rpc('invite_user_to_group', {
        p_group_id: targetGroupId,
        p_target_user_id: target.id,
      });
      if (error) {
        return { ok: false, error: mapAuthError(error.message) };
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
    await supabase.from('notifications').update({ read: true }).eq('id', noticeId);
  }, []);

  const sendReminder = useCallback(
    async (memberName: string) => {
      if (!userId || !group.id) return;
      const m = stats.members.find((item) => item.name === memberName);
      const dueAmount = m && m.balance < 0 ? -m.balance : 0;
      const targetUser = group.memberList?.find((item) => item.name === memberName);
      if (!targetUser) return;

      await supabase.from('notifications').insert({
        user_id: targetUser.id,
        group_id: group.id,
        actor_id: userId,
        title: 'Pengingat',
        text: `Pengingat urunan ${group.name} · ${money(dueAmount)}`,
        icon: 'remind',
        tone: 'amber',
        target: 'reminded',
        ref: memberName,
        read: false,
      });

      await refreshAll();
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
    createGroup,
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
