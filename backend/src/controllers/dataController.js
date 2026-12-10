import { asyncHandler } from '../utils/errors.js';
import {
  buildMemberIndex,
  ensureUserProfile,
  mapDepositRow,
  mapExpenseRow,
  mapGroupRow,
  mapNoticeRow,
} from '../utils/mappers.js';

export const getBootstrapData = asyncHandler(async (req, res) => {
  const profile = await ensureUserProfile(req.supabase, req.user);

  const [groupsRes, membersRes, depositsRes, expensesRes, noticesRes] =
    await Promise.all([
      req.supabase
        .from('groups')
        .select('id, name, description, invite_code, created_by')
        .order('created_at', { ascending: true }),
      req.supabase
        .from('group_members')
        .select('group_id, user_id, role, profiles(id, email, name, username)'),
      req.supabase
        .from('deposits')
        .select('id, group_id, user_id, title, amount, date, edited, deleted')
        .order('date', { ascending: false }),
      req.supabase
        .from('expenses')
        .select(
          'id, group_id, paid_by, created_by, title, amount, date, split, custom, edited, deleted'
        )
        .order('date', { ascending: false }),
      req.supabase
        .from('notifications')
        .select('id, group_id, title, text, icon, tone, target, ref, read, created_at')
        .eq('user_id', req.user.id)
        .order('created_at', { ascending: false }),
    ]);

  const firstError =
    groupsRes.error ||
    membersRes.error ||
    depositsRes.error ||
    expensesRes.error ||
    noticesRes.error;

  if (firstError) {
    return res.status(500).json({
      ok: false,
      error: firstError.message,
    });
  }

  const groupRows = groupsRes.data ?? [];
  const memberRows = membersRes.data ?? [];
  const depositRows = depositsRes.data ?? [];
  const expenseRows = expensesRes.data ?? [];
  const noticeRows = noticesRes.data ?? [];

  const { nameByUserId, membersByGroup } = buildMemberIndex(memberRows, profile);

  const groups = groupRows.map((g) => mapGroupRow(g, membersByGroup, req.user.id));
  const mappedDeposits = depositRows.map((d) =>
    mapDepositRow(d, nameByUserId, profile.name)
  );
  const mappedExpenses = expenseRows.map((e) =>
    mapExpenseRow(e, nameByUserId, profile.name)
  );
  const tx = [...mappedDeposits, ...mappedExpenses].sort((a, b) =>
    b.date.localeCompare(a.date)
  );
  const notices = noticeRows.map(mapNoticeRow);

  return res.json({
    ok: true,
    profile,
    groups,
    tx,
    notices,
  });
});
