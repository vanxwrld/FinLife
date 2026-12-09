import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Button, Panel } from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';

export default function InvitationRejectedScreen() {
  const { invitationPreview } = useFinLife();
  const groupName = invitationPreview?.name || 'grup';

  return (
    <ScreenShell title="Undangan grup" showBack>
      <Panel style={styles.card}>
        <Text style={styles.title}>Undangan ditolak</Text>
        <Text style={styles.muted}>
          Undangan {groupName} ditolak. Kamu tidak bergabung ke grup ini.
        </Text>
      </Panel>

      <Button
        onClick={() => {
          router.dismissAll();
          router.replace('/(tabs)/notifications');
        }}>
        Kembali ke notifikasi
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
