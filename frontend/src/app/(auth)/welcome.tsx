import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { AuthBackground } from '@/components/AuthBackground';
import { BrandLogo } from '@/components/BrandLogo';
import { Button, TextLink } from '@/components/FinLifeUI';
import { Gradients, Palette, Tones } from '@/constants/theme';
import { money } from '@/utils/format';

export default function WelcomeScreen() {
  return (
    <AuthBackground centerContent>
      <View style={styles.topVisual}>
        <BrandLogo />

        <View style={styles.illustration}>
          {/* Main balance preview card */}
          <View style={styles.balanceCard}>
            <Text style={styles.balanceLabel}>Total saldo grup</Text>
            <Text style={styles.balanceAmount}>{money(2450000)}</Text>
            <View style={styles.balanceBadge}>
              <Text style={styles.balanceBadgeText}>✓ Balance</Text>
            </View>
          </View>

          {/* Floating deposit card */}
          <LinearGradient
            colors={Gradients.welcomeDeposit}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.depositFloat}>
            <Text style={styles.depositFloatLabel}>Setoran</Text>
            <Text style={styles.depositFloatValue}>+ Rp 500rb</Text>
          </LinearGradient>

          {/* Floating member settled card */}
          <View style={styles.memberFloat}>
            <View style={styles.memberIconBox}>
              <Feather name="arrow-down" size={14} color="#12B886" />
            </View>
            <View>
              <Text style={styles.memberName}>Rina</Text>
              <Text style={styles.memberStatus}>Lunas</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.copySection}>
        <Text style={styles.headline}>
          Urunan bareng,{'\n'}
          <Text style={styles.headlineAccent}>tanpa ribet.</Text>
        </Text>
        <Text style={styles.description}>
          Catat setoran dan pengeluaran grup, lalu lihat siapa yang masih kurang.
        </Text>

        <View style={styles.ctaWrap}>
          <Button onClick={() => router.push('/(auth)/signup')}>Mulai sekarang</Button>
          <TextLink
            text="Sudah punya akun? Masuk"
            onPress={() => router.push('/(auth)/login')}
          />
        </View>
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  topVisual: {
    alignItems: 'center',
    gap: 44,
    paddingTop: 12,
  },
  illustration: {
    width: '100%',
    maxWidth: 330,
    height: 228,
    position: 'relative',
    alignItems: 'center',
  },
  balanceCard: {
    width: 270,
    height: 170,
    borderRadius: 28,
    backgroundColor: Palette.white,
    paddingHorizontal: 26,
    paddingVertical: 24,
    shadowColor: '#12172b',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  balanceLabel: {
    fontSize: 12,
    color: Palette.muted,
  },
  balanceAmount: {
    fontSize: 26,
    fontWeight: '700',
    color: Palette.ink,
    marginTop: 2,
  },
  balanceBadge: {
    marginTop: 10,
    height: 24,
    width: 82,
    borderRadius: 999,
    backgroundColor: '#E3FBF2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.mintText,
  },
  depositFloat: {
    position: 'absolute',
    top: 120,
    right: 0,
    width: 140,
    height: 66,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    justifyContent: 'center',
    shadowColor: '#1b2a8a',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  depositFloatLabel: {
    fontSize: 12,
    color: Palette.welcomeBadgeText,
  },
  depositFloatValue: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.white,
  },
  memberFloat: {
    position: 'absolute',
    top: 150,
    left: 8,
    width: 130,
    height: 66,
    borderRadius: 18,
    backgroundColor: Palette.white,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    shadowColor: '#12172b',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  memberIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#E3FBF2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberName: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.ink,
  },
  memberStatus: {
    fontSize: 12,
    color: Tones.mint.fg,
  },
  copySection: {
    gap: 12,
    paddingTop: 12,
  },
  headline: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '700',
    color: Palette.ink,
  },
  headlineAccent: {
    color: Palette.primaryBright,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: Palette.muted,
    maxWidth: 330,
  },
  ctaWrap: {
    paddingTop: 16,
    gap: 6,
    alignItems: 'center',
  },
});
