import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  Avatar,
  Badge,
  Banner,
  ErrorAlert,
  Field,
  GroupPicker,
  InputBox,
  Row,
} from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import type { UserProfile } from '@/types/finlife';

export default function InviteMemberScreen() {
  const {
    groups,
    group,
    setGroupId,
    searchInviteUsers,
    inviteUserToGroup,
  } = useFinLife();

  const [search, setSearch] = useState('');
  const [matches, setMatches] = useState<UserProfile[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');

  const cleanSearch = search.replace(/^@/, '').trim();
  const visibleMatches = cleanSearch ? matches : [];

  useEffect(() => {
    if (!cleanSearch || !group.id) {
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      setSearching(true);
      searchInviteUsers(cleanSearch, group.id)
        .then((res) => {
          if (active) setMatches(res);
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [cleanSearch, group.id, searchInviteUsers]);

  const handleInvite = async (target: UserProfile) => {
    setError('');
    const res = await inviteUserToGroup(group.id, target);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.replace('/group/invited');
  };

  return (
    <ScreenShell title="Undang anggota" showBack>
      <GroupPicker
        groups={groups}
        selectedGroup={group}
        onSelect={(next) => setGroupId(next.id)}
      />

      {group.inviteCode ? (
        <Banner tone="blue">Kode undangan grup: {group.inviteCode}</Banner>
      ) : null}

      <Field label="Cari username atau nama">
        <InputBox
          value={search}
          onChangeText={setSearch}
          placeholder="Contoh: @sari"
          autoCapitalize="none"
        />
      </Field>

      <Text style={styles.muted}>
        Cari teman berdasarkan username untuk mengirim undangan langsung ke notifikasi
        akunnya, atau bagikan kode undangan grup di atas.
      </Text>

      <ErrorAlert message={error} />

      <View style={styles.list}>
        {visibleMatches.map((u) => (
          <Row
            key={u.id}
            icon={<Avatar name={u.name} />}
            title={u.name}
            detail={`@${u.username}`}
            end={<Badge>Undang</Badge>}
            action={() => void handleInvite(u)}
          />
        ))}
      </View>

      {Boolean(cleanSearch) && !searching && !visibleMatches.length && (
        <Text style={styles.emptyText}>Tidak ada pengguna yang bisa diundang.</Text>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  muted: {
    fontSize: 14,
    color: Palette.muted,
  },
  list: {
    gap: 8,
  },
  emptyText: {
    fontSize: 14,
    color: Palette.ink,
  },
});
