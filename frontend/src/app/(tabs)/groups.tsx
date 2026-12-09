import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Avatar, Button, Row, TextLink } from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette, Tones, type Tone } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import { money } from '@/utils/format';

export default function GroupsScreen() {
  const { groups, setGroupId, setSorted, getGroupStats } = useFinLife();

  return (
    <ScreenShell title="Grup saya" hasTabBar>
      {groups.length ? (
        <>
          <Text style={styles.muted}>Kelola grup urunanmu di satu tempat.</Text>
          <View style={styles.list}>
            {groups.map((g, i) => {
              const s = getGroupStats(g);
              const tone = (['blue', 'mint', 'amber', 'violet'] as Tone[])[i % 4];
              return (
                <Row
                  key={g.id}
                  title={g.name}
                  icon={<Avatar name={g.name} tone={tone} />}
                  detail={`${g.members.length} anggota · ${g.admin ? 'Admin' : 'Anggota'}`}
                  end={<Text style={styles.balance}>{money(s.balance)}</Text>}
                  action={() => {
                    setGroupId(g.id);
                    setSorted(false);
                    router.push('/group');
                  }}
                />
              );
            })}
          </View>
          <Button onClick={() => router.push('/group/create')}>
            + Buat grup baru
          </Button>
          <View style={styles.joinWrap}>
            <TextLink
              text="Gabung dengan kode"
              onPress={() => router.push('/group/join')}
            />
          </View>
        </>
      ) : (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyOuterCircle}>
            <View style={styles.emptyInnerSquare}>
              <Feather name="users" size={44} color={Tones.blue.fg} />
            </View>
          </View>
          <Text style={styles.emptyTitle}>Belum ada grup</Text>
          <Text style={styles.emptyText}>
            Buat grup pertamamu atau gabung dengan kode undangan dari temanmu.
          </Text>
          <Button onClick={() => router.push('/group/create')}>
            + Buat Grup Pertama
          </Button>
          <Button tone="soft" onClick={() => router.push('/group/join')}>
            Gabung dengan kode
          </Button>
        </View>
      )}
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
  balance: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.ink,
  },
  joinWrap: {
    alignItems: 'center',
  },
  emptyWrap: {
    alignItems: 'center',
    gap: 14,
    paddingVertical: 44,
    paddingHorizontal: 8,
  },
  emptyOuterCircle: {
    width: 144,
    height: 144,
    borderRadius: 999,
    backgroundColor: Tones.blue.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyInnerSquare: {
    width: 96,
    height: 96,
    borderRadius: 24,
    backgroundColor: Tones.blue.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: Palette.ink,
  },
  emptyText: {
    fontSize: 14,
    color: Palette.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
});
