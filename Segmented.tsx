import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import T from './T';
import { Theme } from '../lib/themes';

type Option<V> = { value: V; label: string; a11y?: string };

type Props<V> = {
  theme: Theme;
  options: Option<V>[];
  value: V;
  onChange: (v: V) => void;
  label: string;
};

export default function Segmented<V extends string | number>({ theme, options, value, onChange, label }: Props<V>) {
  return (
    <View
      style={[styles.wrap, { backgroundColor: theme.surfaceAlt }]}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityLabel={o.a11y ?? o.label}
            accessibilityState={{ checked: on }}
            style={[styles.item, on && { backgroundColor: theme.accent }]}
          >
            <T weight={on ? 'semibold' : 'medium'} style={{ color: on ? theme.onAccent : theme.text, fontSize: 14, lineHeight: 22 }}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row-reverse', borderRadius: 12, padding: 3 },
  item: { minWidth: 46, minHeight: 38, paddingHorizontal: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
