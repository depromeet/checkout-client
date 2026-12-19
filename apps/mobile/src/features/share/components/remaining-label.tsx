import { StyleSheet, Text } from 'react-native';

import { SHARE_COLORS } from '@/features/share/components/share-colors';
import {
  SHARE_FONT_SCALING,
  SHARE_TYPO,
} from '@/features/share/components/share-typography';
import { SHARE_COPY } from '@/features/share/share-messages';
import { isRemainingEmphasized } from '@/features/share/utils';

interface RemainingLabelProps {
  remaining: number;
  limit: number;
}

/** 제목 줄 오른쪽 '남은 횟수 N/20' — 웹 담기 영역과 같이 3개 이하로 남거나 다 쓰면 primary-500, 그 밖에는 gray-500 */
export function RemainingLabel({ remaining, limit }: RemainingLabelProps) {
  return (
    <Text
      allowFontScaling={SHARE_FONT_SCALING}
      style={[
        styles.label,
        isRemainingEmphasized(remaining) && styles.emphasized,
      ]}
    >
      {SHARE_COPY.remaining(remaining, limit)}
    </Text>
  );
}

const styles = StyleSheet.create({
  label: { ...SHARE_TYPO.body2NormalRegular, color: SHARE_COLORS.subText },
  emphasized: { color: SHARE_COLORS.primary },
});
