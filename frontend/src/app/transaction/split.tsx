import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Banner, Button, Details, Row } from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import { money } from '@/utils/format';

export default function TransactionSplitScreen() {
  const { currentTx } = useFinLife();

  if (!currentTx) {
    return (
      <ScreenShell title="Rincian nominal masing-masing" showBack>
        <Banner>Transaksi tidak ditemukan.</Banner>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell title="Rincian nominal masing-masing" showBack>
      <Row
        title={currentTx.title}
        end={<Text style={styles.total}>{money(currentTx.amount)}</Text>}
      />

      <Details
        rows={Object.entries(currentTx.split ?? {}).map(([name, val]) => [
          name,
          money(val),
        ])}
      />

      <Button tone="soft" onClick={() => router.back()}>
        Kembali ke detail transaksi
      </Button>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  total: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.ink,
  },
});
