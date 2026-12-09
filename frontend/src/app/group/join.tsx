import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import {
  Banner,
  Button,
  ErrorAlert,
  Field,
  InputBox,
} from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';

export default function JoinGroupScreen() {
  const { previewInvitation } = useFinLife();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (submitting) return;
    setError('');
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      setError('Masukkan kode undangan.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await previewInvitation({ code: trimmed });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push('/invitation');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenShell title="Gabung dengan kode" showBack>
      <Text style={styles.muted}>Masukkan kode undangan dari temanmu.</Text>

      <Field label="Kode undangan">
        <InputBox
          value={code}
          onChangeText={(text) => setCode(text.toUpperCase())}
          placeholder="Contoh: A1B2C3D4"
          autoCapitalize="characters"
        />
      </Field>

      <Banner>Minta kode undangan 8 karakter dari admin atau anggota grupmu.</Banner>

      <ErrorAlert message={error} />

      <Button disabled={submitting} onClick={handleSubmit}>
        {submitting ? 'Mencari grup...' : 'Lihat undangan'}
      </Button>
      <Button tone="soft" onClick={() => router.back()}>
        Batal
      </Button>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  muted: {
    fontSize: 14,
    color: Palette.muted,
  },
});
