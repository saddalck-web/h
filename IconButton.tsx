import React from 'react';
import { Pressable, StyleProp, ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

type Props = {
  name: keyof typeof Ionicons.glyphMap;
  color: string;
  a11y: string;
  onPress: () => void;
  onLongPress?: () => void;
  size?: number;
  disabled?: boolean;
  pressedBg?: string;
  style?: StyleProp<ViewStyle>;
};

export default function IconButton({ name, color, a11y, onPress, onLongPress, size = 23, disabled, pressedBg, style }: Props) {
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={420}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={4}
      style={({ pressed }) => [
        {
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.35 : 1,
          backgroundColor: pressed && pressedBg ? pressedBg : 'transparent',
        },
        style,
      ]}
    >
      <Ionicons name={name} size={size} color={color} />
    </Pressable>
  );
}
