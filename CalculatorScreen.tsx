import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { RootStackParamList } from '../App';
import { useStore } from '../lib/store';
import { ERROR_TEXT, evaluate, formatTokens, formatValue, isCompound, localDigits, ltr } from '../lib/engine';
import { copyText, hapticStrong, hapticTap } from '../lib/feedback';
import { alpha } from '../lib/themes';
import IconButton from '../components/IconButton';
import Keypad from '../components/Keypad';
import SciPanel from '../components/SciPanel';
import T from '../components/T';

type Props = NativeStackScreenProps<RootStackParamList, 'Calculator'>;

const TOP = 52;
const TOOL = 48;
const SCI_H = 138;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const WEB_KEYS: Record<string, string> = {
  '*': '×',
  x: '×',
  X: '×',
  '/': '÷',
  ',': '.',
  '٫': '.',
  Enter: '=',
  Backspace: 'back',
  Escape: 'clear',
  Delete: 'clear',
};

export default function CalculatorScreen({ navigation }: Props) {
  const { theme, settings, update, calc, press, history, memory, memoryOp, fmt, applyValue, showToast } = useStore();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const focused = useIsFocused();
  const [inv, setInv] = useState(false);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const scrollRef = useRef<ScrollView>(null);

  const sci = settings.sciOpen;

  // ---------- layout ----------
  const avail = height - insets.top - insets.bottom - TOP - TOOL - 8;
  const keyBasic = clamp((avail - 170) / 5, 42, 80);
  const keySci = clamp((avail - 116 - SCI_H) / 5, 40, 80);
  const padBasic = keyBasic * 5;
  const padSci = keySci * 5;
  const compact = (sci ? keySci : keyBasic) < 58;

  const p = useSharedValue(sci ? 1 : 0);
  useEffect(() => {
    p.value = withTiming(sci ? 1 : 0, { duration: 220 });
  }, [sci, p]);
  const sciStyle = useAnimatedStyle(() => ({ height: p.value * SCI_H, opacity: p.value }));
  const padStyle = useAnimatedStyle(() => ({ height: padBasic + (padSci - padBasic) * p.value }), [padBasic, padSci]);

  // ---------- input ----------
  const onKey = useCallback(
    (id: string) => {
      const st = settingsRef.current;
      if (id === 'inv') {
        hapticTap(st.haptics);
        setInv((v) => !v);
        return;
      }
      if (id === 'angle') {
        hapticTap(st.haptics);
        update({ angle: st.angle === 'deg' ? 'rad' : 'deg' });
        return;
      }
      press(id);
    },
    [press, update],
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || !focused) return;
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      let k = e.key;
      const ar = '٠١٢٣٤٥٦٧٨٩'.indexOf(k);
      if (ar >= 0) k = String(ar);
      const mapped = WEB_KEYS[k] ?? k;
      const ok = /^[0-9]$/.test(mapped) || ['.', '+', '-', '×', '÷', '^', '%', '!', '(', ')', '=', 'back', 'clear'].includes(mapped);
      if (!ok) return;
      e.preventDefault();
      (document.activeElement as HTMLElement | null)?.blur?.();
      press(mapped);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [focused, press]);

  // ---------- display values ----------
  const preview = useMemo(() => {
    if (calc.evaluated || !isCompound(calc.tokens)) return null;
    try {
      return evaluate(calc.tokens, settings.angle);
    } catch {
      return null;
    }
  }, [calc.evaluated, calc.tokens, settings.angle]);

  const showingResult = calc.evaluated && calc.value !== null;
  const primary = showingResult
    ? formatValue(calc.value as number, settings.decimals, fmt)
    : calc.tokens.length
      ? formatTokens(calc.tokens, fmt)
      : localDigits('0', fmt.arabic);
  const secondary = showingResult && calc.prev
    ? formatTokens(calc.prev, fmt) + ' ='
    : preview !== null
      ? '= ' + formatValue(preview, settings.decimals, fmt)
      : '';

  const len = primary.length;
  const maxFont = sci ? 46 : 60;
  const fontSize = Math.min(maxFont, len <= 8 ? 60 : len <= 11 ? 50 : len <= 15 ? 40 : len <= 21 ? 32 : 26);

  const skipFirst =
    calc.evaluated && !!history[0] && !!calc.prev && history[0].tokens.join('') === calc.prev.join('');
  const displayH = avail - (sci ? padSci + SCI_H : padBasic);
  const tapeCount = sci ? 0 : displayH > 236 ? 2 : displayH > 200 ? 1 : 0;
  const tape = useMemo(
    () => history.slice(skipFirst ? 1 : 0, (skipFirst ? 1 : 0) + tapeCount).reverse(),
    [history, skipFirst, tapeCount],
  );

  const r = useSharedValue(1);
  useEffect(() => {
    if (calc.evaluated) {
      r.value = 0;
      r.value = withTiming(1, { duration: 200 });
    }
  }, [calc.evaluated, calc.value, r]);
  const resultStyle = useAnimatedStyle(() => ({
    opacity: 0.35 + 0.65 * r.value,
    transform: [{ translateY: (1 - r.value) * 10 }],
  }));

  const copy = useCallback(async () => {
    const text = showingResult
      ? formatValue(calc.value as number, settings.decimals, fmt)
      : preview !== null
        ? formatValue(preview, settings.decimals, fmt)
        : calc.tokens.length
          ? formatTokens(calc.tokens, fmt)
          : '';
    if (!text) {
      showToast('لا يوجد ما يُنسخ بعد');
      return;
    }
    hapticStrong(settings.haptics);
    const ok = await copyText(text);
    showToast(ok ? 'تم النسخ إلى الحافظة' : 'تعذّر النسخ. حاول مرة أخرى');
  }, [showingResult, calc.value, calc.tokens, preview, settings.decimals, settings.haptics, fmt, showToast]);

  const hasMemory = memory !== 0;
  const memBtn = (op: 'MC' | 'MR' | 'M+' | 'M-', a11y: string, dim: boolean) => (
    <Pressable
      key={op}
      onPress={() => memoryOp(op)}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => [styles.memBtn, { backgroundColor: pressed ? theme.surfaceAlt : 'transparent', opacity: dim ? 0.45 : 1 }]}
    >
      <T weight="medium" style={{ color: theme.textDim, fontSize: 14, lineHeight: 20 }}>
        {op === 'M-' ? 'M−' : op}
      </T>
    </Pressable>
  );

  const panel = theme.display
    ? { backgroundColor: theme.display, borderRadius: 12, marginHorizontal: 12, marginBottom: 6, borderWidth: 1, borderColor: alpha('#000000', 0.18) }
    : null;

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg, paddingTop: insets.top, paddingBottom: insets.bottom + 8 }]}>
      <View style={styles.col}>
        {/* top bar */}
        <View style={styles.top}>
          <View style={styles.topGroup}>
            <IconButton name="settings-outline" color={theme.textDim} a11y="الإعدادات" onPress={() => navigation.navigate('Settings')} pressedBg={theme.surfaceAlt} />
            <IconButton name="color-palette-outline" color={theme.textDim} a11y="الثيمات" onPress={() => navigation.navigate('Themes')} pressedBg={theme.surfaceAlt} />
            <IconButton name="time-outline" color={theme.text} a11y="السجل" onPress={() => navigation.navigate('History')} pressedBg={theme.surfaceAlt} />
          </View>
          <View style={styles.topGroup}>
            {hasMemory ? (
              <Pressable
                onPress={() => memoryOp('MR')}
                accessibilityRole="button"
                accessibilityLabel="استدعاء قيمة الذاكرة"
                style={[styles.chip, { backgroundColor: alpha(theme.accent, 0.16) }]}
              >
                <T weight="semibold" style={{ color: theme.accent, fontSize: 12, lineHeight: 18 }}>
                  M
                </T>
                <T weight="medium" numberOfLines={1} style={{ color: theme.text, fontSize: 13, lineHeight: 18, marginLeft: 6, maxWidth: 110 }}>
                  {ltr(formatValue(memory, 4, fmt))}
                </T>
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* display */}
        <View style={[styles.display, panel]}>
          <ScrollView
            ref={scrollRef}
            style={{ flex: 1 }}
            contentContainerStyle={styles.displayContent}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="always"
          >
            {tape.map((h) => (
              <Pressable
                key={h.id}
                onPress={() => {
                  hapticTap(settings.haptics);
                  applyValue(h.value);
                }}
                accessibilityRole="button"
                accessibilityLabel="استخدام نتيجة عملية سابقة"
                style={({ pressed }) => [styles.tapeRow, { opacity: pressed ? 0.5 : 1 }]}
              >
                <T numberOfLines={1} ellipsizeMode="head" style={[styles.math, { color: theme.displayDim, fontSize: 15, lineHeight: 24, opacity: 0.8 }]}>
                  {ltr(formatTokens(h.tokens, fmt) + ' = ' + formatValue(h.value, settings.decimals, fmt))}
                </T>
              </Pressable>
            ))}
            <Pressable onLongPress={copy} delayLongPress={420} accessibilityLabel="الشاشة. اضغط مطولاً للنسخ">
              {showingResult && secondary ? (
                <T style={[styles.math, { color: theme.displayDim, fontSize: 20, lineHeight: 30, marginTop: 6 }]}>{ltr(secondary)}</T>
              ) : null}
              <Animated.View style={resultStyle}>
                <T
                  weight={fontSize >= 40 ? 'light' : 'regular'}
                  style={[styles.math, { color: showingResult && !theme.display ? theme.accent : theme.displayText, fontSize, lineHeight: fontSize * 1.25 }]}
                  accessibilityLiveRegion="polite"
                >
                  {ltr(primary)}
                </T>
              </Animated.View>
              {calc.error ? (
                <T weight="medium" rtl style={{ color: theme.danger, fontSize: 16, lineHeight: 30, minHeight: 30 }}>
                  {ERROR_TEXT[calc.error]}
                </T>
              ) : (
                <T style={[styles.math, { color: theme.displayDim, fontSize: 22, lineHeight: 30, minHeight: 30 }]}>
                  {!showingResult && secondary ? ltr(secondary) : ' '}
                </T>
              )}
            </Pressable>
          </ScrollView>
        </View>

        {/* tool row */}
        <View style={styles.tool}>
          <View style={styles.topGroup}>
            <Pressable
              onPress={() => {
                hapticTap(settings.haptics);
                update({ sciOpen: !sci });
              }}
              accessibilityRole="button"
              accessibilityLabel={sci ? 'إخفاء الدوال العلمية' : 'إظهار الدوال العلمية'}
              accessibilityState={{ expanded: sci }}
              style={({ pressed }) => [
                styles.sciBtn,
                { backgroundColor: sci ? alpha(theme.accent, 0.18) : pressed ? theme.surfaceAlt : 'transparent' },
              ]}
            >
              <MaterialCommunityIcons name="function-variant" size={23} color={sci ? theme.accent : theme.textDim} />
            </Pressable>
            {memBtn('MC', 'مسح الذاكرة', !hasMemory)}
            {memBtn('MR', 'استدعاء الذاكرة', !hasMemory)}
            {memBtn('M+', 'إضافة إلى الذاكرة', false)}
            {memBtn('M-', 'طرح من الذاكرة', false)}
          </View>
          <View style={styles.topGroup}>
            <IconButton name="copy-outline" size={20} color={theme.textDim} a11y="نسخ النتيجة" onPress={copy} pressedBg={theme.surfaceAlt} />
            <Pressable
              onPress={() => press('back')}
              onLongPress={() => {
                hapticStrong(settings.haptics);
                press('clear');
              }}
              delayLongPress={420}
              accessibilityRole="button"
              accessibilityLabel="حذف. اضغط مطولاً لمسح الكل"
              style={({ pressed }) => [styles.backBtn, { backgroundColor: pressed ? theme.surfaceAlt : 'transparent' }]}
            >
              <MaterialCommunityIcons name="backspace-outline" size={25} color={theme.accent} />
            </Pressable>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: theme.border }]} />

        {/* scientific keys */}
        <Animated.View style={[{ overflow: 'hidden' }, sciStyle]} pointerEvents={sci ? 'auto' : 'none'}>
          {sci ? <SciPanel theme={theme} inv={inv} angle={settings.angle} onKey={onKey} /> : null}
        </Animated.View>

        {/* main keys */}
        <Animated.View style={[styles.pad, padStyle]}>
          <Keypad theme={theme} arabic={fmt.arabic} compact={compact} onKey={onKey} />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center' },
  col: { flex: 1, width: '100%', maxWidth: 480 },
  top: { height: TOP, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  topGroup: { flexDirection: 'row', alignItems: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', height: 30, paddingHorizontal: 11, borderRadius: 15, marginRight: 6 },
  display: { flex: 1, minHeight: 90 },
  displayContent: { flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: 22, paddingTop: 8, paddingBottom: 4 },
  tapeRow: { minHeight: 30, justifyContent: 'center' },
  math: { textAlign: 'right', writingDirection: 'ltr' },
  tool: { height: TOOL, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  sciBtn: { width: 44, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 2 },
  memBtn: { minWidth: 42, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  backBtn: { width: 52, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  divider: { height: StyleSheet.hairlineWidth, marginHorizontal: 16, marginBottom: 4, opacity: 0.8 },
  pad: { paddingHorizontal: 7 },
});
