import { asyncHandler } from '../utils/errors.js';
import { formatRupiah, mapNoticeRow } from '../utils/mappers.js';
import { isExpoPushToken, sendPushToUsers } from '../utils/push.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase
    .from('notifications')
    .select('id, group_id, title, text, icon, tone, target, ref, read, created_at')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false });

  if (error) {
    return res.status(500).json({ ok: false, error: error.message });
  }

  return res.json({
    ok: true,
    notices: (data ?? []).map(mapNoticeRow),
  });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const noticeId = req.params.id;
  const { error } = await req.supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', noticeId);

  if (error) {
    return res.status(400).json({ ok: false, error: error.message });
  }

  return res.json({ ok: true });
});

export const sendReminder = asyncHandler(async (req, res) => {
  const groupId = String(req.body?.groupId ?? '').trim();
  const groupName = String(req.body?.groupName ?? '').trim();
  const targetUserId = String(req.body?.targetUserId ?? '').trim();
  const memberName = String(req.body?.memberName ?? '').trim();
  const dueAmount = Number(req.body?.dueAmount ?? 0);

  if (!groupId || !targetUserId) {
    return res.status(400).json({
      ok: false,
      error: 'groupId dan targetUserId wajib diisi.',
    });
  }

  let resolvedGroupName = groupName;
  if (!resolvedGroupName) {
    const { data: groupRow } = await req.supabase
      .from('groups')
      .select('name')
      .eq('id', groupId)
      .maybeSingle();
    resolvedGroupName = groupRow?.name ?? 'grup';
  }

  const reminderText = `Pengingat urunan ${resolvedGroupName} · ${formatRupiah(dueAmount)}`;

  const { error } = await req.supabase.from('notifications').insert({
    user_id: targetUserId,
    group_id: groupId,
    actor_id: req.user.id,
    title: 'Pengingat',
    text: reminderText,
    icon: 'remind',
    tone: 'amber',
    target: 'reminded',
    ref: memberName || null,
    read: false,
  });

  if (error) {
    return res.status(400).json({ ok: false, error: error.message });
  }

  await sendPushToUsers(req.supabase, {
    userIds: [targetUserId],
    excludeUserId: req.user.id,
    title: 'Pengingat urunan',
    body: reminderText,
    data: { type: 'reminded', groupId, memberName },
  });

  return res.status(201).json({ ok: true });
});

export const registerPushToken = asyncHandler(async (req, res) => {
  const pushToken = String(req.body?.pushToken ?? '').trim();
  if (!isExpoPushToken(pushToken)) {
    return res.status(400).json({
      ok: false,
      error: 'Format Expo push token tidak valid.',
    });
  }

  const { error } = await req.supabase
    .from('profiles')
    .update({ push_token: pushToken })
    .eq('id', req.user.id);

  if (error) {
    return res.status(400).json({ ok: false, error: error.message });
  }

  return res.json({ ok: true });
});

export const unregisterPushToken = asyncHandler(async (req, res) => {
  const { error } = await req.supabase
    .from('profiles')
    .update({ push_token: null })
    .eq('id', req.user.id);

  if (error) {
    return res.status(400).json({ ok: false, error: error.message });
  }

  return res.json({ ok: true });
});
