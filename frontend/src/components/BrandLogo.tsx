import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { Gradients, Palette } from '@/constants/theme';

export function BrandLogo() {
  return (
    <LinearGradient
      colors={Gradients.brand}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.box}
      accessibilityRole="image"
      accessibilityLabel="FinLife">
      <View style={styles.dot} />
      <View style={styles.fWrap}>
        <View style={styles.fStem} />
        <View style={styles.fTop} />
        <View style={styles.fMid} />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  box: {
    width: 76,
    height: 76,
    borderRadius: 22.8,
    position: 'relative',
  },
  dot: {
    position: 'absolute',
    top: 14,
    right: 11,
    width: 10.6,
    height: 10.6,
    borderRadius: 999,
    backgroundColor: Palette.white,
  },
  fWrap: {
    position: 'absolute',
    top: 19,
    left: 22,
    width: 34,
    height: 42,
  },
  fStem: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 7.6,
    borderRadius: 4,
    backgroundColor: Palette.white,
  },
  fTop: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 31,
    height: 7.6,
    borderRadius: 4,
    backgroundColor: Palette.white,
  },
  fMid: {
    position: 'absolute',
    left: 0,
    top: 16.7,
    width: 25,
    height: 7.6,
    borderRadius: 4,
    backgroundColor: Palette.white,
  },
});
