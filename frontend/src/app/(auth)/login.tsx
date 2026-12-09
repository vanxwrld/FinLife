import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AuthBackground } from '@/components/AuthBackground';
import { BrandLogo } from '@/components/BrandLogo';
import {
  Banner,
  Button,
  ErrorAlert,
  Field,
  InputBox,
  PasswordInput,
  TextLink,
} from '@/components/FinLifeUI';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';

export default function LoginScreen() {
  const { resetDone, login } = useFinLife();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const result = await login(email, password);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.replace('/(tabs)');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthBackground>
      <BrandLogo />
      <View style={styles.titleBlock}>
        <Text style={styles.title}>Selamat datang</Text>
        <Text style={styles.subtitle}>Masuk untuk lanjut catat urunan.</Text>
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

        <PasswordInput value={password} onChangeText={setPassword} />

        <View style={styles.forgotWrap}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/(auth)/forgot')}
            style={styles.forgotBtn}>
            <Text style={styles.forgotText}>Lupa kata sandi?</Text>
          </Pressable>
        </View>

        {resetDone && (
          <Banner tone="mint">
            Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi barumu.
          </Banner>
        )}

        <ErrorAlert message={error} />

        <Button disabled={submitting} onClick={handleLogin}>
          {submitting ? 'Memproses...' : 'Masuk'}
        </Button>
      </View>

      <View style={styles.footer}>
        <TextLink
          text="Belum punya akun? Daftar"
          onPress={() => router.push('/(auth)/signup')}
        />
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
  forgotWrap: {
    alignItems: 'flex-end',
  },
  forgotBtn: {
    minHeight: 40,
    justifyContent: 'center',
  },
  forgotText: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.primary,
  },
  footer: {
    alignItems: 'center',
    gap: 4,
  },
});
