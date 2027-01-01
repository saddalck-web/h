import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Theme } from '../lib/themes';

/** Miniature calculator drawn in a theme's colours. */
export default function ThemePreview({ theme, height = 132 }: { theme: Theme; height?: number }) {
  const r = Math.min(theme.radius / 3, 9);
  const key = (bg: string, k: string) => (
    <View
      key={k}
      style={[
        styles.key,
        { backgroundColor: bg, borderRadius: r, borderWidth: theme.outlined ? 1 : 0, borderColor: theme.border },
      ]}
    />
  );
  return (
    <View style={[styles.box, { backgroundColor: theme.bg, height }]}>
      <View style={[styles.display, theme.display ? { backgroundColor: theme.display, borderRadius: 5, padding: 5 } : null]}>
        <View style={[styles.line, { width: '38%', backgroundColor: theme.displayDim, opacity: 0.6 }]} />
        <View style={[styles.line, { width: '62%', height: 8, backgroundColor: theme.displayText, marginTop: 5 }]} />
      </View>
      <View style={styles.row}>
        {key(theme.keyFn, 'a')}
        {key(theme.keyFn, 'b')}
        {key(theme.keyFn, 'c')}
        {key(theme.keyOp, 'd')}
      </View>
      <View style={styles.row}>
        {key(theme.keyNum, 'a')}
        {key(theme.keyNum, 'b')}
        {key(theme.keyNum, 'c')}
        {key(theme.keyOp, 'd')}
      </View>
      <View style={styles.row}>
        {key(theme.keyNum, 'a')}
        {key(theme.keyNum, 'b')}
        {key(theme.keyNum, 'c')}
        {key(theme.keyEq, 'd')}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: 9, direction: 'ltr' },
  display: { flex: 1, alignItems: 'flex-end', justifyContent: 'flex-end', marginBottom: 7 },
  line: { height: 4, borderRadius: 2 },
  row: { flexDirection: 'row', height: 21, marginTop: 4, gap: 4 },
  key: { flex: 1 },
});
