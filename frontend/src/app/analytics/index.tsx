import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import {
  Avatar,
  Badge,
  GroupPicker,
  Panel,
  Row,
  Segments,
} from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import { money, personTone } from '@/utils/format';

export default function AnalyticsScreen() {
  const { groups, group, setGroupId, stats, metric, setMetric, setSelectedMember } =
    useFinLife();

  const isDeposit = metric === 'Setoran';
  const total = isDeposit ? stats.deposited : stats.spent;
  const values = stats.members
    .map((m) => ({ name: m.name, value: isDeposit ? m.paid : m.due }))
    .sort((a, b) => b.value - a.value);
  const maxVal = values[0]?.value || 1;
  const avg = Math.round(total / (values.length || 1));

  return (
    <ScreenShell title="Kontribusi anggota" showBack>
      <GroupPicker
        groups={groups}
        selectedGroup={group}
        onSelect={(next) => setGroupId(next.id)}
      />

      <Segments
        choices={['Setoran', 'Kewajiban']}
        value={metric}
        change={setMetric}
      />

      <Panel style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>
          Total {isDeposit ? 'setoran' : 'kewajiban'} grup
        </Text>
        <Text style={styles.summaryAmount}>{money(total)}</Text>
        <Badge>Rata-rata {money(avg)} / anggota</Badge>
      </Panel>

      <Text style={styles.sectionTitle}>Rincian per anggota</Text>

      <View style={styles.list}>
        {values.map((v) => {
          const pct = Math.min(100, Math.round((v.value / maxVal) * 100));
          return (
            <Row
              key={v.name}
              icon={
                <Avatar
                  name={v.name}
                  tone={personTone(v.name)}
                  size={32}
                  fontSize={11}
                />
              }
              title={v.name}
              detail={
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${pct}%` }]} />
                </View>
              }
              end={<Text style={styles.amount}>{money(v.value)}</Text>}
              action={
                isDeposit
                  ? undefined
                  : () => {
                      setSelectedMember(v.name);
                      router.push('/member');
                    }
              }
            />
          );
        })}
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    borderRadius: 24,
    padding: 20,
    gap: 6,
  },
  summaryLabel: {
    fontSize: 14,
    color: Palette.ink,
  },
  summaryAmount: {
    fontSize: 26,
    fontWeight: '700',
    color: Palette.ink,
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
  progressTrack: {
    height: 8,
    width: '100%',
    borderRadius: 999,
    backgroundColor: Palette.divider,
    overflow: 'hidden',
    marginTop: 4,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: Palette.primaryBright,
  },
  amount: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.ink,
  },
});
