import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  Avatar,
  Banner,
  Button,
  HeroCard,
  QuickActions,
  Row,
  SyncStatusPill,
  TextLink,
} from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette, type Tone } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import { money, signedMoney } from '@/utils/format';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return 'pagi';
  if (hour < 15) return 'siang';
  if (hour < 18) return 'sore';
  return 'malam';
}

export default function HomeScreen() {
  const {
    profile,
    groups,
    group,
    allGroupsBalance,
    allMyBalance,
    setGroupId,
    setSorted,
    setFilter,
    unreadCount,
    offline,
    pending,
    lastSync,
    syncError,
    startDraft,
    getGroupStats,
  } = useFinLife();

  const totalShortAll = groups.reduce((s, g) => s + getGroupStats(g).short, 0);

  return (
    <ScreenShell hasTabBar>
      {/* Top header */}
      <View style={styles.topBar}>
        <View style={styles.userLeft}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Buka profil"
            onPress={() => router.navigate('/(tabs)/profile')}>
            <Avatar name={profile.name || 'Pengguna'} size={44} fontSize={14} />
          </Pressable>
          <View style={styles.greetingCol}>
            <Text style={styles.greetingLabel}>Selamat {getGreeting()},</Text>
            <Text style={styles.userName}>{profile.name || 'Pengguna'}</Text>
            <SyncStatusPill
              offline={offline}
              pendingCount={pending.length}
              lastSync={lastSync}
              onPress={() => router.push('/queue')}
            />
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Notifikasi, ${unreadCount} belum dibaca`}
          onPress={() => router.navigate('/(tabs)/notifications')}
          style={({ pressed }) => [styles.bellBtn, pressed && styles.pressed]}>
          <Feather name="bell" size={18} color={Palette.ink} />
          {unreadCount > 0 && <View style={styles.unreadDot} />}
        </Pressable>
      </View>

      {offline ? (
        <Banner tone="amber" icon="offline" onClick={() => router.push('/queue')}>
          Mode offline · {pending.length} transaksi menunggu
        </Banner>
      ) : syncError ? (
        <Banner tone="red" icon="offline" onClick={() => router.push('/queue')}>
          {syncError}
        </Banner>
      ) : null}

      {/* Hero summary card */}
      <HeroCard style={styles.heroCompact}>
        <View style={styles.heroTopRow}>
          <Text style={styles.heroHeading}>Ringkasan saldo</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.navigate('/(tabs)/groups')}
            style={({ pressed }) => [styles.heroPillBtn, pressed && styles.pressed]}>
            <Text style={styles.heroPillBtnText}>Grup saya</Text>
          </Pressable>
        </View>
        <View style={styles.balanceSplit}>
          <View style={styles.balanceCol}>
            <Text style={styles.heroLabel}>Total saldo semua grup</Text>
            <Text style={styles.heroAmount} numberOfLines={1} adjustsFontSizeToFit>
              {money(allGroupsBalance)}
            </Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.balanceCol}>
            <Text style={styles.heroLabelMint}>Total saldo saya</Text>
            <Text
              style={[
                styles.heroAmount,
                { color: allMyBalance < 0 ? '#ffd0d5' : '#bbf7df' },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit>
              {signedMoney(allMyBalance)}
            </Text>
          </View>
        </View>
        <Text style={styles.heroSub}>
          {groups.length} grup · {totalShortAll} anggota belum lunas
        </Text>
      </HeroCard>

      {/* Quick actions */}
      <QuickActions
        includeInvite
        onDeposit={() => {
          if (startDraft('deposit')) {
            router.push('/transaction/form?mode=deposit');
          } else {
            router.navigate('/(tabs)/groups');
          }
        }}
        onExpense={() => {
          if (startDraft('expense')) {
            router.push('/transaction/form?mode=expense');
          } else {
            router.navigate('/(tabs)/groups');
          }
        }}
        onHistory={() => {
          setFilter('Semua');
          router.push('/transaction/history');
        }}
        onInvite={() => {
          if (group.id) {
            router.push('/group/invite');
          } else {
            router.navigate('/(tabs)/groups');
          }
        }}
      />

      {/* Group list section */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Grup saya</Text>
        <TextLink
          text="Lihat semua"
          onPress={() => router.navigate('/(tabs)/groups')}
        />
      </View>

      {groups.length ? (
        <View style={styles.groupList}>
          {groups.map((g, i) => {
            const s = getGroupStats(g);
            const tone = (['blue', 'mint', 'amber', 'violet'] as Tone[])[i % 4];
            return (
              <Row
                key={g.id}
                title={g.name}
                icon={<Avatar name={g.name} tone={tone} />}
                detail={
                  <Text
                    style={[
                      styles.groupStatusText,
                      { color: s.short ? Palette.amberText : Palette.mintText },
                    ]}>
                    {s.short ? `${s.short} belum lunas` : 'Semua lunas'}
                  </Text>
                }
                end={<Text style={styles.groupBalance}>{money(s.balance)}</Text>}
                action={() => {
                  setGroupId(g.id);
                  setSorted(false);
                  router.push('/group');
                }}
              />
            );
          })}
        </View>
      ) : (
        <Button onClick={() => router.push('/group/create')}>
          + Buat Grup Pertama
        </Button>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  userLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  greetingCol: {
    flex: 1,
  },
  greetingLabel: {
    fontSize: 14,
    color: Palette.muted,
  },
  userName: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.ink,
    lineHeight: 22,
  },
  bellBtn: {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: Palette.white,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  unreadDot: {
    position: 'absolute',
    top: 6,
    right: 7,
    width: 10,
    height: 10,
    borderRadius: 999,
    backgroundColor: Palette.unreadDot,
    borderWidth: 2,
    borderColor: Palette.white,
  },
  pressed: {
    opacity: 0.78,
  },
  heroCompact: {
    paddingVertical: 16,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  heroHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.white,
  },
  balanceSplit: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  balanceCol: {
    flex: 1,
    minWidth: 0,
  },
  heroDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(186, 199, 255, 0.45)',
  },
  heroLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#d6dfff',
  },
  heroLabelMint: {
    fontSize: 12,
    fontWeight: '500',
    color: '#c6f4e5',
  },
  heroPillBtn: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: Palette.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroPillBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.primary,
  },
  heroAmount: {
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '700',
    color: Palette.white,
    marginTop: 2,
  },
  heroSub: {
    fontSize: 12,
    color: '#d6dfff',
    marginTop: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.ink,
  },
  groupList: {
    gap: 8,
  },
  groupStatusText: {
    fontSize: 13,
    fontWeight: '700',
  },
  groupBalance: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.ink,
  },
});
