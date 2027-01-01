import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import T from './T';
import { Theme } from '../lib/themes';

type Props = {
  visible: boolean;
  theme: Theme;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmDialog({ visible, theme, title, message, confirmLabel, onConfirm, onCancel }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onCancel} accessibilityLabel="إغلاق">
        <Pressable
          style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
          onPress={() => {}}
          accessibilityRole="alert"
        >
          <T weight="semibold" rtl style={{ color: theme.text, fontSize: 19, lineHeight: 30 }}>
            {title}
          </T>
          <T rtl style={{ color: theme.textDim, fontSize: 15, lineHeight: 26, marginTop: 6 }}>
            {message}
          </T>
          <View style={styles.actions}>
            <Pressable
              onPress={onConfirm}
              accessibilityRole="button"
              style={({ pressed }) => [styles.btn, { backgroundColor: theme.danger, opacity: pressed ? 0.8 : 1 }]}
            >
              <T weight="semibold" style={{ color: theme.dark ? '#1A0503' : '#FFFFFF', fontSize: 15, lineHeight: 24 }}>
                {confirmLabel}
              </T>
            </Pressable>
            <Pressable
              onPress={onCancel}
              accessibilityRole="button"
              style={({ pressed }) => [styles.btn, { backgroundColor: pressed ? theme.surfaceAlt : 'transparent' }]}
            >
              <T weight="medium" style={{ color: theme.text, fontSize: 15, lineHeight: 24 }}>
                إلغاء
              </T>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 380, borderRadius: 22, borderWidth: 1, padding: 22 },
  actions: { flexDirection: 'row', justifyContent: 'flex-start', gap: 8, marginTop: 22 },
  btn: { minHeight: 46, paddingHorizontal: 20, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
