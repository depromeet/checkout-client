import { StyleSheet, Text, View } from 'react-native';

import { designTokens } from '@checkout/shared';

import { SHARE_FONT_SCALING } from '@/features/share/components/share-font-scaling';
import { SHARE_COPY } from '@/features/share/share-messages';
import { useAnnounceOnIos } from '@/features/share/use-announce-on-ios';
import type { LinkPreview } from '@/features/share/utils';

interface LinkPreviewCardProps {
  preview: LinkPreview;
  /** 카드 아래 빨간 안내(서버가 링크를 받지 않음 등). 없으면 null */
  error: string | null;
  /** 확인 중이거나 하루 한도를 다 써 꺼진 모양으로 그린다 */
  disabled: boolean;
}

/**
 * 담을 링크 카드 — 위 줄 제목, 아래 줄 링크. 공유받은 링크를 그대로 담아서 고칠 수 없다.
 * 바탕 gray-0 · 모서리 12 · 안쪽 16/10(시안 Source Card), 두 줄 모두 넘치면 한 줄로 자른다.
 */
export function LinkPreviewCard({
  preview,
  error,
  disabled,
}: LinkPreviewCardProps) {
  useAnnounceOnIos(error);

  return (
    <View style={styles.root}>
      <View
        accessible
        aria-label={`${SHARE_COPY.linkLabel}, ${preview.title}, ${preview.link}`}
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
          // aria-live 로 바꾸지 않는다 — RN 0.88 의 Text 는 aria-live 를 넘기지 않고 네이티브는 accessibilityLiveRegion 만 읽어, 바꾸면 TalkBack 이 이 글을 읽지 않는다(M-12)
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
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: designTokens.colors['gray-0'],
  },
  title: {
    ...designTokens.typography['body-1-normal-medium'],
    color: designTokens.colors['gray-900'],
  },
  link: {
    ...designTokens.typography['caption-1-medium'],
    color: designTokens.colors['gray-300'],
  },
  disabledText: { color: designTokens.colors['gray-200'] },
  error: {
    ...designTokens.typography['caption-1-regular'],
    color: designTokens.colors['primary-500'],
  },
});
