const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

export function isExpoPushToken(token) {
  return (
    typeof token === 'string' &&
    /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/.test(token.trim())
  );
}

export async function sendExpoPushMessages(messages) {
  if (!Array.isArray(messages) || !messages.length) return;

  const chunkSize = 100;
  for (let i = 0; i < messages.length; i += chunkSize) {
    const chunk = messages.slice(i, i + chunkSize);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(chunk),
        signal: controller.signal,
      });
    } catch (err) {
      console.warn('[FinLife Push] Gagal mengirim push notification:', err?.message || err);
    } finally {
      clearTimeout(timer);
    }
  }
}

export async function sendPushToUsers(
  supabaseClient,
  { userIds, excludeUserId, title, body, data }
) {
  const uniqueIds = [...new Set((userIds ?? []).filter(Boolean))].filter(
    (id) => id !== excludeUserId
  );
  if (!uniqueIds.length) return;

  const { data: rows, error } = await supabaseClient
    .from('profiles')
    .select('id, push_token')
    .in('id', uniqueIds)
    .not('push_token', 'is', null);

  if (error || !rows?.length) return;

  const tokens = [...new Set(rows.map((r) => r.push_token).filter(isExpoPushToken))];
  if (!tokens.length) return;

  const messages = tokens.map((to) => ({
    to,
    sound: 'default',
    title,
    body,
    data: data ?? {},
  }));

  await sendExpoPushMessages(messages);
}
