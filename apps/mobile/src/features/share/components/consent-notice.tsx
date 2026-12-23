import { StyleSheet, Text } from 'react-native';

import { designTokens } from '@checkout/shared';

import { SHARE_FONT_SCALING } from '@/features/share/components/share-font-scaling';
import { SheetBody } from '@/features/share/components/sheet-body';
import { SheetHeader } from '@/features/share/components/sheet-header';
import { SHARE_COPY } from '@/features/share/share-messages';

interface ConsentNoticeProps {
  /** 동의를 처리하지 못했다 */
  failed: boolean;
}

/** 외부 AI 전송에 다시 동의받는 안내(IMPORT-07). 담기 화면과 같은 시트 안에서 번갈아 보인다. */
export function ConsentNotice({ failed }: ConsentNoticeProps) {
  return (
    <>
      <SheetHeader title={SHARE_COPY.consentTitle} />
      <SheetBody>
        <Text allowFontScaling={SHARE_FONT_SCALING} style={styles.description}>
          {SHARE_COPY.consentDescription}
        </Text>
        <Text
          allowFontScaling={SHARE_FONT_SCALING}
          style={[styles.description, styles.effect]}
        >
          {SHARE_COPY.consentEffect}
        </Text>
        {failed && (
          <Text
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
            allowFontScaling={SHARE_FONT_SCALING}
            style={styles.failure}
          >
            {SHARE_COPY.consentFailed}
          </Text>
        )}
      </SheetBody>
    </>
  );
}

const styles = StyleSheet.create({
  description: {
    ...designTokens.typography['body-2-normal-regular'],
    color: designTokens.colors['gray-500'],
  },
  /** 시안은 두 문단 사이를 한 줄 비운다 — 본문 간격 8 을 뺀 나머지 */
  effect: {
    marginTop: designTokens.typography['body-2-normal-regular'].lineHeight - 8,
  },
  failure: {
    ...designTokens.typography['body-2-normal-regular'],
    marginTop: 8,
    color: designTokens.colors['primary-500'],
  },
});
