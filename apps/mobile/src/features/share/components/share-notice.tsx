import { StyleSheet, Text, View } from 'react-native';

import { SHARE_COLORS } from '@/features/share/components/share-colors';
import {
  SHARE_FONT_SCALING,
  SHARE_TYPO,
} from '@/features/share/components/share-typography';

interface ShareNoticeProps {
  message: string;
  /** 안내 아래 덧붙일 것(이미 담은 저장물 제목 등). 없으면 null */
  detail: string | null;
}

/**
 * 담기 영역 대신 보이는 안내 — 담음 · 이미 담음 · 링크 없음 · 앱에서 할 일. 버튼은 시트 맨 아래 줄(`SheetBody` footer)에 둔다.
 * 웹 담기 영역에는 없는 상태라 시안이 없다 — 시안이 나오면 바꾼다.
 */
export function ShareNotice({ message, detail }: ShareNoticeProps) {
  return (
    <View style={styles.root}>
      <Text allowFontScaling={SHARE_FONT_SCALING} style={styles.message}>
        {message}
      </Text>
      {detail !== null && (
        <Text
          allowFontScaling={SHARE_FONT_SCALING}
          numberOfLines={2}
          style={styles.detail}
        >
          {detail}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 8, paddingTop: 8 },
  message: { ...SHARE_TYPO.body1NormalBold, color: SHARE_COLORS.text },
  detail: { ...SHARE_TYPO.body2NormalRegular, color: SHARE_COLORS.subText },
});
