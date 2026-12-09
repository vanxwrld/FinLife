import type { Tone } from '@/constants/theme';

export type SyncStatus = 'pending' | 'sent' | 'failed';
export type TxKind = 'Setoran' | 'Pengeluaran';

export type GroupMemberInfo = {
  id: string;
  name: string;
  username: string;
  role: 'admin' | 'member';
};

export type Group = {
  id: string;
  name: string;
  members: string[];
  memberList?: GroupMemberInfo[];
  inviteCode?: string;
  admin?: boolean;
  description?: string;
};

export type Tx = {
  id: string;
  group: string;
  kind: TxKind;
  title: string;
  amount: number;
  who: string;
  whoId?: string;
  createdById?: string;
  date: string;
  split?: Record<string, number>;
  custom?: boolean;
  deleted?: boolean;
  edited?: boolean;
  sync?: SyncStatus;
  op?: 'create' | 'edit' | 'delete';
};

export type NoticeIconKey = 'invite' | 'deposit' | 'remind' | 'edit' | 'expense';

export type NoticeTarget = 'invitation' | 'transaction' | 'reminded';

export type Notice = {
  id: string;
  groupId?: string;
  title: string;
  text: string;
  time: number;
  icon: NoticeIconKey;
  tone: Tone;
  target: NoticeTarget;
  ref?: string;
  read?: boolean;
};

export type UserProfile = {
  id: string;
  email: string;
  name: string;
  username: string;
};

export type InvitationPreview = {
  id: string;
  name: string;
  description: string;
  invite_code: string;
  creator_name: string;
  member_names: string[];
  member_count: number;
  already_member: boolean;
  notice_id?: string;
};

export type DraftTx = {
  title: string;
  amount: string;
  date: string;
  who: string;
  custom: boolean;
  members: string[];
  shares: Record<string, number>;
};

export type MemberStat = {
  name: string;
  paid: number;
  due: number;
  balance: number;
};

export type GroupStats = {
  current: Tx[];
  deposits: Tx[];
  costs: Tx[];
  members: MemberStat[];
  deposited: number;
  spent: number;
  balance: number;
  short: number;
  equal: number;
};
