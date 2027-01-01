import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { RootStackParamList } from '../App';
import { useStore } from '../lib/store';
import { formatValue, localDigits, ltr } from '../lib/engine';
import { Theme } from '../lib/themes';
import ConfirmDialog from '../components/ConfirmDialog';
import ScreenHeader from '../components/ScreenHeader';
import Segmented from '../components/Segmented';
import T from '../components/T';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

function Section({ title, theme, children }: { title: string; theme: Theme; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 22 }}>
      <T weight="medium" rtl style={{ color: theme.textDim, fontSize: 13, lineHeight: 22, marginBottom: 8, marginRight: 6 }}>
        {title}
      </T>
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>{children}</View>
    </View>
  );
}

function Row({
  label,
  hint,
  theme,
  control,
  last,
  stacked,
}: {
  label: string;
  hint?: string;
  theme: Theme;
  control: React.ReactNode;
  last?: boolean;
  stacked?: boolean;
}) {
  return (
    <View
      style={[
        stacked ? styles.rowStacked : styles.row,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border },
      ]}
    >
      <View style={stacked ? { alignSelf: 'stretch', marginBottom: 10 } : { flex: 1, marginLeft: 12 }}>
        <T weight="medium" rtl style={{ color: theme.text, fontSize: 16, lineHeight: 26 }}>
          {label}
        </T>
        {hint ? (
          <T rtl style={{ color: theme.textDim, fontSize: 13, lineHeight: 22 }}>
            {hint}
          </T>
        ) : null}
      </View>
      {control}
    </View>
  );
}

export default function SettingsScreen({ navigation }: Props) {
  const { theme, settings, update, resetSettings, fmt, history, clearHistory, showToast } = useStore();
  const insets = useSafeAreaInsets();
  const [dialog, setDialog] = useState<'history' | 'reset' | null>(null);

  const sw = (value: boolean, onChange: (v: boolean) => void, label: string) => (
    <Switch
      value={value}
      onValueChange={onChange}
      accessibilityLabel={label}
      trackColor={{ false: theme.surfaceAlt, true: theme.accent }}
      thumbColor={Platform.OS === 'android' ? (value ? theme.onAccent : theme.textDim) : undefined}
      {...(Platform.OS === 'web' ? ({ activeThumbColor: theme.onAccent } as object) : {})}
    />
  );

  const themeName = settings.followSystem ? 'تلقائي' : theme.name;

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg, paddingTop: insets.top }]}>
      <View style={styles.col}>
        <ScreenHeader title="الإعدادات" theme={theme} onBack={() => navigation.goBack()} />
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 40 }}>
          <View style={[styles.sample, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <T rtl style={{ color: theme.textDim, fontSize: 13, lineHeight: 22 }}>
              هكذا ستظهر الأرقام
            </T>
            <T weight="light" style={{ color: theme.text, fontSize: 34, lineHeight: 46, textAlign: 'right', writingDirection: 'ltr' }}>
              {ltr(formatValue(1234567.8912345678, settings.decimals, fmt))}
            </T>
            <T style={{ color: theme.textDim, fontSize: 15, lineHeight: 24, textAlign: 'right', writingDirection: 'ltr' }}>
              {ltr(`${localDigits('2 ÷ 3', fmt.arabic)} = ${formatValue(2 / 3, settings.decimals, fmt)}`)}
            </T>
          </View>

          <Section title="الأرقام" theme={theme}>
            <Row
              label="شكل الأرقام"
              theme={theme}
              control={
                <Segmented
                  theme={theme}
                  label="شكل الأرقام"
                  value={settings.arabicDigits ? 'ar' : 'en'}
                  onChange={(v) => update({ arabicDigits: v === 'ar' })}
                  options={[
                    { value: 'en', label: '123', a11y: 'أرقام غربية' },
                    { value: 'ar', label: '١٢٣', a11y: 'أرقام هندية' },
                  ]}
                />
              }
            />
            <Row
              label="فاصل الآلاف"
              hint="يفصل الأرقام الطويلة لتسهل قراءتها"
              theme={theme}
              control={sw(settings.grouping, (v) => update({ grouping: v }), 'فاصل الآلاف')}
            />
            <Row
              label="المنازل العشرية"
              hint="أقصى عدد للأرقام بعد الفاصلة في الناتج"
              theme={theme}
              stacked
              last
              control={
                <Segmented
                  theme={theme}
                  label="المنازل العشرية"
                  value={settings.decimals}
                  onChange={(v) => update({ decimals: v })}
                  options={[2, 4, 6, 8, 10].map((n) => ({ value: n, label: localDigits(String(n), fmt.arabic) }))}
                />
              }
            />
          </Section>

          <Section title="الحساب" theme={theme}>
            <Row
              label="وحدة الزوايا"
              hint="تُستخدم مع sin و cos و tan"
              theme={theme}
              control={
                <Segmented
                  theme={theme}
                  label="وحدة الزوايا"
                  value={settings.angle}
                  onChange={(v) => update({ angle: v })}
                  options={[
                    { value: 'deg', label: 'درجات' },
                    { value: 'rad', label: 'راديان' },
                  ]}
                />
              }
            />
            <Row
              label="حفظ السجل"
              hint="تُحفظ كل عملية بعد الضغط على ="
              theme={theme}
              last
              control={sw(settings.saveHistory, (v) => update({ saveHistory: v }), 'حفظ السجل')}
            />
          </Section>

          <Section title="اللمس والمظهر" theme={theme}>
            <Row
              label="الاهتزاز عند الضغط"
              hint={Platform.OS === 'web' ? 'يعمل على الهاتف فقط' : 'اهتزاز خفيف مع كل زر'}
              theme={theme}
              control={sw(settings.haptics, (v) => update({ haptics: v }), 'الاهتزاز عند الضغط')}
            />
            <Pressable
              onPress={() => navigation.navigate('Themes')}
              accessibilityRole="button"
              accessibilityLabel={`الثيم، الحالي ${themeName}`}
              style={({ pressed }) => [styles.row, { backgroundColor: pressed ? theme.surfaceAlt : 'transparent' }]}
            >
              <T weight="medium" rtl style={{ color: theme.text, fontSize: 16, lineHeight: 26, flex: 1, marginLeft: 12 }}>
                الثيم
              </T>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="chevron-back" size={18} color={theme.textDim} />
                <T style={{ color: theme.textDim, fontSize: 15, lineHeight: 24, marginLeft: 6 }}>{themeName}</T>
                <View style={[styles.dot, { backgroundColor: theme.accent }]} />
              </View>
            </Pressable>
          </Section>

          <Section title="البيانات" theme={theme}>
            <Pressable
              onPress={() => setDialog('history')}
              disabled={history.length === 0}
              accessibilityRole="button"
              accessibilityState={{ disabled: history.length === 0 }}
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: pressed ? theme.surfaceAlt : 'transparent',
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: theme.border,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <T weight="medium" rtl style={{ color: history.length ? theme.danger : theme.textDim, fontSize: 16, lineHeight: 26 }}>
                  مسح السجل
                </T>
                <T rtl style={{ color: theme.textDim, fontSize: 13, lineHeight: 22 }}>
                  {history.length
                    ? `عدد العمليات المحفوظة: ${localDigits(String(history.length), fmt.arabic)}`
                    : 'لا توجد عمليات محفوظة'}
                </T>
              </View>
            </Pressable>
            <Pressable
              onPress={() => setDialog('reset')}
              accessibilityRole="button"
              style={({ pressed }) => [styles.row, { backgroundColor: pressed ? theme.surfaceAlt : 'transparent' }]}
            >
              <T weight="medium" rtl style={{ color: theme.text, fontSize: 16, lineHeight: 26, flex: 1 }}>
                إعادة ضبط الإعدادات
              </T>
            </Pressable>
          </Section>

          <T style={{ color: theme.textDim, fontSize: 12.5, lineHeight: 20, textAlign: 'center', marginTop: 26 }}>
            {localDigits('الحاسبة · الإصدار 1.0.0', fmt.arabic)}
          </T>
        </ScrollView>
      </View>

      <ConfirmDialog
        visible={dialog === 'history'}
        theme={theme}
        title="مسح السجل كاملاً؟"
        message="ستُحذف جميع العمليات المحفوظة نهائياً ولا يمكن استرجاعها."
        confirmLabel="مسح السجل"
        onCancel={() => setDialog(null)}
        onConfirm={() => {
          setDialog(null);
          clearHistory();
          showToast('تم مسح السجل');
        }}
      />
      <ConfirmDialog
        visible={dialog === 'reset'}
        theme={theme}
        title="إعادة ضبط الإعدادات؟"
        message="ستعود الأرقام والثيم وبقية الخيارات إلى وضعها الأصلي. السجل والذاكرة لن يتأثرا."
        confirmLabel="إعادة الضبط"
        onCancel={() => setDialog(null)}
        onConfirm={() => {
          setDialog(null);
          resetSettings();
          showToast('عادت الإعدادات إلى وضعها الأصلي');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center' },
  col: { flex: 1, width: '100%', maxWidth: 560 },
  sample: { borderRadius: 20, borderWidth: 1, paddingVertical: 16, paddingHorizontal: 20, marginTop: 4 },
  card: { borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row-reverse', alignItems: 'center', minHeight: 64, paddingVertical: 12, paddingHorizontal: 18 },
  rowStacked: { alignItems: 'flex-end', paddingVertical: 14, paddingHorizontal: 18 },
  dot: { width: 10, height: 10, borderRadius: 5, marginLeft: 10 },
});
