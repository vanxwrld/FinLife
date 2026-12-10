import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  Banner,
  Button,
  ErrorAlert,
  Field,
  InputBox,
} from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { useFinLife } from '@/context/FinLifeContext';

export default function EditProfileScreen() {
  const { profile, updateProfile } = useFinLife();
  const [name, setName] = useState(profile.name);
  const [username, setUsername] = useState(profile.username);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (saving) return;
    setError('');
    setSaved(false);
    setSaving(true);
    try {
      const res = await updateProfile({ name, username });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenShell title="Edit profil" showBack>
      <View style={styles.form}>
        <Field label="Nama lengkap">
          <InputBox
            value={name}
            onChangeText={setName}
            placeholder="Nama lengkap"
            autoCapitalize="words"
          />
        </Field>

        <Field label="Username">
          <InputBox
            value={username}
            onChangeText={setUsername}
            placeholder="username"
            autoCapitalize="none"
          />
        </Field>

        {saved && <Banner tone="mint">Profil berhasil diperbarui.</Banner>}
        <ErrorAlert message={error} />

        <Button disabled={saving} onClick={handleSave}>
          {saving ? 'Menyimpan...' : 'Simpan perubahan'}
        </Button>

        <Button tone="soft" onClick={() => router.back()}>
          Kembali
        </Button>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 12,
  },
});
