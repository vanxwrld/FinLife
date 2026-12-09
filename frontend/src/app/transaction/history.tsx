import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import {
  Badge,
  Banner,
  IconTile,
  Row,
  Segments,
  SyncStatusPill,
} from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import { dateText, money } from '@/utils/format';

export default function TransactionHistoryScreen() {
  const {
    tx,
    group,
    filter,
    setFilter,
    offline,
    pending,
    lastSync,
    setGroupId,
    setSelectedTxId,
  } = useFinLife();

  const list = tx
    .filter((t) => t.group === group.id && (filter === 'Semua' || filter === t.kind))
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <ScreenShell title="Riwayat transaksi" showBack>
      <SyncStatusPill
        offline={offline}
        pendingCount={pending.length}
        lastSync={lastSync}
        onPress={() => router.push('/queue')}
      />

      {offline && (
        <Banner tone="amber" icon="offline" onClick={() => router.push('/queue')}>
          Riwayat offline · Lihat antrean
        </Banner>
      )}

      <Segments
        choices={['Semua', 'Setoran', 'Pengeluaran']}
        value={filter}
        change={setFilter}
      />

      {list.length ? (
        <View style={styles.list}>
          {list.map((t) => {
            const isDeposit = t.kind === 'Setoran';
            return (
              <Row
                key={t.id}
                dim={t.deleted}
                title={t.title}
                detail={`${t.deleted ? 'Dihapus' : 'Dicatat'} ${t.who} · ${dateText(t.date)}`}
                icon={
                  <IconTile
                    icon={t.deleted ? 'deleted' : isDeposit ? 'deposit' : 'expense'}
                    tone={t.deleted ? 'gray' : isDeposit ? 'mint' : 'red'}
                    size={42}
                  />
                }
                end={
                  <View style={styles.endCol}>
                    <Text
                      style={[
                        styles.amount,
                        {
                          color: t.deleted
                            ? Palette.ink
                            : isDeposit
                              ? Palette.mintText
                              : Palette.redText,
                        },
                      ]}>
                      {isDeposit ? '+' : '−'}
                      {money(t.amount)}
                    </Text>
                    {t.sync === 'pending' ? (
                      <Badge tone="amber">Menunggu</Badge>
                    ) : t.edited && !t.deleted ? (
                      <Badge tone="amber">Diedit</Badge>
                    ) : null}
                  </View>
                }
                action={() => {
                  setGroupId(t.group);
                  setSelectedTxId(t.id);
                  router.push(`/transaction/${t.id}`);
                }}
              />
            );
          })}
        </View>
      ) : (
        <Banner>Belum ada transaksi untuk filter ini.</Banner>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 8,
  },
  endCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  amount: {
    fontSize: 14,
    fontWeight: '700',
  },
});
