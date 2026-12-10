import { asyncHandler, mapAuthError } from '../utils/errors.js';
import {
  buildMemberIndex,
  ensureUserProfile,
  mapGroupRow,
} from '../utils/mappers.js';
import { sendPushToUsers } from '../utils/push.js';

export const listGroups = asyncHandler(async (req, res) => {
  const profile = await ensureUserProfile(req.supabase, req.user);

  const [groupsRes, membersRes] = await Promise.all([
    req.supabase
      .from('groups')
      .select('id, name, description, invite_code, created_by')
      .order('created_at', { ascending: true }),
    req.supabase
      .from('group_members')
      .select('group_id, user_id, role, profiles(id, email, name, username)'),
  ]);

  const err = groupsRes.error || membersRes.error;
  if (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }

  const { membersByGroup } = buildMemberIndex(membersRes.data ?? [], profile);
  const groups = (groupsRes.data ?? []).map((g) =>
    mapGroupRow(g, membersByGroup, req.user.id)
  );

  return res.json({ ok: true, groups });
});

export const createGroup = asyncHandler(async (req, res) => {
  const cleanName = String(req.body?.name ?? '').trim();
  const cleanDescription = String(req.body?.description ?? '').trim();

  if (!cleanName) {
    return res.status(400).json({ ok: false, error: 'Nama grup wajib diisi.' });
  }

  const profile = await ensureUserProfile(req.supabase, req.user);

  const { data, error } = await req.supabase
    .from('groups')
    .insert({
      name: cleanName,
      description: cleanDescription,
      created_by: req.user.id,
    })
    .select('id, name, description, invite_code')
    .single();

  if (error || !data) {
    return res.status(400).json({
      ok: false,
      error: error ? mapAuthError(error.message) : 'Gagal membuat grup.',
    });
  }

  const group = {
    id: data.id,
    name: data.name,
    description: data.description,
    inviteCode: data.invite_code,
    admin: true,
    members: [profile.name],
    memberList: [
      {
        id: profile.id,
        name: profile.name,
        username: profile.username,
        role: 'admin',
      },
    ],
  };

  return res.status(201).json({ ok: true, group });
});

export const updateGroup = asyncHandler(async (req, res) => {
  const groupId = req.params.groupId;
  const cleanName = String(req.body?.name ?? '').trim();
  const cleanDescription = String(req.body?.description ?? '').trim();

  if (!cleanName) {
    return res.status(400).json({ ok: false, error: 'Nama grup wajib diisi.' });
  }

  const { data, error } = await req.supabase
    .from('groups')
    .update({
      name: cleanName,
      description: cleanDescription,
    })
    .eq('id', groupId)
    .select('id, name, description, invite_code')
    .single();

  if (error || !data) {
    return res.status(400).json({
      ok: false,
      error: error ? mapAuthError(error.message) : 'Gagal memperbarui grup.',
    });
  }

  return res.json({
    ok: true,
    group: {
      id: data.id,
      name: data.name,
      description: data.description,
      inviteCode: data.invite_code,
    },
  });
});

export const deleteGroup = asyncHandler(async (req, res) => {
  const groupId = req.params.groupId;

  const { error } = await req.supabase
    .from('groups')
    .delete()
    .eq('id', groupId);

  if (error) {
    return res.status(400).json({
      ok: false,
      error: mapAuthError(error.message),
    });
  }

  return res.json({ ok: true, groupId });
});

export const removeGroupMember = asyncHandler(async (req, res) => {
  const { groupId, memberId } = req.params;

  if (memberId === req.user.id) {
    return res.status(400).json({
      ok: false,
      error: 'Admin tidak dapat mengeluarkan dirinya sendiri.',
    });
  }

  const { error } = await req.supabase
    .from('group_members')
    .delete()
    .eq('group_id', groupId)
    .eq('user_id', memberId);

  if (error) {
    return res.status(400).json({
      ok: false,
      error: mapAuthError(error.message),
    });
  }

  return res.json({ ok: true, groupId, memberId });
});

export const previewInvitation = asyncHandler(async (req, res) => {
  const code = req.body?.code ? String(req.body.code).trim().toUpperCase() : null;
  const groupId = req.body?.groupId ? String(req.body.groupId).trim() : null;

  const { data, error } = await req.supabase.rpc('get_group_invitation_preview', {
    p_code: code,
    p_group_id: groupId,
  });

  if (error || !data) {
    return res.status(404).json({
      ok: false,
      error: 'Kode undangan tidak ditemukan.',
    });
  }

  return res.json({ ok: true, preview: data });
});

export const acceptInvitation = asyncHandler(async (req, res) => {
  const groupId = req.params.groupId;
  const noticeId = req.body?.noticeId ? String(req.body.noticeId).trim() : null;

  const { data: existingMember } = await req.supabase
    .from('group_members')
    .select('id')
    .eq('group_id', groupId)
    .eq('user_id', req.user.id)
    .maybeSingle();

  const { error } = await req.supabase.rpc('accept_group_invitation', {
    p_group_id: groupId,
    p_notice_id: noticeId,
  });

  if (error) {
    return res.status(400).json({
      ok: false,
      error: mapAuthError(error.message),
    });
  }

  if (!existingMember) {
    const [profile, { data: groupRow }, { data: members }] = await Promise.all([
      ensureUserProfile(req.supabase, req.user),
      req.supabase.from('groups').select('name').eq('id', groupId).maybeSingle(),
      req.supabase.from('group_members').select('user_id').eq('group_id', groupId),
    ]);

    const memberIds = (members ?? []).map((m) => m.user_id);
    const groupName = groupRow?.name ?? 'grup';
    await sendPushToUsers(req.supabase, {
      userIds: memberIds,
      excludeUserId: req.user.id,
      title: 'Anggota baru bergabung',
      body: `${profile.name} bergabung ke ${groupName}`,
      data: { type: 'invitation', groupId },
    });
  }

  return res.json({ ok: true, groupId });
});

export const searchInviteCandidates = asyncHandler(async (req, res) => {
  const groupId = req.params.groupId;
  const rawQuery = String(req.query?.q ?? '').replace(/^@/, '').trim();
  const clean = rawQuery.replace(/[,()%*]/g, '');

  if (!clean) {
    return res.json({ ok: true, users: [] });
  }

  const [{ data: memberRows }, { data: profileRows, error }] = await Promise.all([
    req.supabase.from('group_members').select('user_id').eq('group_id', groupId),
    req.supabase
      .from('profiles')
      .select('id, email, name, username')
      .or(`username.ilike.%${clean}%,name.ilike.%${clean}%`)
      .limit(12),
  ]);

  if (error || !profileRows) {
    return res.json({ ok: true, users: [] });
  }

  const existingIds = new Set((memberRows ?? []).map((m) => m.user_id));
  const users = profileRows.filter((p) => !existingIds.has(p.id));

  return res.json({ ok: true, users });
});

export const inviteUser = asyncHandler(async (req, res) => {
  const groupId = req.params.groupId;
  const targetUserId = String(req.body?.targetUserId ?? '').trim();

  if (!targetUserId) {
    return res.status(400).json({ ok: false, error: 'Target pengguna wajib diisi.' });
  }

  const { data, error } = await req.supabase.rpc('invite_user_to_group', {
    p_group_id: groupId,
    p_target_user_id: targetUserId,
  });

  if (error) {
    return res.status(400).json({
      ok: false,
      error: mapAuthError(error.message),
    });
  }

  const [profile, { data: groupRow }] = await Promise.all([
    ensureUserProfile(req.supabase, req.user),
    req.supabase.from('groups').select('name').eq('id', groupId).maybeSingle(),
  ]);

  await sendPushToUsers(req.supabase, {
    userIds: [targetUserId],
    excludeUserId: req.user.id,
    title: 'Undangan grup',
    body: `${profile.name} mengundangmu ke ${groupRow?.name ?? 'grup'}`,
    data: { type: 'invitation', groupId },
  });

  return res.status(201).json({ ok: true, noticeId: data });
});
