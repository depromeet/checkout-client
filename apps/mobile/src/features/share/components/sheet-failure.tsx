import { StyleSheet, Text } from 'react-native';

import { designTokens } from '@checkout/shared';

import { SHARE_FONT_SCALING } from '@/features/share/components/share-font-scaling';
import { useAnnounceOnIos } from '@/features/share/use-announce-on-ios';

interface SheetFailureProps {
  message: string;
}

/** 요청이 실패했다는 안내. 저장과 동의가 모두 시트 제목 아래(`SheetHeader`)에 둔다(IMPORT-07). */
export function SheetFailure({ message }: SheetFailureProps) {
  useAnnounceOnIos(message);

  return (
    <Text
      // aria-live 로 바꾸지 않는다 — RN 0.88 의 Text 는 aria-live 를 넘기지 않고 네이티브는 accessibilityLiveRegion 만 읽어, 바꾸면 TalkBack 이 이 글을 읽지 않는다(M-12)
      accessibilityLiveRegion="polite"
      role="alert"
      allowFontScaling={SHARE_FONT_SCALING}
      style={styles.message}
    >
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  message: {
    ...designTokens.typography['body-2-normal-medium'],
    color: designTokens.colors['primary-500'],
  },
});
