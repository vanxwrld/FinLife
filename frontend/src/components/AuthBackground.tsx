import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Palette } from '@/constants/theme';

export function AuthBackground({
  children,
  showBack = false,
  onBack,
  centerContent = false,
}: {
  children: ReactNode;
  showBack?: boolean;
  onBack?: () => void;
  centerContent?: boolean;
}) {
  return (
    <View style={styles.root}>
      {/* Decorative translucent blobs matching Figma auth screens */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={styles.blobMint} />
        <View style={styles.blobBlueLeft} />
        <View style={styles.blobBlueRight} />
      </View>

      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              centerContent && styles.centerContent,
            ]}
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.inner}>
              {showBack && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Kembali"
                  onPress={onBack ?? (() => router.back())}
                  style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}>
                  <Feather name="chevron-left" size={20} color={Palette.ink} />
                </Pressable>
              )}
              {children}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.bgAuth,
    overflow: 'hidden',
  },
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
  },
  centerContent: {
    justifyContent: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: 512,
    alignSelf: 'center',
    gap: 18,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: Palette.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#12172b',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  pressed: {
    opacity: 0.75,
  },
  blobMint: {
    position: 'absolute',
    top: -90,
    right: -70,
    width: 260,
    height: 260,
    borderRadius: 999,
    backgroundColor: '#2ED8A3',
    opacity: 0.22,
  },
  blobBlueLeft: {
    position: 'absolute',
    top: 40,
    left: -70,
    width: 220,
    height: 220,
    borderRadius: 999,
    backgroundColor: '#3B5BDB',
    opacity: 0.14,
  },
  blobBlueRight: {
    position: 'absolute',
    top: 330,
    right: -60,
    width: 180,
    height: 180,
    borderRadius: 999,
    backgroundColor: '#3B5BDB',
    opacity: 0.08,
  },
});
