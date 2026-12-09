import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AuthBackground } from '@/components/AuthBackground';
import { BrandLogo } from '@/components/BrandLogo';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';

export default function SplashScreenRoute() {
  const { hydrated, session } = useFinLife();

  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      if (session) {
        router.replace('/(tabs)');
      } else {
        router.replace('/(auth)/welcome');
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [hydrated, session]);

  return (
    <AuthBackground centerContent>
      <View style={styles.center}>
        <BrandLogo />
        <Text style={styles.title}>FinLife</Text>
        <Text style={styles.subtitle}>Urunan bareng, tanpa ribet.</Text>
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingVertical: 40,
  },
  title: {
    fontSize: 36,
    fontWeight: '700',
    color: Palette.ink,
  },
  subtitle: {
    fontSize: 15,
    color: Palette.muted,
  },
});
