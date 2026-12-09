import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Button, Panel, Row } from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import { money } from '@/utils/format';

export default function InvitationAcceptedScreen() {
  const { group, stats, invitationPreview } = useFinLife();
  const groupName = invitationPreview?.name || group.name;
  const memberCount = group.members.length || (invitationPreview?.member_count ?? 1);

  return (
    <ScreenShell title="Undangan grup" showBack>
      <Panel style={styles.card}>
        <Text style={styles.title}>Kamu sudah bergabung</Text>
        <Text style={styles.muted}>{groupName} kini muncul di Grup Saya.</Text>
      </Panel>

      <Row
        title={groupName}
        detail={`${memberCount} anggota · Saldo kas ${money(stats.balance)}`}
      />

      <Button onClick={() => router.replace('/group')}>Buka detail grup</Button>
      <Button
        tone="soft"
        onClick={() => {
          router.dismissAll();
          router.replace('/(tabs)/groups');
        }}>
        Kembali ke Grup Saya
      </Button>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 20,
    gap: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: Palette.ink,
  },
  muted: {
    fontSize: 14,
    color: Palette.muted,
  },
});
