import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import {
  Avatar,
  Badge,
  Button,
  HeroCard,
  IconTile,
  Row,
} from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import { dateText, money, personTone } from '@/utils/format';

export default function ContributionsScreen() {
  const { stats, setGroupId, setSelectedTxId } = useFinLife();

  const total = stats.deposited;
  const values = stats.members
    .map((m) => ({ name: m.name, value: m.paid }))
    .sort((a, b) => b.value - a.value);
  const maxVal = values[0]?.value || 1;
  const avg = Math.round(total / (values.length || 1));
  const latest = [...stats.deposits].sort((a, b) => b.date.localeCompare(a.date))[0];

  return (
    <ScreenShell title="Setoran grup" showBack>
      <HeroCard style={styles.heroRadius}>
        <Text style={styles.heroLabel}>Total setoran grup</Text>
        <Text style={styles.heroAmount}>{money(total)}</Text>
        <View style={styles.badgeWrap}>
          <Badge>Rata-rata {money(avg)} / anggota</Badge>
        </View>
      </HeroCard>

      {latest && (
        <Row
          icon={<IconTile icon="deposit" tone="mint" />}
          title="Setoran terbaru"
          detail={`${latest.who} · ${dateText(latest.date, true)}`}
          end={<Text style={styles.latestAmount}>+{money(latest.amount)}</Text>}
          action={() => {
            setGroupId(latest.group);
            setSelectedTxId(latest.id);
            router.push(`/transaction/${latest.id}`);
          }}
        />
      )}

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
            />
          );
        })}
      </View>

      <Button tone="soft" onClick={() => router.replace('/group')}>
        Kembali ke grup
      </Button>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  heroRadius: {
    borderRadius: 24,
    gap: 6,
  },
  heroLabel: {
    fontSize: 14,
    color: Palette.heroSubtitle,
  },
  heroAmount: {
    fontSize: 26,
    fontWeight: '700',
    color: Palette.white,
  },
  badgeWrap: {
    marginTop: 2,
  },
  latestAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.mintText,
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
