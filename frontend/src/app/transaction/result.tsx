import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import {
  Banner,
  Button,
  Details,
  FinishHero,
  TextLink,
} from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import { dateText, money } from '@/utils/format';

export default function TransactionResultScreen() {
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  const isStored = kind === 'stored';

  const { currentTx, group, stats, startDraft } = useFinLife();

  if (!currentTx) {
    return (
      <ScreenShell title="Ringkasan transaksi" showBack>
        <Banner>Transaksi tidak ditemukan.</Banner>
      </ScreenShell>
    );
  }

  const title = isStored
    ? 'Transaksi disimpan lokal'
    : `Ringkasan ${currentTx.kind.toLowerCase()}`;
  const isDeposit = currentTx.kind === 'Setoran';

  return (
    <ScreenShell title={title} showBack>
      <FinishHero
        title={isStored ? 'Transaksi tersimpan di perangkat' : `${currentTx.kind} tersimpan`}
        subtitle={
          <Text
            style={[
              styles.amount,
              { color: isDeposit ? Palette.mintText : Palette.redText },
            ]}>
            {isDeposit ? '+' : '−'} {money(currentTx.amount)}
          </Text>
        }
      />

      <Details
        rows={[
          ['Grup', group.name],
          [isDeposit ? 'Disetor oleh' : 'Dibayar oleh', currentTx.who],
          ['Tanggal', dateText(currentTx.date, true)],
          ['Keterangan', currentTx.title],
          ['Saldo kas grup', money(stats.balance)],
          ['Total setoran grup', money(stats.deposited)],
        ]}
      />

      {isStored ? (
        <>
          <Button onClick={() => router.replace('/queue')}>Lihat antrean</Button>
          <Button
            tone="soft"
            onClick={() => {
              router.dismissAll();
              router.replace('/(tabs)');
            }}>
            Kembali ke beranda
          </Button>
        </>
      ) : (
        <>
          <Button onClick={() => router.replace('/group')}>Kembali ke grup</Button>
          <Button
            tone="soft"
            onClick={() => {
              const mode = isDeposit ? 'deposit' : 'expense';
              if (startDraft(mode)) {
                router.replace(`/transaction/form?mode=${mode}`);
              }
            }}>
            Catat lagi
          </Button>
          {isDeposit && (
            <TextLink
              text="Lihat ringkasan setoran grup ›"
              onPress={() => router.replace('/analytics/contributions')}
            />
          )}
        </>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  amount: {
    fontSize: 30,
    fontWeight: '700',
  },
});
