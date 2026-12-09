import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AuthBackground } from '@/components/AuthBackground';
import { BrandLogo } from '@/components/BrandLogo';
import {
  Banner,
  Button,
  ErrorAlert,
  Field,
  InputBox,
  PasswordInput,
} from '@/components/FinLifeUI';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';

const RESEND_COOLDOWN_SECONDS = 30;

export default function ResetScreen() {
  const { confirmPasswordReset, requestPasswordReset, resetEmail } = useFinLife();
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleSubmit = async () => {
    if (submitting) return;
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const result = await confirmPasswordReset({ otp, password, confirm });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.replace('/(auth)/login');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (resending || cooldown > 0 || !resetEmail) return;
    setError('');
    setInfo('');
    setResending(true);
    try {
      const result = await requestPasswordReset(resetEmail);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setInfo(`Kode OTP baru telah dikirim ke ${resetEmail}.`);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthBackground showBack>
      <BrandLogo />
      <View style={styles.titleBlock}>
        <Text style={styles.title}>Buat kata sandi baru</Text>
        <Text style={styles.subtitle}>
          Masukkan kode OTP 6 digit yang dikirim ke {resetEmail || 'emailmu'} lalu
          atur kata sandi baru.
        </Text>
      </View>

      <View style={styles.form}>
        <Field label="Kode Verifikasi (OTP)">
          <InputBox
            value={otp}
            onChangeText={(text) => setOtp(text.replace(/[^\d]/g, '').slice(0, 6))}
            keyboardType="number-pad"
            maxLength={6}
            placeholder="000000"
            inputStyle={styles.otpInput}
          />
        </Field>

        <Banner>Cek kotak masuk atau folder spam email untuk melihat kode 6 digit.</Banner>

        <PasswordInput
          label="Kata sandi baru"
          value={password}
          onChangeText={setPassword}
        />
        <PasswordInput
          label="Ulangi kata sandi"
          placeholder="Ulangi kata sandi"
          value={confirm}
          onChangeText={setConfirm}
        />

        {info ? <Banner tone="mint">{info}</Banner> : null}
        <ErrorAlert message={error} />

        <Button disabled={submitting} onClick={handleSubmit}>
          {submitting ? 'Menyimpan...' : 'Simpan kata sandi'}
        </Button>

        <Button
          tone="soft"
          disabled={resending || cooldown > 0 || !resetEmail}
          onClick={handleResend}>
          {resending
            ? 'Mengirim ulang...'
            : cooldown > 0
              ? `Kirim ulang kode (${cooldown} dtk)`
              : 'Kirim ulang kode'}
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
  otpInput: {
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 10,
  },
});
