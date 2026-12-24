import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

interface SheetBodyProps {
  children: ReactNode;
}

/** 시트가 화면에 다 들어가지 않으면 본문만 스크롤하고 버튼 줄(`SheetFooter`)은 남긴다. */
export function SheetBody({ children }: SheetBodyProps) {
  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      style={styles.scroll}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { paddingHorizontal: 20, gap: 8 },
});
