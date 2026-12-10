import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import {
  Badge,
  Banner,
  Button,
  ErrorAlert,
  IconTile,
  Panel,
  Row,
} from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import { money } from '@/utils/format';

export default function QueueScreen() {
  const {
    simulate,
    setSimulate,
    offline,
    pending,
    failedCount,
    sentCount,
    syncing,
    syncError,
    setGroupId,
    setSelectedTxId,
    retrySyncNow,
  } = useFinLife();

  const [error, setError] = useState('');

  const handleRetry = async () => {
    setError('');
    const err = await retrySyncNow();
    if (err) setError(err);
  };

  return (
    <ScreenShell title="Antrean sinkronisasi" showBack>
      <ErrorAlert message={error || syncError} />

      <Text style={styles.muted}>
        Status antrean data lokal sebelum disinkronkan ke server.
      </Text>

      <Row
        title="Simulasikan mode offline"
        detail={simulate ? 'Aktif: data disimpan di perangkat' : 'Nonaktif'}
        icon={<IconTile icon="offline" tone="amber" />}
        end={
          <Switch
            accessibilityLabel="Simulasikan mode offline"
            value={simulate}
            onValueChange={setSimulate}
            trackColor={{ false: Palette.switchOff, true: Palette.switchOn }}
            thumbColor={Palette.white}
          />
        }
      />

      <View style={styles.statRow}>
        {[
          {
            label: 'Menunggu',
            count: pending.length - failedCount,
            color: Palette.amberText,
          },
          {
            label: 'Terkirim',
            count: sentCount,
            color: Palette.mintText,
          },
          {
            label: 'Gagal',
            count: failedCount,
            color: Palette.redText,
          },
        ].map((item) => (
          <Panel key={item.label} style={styles.statBox}>
            <Text style={styles.statLabel}>{item.label}</Text>
            <Text style={[styles.statNumber, { color: item.color }]}>{item.count}</Text>
          </Panel>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Antrian pengiriman</Text>

      {syncing && <Banner>Menyinkronkan ke server…</Banner>}

      {pending.map((t) => (
        <Row
          key={t.id}
          icon={<IconTile icon="pending" tone="amber" />}
          title={t.title}
          detail={money(t.amount)}
          end={
            <Badge tone={t.sync === 'failed' ? 'red' : 'amber'}>
              {t.sync === 'failed' ? 'Gagal' : 'Menunggu'}
            </Badge>
          }
          action={() => {
            setGroupId(t.group);
            setSelectedTxId(t.id);
            router.push(`/transaction/${t.id}`);
          }}
        />
      ))}

      {!pending.length && (
        <Banner tone={sentCount ? 'mint' : 'blue'}>
          {sentCount
            ? 'Semua transaksi tersinkron ke server'
            : 'Tidak ada transaksi dalam antrean.'}
        </Banner>
      )}

      <Button disabled={syncing || !pending.length} onClick={handleRetry}>
        {failedCount ? 'Coba kirim ulang semua' : '↑ Kirim sekarang'}
      </Button>

      {offline && (
        <Text style={styles.offlineHint}>
          Antrean diproses otomatis saat koneksi kembali dan simulasi dimatikan.
        </Text>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  muted: {
    fontSize: 14,
    color: Palette.muted,
  },
  statRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statBox: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  statLabel: {
    fontSize: 13,
    color: Palette.muted,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '700',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.ink,
    marginTop: 4,
  },
  offlineHint: {
    fontSize: 13,
    color: Palette.muted,
    textAlign: 'center',
  },
});
