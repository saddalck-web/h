import React from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { RootStackParamList } from '../App';
import { useStore } from '../lib/store';
import { DEFAULT_DARK, DEFAULT_LIGHT, getTheme, Theme, THEMES } from '../lib/themes';
import { hapticTap } from '../lib/feedback';
import ScreenHeader from '../components/ScreenHeader';
import ThemePreview from '../components/ThemePreview';
import T from '../components/T';

type Props = NativeStackScreenProps<RootStackParamList, 'Themes'>;
type Item = { id: string; theme: Theme | null };

const DATA: Item[] = [{ id: 'auto', theme: null }, ...THEMES.map((t) => ({ id: t.id, theme: t }))];

export default function ThemesScreen({ navigation }: Props) {
  const { theme, settings, update } = useStore();
  const insets = useSafeAreaInsets();
  const current = settings.followSystem ? 'auto' : settings.themeId;

  const select = (id: string) => {
    hapticTap(settings.haptics);
    if (id === 'auto') update({ followSystem: true });
    else update({ followSystem: false, themeId: id });
  };

  const renderItem = ({ item }: { item: Item }) => {
    const on = item.id === current;
    const name = item.theme ? item.theme.name : 'تلقائي';
    const sub = item.theme ? (item.theme.dark ? 'داكن' : 'فاتح') : 'يتبع مظهر النظام';
    return (
      <Pressable
        onPress={() => select(item.id)}
        accessibilityRole="radio"
        accessibilityLabel={`ثيم ${name}، ${sub}`}
        accessibilityState={{ checked: on }}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: on ? theme.accent : theme.border,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <View style={styles.preview}>
          {item.theme ? (
            <ThemePreview theme={item.theme} />
          ) : (
            <View style={{ flexDirection: 'row' }}>
              <View style={{ flex: 1 }}>
                <ThemePreview theme={getTheme(DEFAULT_LIGHT)} />
              </View>
              <View style={{ flex: 1 }}>
                <ThemePreview theme={getTheme(DEFAULT_DARK)} />
              </View>
            </View>
          )}
        </View>
        <View style={styles.meta}>
          <View style={{ flex: 1 }}>
            <T weight="semibold" rtl numberOfLines={1} style={{ color: theme.text, fontSize: 16, lineHeight: 26 }}>
              {name}
            </T>
            <T rtl numberOfLines={1} style={{ color: theme.textDim, fontSize: 12.5, lineHeight: 20 }}>
              {sub}
            </T>
          </View>
          <View
            style={[
              styles.check,
              { borderColor: on ? theme.accent : theme.border, backgroundColor: on ? theme.accent : 'transparent' },
            ]}
          >
            {on ? <Ionicons name="checkmark" size={15} color={theme.onAccent} /> : null}
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg, paddingTop: insets.top }]}>
      <View style={styles.col}>
        <ScreenHeader title="الثيمات" theme={theme} onBack={() => navigation.goBack()} />
        <FlatList
          data={DATA}
          keyExtractor={(i) => i.id}
          renderItem={renderItem}
          numColumns={2}
          columnWrapperStyle={styles.rowWrap}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: insets.bottom + 32 }}
          ListHeaderComponent={
            <T rtl style={{ color: theme.textDim, fontSize: 14, lineHeight: 24, marginBottom: 14, marginHorizontal: 4 }}>
              اختر المظهر الذي يريح عينك. يُطبّق فوراً على التطبيق كله.
            </T>
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center' },
  col: { flex: 1, width: '100%', maxWidth: 560 },
  rowWrap: { flexDirection: 'row-reverse', gap: 12, marginBottom: 12 },
  card: { flex: 1, borderRadius: 20, borderWidth: 2, padding: 8 },
  preview: { borderRadius: 13, overflow: 'hidden' },
  meta: { flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 6, paddingTop: 10, paddingBottom: 4 },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
});
