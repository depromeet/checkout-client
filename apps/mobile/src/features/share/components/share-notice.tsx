import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SHARE_COLORS } from '@/features/share/components/share-colors';

interface ShareNoticeProps {
  message: string;
  /** 안내 아래 덧붙일 것(이미 담은 저장물 제목 등). 없으면 null */
  detail: string | null;
  /** 안내 아래 버튼들 */
  children: ReactNode;
}

/** 담기 영역 대신 보이는 안내 — 담음 · 이미 담음 · 링크 없음 · 링크 오류 · 앱에서 할 일. 임시 화면이라 시안이 나오면 바꾼다 */
export function ShareNotice({ message, detail, children }: ShareNoticeProps) {
  return (
    <View style={styles.root}>
      <Text style={styles.message}>{message}</Text>
      {detail !== null && (
        <Text numberOfLines={2} style={styles.detail}>
          {detail}
        </Text>
      )}
      <View style={styles.actions}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 8 },
  message: { fontSize: 17, fontWeight: '600', color: SHARE_COLORS.text },
  detail: { fontSize: 15, color: SHARE_COLORS.subText },
  actions: { marginTop: 16, gap: 8 },
});
