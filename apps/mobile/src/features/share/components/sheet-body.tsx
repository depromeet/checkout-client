import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

interface SheetBodyProps {
  children: ReactNode;
  footer: ReactNode;
  footerGap?: number;
}

/** 시트가 화면에 다 들어가지 않으면 본문만 스크롤하고 버튼 줄은 남긴다. */
export function SheetBody({
  children,
  footer,
  footerGap = 40,
}: SheetBodyProps) {
  return (
    <>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        style={styles.scroll}
      >
        {children}
      </ScrollView>
      {footer !== null && (
        <View style={[styles.footer, { paddingTop: footerGap }]}>{footer}</View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { paddingHorizontal: 20, gap: 8 },
  footer: { paddingHorizontal: 20, paddingBottom: 20, gap: 8 },
});
