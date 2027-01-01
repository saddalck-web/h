import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Key from './Key';
import { Theme } from '../lib/themes';
import { AngleMode } from '../lib/engine';

type Def = { id: string; label: string; sup?: string; a11y: string; active?: boolean };

type Props = {
  theme: Theme;
  inv: boolean;
  angle: AngleMode;
  onKey: (id: string) => void;
};

function SciPanel({ theme, inv, angle, onKey }: Props) {
  const rows: Def[][] = [
    [
      { id: 'inv', label: 'INV', a11y: 'الدوال العكسية', active: inv },
      inv
        ? { id: 'sin⁻¹(', label: 'sin', sup: '−1', a11y: 'معكوس الجيب' }
        : { id: 'sin(', label: 'sin', a11y: 'جيب' },
      inv
        ? { id: 'cos⁻¹(', label: 'cos', sup: '−1', a11y: 'معكوس جيب التمام' }
        : { id: 'cos(', label: 'cos', a11y: 'جيب التمام' },
      inv
        ? { id: 'tan⁻¹(', label: 'tan', sup: '−1', a11y: 'معكوس الظل' }
        : { id: 'tan(', label: 'tan', a11y: 'ظل' },
      {
        id: 'angle',
        label: angle === 'deg' ? 'DEG' : 'RAD',
        a11y: angle === 'deg' ? 'الزوايا بالدرجات، اضغط للتبديل إلى راديان' : 'الزوايا بالراديان، اضغط للتبديل إلى درجات',
      },
    ],
    [
      inv ? { id: 'exp', label: 'e', sup: 'x', a11y: 'الدالة الأسية' } : { id: 'ln(', label: 'ln', a11y: 'اللوغاريتم الطبيعي' },
      inv ? { id: 'pow10', label: '10', sup: 'x', a11y: 'عشرة أس' } : { id: 'log(', label: 'log', a11y: 'اللوغاريتم العشري' },
      inv ? { id: '³√(', label: '³√', a11y: 'الجذر التكعيبي' } : { id: '√(', label: '√', a11y: 'الجذر التربيعي' },
      { id: '^', label: 'x', sup: 'y', a11y: 'أس' },
      inv ? { id: 'cube', label: 'x', sup: '3', a11y: 'تكعيب' } : { id: 'sq', label: 'x', sup: '2', a11y: 'تربيع' },
    ],
    [
      { id: 'π', label: 'π', a11y: 'باي' },
      { id: 'e', label: 'e', a11y: 'العدد النيبيري' },
      { id: '!', label: 'n!', a11y: 'مضروب' },
      { id: '(', label: '(', a11y: 'فتح قوس' },
      { id: ')', label: ')', a11y: 'إغلاق قوس' },
    ],
  ];

  return (
    <View style={styles.pad}>
      {rows.map((row, i) => (
        <View key={i} style={styles.row}>
          {row.map((k) => (
            <Key
              key={k.id}
              id={k.id}
              label={k.label}
              sup={k.sup}
              variant="sci"
              theme={theme}
              a11y={k.a11y}
              onPress={onKey}
              active={k.active}
              fontSize={k.label.length > 2 ? 14 : 17}
              compact
            />
          ))}
        </View>
      ))}
    </View>
  );
}

export default memo(SciPanel);

const styles = StyleSheet.create({
  pad: { flex: 1, direction: 'ltr', paddingHorizontal: 2 },
  row: { flex: 1, flexDirection: 'row' },
});
