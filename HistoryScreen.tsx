import React, { useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { RootStackParamList } from '../App';
import { HistoryEntry, useStore } from '../lib/store';
import { formatTokens, formatValue, localDigits, ltr, normalizeSearch, toRaw } from '../lib/engine';
import { copyText, hapticTap } from '../lib/feedback';
import { F } from '../lib/themes';
import ActionSheet, { SheetAction } from '../components/ActionSheet';
import ConfirmDialog from '../components/ConfirmDialog';
import IconButton from '../components/IconButton';
import ScreenHeader from '../components/ScreenHeader';
import T from '../components/T';

type Props = NativeStackScreenProps<RootStackParamList, 'History'>;

type Row = { type: 'header'; key: string; label: string } | { type: 'item'; key: string; entry: HistoryEntry };

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

function dayLabel(ts: number, arabic: boolean): string {
  const d = new Date(ts);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (dayKey(d) === dayKey(today)) return 'اليوم';
  if (dayKey(d) === dayKey(yesterday)) return 'أمس';
  return localDigits(`${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`, arabic);
}

function timeLabel(ts: number, arabic: boolean): string {
  const d = new Date(ts);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  return localDigits(`${h % 12 === 0 ? 12 : h % 12}:${m}`, arabic) + (h < 12 ? ' ص' : ' م');
}

export default function HistoryScreen({ navigation }: Props) {
  const { theme, history, fmt, settings, applyValue, loadTokens, removeHistory, restoreHistory, clearHistory, showToast } = useStore();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<HistoryEntry | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const rows = useMemo<Row[]>(() => {
    const q = normalizeSearch(query);
    const list = q
      ? history.filter((e) => normalizeSearch(e.tokens.join('') + '=' + toRaw(e.value, settings.decimals)).includes(q))
      : history;
    const out: Row[] = [];
    let lastDay = '';
    for (const e of list) {
      const k = dayKey(new Date(e.ts));
      if (k !== lastDay) {
        lastDay = k;
        out.push({ type: 'header', key: 'h' + k, label: dayLabel(e.ts, fmt.arabic) });
      }
      out.push({ type: 'item', key: e.id, entry: e });
    }
    return out;
  }, [history, query, settings.decimals, fmt.arabic]);

  const exprText = (e: HistoryEntry) => ltr(formatTokens(e.tokens, fmt));
  const resultText = (e: HistoryEntry) => ltr(formatValue(e.value, settings.decimals, fmt));

  const useResult = (e: HistoryEntry) => {
    hapticTap(settings.haptics);
    applyValue(e.value);
    navigation.goBack();
  };

  const close = () => setSelected(null);

  const actions: SheetAction[] = selected
    ? [
        { key: 'use', label: 'استخدام النتيجة', icon: 'return-down-back-outline', onPress: () => { close(); useResult(selected); } },
        {
          key: 'edit',
          label: 'تعديل العملية',
          icon: 'create-outline',
          onPress: () => {
            close();
            loadTokens(selected.tokens);
            navigation.goBack();
          },
        },
        {
          key: 'copy',
          label: 'نسخ النتيجة',
          icon: 'copy-outline',
          onPress: async () => {
            close();
            const ok = await copyText(formatValue(selected.value, settings.decimals, fmt));
            showToast(ok ? 'تم نسخ النتيجة' : 'تعذّر النسخ. حاول مرة أخرى');
          },
        },
        {
          key: 'copyAll',
          label: 'نسخ العملية مع النتيجة',
          icon: 'documents-outline',
          onPress: async () => {
            close();
            const ok = await copyText(
              formatTokens(selected.tokens, fmt) + ' = ' + formatValue(selected.value, settings.decimals, fmt),
            );
            showToast(ok ? 'تم نسخ العملية' : 'تعذّر النسخ. حاول مرة أخرى');
          },
        },
        {
          key: 'delete',
          label: 'حذف من السجل',
          icon: 'trash-outline',
          danger: true,
          onPress: () => {
            const entry = selected;
            close();
            removeHistory(entry.id);
            showToast('تم حذف العملية', 'تراجع', () => restoreHistory(entry));
          },
        },
      ]
    : [];

  const renderRow = ({ item }: { item: Row }) => {
    if (item.type === 'header') {
      return (
        <T weight="medium" rtl style={[styles.dayLabel, { color: theme.textDim }]}>
          {item.label}
        </T>
      );
    }
    const e = item.entry;
    return (
      <Pressable
        onPress={() => useResult(e)}
        onLongPress={() => setSelected(e)}
        delayLongPress={380}
        accessibilityRole="button"
        accessibilityHint="اضغط لاستخدام النتيجة"
        style={({ pressed }) => [
          styles.card,
          { backgroundColor: pressed ? theme.surfaceAlt : theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.side}>
          <IconButton
            name="ellipsis-horizontal"
            size={20}
            color={theme.textDim}
            a11y="خيارات العملية"
            onPress={() => setSelected(e)}
            pressedBg={theme.surfaceAlt}
          />
          <T style={{ color: theme.textDim, fontSize: 12, lineHeight: 18 }}>{timeLabel(e.ts, fmt.arabic)}</T>
        </View>
        <View style={styles.body}>
          <T numberOfLines={2} style={[styles.math, { color: theme.textDim, fontSize: 15, lineHeight: 24 }]}>
            {exprText(e)}
          </T>
          <T weight="medium" numberOfLines={1} style={[styles.math, { color: theme.text, fontSize: 24, lineHeight: 34 }]}>
            {resultText(e)}
          </T>
        </View>
      </Pressable>
    );
  };

  const empty = history.length === 0;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.screen, { backgroundColor: theme.bg, paddingTop: insets.top }]}
    >
      <View style={styles.col}>
        <ScreenHeader
          title="السجل"
          theme={theme}
          onBack={() => navigation.goBack()}
          action={
            empty ? null : (
              <IconButton name="trash-outline" size={21} color={theme.danger} a11y="مسح السجل كاملاً" onPress={() => setConfirm(true)} pressedBg={theme.surfaceAlt} />
            )
          }
        />

        {empty ? (
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: theme.surfaceAlt }]}>
              <Ionicons name="time-outline" size={34} color={theme.textDim} />
            </View>
            <T weight="semibold" style={{ color: theme.text, fontSize: 20, lineHeight: 32, marginTop: 18, textAlign: 'center' }}>
              السجل فارغ
            </T>
            <T style={{ color: theme.textDim, fontSize: 15, lineHeight: 26, marginTop: 6, textAlign: 'center', maxWidth: 300 }}>
              {settings.saveHistory
                ? 'كل عملية تحسبها بالضغط على = تُحفظ هنا لتعود إليها لاحقاً.'
                : 'حفظ السجل متوقف حالياً. فعّله من الإعدادات لتُحفظ عملياتك.'}
            </T>
            <Pressable
              onPress={() => (settings.saveHistory ? navigation.goBack() : navigation.navigate('Settings'))}
              accessibilityRole="button"
              style={({ pressed }) => [styles.cta, { backgroundColor: theme.accent, opacity: pressed ? 0.85 : 1 }]}
            >
              <T weight="semibold" style={{ color: theme.onAccent, fontSize: 15, lineHeight: 24 }}>
                {settings.saveHistory ? 'ابدأ الحساب' : 'فتح الإعدادات'}
              </T>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={[styles.search, { backgroundColor: theme.surface, borderColor: searchFocused ? theme.accent : theme.border }]}>
              <Ionicons name="search" size={18} color={theme.textDim} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="ابحث برقم أو عملية"
                placeholderTextColor={theme.textDim}
                accessibilityLabel="البحث في السجل"
                keyboardType="numbers-and-punctuation"
                returnKeyType="search"
                autoCorrect={false}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                style={[styles.input, { color: theme.text }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]}
              />
              {query ? (
                <IconButton name="close-circle" size={19} color={theme.textDim} a11y="مسح البحث" onPress={() => setQuery('')} style={{ width: 36, height: 36 }} />
              ) : null}
            </View>
            <FlatList
              data={rows}
              keyExtractor={(r) => r.key}
              renderItem={renderRow}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 90, flexGrow: 1 }}
              ListEmptyComponent={
                <View style={[styles.empty, { paddingTop: 48, justifyContent: 'flex-start' }]}>
                  <Ionicons name="search" size={30} color={theme.textDim} />
                  <T weight="medium" style={{ color: theme.text, fontSize: 17, lineHeight: 28, marginTop: 12, textAlign: 'center' }}>
                    لا توجد عمليات مطابقة
                  </T>
                  <T style={{ color: theme.textDim, fontSize: 14, lineHeight: 24, marginTop: 4, textAlign: 'center' }}>
                    جرّب رقماً آخر أو امسح البحث لعرض السجل كاملاً.
                  </T>
                </View>
              }
            />
          </>
        )}
      </View>

      <ActionSheet
        visible={!!selected}
        theme={theme}
        onClose={close}
        actions={actions}
        header={
          selected ? (
            <View style={[styles.sheetHead, { borderColor: theme.border }]}>
              <T numberOfLines={2} style={[styles.math, { color: theme.textDim, fontSize: 14, lineHeight: 22 }]}>
                {exprText(selected)}
              </T>
              <T weight="medium" numberOfLines={1} style={[styles.math, { color: theme.text, fontSize: 22, lineHeight: 32 }]}>
                {ltr('= ' + formatValue(selected.value, settings.decimals, fmt))}
              </T>
            </View>
          ) : null
        }
      />

      <ConfirmDialog
        visible={confirm}
        theme={theme}
        title="مسح السجل كاملاً؟"
        message={`ستُحذف جميع العمليات المحفوظة (العدد: ${localDigits(String(history.length), fmt.arabic)}) نهائياً ولا يمكن استرجاعها.`}
        confirmLabel="مسح السجل"
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          setQuery('');
          clearHistory();
          showToast('تم مسح السجل');
        }}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center' },
  col: { flex: 1, width: '100%', maxWidth: 560 },
  search: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    height: 48,
    marginHorizontal: 16,
    marginBottom: 4,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  input: { flex: 1, height: 48, fontFamily: F.regular, fontSize: 15, textAlign: 'right', writingDirection: 'rtl', marginRight: 10, paddingVertical: 0 },
  dayLabel: { fontSize: 13, lineHeight: 22, marginTop: 18, marginBottom: 8, marginRight: 4 },
  card: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, borderWidth: 1, paddingVertical: 12, paddingRight: 18, paddingLeft: 6, marginBottom: 10 },
  side: { alignItems: 'center', width: 64 },
  body: { flex: 1 },
  math: { textAlign: 'right', writingDirection: 'ltr' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingBottom: 60 },
  emptyIcon: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  cta: { marginTop: 22, minHeight: 48, paddingHorizontal: 28, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  sheetHead: { paddingHorizontal: 14, paddingBottom: 12, marginBottom: 6, borderBottomWidth: StyleSheet.hairlineWidth },
});
