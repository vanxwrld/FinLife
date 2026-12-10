import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Banner, Button, ErrorAlert, Row } from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import { money } from '@/utils/format';

export default function TransactionRemoveScreen() {
  const { currentTx, deleteTransaction } = useFinLife();
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState('');

  if (!currentTx) {
    return (
      <ScreenShell title="Konfirmasi hapus" showBack>
        <Banner>Transaksi tidak ditemukan.</Banner>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell title="Konfirmasi hapus" showBack>
      <Banner tone="red">
        Hapus {currentTx.kind.toLowerCase()} ini? Saldo dan kewajiban grup akan
        dihitung ulang.
      </Banner>

      <Row
        title={currentTx.title}
        end={<Text style={styles.total}>{money(currentTx.amount)}</Text>}
      />

      <ErrorAlert message={error} />

      <Button
        tone="red"
        disabled={removing}
        onClick={async () => {
          if (removing) return;
          setError('');
          setRemoving(true);
          try {
            if (await deleteTransaction(currentTx.id)) {
              router.replace('/transaction/history');
            } else {
              setError('Gagal menghapus transaksi. Periksa izin atau koneksimu.');
            }
          } finally {
            setRemoving(false);
          }
        }}>
        {removing ? 'Menghapus...' : `Ya, hapus ${currentTx.kind.toLowerCase()}`}
      </Button>

      <Button tone="soft" onClick={() => router.back()}>
        Batal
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
