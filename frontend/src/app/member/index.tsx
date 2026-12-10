import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  Avatar,
  Button,
  Details,
  ErrorAlert,
  IconTile,
  MemberStatusBadge,
  Row,
} from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import { dateText, money, personTone } from '@/utils/format';

export default function MemberDetailScreen() {
  const {
    selectedMember,
    stats,
    setGroupId,
    setSelectedTxId,
    sendReminder,
  } = useFinLife();

  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const m = stats.members.find((n) => n.name === selectedMember);
  const expenses = stats.costs.filter((t) => Boolean(t.split?.[selectedMember]));

  return (
    <ScreenShell title={selectedMember || 'Anggota'} showBack>
      <Row
        title={selectedMember}
        icon={
          <Avatar
            name={selectedMember}
            tone={personTone(selectedMember)}
            size={56}
            fontSize={16}
          />
        }
        end={<MemberStatusBadge balance={m?.balance ?? 0} />}
      />

      <Details
        rows={[
          ['Total kewajiban', money(m?.due ?? 0)],
          ['Sudah disetor', money(m?.paid ?? 0)],
        ]}
      />

      <Text style={styles.sectionTitle}>Rincian pengeluaran</Text>

      <View style={styles.list}>
        {expenses.map((t) => (
          <Row
            key={t.id}
            title={t.title}
            icon={<IconTile icon="expense" tone="red" />}
            detail={`${t.custom ? 'Nominal sendiri' : 'Bagi rata'} · ${dateText(t.date)}`}
            end={
              <Text style={styles.amount}>
                {money(t.split?.[selectedMember] ?? 0)}
              </Text>
            }
            action={() => {
              setGroupId(t.group);
              setSelectedTxId(t.id);
              router.push(`/transaction/${t.id}`);
            }}
          />
        ))}
      </View>

      <ErrorAlert message={error} />

      {(m?.balance ?? 0) < 0 && (
        <Button
          disabled={sending}
          onClick={async () => {
            if (sending) return;
            setError('');
            setSending(true);
            try {
              const res = await sendReminder(selectedMember);
              if (!res.ok) {
                setError(res.error);
                return;
              }
              router.push('/member/reminded');
            } finally {
              setSending(false);
            }
          }}>
          {sending ? 'Mengirim...' : 'Kirim pengingat'}
        </Button>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.ink,
    marginTop: 4,
  },
  list: {
    gap: 8,
  },
  amount: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.ink,
  },
});
