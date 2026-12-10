export function formatRupiah(amount) {
  const safe = Math.round(Number.isFinite(Number(amount)) ? Number(amount) : 0);
  const sign = safe < 0 ? '-' : '';
  const digits = Math.abs(safe).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `Rp ${sign}${digits}`;
}

export function unwrapProfile(profile) {
  if (!profile) return null;
  return Array.isArray(profile) ? profile[0] ?? null : profile;
}

export function buildMemberIndex(memberRows, resolvedProfile) {
  const nameByUserId = new Map();
  if (resolvedProfile?.id) {
    nameByUserId.set(resolvedProfile.id, resolvedProfile.name);
  }

  const membersByGroup = new Map();
  for (const row of memberRows) {
    const profile = unwrapProfile(row.profiles);
    const memberName = profile?.name ?? 'Anggota';
    const memberUsername = profile?.username ?? 'anggota';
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

  return { nameByUserId, membersByGroup };
}

export function mapGroupRow(groupRow, membersByGroup, userId) {
  const memberList = membersByGroup.get(groupRow.id) ?? [];
  const me = memberList.find((m) => m.id === userId);
  return {
    id: groupRow.id,
    name: groupRow.name,
    description: groupRow.description ?? '',
    inviteCode: groupRow.invite_code,
    admin: me?.role === 'admin' || groupRow.created_by === userId,
    memberList,
    members: memberList.map((m) => m.name),
  };
}

export function mapDepositRow(depositRow, nameByUserId, fallbackName) {
  return {
    id: depositRow.id,
    group: depositRow.group_id,
    kind: 'Setoran',
    title: depositRow.title,
    amount: Number(depositRow.amount),
    who: nameByUserId.get(depositRow.user_id) ?? fallbackName,
    whoId: depositRow.user_id,
    createdById: depositRow.user_id,
    date: depositRow.date,
    edited: Boolean(depositRow.edited),
    deleted: Boolean(depositRow.deleted),
  };
}

export function mapExpenseRow(expenseRow, nameByUserId, fallbackName) {
  const rawSplit = expenseRow.split ?? {};
  const splitByName = {};
  for (const [key, val] of Object.entries(rawSplit)) {
    const resolvedName = nameByUserId.get(key) ?? key;
    splitByName[resolvedName] = (splitByName[resolvedName] ?? 0) + Number(val);
  }
  return {
    id: expenseRow.id,
    group: expenseRow.group_id,
    kind: 'Pengeluaran',
    title: expenseRow.title,
    amount: Number(expenseRow.amount),
    who: nameByUserId.get(expenseRow.paid_by) ?? fallbackName,
    whoId: expenseRow.paid_by,
    createdById: expenseRow.created_by,
    date: expenseRow.date,
    split: splitByName,
    custom: Boolean(expenseRow.custom),
    edited: Boolean(expenseRow.edited),
    deleted: Boolean(expenseRow.deleted),
  };
}

export function mapNoticeRow(noticeRow) {
  return {
    id: noticeRow.id,
    groupId: noticeRow.group_id ?? undefined,
    title: noticeRow.title,
    text: noticeRow.text,
    time: new Date(noticeRow.created_at).getTime(),
    icon: noticeRow.icon,
    tone: noticeRow.tone,
    target: noticeRow.target,
    ref: noticeRow.ref ?? undefined,
    read: Boolean(noticeRow.read),
  };
}

export async function ensureUserProfile(supabaseClient, authUser) {
  const { data: profRow, error } = await supabaseClient
    .from('profiles')
    .select('id, email, name, username')
    .eq('id', authUser.id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (profRow) {
    return profRow;
  }

  const fallbackName =
    authUser.user_metadata?.name ||
    authUser.email?.split('@')[0] ||
    'Pengguna';
  const fallbackUsername =
    authUser.user_metadata?.username ||
    authUser.email?.split('@')[0]?.toLowerCase() ||
    `user_${authUser.id.slice(0, 6)}`;

  const resolvedProfile = {
    id: authUser.id,
    email: authUser.email ?? '',
    name: fallbackName,
    username: fallbackUsername,
  };

  const { error: upsertError } = await supabaseClient
    .from('profiles')
    .upsert(resolvedProfile, { onConflict: 'id' });

  if (upsertError) {
    throw new Error(upsertError.message);
  }

  return resolvedProfile;
}
