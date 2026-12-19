import { StyleSheet, Text, View } from 'react-native';

import { SHARE_COLORS } from '@/features/share/components/share-colors';
import {
  SHARE_FONT_SCALING,
  SHARE_TYPO,
} from '@/features/share/components/share-typography';
import { SHARE_COPY } from '@/features/share/share-messages';
import type { LinkPreview } from '@/features/share/utils';

interface LinkPreviewCardProps {
  preview: LinkPreview;
  /** 카드 아래 빨간 안내(서버가 링크를 받지 않음 등). 없으면 null */
  error: string | null;
  /** 하루 한도를 다 써 꺼진 모양으로 그린다 */
  disabled: boolean;
}

/**
 * 담을 링크 카드 — 위 줄 제목, 아래 줄 링크. 공유받은 링크를 그대로 담아서 고칠 수 없다.
 * 바탕 gray-0 · 모서리 12 · 안쪽 16/12(웹 TextArea 와 같은 칸 치수), 두 줄 모두 넘치면 한 줄로 자른다.
 */
export function LinkPreviewCard({
  preview,
  error,
  disabled,
}: LinkPreviewCardProps) {
  return (
    <View style={styles.root}>
      <View
        accessible
        accessibilityLabel={`${SHARE_COPY.linkLabel}, ${preview.title}, ${preview.link}`}
        style={styles.card}
      >
        <Text
          allowFontScaling={SHARE_FONT_SCALING}
          numberOfLines={1}
          style={[styles.title, disabled && styles.disabledText]}
        >
          {preview.title}
        </Text>
        <Text
          allowFontScaling={SHARE_FONT_SCALING}
          ellipsizeMode="middle"
          numberOfLines={1}
          style={[styles.link, disabled && styles.disabledText]}
        >
          {preview.link}
        </Text>
      </View>
      {error !== null && (
        <Text
          accessibilityLiveRegion="polite"
          allowFontScaling={SHARE_FONT_SCALING}
          style={styles.error}
        >
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 8 },
  card: {
    gap: 2,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: SHARE_COLORS.surface,
  },
  title: { ...SHARE_TYPO.body2NormalBold, color: SHARE_COLORS.text },
  link: { ...SHARE_TYPO.caption1Regular, color: SHARE_COLORS.linkText },
  disabledText: { color: SHARE_COLORS.disabledText },
  error: { ...SHARE_TYPO.caption1Regular, color: SHARE_COLORS.primary },
});
