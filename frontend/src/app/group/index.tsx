import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  Avatar,
  Button,
  HeroCard,
  MemberStatusBadge,
  QuickActions,
  Row,
  StatBoxes,
  TextLink,
} from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { Palette } from '@/constants/theme';
import { useFinLife } from '@/context/FinLifeContext';
import { money, personTone, signedMoney } from '@/utils/format';

export default function GroupDetailScreen() {
  const {
    group,
    stats,
    myBalance,
    setSorted,
    setFilter,
    setSelectedMember,
    startDraft,
  } = useFinLife();

  return (
    <ScreenShell title={group.name} showBack>
      <HeroCard style={styles.heroCard}>
        <View style={styles.balanceSplit}>
          <View style={styles.balanceCol}>
            <Text style={styles.heroLabel}>Saldo kas grup</Text>
            <Text style={styles.heroAmount} numberOfLines={1} adjustsFontSizeToFit>
              {money(stats.balance)}
            </Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.balanceCol}>
            <Text style={styles.heroLabelMint}>Saldo saya</Text>
            <Text
              style={[
                styles.heroAmount,
                { color: myBalance < 0 ? '#ffd0d5' : '#bbf7df' },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit>
              {signedMoney(myBalance)}
            </Text>
            <Text style={styles.heroCaption}>Setoran − kewajiban</Text>
          </View>
        </View>
        <View style={styles.heroMetaRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setSorted(true);
              router.push('/analytics/status');
            }}
            style={({ pressed }) => [styles.heroPillBtn, pressed && styles.pressed]}>
            <Text style={styles.heroPillBtnText}>
              {stats.short ? `${stats.short} kurang bayar` : 'Semua lunas'}
            </Text>
          </Pressable>
          <Text style={styles.heroMembersText}>
            {group.members.length} anggota
            {group.inviteCode ? ` · Kode: ${group.inviteCode}` : ''}
          </Text>
        </View>
      </HeroCard>

      <StatBoxes stats={stats} />

      <QuickActions
        includeInvite={false}
        onDeposit={() => {
          if (startDraft('deposit')) {
            router.push('/transaction/form?mode=deposit');
          }
        }}
        onExpense={() => {
          if (startDraft('expense')) {
            router.push('/transaction/form?mode=expense');
          }
        }}
        onHistory={() => {
          setFilter('Semua');
          router.push('/transaction/history');
        }}
      />

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Status anggota</Text>
        <TextLink
          text="Status lengkap ›"
          onPress={() => {
            setSorted(false);
            router.push('/analytics/status');
          }}
        />
      </View>

      <View style={styles.list}>
        {stats.members.map((m) => (
          <Row
            key={m.name}
            title={m.name}
            icon={<Avatar name={m.name} tone={personTone(m.name)} size={32} fontSize={11} />}
            end={<MemberStatusBadge balance={m.balance} />}
            action={() => {
              setSelectedMember(m.name);
              router.push('/member');
            }}
          />
        ))}
      </View>

      <View style={styles.bottomActions}>
        <Button tone="soft" onClick={() => router.push('/analytics')}>
          Kontribusi anggota
        </Button>
        <Button tone="soft" onClick={() => router.push('/group/invite')}>
          Undang anggota
        </Button>
        {group.admin && (
          <Button tone="soft" onClick={() => router.push('/group/settings')}>
            Pengaturan grup (Admin)
          </Button>
        )}
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: 26,
    padding: 20,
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
    height: 48,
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
  heroAmount: {
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '700',
    color: Palette.white,
    marginTop: 2,
  },
  heroCaption: {
    fontSize: 11,
    color: '#d6dfff',
    marginTop: 2,
  },
  heroMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  heroPillBtn: {
    minHeight: 40,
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
  heroMembersText: {
    fontSize: 14,
    color: Palette.white,
  },
  pressed: {
    opacity: 0.78,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.ink,
  },
  list: {
    gap: 8,
  },
  bottomActions: {
    gap: 8,
    marginTop: 4,
  },
});
