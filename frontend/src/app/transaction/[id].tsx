import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import {
  Badge,
  Banner,
  Button,
  Details,
  IconTile,
  Panel,
} from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import { dateText, money } from '@/utils/format';

export default function TransactionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tx, currentTx, group, profile, userId, startDraft, setSelectedTxId } = useFinLife();

  const item = tx.find((t) => t.id === id) ?? currentTx;

  if (!item) {
    return (
      <ScreenShell title="Detail transaksi" showBack>
        <Banner>Transaksi tidak ditemukan.</Banner>
      </ScreenShell>
    );
  }

  const isOwner = item.createdById
    ? item.createdById === userId
    : item.who === profile.name;
  const locked = !isOwner || Boolean(item.deleted);
  const isDeposit = item.kind === 'Setoran';

  return (
    <ScreenShell title="Detail transaksi" showBack>
      <Panel style={styles.heroPanel}>
        <IconTile
          icon={isDeposit ? 'deposit' : 'expense'}
          tone={isDeposit ? 'mint' : 'red'}
        />
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.amount}>{money(item.amount)}</Text>
        {item.edited && <Badge tone="amber">Diedit</Badge>}
      </Panel>

      <Details
        rows={[
          ['Grup', group.name],
          ['Jenis', item.kind],
          ['Dicatat oleh', item.who],
          ['Tanggal', dateText(item.date, true)],
          ...(item.split
            ? [
                [
                  'Pembagian',
                  item.custom ? 'Nominal sendiri' : 'Bagi rata',
                ] as [string, string],
              ]
            : []),
        ]}
      />

      {item.split && (
        <Button
          tone="soft"
          onClick={() => {
            setSelectedTxId(item.id);
            router.push('/transaction/split');
          }}>
          Lihat rincian pembagian
        </Button>
      )}

      {locked ? (
        <Banner tone="amber">
          {item.deleted
            ? 'Transaksi ini sudah dihapus.'
            : 'Transaksi ini hanya bisa dikoreksi oleh pencatatnya.'}
        </Banner>
      ) : (
        <>
          <Button
            onClick={() => {
              const mode = isDeposit ? 'deposit' : 'expense';
              if (startDraft(mode, item)) {
                router.push('/transaction/form?mode=edit');
              }
            }}>
            Koreksi transaksi
          </Button>
          <Button
            tone="red"
            onClick={() => {
              setSelectedTxId(item.id);
              router.push('/transaction/remove');
            }}>
            Hapus {item.kind.toLowerCase()}
          </Button>
        </>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  heroPanel: {
    alignItems: 'center',
    gap: 8,
    padding: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: Palette.ink,
    textAlign: 'center',
  },
  amount: {
    fontSize: 28,
    fontWeight: '700',
    color: Palette.ink,
  },
});
