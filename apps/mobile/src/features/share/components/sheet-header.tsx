import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SHARE_COLORS } from '@/features/share/components/share-colors';
import {
  SHARE_FONT_SCALING,
  SHARE_TYPO,
} from '@/features/share/components/share-typography';

interface SheetHeaderProps {
  title: string;
  /** 제목 오른쪽에 둘 것 */
  trailing?: ReactNode;
  /** 제목 아래에 둘 안내 */
  children?: ReactNode;
  /** 머리와 본문 사이 */
  gap?: number;
  onLongPressTitle?: () => void;
}

/** 시트 머리 — 제목 줄과 그 아래 안내 */
export function SheetHeader({
  title,
  trailing = null,
  children = null,
  gap = 14,
  onLongPressTitle,
}: SheetHeaderProps) {
  return (
    <View style={[styles.header, { paddingBottom: gap }]}>
      <View style={styles.titleRow}>
        <Text
          accessibilityRole="header"
          allowFontScaling={SHARE_FONT_SCALING}
          onLongPress={onLongPressTitle}
          style={styles.title}
        >
          {title}
        </Text>
        {trailing}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingTop: 18, gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { ...SHARE_TYPO.heading2Bold, flex: 1, color: SHARE_COLORS.text },
});
