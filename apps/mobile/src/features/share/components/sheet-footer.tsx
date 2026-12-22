import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

interface SheetFooterProps {
  children: ReactNode;
  /** 본문과 버튼 사이 */
  gap?: number;
}

/** 시트 맨 아래 버튼 자리 */
export function SheetFooter({ children, gap = 40 }: SheetFooterProps) {
  return <View style={[styles.footer, { paddingTop: gap }]}>{children}</View>;
}

const styles = StyleSheet.create({
  footer: { paddingHorizontal: 20, paddingBottom: 20, gap: 8 },
});
