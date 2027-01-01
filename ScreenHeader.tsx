import React from 'react';
import { StyleSheet, View } from 'react-native';
import IconButton from './IconButton';
import T from './T';
import { Theme } from '../lib/themes';

type Props = {
  title: string;
  theme: Theme;
  onBack: () => void;
  action?: React.ReactNode;
};

/** Right-to-left header: back arrow on the right, optional action on the left. */
export default function ScreenHeader({ title, theme, onBack, action }: Props) {
  return (
    <View style={styles.bar}>
      <IconButton name="arrow-forward" color={theme.text} a11y="رجوع" onPress={onBack} pressedBg={theme.surfaceAlt} />
      <T weight="semibold" rtl numberOfLines={1} style={[styles.title, { color: theme.text }]} accessibilityRole="header">
        {title}
      </T>
      <View style={styles.action}>{action}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row-reverse', alignItems: 'center', height: 56, paddingHorizontal: 8 },
  title: { flex: 1, fontSize: 20, lineHeight: 32, marginRight: 4 },
  action: { minWidth: 44, alignItems: 'flex-start' },
});
