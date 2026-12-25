import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../hooks/useAppTheme';
import { radii, spacing } from '../theme/tokens';

interface CategoryChipProps {
  label: string;
  selected: boolean;
  dotColor?: string;
  showGridIcon?: boolean;
  onPress: () => void;
}

export const CategoryChip = React.memo(function CategoryChip({
  label,
  selected,
  dotColor,
  showGridIcon = false,
  onPress,
}: CategoryChipProps) {
  const { colors } = useAppTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        selected
          ? {
              backgroundColor: colors.brandChipBg,
              borderColor: colors.brandChipBorder,
            }
          : {
              backgroundColor: colors.surfaceCard,
              borderColor: colors.border,
            },
        pressed && styles.chipPressed,
      ]}
    >
      {showGridIcon ? (
        <Ionicons
          name="grid-outline"
          size={14}
          color={selected ? colors.brandPrimary : colors.textSecondary}
        />
      ) : dotColor ? (
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
      ) : null}
      <Text
        style={[
          styles.label,
          { color: selected ? colors.brandChipText : colors.textBody },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: spacing.md + 2,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  chipPressed: {
    opacity: 0.85,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radii.full,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
});
