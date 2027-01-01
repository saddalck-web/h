import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Key, { KeyVariant } from './Key';
import { Theme } from '../lib/themes';
import { localDigits } from '../lib/engine';

type Def = {
  id: string;
  label?: string;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  variant: KeyVariant;
  a11y: string;
  fontSize?: number;
};

const d = (n: string): Def => ({ id: n, label: n, variant: 'num', a11y: n });

const ROWS: Def[][] = [
  [
    { id: 'clear', label: 'AC', variant: 'fn', a11y: 'مسح الكل', fontSize: 21 },
    { id: 'paren', label: '( )', variant: 'fn', a11y: 'أقواس', fontSize: 21 },
    { id: '%', icon: 'percent-outline', variant: 'fn', a11y: 'نسبة مئوية', fontSize: 20 },
    { id: '÷', icon: 'division', variant: 'op', a11y: 'قسمة' },
  ],
  [d('7'), d('8'), d('9'), { id: '×', icon: 'close', variant: 'op', a11y: 'ضرب' }],
  [d('4'), d('5'), d('6'), { id: '-', icon: 'minus', variant: 'op', a11y: 'طرح' }],
  [d('1'), d('2'), d('3'), { id: '+', icon: 'plus', variant: 'op', a11y: 'جمع' }],
  [
    { id: 'neg', icon: 'plus-minus-variant', variant: 'num', a11y: 'تغيير الإشارة', fontSize: 20 },
    d('0'),
    { id: '.', label: '.', variant: 'num', a11y: 'فاصلة عشرية' },
    { id: '=', icon: 'equal', variant: 'eq', a11y: 'يساوي' },
  ],
];

type Props = { theme: Theme; arabic: boolean; compact: boolean; onKey: (id: string) => void };

function Keypad({ theme, arabic, compact, onKey }: Props) {
  return (
    <View style={styles.pad}>
      {ROWS.map((row, i) => (
        <View key={i} style={styles.row}>
          {row.map((k) => (
            <Key
              key={k.id}
              id={k.id}
              label={k.variant === 'num' && k.label ? (k.id === '.' ? (arabic ? '٫' : '.') : localDigits(k.label, arabic)) : k.label}
              icon={k.icon}
              variant={k.variant}
              theme={theme}
              a11y={k.a11y}
              onPress={onKey}
              fontSize={k.fontSize ? (compact ? k.fontSize - 3 : k.fontSize) : compact ? 22 : 27}
              compact={compact}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

export default memo(Keypad);

const styles = StyleSheet.create({
  pad: { flex: 1, direction: 'ltr' },
  row: { flex: 1, flexDirection: 'row' },
});
