import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import {
  Avatar,
  Banner,
  Button,
  HeroCard,
  MemberStatusBadge,
  Row,
  StatBoxes,
} from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import { personTone } from '@/utils/format';

export default function StatusScreen() {
  const { stats, sorted, setSorted, offline, setSelectedMember } = useFinLife();

  const members = sorted
    ? [...stats.members].sort(
        (a, b) =>
          (a.balance < 0 ? 0 : a.balance > 0 ? 1 : 2) -
            (b.balance < 0 ? 0 : b.balance > 0 ? 1 : 2) || b.balance - a.balance
      )
    : stats.members;

  return (
    <ScreenShell title="Status keuangan" showBack>
      {offline && (
        <Banner
          tone="amber"
          icon="offline"
          onClick={() => router.push('/transaction/history')}>
          Status offline · Buka riwayat offline
        </Banner>
      )}

      <HeroCard style={styles.heroRadius}>
        <Text style={styles.heroLabel}>Status keuangan grup</Text>
        <View style={styles.heroTitleRow}>
          <Text style={styles.heroTitle}>
            {sorted ? `${stats.short} belum lunas` : 'Rekap seimbang'}
          </Text>
          <Feather name="check" size={22} color="#4BE3B5" />
        </View>
        <Text style={styles.heroSub}>
          {stats.equal > 0 ? `${stats.equal} pas` : 'Total kewajiban = pengeluaran'} ·{' '}
          {stats.short} kurang bayar
        </Text>
      </HeroCard>

      <StatBoxes stats={stats} />

      <Text style={styles.sectionTitle}>
        {sorted ? 'Urutan: kurang → lebih → pas' : 'Status anggota'}
      </Text>

      <View style={styles.list}>
        {members.map((m) => (
          <Row
            key={m.name}
            title={m.name}
            icon={<Avatar name={m.name} tone={personTone(m.name)} size={32} fontSize={11} />}
            end={<MemberStatusBadge balance={m.balance} />}
            action={() => {
              setSelectedMember(m.name);
              router.push('/member');
            }}
          />
        ))}
      </View>

      <Button tone="soft" onClick={() => setSorted(!sorted)}>
        {sorted ? 'Tampilkan urutan awal' : 'Urutkan yang belum lunas ›'}
      </Button>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  heroRadius: {
    borderRadius: 24,
  },
  heroLabel: {
    fontSize: 14,
    color: Palette.heroSubtitle,
  },
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 2,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: Palette.white,
  },
  heroSub: {
    fontSize: 14,
    color: Palette.heroSubtitle,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.ink,
    marginTop: 4,
  },
  list: {
    gap: 8,
  },
});
