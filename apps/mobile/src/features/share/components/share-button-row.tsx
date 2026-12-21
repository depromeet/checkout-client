import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

interface ShareButtonRowProps {
  children: [ReactNode, ReactNode];
}

/** 웹 Cta Double — 왼쪽 보조 버튼과 오른쪽 기본 버튼을 같은 폭으로 둔다. */
export function ShareButtonRow({ children }: ShareButtonRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.action}>{children[0]}</View>
      <View style={styles.action}>{children[1]}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  action: { flex: 1 },
});
