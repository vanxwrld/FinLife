import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Avatar, Banner, Button, ErrorAlert, Panel } from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette, type Tone } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';

export default function InvitationScreen() {
  const {
    invitationPreview,
    groups,
    setGroupId,
    acceptInvitation,
    rejectInvitation,
  } = useFinLife();

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!invitationPreview) {
    return (
      <ScreenShell title="Undangan grup" showBack>
        <Banner>Undangan grup tidak ditemukan.</Banner>
        <Button onClick={() => router.back()}>Kembali</Button>
      </ScreenShell>
    );
  }

  const existing = groups.find((g) => g.id === invitationPreview.id);
  const avatarNames = invitationPreview.member_names.slice(0, 4);

  const handleAccept = async () => {
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await acceptInvitation(
        invitationPreview.id,
        invitationPreview.notice_id
      );
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.replace('/invitation/accepted');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    await rejectInvitation(invitationPreview.notice_id);
    router.replace('/invitation/rejected');
  };

  return (
    <ScreenShell title="Undangan grup" showBack>
      <Panel style={styles.card}>
        <Avatar name={invitationPreview.name} size={72} fontSize={20} />
        <Text style={styles.title}>{invitationPreview.name}</Text>
        <Text style={styles.muted}>
          {invitationPreview.creator_name} mengundangmu bergabung
        </Text>

        {avatarNames.length > 0 && (
          <View style={styles.avatarStack}>
            {avatarNames.map((memberName, idx) => (
              <View
                key={`${memberName}-${idx}`}
                style={[styles.stackedItem, idx > 0 && styles.overlap]}>
                <Avatar
                  name={memberName}
                  size={32}
                  fontSize={11}
                  tone={(['blue', 'mint', 'violet', 'amber'] as Tone[])[idx % 4]}
                />
              </View>
            ))}
          </View>
        )}
        <Text style={styles.muted}>{invitationPreview.member_count} anggota</Text>
      </Panel>

      <ErrorAlert message={error} />

      {existing || invitationPreview.already_member ? (
        <Button
          onClick={() => {
            setGroupId(invitationPreview.id);
            router.replace('/group');
          }}>
          Buka detail grup
        </Button>
      ) : (
        <>
          <Button disabled={submitting} onClick={handleAccept}>
            {submitting ? 'Bergabung...' : 'Terima undangan'}
          </Button>
          <Button tone="soft" disabled={submitting} onClick={handleReject}>
            Tolak
          </Button>
        </>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: 10,
    padding: 28,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: Palette.ink,
    textAlign: 'center',
  },
  muted: {
    fontSize: 14,
    color: Palette.muted,
    textAlign: 'center',
  },
  avatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  stackedItem: {
    borderRadius: 999,
    borderWidth: 2,
    borderColor: Palette.white,
  },
  overlap: {
    marginLeft: -6,
  },
});
