import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AuthBackground } from '@/components/AuthBackground';
import { BrandLogo } from '@/components/BrandLogo';
import { Button, ErrorAlert, Field, InputBox } from '@/components/FinLifeUI';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';

export default function ForgotScreen() {
  const { requestPasswordReset } = useFinLife();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const result = await requestPasswordReset(email);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push('/(auth)/reset');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthBackground showBack>
      <BrandLogo />
      <View style={styles.titleBlock}>
        <Text style={styles.title}>Lupa kata sandi</Text>
        <Text style={styles.subtitle}>
          Masukkan email terdaftar untuk menerima kode reset 6 digit.
        </Text>
      </View>

      <View style={styles.form}>
        <Field label="Email">
          <InputBox
            value={email}
            onChangeText={setEmail}
            placeholder="nama@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </Field>
        <ErrorAlert message={error} />
        <Button disabled={submitting} onClick={handleSubmit}>
          {submitting ? 'Mengirim...' : 'Kirim kode'}
        </Button>
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  titleBlock: {
    gap: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: Palette.ink,
  },
  subtitle: {
    fontSize: 14,
    color: Palette.muted,
  },
  form: {
    gap: 12,
  },
});
