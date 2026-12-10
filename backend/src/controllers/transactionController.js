import { asyncHandler } from '../utils/errors.js';
import { formatRupiah, unwrapProfile } from '../utils/mappers.js';
import { sendPushToUsers } from '../utils/push.js';

async function fetchGroupMembers(supabaseClient, groupId) {
  const { data, error } = await supabaseClient
    .from('group_members')
    .select('user_id, profiles(id, name)')
    .eq('group_id', groupId);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row) => ({
    id: row.user_id,
    name: unwrapProfile(row.profiles)?.name ?? 'Anggota',
  }));
}

function resolveSplitById(splitInput, members, fallbackUserId) {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const splitById = {};

  for (const [key, val] of Object.entries(splitInput ?? {})) {
    let uid = key;
    if (!uuidRegex.test(key)) {
      uid = members.find((m) => m.name === key)?.id ?? fallbackUserId;
    }
    splitById[uid] = (splitById[uid] ?? 0) + Number(val);
  }

  return splitById;
}

async function notifyGroupMembers(supabaseClient, {
  members,
  actorId,
  groupId,
  txId,
  title,
  amount,
  isDeposit,
  edited,
}) {
  const recipients = members.length ? members.map((m) => m.id) : [actorId];
  const noticeTitle = edited
    ? 'Transaksi diedit'
    : isDeposit
      ? 'Setoran baru'
      : 'Pengeluaran baru';
  const noticeIcon = edited ? 'edit' : isDeposit ? 'deposit' : 'expense';
  const noticeTone = edited ? 'violet' : isDeposit ? 'mint' : 'red';
  const noticeText = `${title} · ${formatRupiah(amount)}`;

  const { error } = await supabaseClient.from('notifications').insert(
    recipients.map((recipientId) => ({
      user_id: recipientId,
      group_id: groupId,
      actor_id: actorId,
      title: noticeTitle,
      text: noticeText,
      icon: noticeIcon,
      tone: noticeTone,
      target: 'transaction',
      ref: txId,
      read: recipientId === actorId,
    }))
  );

  if (error) {
    console.warn('[FinLife Notifications] Gagal menyimpan notifikasi transaksi:', error.message);
  }

  await sendPushToUsers(supabaseClient, {
    userIds: recipients,
    excludeUserId: actorId,
    title: noticeTitle,
    body: noticeText,
    data: { type: 'transaction', groupId, txId },
  });
}

export const createTransaction = asyncHandler(async (req, res) => {
  const body = req.body ?? {};
  const groupId = String(body.group ?? body.groupId ?? '').trim();
  const isDeposit = body.kind === 'Setoran';
  const amount = Number(body.amount);
  const title = String(body.title ?? '').trim();
  const date = String(body.date ?? '').trim();

  if (!groupId || !title || !Number.isSafeInteger(amount) || amount <= 0 || !date) {
    return res.status(400).json({
      ok: false,
      error: 'Data transaksi tidak lengkap atau tidak valid.',
    });
  }

  const members = await fetchGroupMembers(req.supabase, groupId);
  const whoId =
    body.whoId ||
    members.find((m) => m.name === body.who)?.id ||
    req.user.id;

  const txId = body.id || crypto.randomUUID();

  if (isDeposit) {
    const { error } = await req.supabase.from('deposits').upsert(
      {
        id: txId,
        group_id: groupId,
        user_id: whoId,
        title,
        amount,
        date,
        edited: Boolean(body.edited),
        deleted: Boolean(body.deleted),
      },
      { onConflict: 'id' }
    );

    if (error) {
      return res.status(400).json({ ok: false, error: error.message });
    }
  } else {
    const splitById = resolveSplitById(
      body.splitById ?? body.split,
      members,
      req.user.id
    );

    const { error } = await req.supabase.from('expenses').upsert(
      {
        id: txId,
        group_id: groupId,
        paid_by: whoId,
        created_by: body.createdById ?? req.user.id,
        title,
        amount,
        date,
        split: splitById,
        custom: Boolean(body.custom),
        edited: Boolean(body.edited),
        deleted: Boolean(body.deleted),
      },
      { onConflict: 'id' }
    );

    if (error) {
      return res.status(400).json({ ok: false, error: error.message });
    }
  }

  await notifyGroupMembers(req.supabase, {
    members,
    actorId: req.user.id,
    groupId,
    txId,
    title,
    amount,
    isDeposit,
    edited: Boolean(body.edited),
  });

  return res.status(201).json({ ok: true, id: txId });
});

export const updateTransaction = asyncHandler(async (req, res) => {
  const txId = req.params.id;
  const body = req.body ?? {};
  const groupId = String(body.group ?? body.groupId ?? '').trim();
  const isDeposit = body.kind === 'Setoran';
  const amount = Number(body.amount);
  const title = String(body.title ?? '').trim();
  const date = String(body.date ?? '').trim();

  if (!groupId || !title || !Number.isSafeInteger(amount) || amount <= 0 || !date) {
    return res.status(400).json({
      ok: false,
      error: 'Data transaksi tidak lengkap atau tidak valid.',
    });
  }

  const members = await fetchGroupMembers(req.supabase, groupId);

  if (isDeposit) {
    const { error } = await req.supabase
      .from('deposits')
      .update({
        title,
        amount,
        date,
        edited: true,
      })
      .eq('id', txId);

    if (error) {
      return res.status(400).json({ ok: false, error: error.message });
    }
  } else {
    const paidById =
      body.whoId ||
      members.find((m) => m.name === body.who)?.id ||
      req.user.id;
    const splitById = resolveSplitById(
      body.splitById ?? body.split,
      members,
      req.user.id
    );

    const { error } = await req.supabase
      .from('expenses')
      .update({
        paid_by: paidById,
        title,
        amount,
        date,
        split: splitById,
        custom: Boolean(body.custom),
        edited: true,
      })
      .eq('id', txId);

    if (error) {
      return res.status(400).json({ ok: false, error: error.message });
    }
  }

  await notifyGroupMembers(req.supabase, {
    members,
    actorId: req.user.id,
    groupId,
    txId,
    title,
    amount,
    isDeposit,
    edited: true,
  });

  return res.json({ ok: true, id: txId });
});

export const deleteTransaction = asyncHandler(async (req, res) => {
  const txId = req.params.id;
  const kind = String(req.query?.kind ?? req.body?.kind ?? '').trim();

  const tables =
    kind === 'Setoran'
      ? ['deposits']
      : kind === 'Pengeluaran'
        ? ['expenses']
        : ['deposits', 'expenses'];

  for (const table of tables) {
    const { data, error } = await req.supabase
      .from(table)
      .update({ deleted: true })
      .eq('id', txId)
      .select('id');

    if (error) {
      return res.status(400).json({ ok: false, error: error.message });
    }
    if (data && data.length > 0) {
      return res.json({ ok: true, id: txId });
    }
  }

  return res.status(404).json({
    ok: false,
    error: 'Transaksi tidak ditemukan atau tidak memiliki izin.',
  });
});
