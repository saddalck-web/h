import React, { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import T from './T';
import { Theme } from '../lib/themes';

export type KeyVariant = 'num' | 'fn' | 'op' | 'eq' | 'sci';

type Props = {
  id: string;
  label?: string;
  sup?: string;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  variant: KeyVariant;
  theme: Theme;
  a11y: string;
  onPress: (id: string) => void;
  onLongPress?: (id: string) => void;
  fontSize?: number;
  active?: boolean;
  compact?: boolean;
};

function colors(theme: Theme, variant: KeyVariant, active?: boolean): [string, string] {
  if (active) return [theme.accent, theme.onAccent];
  switch (variant) {
    case 'num':
      return [theme.keyNum, theme.keyNumText];
    case 'fn':
      return [theme.keyFn, theme.keyFnText];
    case 'op':
      return [theme.keyOp, theme.keyOpText];
    case 'eq':
      return [theme.keyEq, theme.keyEqText];
    default:
      return [theme.keySci, theme.keySciText];
  }
}

function Key({ id, label, sup, icon, variant, theme, a11y, onPress, onLongPress, fontSize, active, compact }: Props) {
  const p = useSharedValue(0);
  const [bg, fg] = colors(theme, variant, active);
  const size = fontSize ?? (variant === 'sci' ? 16 : 26);

  const bodyStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 - p.value * 0.05 }] }));
  const overlayStyle = useAnimatedStyle(() => ({ opacity: p.value * 0.18 }));

  const outlined = theme.outlined && variant !== 'eq' && !active;

  return (
    <Pressable
      style={[styles.hit, compact && styles.hitCompact]}
      onPress={() => onPress(id)}
      onLongPress={onLongPress ? () => onLongPress(id) : undefined}
      delayLongPress={380}
      onPressIn={() => {
        p.value = withTiming(1, { duration: 50 });
      }}
      onPressOut={() => {
        p.value = withTiming(0, { duration: 180 });
      }}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={active === undefined ? undefined : { selected: active }}
    >
      <Animated.View
        style={[
          styles.body,
          {
            backgroundColor: bg,
            borderRadius: variant === 'sci' ? Math.min(theme.radius, 14) : theme.radius,
            borderWidth: outlined ? 1 : 0,
            borderColor: theme.border,
          },
          bodyStyle,
        ]}
      >
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: fg }, overlayStyle]} />
        {icon ? (
          <MaterialCommunityIcons name={icon} size={size + 4} color={fg} />
        ) : (
          <View style={styles.labelRow}>
            <T weight={variant === 'sci' ? 'medium' : 'regular'} style={{ color: fg, fontSize: size, lineHeight: size * 1.35 }}>
              {label}
            </T>
            {sup ? (
              <T weight="medium" style={{ color: fg, fontSize: size * 0.68, lineHeight: size * 0.9, marginLeft: 1 }}>
                {sup}
              </T>
            ) : null}
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

export default memo(Key);

const styles = StyleSheet.create({
  hit: { flex: 1, padding: 5 },
  hitCompact: { padding: 3 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  labelRow: { flexDirection: 'row', alignItems: 'flex-start' },
});
