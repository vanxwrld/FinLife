import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Banner, Button, FinishHero, Panel } from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import { money, signedMoney } from '@/utils/format';

export default function GroupCreatedScreen() {
  const { group, stats, myBalance } = useFinLife();

  return (
    <ScreenShell title="Grup dibuat" showBack>
      <FinishHero title="Grup berhasil dibuat" subtitle={group.name} />

      <Panel style={styles.balanceCard}>
        <View style={styles.col}>
          <Text style={styles.labelMuted}>Saldo kas grup</Text>
          <Text style={styles.valueInk} numberOfLines={1} adjustsFontSizeToFit>
            {money(stats.balance)}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.col}>
          <Text style={styles.labelMint}>Saldo saya</Text>
          <Text style={styles.valueMint} numberOfLines={1} adjustsFontSizeToFit>
            {signedMoney(myBalance)}
          </Text>
        </View>
      </Panel>

      {group.inviteCode ? (
        <Banner tone="blue">Kode undangan grup: {group.inviteCode}</Banner>
      ) : null}

      <Button onClick={() => router.push('/group/invite')}>Undang anggota</Button>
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
  balanceCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    padding: 18,
  },
  col: {
    flex: 1,
    minWidth: 0,
  },
  divider: {
    width: 1,
    height: 40,
    backgroundColor: '#dde2f3',
  },
  labelMuted: {
    fontSize: 12,
    color: Palette.muted,
  },
  valueInk: {
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '700',
    color: Palette.ink,
    marginTop: 2,
  },
  labelMint: {
    fontSize: 12,
    fontWeight: '500',
    color: '#125d47',
  },
  valueMint: {
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '700',
    color: '#125d47',
    marginTop: 2,
  },
});
