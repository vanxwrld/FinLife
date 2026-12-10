import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  Banner,
  Button,
  ErrorAlert,
  PasswordInput,
} from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { useFinLife } from '@/context/FinLifeContext';

export default function ChangePasswordScreen() {
  const { changePassword } = useFinLife();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (saving) return;
    setError('');
    setSaved(false);
    setSaving(true);
    try {
      const res = await changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSaved(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenShell title="Ubah kata sandi" showBack>
      <View style={styles.form}>
        <PasswordInput
          label="Kata sandi saat ini"
          placeholder="Masukkan kata sandi lama"
          value={currentPassword}
          onChangeText={setCurrentPassword}
        />

        <PasswordInput
          label="Kata sandi baru"
          placeholder="Minimal 8 karakter"
          value={newPassword}
          onChangeText={setNewPassword}
        />

        <PasswordInput
          label="Ulangi kata sandi baru"
          placeholder="Ulangi kata sandi baru"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />

        {saved && <Banner tone="mint">Kata sandi berhasil diperbarui.</Banner>}
        <ErrorAlert message={error} />

        <Button disabled={saving} onClick={handleSave}>
          {saving ? 'Menyimpan...' : 'Perbarui kata sandi'}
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
