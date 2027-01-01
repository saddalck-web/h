import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import T from './T';
import { Theme } from '../lib/themes';

export type SheetAction = {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  danger?: boolean;
  onPress: () => void;
};

type Props = {
  visible: boolean;
  theme: Theme;
  header?: React.ReactNode;
  actions: SheetAction[];
  onClose: () => void;
};

export default function ActionSheet({ visible, theme, header, actions, onClose }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="إغلاق">
        <Pressable
          onPress={() => {}}
          style={[
            styles.sheet,
            { backgroundColor: theme.surface, borderColor: theme.border, paddingBottom: insets.bottom + 12 },
          ]}
        >
          <View style={[styles.grabber, { backgroundColor: theme.border }]} />
          {header}
          {actions.map((a) => {
            const color = a.danger ? theme.danger : theme.text;
            return (
              <Pressable
                key={a.key}
                onPress={a.onPress}
                accessibilityRole="button"
                style={({ pressed }) => [styles.row, { backgroundColor: pressed ? theme.surfaceAlt : 'transparent' }]}
              >
                <Ionicons name={a.icon} size={21} color={color} />
                <T weight="medium" rtl style={{ color, fontSize: 16, lineHeight: 26, marginRight: 14, flex: 1 }}>
                  {a.label}
                </T>
              </Pressable>
            );
          })}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    width: '100%',
    maxWidth: 560,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingTop: 10,
    paddingHorizontal: 10,
  },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginBottom: 10 },
  row: { flexDirection: 'row-reverse', alignItems: 'center', minHeight: 52, paddingHorizontal: 14, borderRadius: 14 },
});
