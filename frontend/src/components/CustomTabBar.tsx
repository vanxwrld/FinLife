import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Tabs } from 'expo-router';
import { type ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Gradients, Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export function CustomTabBar({ state, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const { unreadCount, startDraft } = useFinLife();

  const currentRouteName = state.routes[state.index]?.name ?? 'index';

  const navigateByName = (routeName: string) => {
    const target = state.routes.find((r) => r.name === routeName);
    if (target) {
      navigateToTab(target.key);
    }
  };

  const handleCatatPress = () => {
    const ok = startDraft('deposit');
    if (ok) {
      router.push('/transaction/form?mode=deposit');
    } else {
      navigateByName('groups');
    }
  };

  const renderTab = (
    routeName: string,
    label: string,
    iconName: 'home' | 'users' | 'bell' | 'user',
    showBadge = false
  ) => {
    const active = currentRouteName === routeName;
    const color = active ? Palette.primary : Palette.navMuted;

    return (
      <Pressable
        key={routeName}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        onPress={() => navigateByName(routeName)}
        style={styles.tabItem}>
        <View style={styles.iconBox}>
          <Feather name={iconName} size={20} color={color} />
          {showBadge && unreadCount > 0 && <View style={styles.unreadDot} />}
        </View>
        <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
        {active && <View style={styles.activeDot} />}
      </Pressable>
    );
  };

  return (
    <View
      style={[
        styles.bar,
        { paddingBottom: Math.max(8, insets.bottom) },
      ]}>
      <View style={styles.inner}>
        {renderTab('index', 'Beranda', 'home')}
        {renderTab('groups', 'Grup', 'users')}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Catat setoran"
          onPress={handleCatatPress}
          style={({ pressed }) => [styles.fabSlot, pressed && styles.pressed]}>
          <View style={styles.fabBorder}>
            <LinearGradient
              colors={Gradients.fab}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.fabCircle}>
              <Feather name="plus" size={24} color={Palette.white} />
            </LinearGradient>
          </View>
          <Text style={[styles.tabLabel, styles.fabLabel]}>Catat</Text>
        </Pressable>

        {renderTab('notifications', 'Notifikasi', 'bell', true)}
        {renderTab('profile', 'Profil', 'user')}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Palette.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    shadowColor: '#12172b',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  inner: {
    flexDirection: 'row',
    maxWidth: 800,
    width: '100%',
    alignSelf: 'center',
  },
  tabItem: {
    flex: 1,
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 12,
    gap: 4,
  },
  iconBox: {
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  unreadDot: {
    position: 'absolute',
    top: -2,
    right: -5,
    width: 9,
    height: 9,
    borderRadius: 999,
    backgroundColor: Palette.unreadDot,
    borderWidth: 1.5,
    borderColor: Palette.white,
  },
  tabLabel: {
    fontSize: 12,
    color: Palette.muted,
  },
  tabLabelActive: {
    fontWeight: '700',
    color: Palette.primary,
  },
  activeDot: {
    width: 5,
    height: 5,
    borderRadius: 999,
    backgroundColor: Palette.primaryBright,
  },
  fabSlot: {
    flex: 1,
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 12,
    position: 'relative',
  },
  fabBorder: {
    position: 'absolute',
    top: -28,
    width: 62,
    height: 62,
    borderRadius: 999,
    borderWidth: 4,
    borderColor: Palette.white,
    backgroundColor: Palette.mintBright,
    overflow: 'hidden',
  },
  fabCircle: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabLabel: {
    marginTop: 26,
    fontWeight: '700',
    color: Palette.muted,
  },
  pressed: {
    opacity: 0.85,
  },
});
