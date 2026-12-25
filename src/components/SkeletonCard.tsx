import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useAppTheme } from '../hooks/useAppTheme';
import { radii, spacing } from '../theme/tokens';

export const SkeletonCard = React.memo(function SkeletonCard() {
  const { colors } = useAppTheme();
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.9, { duration: 850 }), -1, true);
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.card,
        {
          backgroundColor: colors.surfaceCard,
          borderColor: colors.border,
        },
        animatedStyle,
      ]}
    >
      <View style={[styles.thumb, { backgroundColor: colors.skeletonBase }]} />
      <View style={styles.lines}>
        <View style={styles.badgeRow}>
          <View
            style={[styles.pill, { backgroundColor: colors.skeletonHighlight }]}
          />
          <View
            style={[styles.pillSmall, { backgroundColor: colors.skeletonBase }]}
          />
        </View>
        <View
          style={[styles.titleLine, { backgroundColor: colors.skeletonHighlight }]}
        />
        <View
          style={[styles.metaLine, { backgroundColor: colors.skeletonBase }]}
        />
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  thumb: {
    width: 68,
    height: 68,
    borderRadius: radii.md,
  },
  lines: {
    flex: 1,
    gap: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  pill: {
    width: 82,
    height: 16,
    borderRadius: radii.full,
  },
  pillSmall: {
    width: 54,
    height: 16,
    borderRadius: radii.full,
  },
  titleLine: {
    width: '78%',
    height: 14,
    borderRadius: radii.sm,
  },
  metaLine: {
    width: '50%',
    height: 12,
    borderRadius: radii.sm,
  },
});
