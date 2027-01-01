import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import T from './T';
import { useStore } from '../lib/store';

export default function Toast({ top }: { top: boolean }) {
  const { toast, hideToast, theme } = useStore();
  const insets = useSafeAreaInsets();
  const a = useSharedValue(0);

  useEffect(() => {
    if (!toast) return;
    a.value = 0;
    a.value = withTiming(1, { duration: 180 });
    const timer = setTimeout(hideToast, toast.actionLabel ? 5000 : 2200);
    return () => clearTimeout(timer);
  }, [toast, hideToast, a]);

  const style = useAnimatedStyle(
    () => ({
    opacity: a.value,
    transform: [{ translateY: (1 - a.value) * (top ? -12 : 12) }],
    }),
    [top],
  );

  if (!toast) return null;

  return (
    <View pointerEvents="box-none" style={[styles.host, top ? { top: insets.top + 4 } : { bottom: insets.bottom + 20 }]}>
      <Animated.View
        pointerEvents={toast.actionLabel ? 'auto' : 'none'}
        style={[styles.toast, { backgroundColor: theme.text }, style]}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      >
        <T weight="medium" rtl style={[styles.text, { color: theme.bg }]}>
          {toast.text}
        </T>
        {toast.actionLabel ? (
          <Pressable
            onPress={() => {
              toast.onAction?.();
              hideToast();
            }}
            accessibilityRole="button"
            hitSlop={10}
            style={({ pressed }) => [styles.action, { opacity: pressed ? 0.6 : 1, borderColor: theme.bg }]}
          >
            <T weight="semibold" style={{ color: theme.bg, fontSize: 14, lineHeight: 22 }}>
              {toast.actionLabel}
            </T>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: 20 },
  toast: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    maxWidth: 420,
    minHeight: 48,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  text: { fontSize: 14, lineHeight: 24, flexShrink: 1 },
  action: { marginRight: 16, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10, borderWidth: 1 },
});
