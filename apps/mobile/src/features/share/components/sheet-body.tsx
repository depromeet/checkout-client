import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** 버튼 줄 아래 여백 — 웹 담기 영역 아래 여백(12). 기기 아래 안전 영역은 따로 더한다 */
const FOOTER_BOTTOM_SPACE = 12;

interface SheetBodyProps {
  /** 시트 가운데 — 내용이 카드에 다 들어가지 않으면 이 칸만 스크롤된다 */
  children: ReactNode;
  /** 내용 바로 아래 버튼들. 없으면 null */
  footer: ReactNode;
}

/**
 * 시트 본문 — 위는 내용, 아래는 버튼 줄이다. 카드가 내용 높이만큼만 커지고(웹 담기 시트와 같게),
 * 화면에 다 들어가지 않을 때(키보드가 떴을 때 등)는 내용만 줄어 스크롤되고 버튼 줄은 남는다.
 */
export function SheetBody({ children, footer }: SheetBodyProps) {
  const insets = useSafeAreaInsets();
  const bottomSpace = FOOTER_BOTTOM_SPACE + insets.bottom;

  return (
    <>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          footer === null && { paddingBottom: bottomSpace },
        ]}
        keyboardShouldPersistTaps="handled"
        style={styles.scroll}
      >
        {children}
      </ScrollView>
      {footer !== null && (
        <View style={[styles.footer, { paddingBottom: bottomSpace }]}>
          {footer}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  // 내용 높이만큼만 차지하고, 카드가 줄면 같이 준다
  scroll: { flexGrow: 0, flexShrink: 1 },
  // 웹 담기 영역의 입력 묶음 자리(좌우 20 · 위 8)
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 8 },
  // 입력 묶음과 [링크 담기] 사이 20 — 웹 담기 영역(gap 20)
  footer: { paddingHorizontal: 20, paddingTop: 20, gap: 8 },
});
