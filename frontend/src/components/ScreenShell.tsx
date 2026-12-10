import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Palette } from '@/constants/theme';

export function ScreenShell({
  title,
  children,
  showBack = false,
  onBack,
  hasTabBar = false,
}: {
  title?: string;
  children: ReactNode;
  showBack?: boolean;
  onBack?: () => void;
  hasTabBar?: boolean;
}) {
  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={hasTabBar ? ['top', 'left', 'right'] : ['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            hasTabBar ? styles.contentWithTab : styles.contentNoTab,
          ]}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.inner}>
            {title ? (
              <View style={styles.header}>
                {showBack && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Kembali"
                    onPress={onBack ?? (() => router.back())}
                    style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}>
                    <Feather name="chevron-left" size={20} color={Palette.ink} />
                  </Pressable>
                )}
                <Text style={styles.headerTitle} numberOfLines={1}>
                  {title}
                </Text>
              </View>
            ) : null}
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.bgApp,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flex: 1,
    backgroundColor: Palette.bgApp,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  contentWithTab: {
    paddingBottom: 120,
  },
  contentNoTab: {
    paddingBottom: 40,
  },
  inner: {
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
    gap: 12,
  },
  header: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 52,
    marginBottom: 4,
    position: 'relative',
  },
  backBtn: {
    position: 'absolute',
    left: 0,
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: Palette.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.ink,
    textAlign: 'center',
  },
});
