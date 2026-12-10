import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  Avatar,
  Badge,
  Banner,
  Button,
  ErrorAlert,
  Field,
  InputBox,
  Row,
} from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import { personTone } from '@/utils/format';

export default function GroupSettingsScreen() {
  const { group, userId, updateGroup, deleteGroup, removeGroupMember } = useFinLife();

  const [name, setName] = useState(group.name);
  const [description, setDescription] = useState(group.description ?? '');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!group.id) {
    return (
      <ScreenShell title="Pengaturan grup" showBack>
        <Banner>Grup tidak ditemukan.</Banner>
      </ScreenShell>
    );
  }

  if (!group.admin) {
    return (
      <ScreenShell title="Pengaturan grup" showBack>
        <Banner tone="amber">
          Hanya admin grup yang dapat mengubah pengaturan atau mengelola anggota.
        </Banner>
        <Button tone="soft" onClick={() => router.back()}>
          Kembali
        </Button>
      </ScreenShell>
    );
  }

  const handleSave = async () => {
    if (saving) return;
    setError('');
    setInfo('');
    setSaving(true);
    try {
      const res = await updateGroup(group.id, name, description);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setInfo('Informasi grup berhasil diperbarui.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveMember = async (memberId: string, memberName: string) => {
    if (removingId) return;
    setError('');
    setInfo('');
    setRemovingId(memberId);
    try {
      const res = await removeGroupMember(group.id, memberId);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setInfo(`${memberName} dikeluarkan dari grup.`);
    } finally {
      setRemovingId('');
    }
  };

  const handleDeleteGroup = async () => {
    if (deleting) return;
    setError('');
    setDeleting(true);
    try {
      const res = await deleteGroup(group.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.dismissAll();
      router.replace('/(tabs)/groups');
    } finally {
      setDeleting(false);
    }
  };

  const members = group.memberList ?? [];

  return (
    <ScreenShell title="Pengaturan grup" showBack>
      <View style={styles.section}>
        <Field label="Nama grup">
          <InputBox
            value={name}
            onChangeText={setName}
            placeholder="Nama grup"
            maxLength={50}
          />
        </Field>

        <Field label="Deskripsi">
          <InputBox
            value={description}
            onChangeText={setDescription}
            placeholder="Deskripsi grup"
            multiline
          />
        </Field>

        {info ? <Banner tone="mint">{info}</Banner> : null}
        <ErrorAlert message={error} />

        <Button disabled={saving} onClick={handleSave}>
          {saving ? 'Menyimpan...' : 'Simpan info grup'}
        </Button>
      </View>

      <Text style={styles.sectionTitle}>Kelola anggota ({members.length})</Text>

      <View style={styles.list}>
        {members.map((m) => {
          const isSelf = m.id === userId;
          return (
            <Row
              key={m.id}
              title={m.name}
              detail={`@${m.username} · ${m.role === 'admin' ? 'Admin' : 'Anggota'}`}
              icon={
                <Avatar
                  name={m.name}
                  tone={personTone(m.name)}
                  size={32}
                  fontSize={11}
                />
              }
              end={
                isSelf ? (
                  <Badge>Kamu</Badge>
                ) : (
                  <Badge tone="red">
                    {removingId === m.id ? 'Menghapus...' : 'Keluarkan'}
                  </Badge>
                )
              }
              action={
                isSelf ? undefined : () => void handleRemoveMember(m.id, m.name)
              }
            />
          );
        })}
      </View>

      <Text style={styles.sectionTitle}>Zona berbahaya</Text>

      {!confirmDelete ? (
        <Button tone="red" onClick={() => setConfirmDelete(true)}>
          Hapus grup
        </Button>
      ) : (
        <View style={styles.section}>
          <Banner tone="red">
            Menghapus grup akan menghapus seluruh riwayat transaksi dan anggota di grup
            ini secara permanen.
          </Banner>
          <Button tone="red" disabled={deleting} onClick={handleDeleteGroup}>
            {deleting ? 'Menghapus...' : 'Ya, hapus grup ini'}
          </Button>
          <Button tone="soft" disabled={deleting} onClick={() => setConfirmDelete(false)}>
            Batal
          </Button>
        </View>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.ink,
    marginTop: 8,
  },
  list: {
    gap: 8,
  },
});
