import { StyleSheet, Text, View } from 'react-native';

import { LinkPreviewCard } from '@/features/share/components/link-preview-card';
import { SHARE_COLORS } from '@/features/share/components/share-colors';
import {
  SHARE_FONT_SCALING,
  SHARE_TYPO,
} from '@/features/share/components/share-typography';
import type { LinkPreview } from '@/features/share/utils';

interface ShareNoticeProps {
  title: string;
  /** 담음 · 로그인 안내는 설명, 이미 담은 링크는 저장한 카드 */
  detail: string | LinkPreview;
}

/** 담기 폼의 제목 줄을 대신한다. 설명이 길어지면 버튼 위에서 본문과 함께 스크롤된다. */
export function ShareNotice({ title, detail }: ShareNoticeProps) {
  return (
    <View
      style={typeof detail === 'string' ? styles.textNotice : styles.cardNotice}
    >
      <Text
        accessibilityRole="header"
        allowFontScaling={SHARE_FONT_SCALING}
        style={styles.title}
      >
        {title}
      </Text>
      {typeof detail === 'string' ? (
        <Text allowFontScaling={SHARE_FONT_SCALING} style={styles.description}>
          {detail}
        </Text>
      ) : (
        <LinkPreviewCard disabled={false} error={null} preview={detail} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // SheetBody 위 여백 8 + 6 — 담기 폼의 제목 줄(높이 56, 줄 높이 28)과 맞춘다
  textNotice: { paddingVertical: 6, gap: 4 },
  cardNotice: { paddingTop: 6, gap: 22 },
  title: { ...SHARE_TYPO.heading2Bold, color: SHARE_COLORS.text },
  description: {
    ...SHARE_TYPO.label1NormalRegular,
    color: SHARE_COLORS.subText,
  },
});
