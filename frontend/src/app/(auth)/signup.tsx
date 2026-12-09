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
import { Palette, Tones } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';

export default function SignupScreen() {
  const { signup } = useFinLife();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [confirmMessage, setConfirmMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSignup = async () => {
    if (submitting) return;
    setError('');
    setConfirmMessage('');
    setSubmitting(true);
    try {
      const result = await signup({ name, username, email, password });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (result.needsConfirmation) {
        setConfirmMessage(
          'Akun dibuat! Cek kotak masuk emailmu untuk konfirmasi sebelum masuk.'
        );
        return;
      }
      router.replace('/(tabs)/groups');
    } finally {
      setSubmitting(false);
    }
  };

  const cleanUser = username.trim().toLowerCase();
  const suggestions = [`${cleanUser}_`, `${cleanUser}26`, `${cleanUser}.id`];

  return (
    <AuthBackground showBack>
      <BrandLogo />
      <View style={styles.titleBlock}>
        <Text style={styles.title}>Buat akun</Text>
        <Text style={styles.subtitle}>Mulai catat keuangan bareng temanmu.</Text>
      </View>

      <View style={styles.form}>
        <Field label="Nama lengkap">
          <InputBox
            value={name}
            onChangeText={setName}
            placeholder="Alifatuz"
            autoCapitalize="words"
          />
        </Field>

        <Field label="Username">
          <InputBox
            value={username}
            onChangeText={setUsername}
            placeholder="alifatuz"
            autoCapitalize="none"
          />
        </Field>

        {error.startsWith('Username sudah') && cleanUser ? (
          <View style={styles.suggestRow}>
            <Text style={styles.suggestLabel}>Coba:</Text>
            {suggestions.map((item) => (
              <Pressable
                key={item}
                onPress={() => {
                  setUsername(item);
                  setError('');
                }}
                style={styles.suggestChip}>
                <Text style={styles.suggestChipText}>@{item}</Text>
              </Pressable>
            ))}
          </View>
        ) : username ? (
          <Text style={styles.helperMint}>
            Dipakai teman untuk mengundangmu ke grup.
          </Text>
        ) : null}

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

        {confirmMessage ? <Banner tone="mint">{confirmMessage}</Banner> : null}

        <ErrorAlert message={error} />

        <Button disabled={submitting} onClick={handleSignup}>
          {submitting ? 'Mendaftar...' : 'Buat akun'}
        </Button>
      </View>

      <View style={styles.footer}>
        <TextLink
          text="Sudah punya akun? Masuk"
          onPress={() => router.push('/(auth)/login')}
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
  suggestRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  suggestLabel: {
    fontSize: 14,
    color: Palette.ink,
  },
  suggestChip: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: Tones.blue.bg,
    justifyContent: 'center',
  },
  suggestChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: Tones.blue.fg,
  },
  helperMint: {
    fontSize: 13,
    color: Palette.mintText,
  },
  footer: {
    alignItems: 'center',
    gap: 4,
  },
});
