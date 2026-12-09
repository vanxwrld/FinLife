import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Banner, ErrorAlert, IconTile, Row } from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import type { Notice } from '@/types/finlife';
import { localTime } from '@/utils/format';

export default function NotificationsScreen() {
  const {
    notices,
    tx,
    markNoticeRead,
    previewInvitation,
    setGroupId,
    setSelectedTxId,
    setSelectedMember,
  } = useFinLife();
  const [error, setError] = useState('');

  const handleOpenNotice = async (notice: Notice) => {
    setError('');
    void markNoticeRead(notice.id);

    if (notice.target === 'transaction') {
      const item = tx.find((t) => t.id === notice.ref);
      if (item) {
        setGroupId(item.group);
        setSelectedTxId(item.id);
        router.push(`/transaction/${item.id}`);
      } else {
        setError('Transaksi tidak ditemukan.');
      }
      return;
    }

    if (notice.target === 'reminded') {
      if (notice.groupId) setGroupId(notice.groupId);
      if (notice.ref) setSelectedMember(notice.ref);
      router.push('/member/reminded');
      return;
    }

    const res = await previewInvitation({
      groupId: notice.ref ?? notice.groupId,
      noticeId: notice.id,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.push('/invitation');
  };

  return (
    <ScreenShell title="Notifikasi" hasTabBar>
      <ErrorAlert message={error} />
      <Text style={styles.muted}>Pemberitahuan aktivitas & undangan grup.</Text>

      <View style={styles.list}>
        {notices.map((n) => (
          <Row
            key={n.id}
            icon={<IconTile icon={n.icon} tone={n.tone} />}
            title={n.title}
            detail={n.text}
            end={
              <View style={styles.endCol}>
                <Text style={styles.time}>{localTime(n.time)}</Text>
                {!n.read && <View style={styles.unreadDot} />}
              </View>
            }
            action={() => void handleOpenNotice(n)}
          />
        ))}
      </View>

      {!notices.length && <Banner>Belum ada notifikasi.</Banner>}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  muted: {
    fontSize: 14,
    color: Palette.muted,
  },
  list: {
    gap: 8,
  },
  endCol: {
    alignItems: 'flex-end',
    gap: 6,
  },
  time: {
    fontSize: 12,
    color: Palette.muted,
  },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    backgroundColor: Palette.primaryBright,
  },
});
