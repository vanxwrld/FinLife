import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Avatar, Badge, IconTile, Panel, Row } from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';

export default function ProfileScreen() {
  const { profile, session, groups, logout } = useFinLife();

  const adminCount = groups.filter((g) => g.admin).length;

  return (
    <ScreenShell title="Profil saya" hasTabBar>
      <Panel style={styles.profileCard}>
        <Avatar name={profile.name || 'U'} size={64} fontSize={18} />
        <View style={styles.profileBody}>
          <Text style={styles.name}>{profile.name || 'Pengguna'}</Text>
          <Text style={styles.meta}>
            @{profile.username || 'user'} · {session}
          </Text>
          <View style={styles.badgeWrap}>
            <Badge>
              {groups.length} grup · {adminCount} admin
            </Badge>
          </View>
        </View>
      </Panel>

      <Text style={styles.sectionTitle}>Akun dan sinkronisasi</Text>

      <Row
        title="Edit profil"
        detail="Ubah nama lengkap dan username"
        icon={<IconTile icon="invite" />}
        end={<Feather name="chevron-right" size={18} color={Palette.muted} />}
        action={() => router.push('/profile/edit')}
      />

      <Row
        title="Ubah kata sandi"
        detail="Perbarui kata sandi akunmu"
        icon={<IconTile icon="edit" tone="violet" />}
        end={<Feather name="chevron-right" size={18} color={Palette.muted} />}
        action={() => router.push('/profile/password')}
      />

      <Row
        title="Antrean sinkronisasi"
        icon={<IconTile icon="online" />}
        end={<Feather name="chevron-right" size={18} color={Palette.muted} />}
        action={() => router.push('/queue')}
      />

      <Row
        title="Keluar Akun"
        action={async () => {
          await logout();
          router.replace('/(auth)/login');
        }}
      />

      <Text style={styles.note}>
        Terhubung ke server FinLife dengan dukungan antrean offline lokal.
      </Text>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
    padding: 20,
  },
  profileBody: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: 20,
    fontWeight: '700',
    color: Palette.ink,
  },
  meta: {
    fontSize: 14,
    color: Palette.muted,
    marginTop: 2,
  },
  badgeWrap: {
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.ink,
    marginTop: 4,
  },
  note: {
    fontSize: 13,
    color: Palette.muted,
  },
});
