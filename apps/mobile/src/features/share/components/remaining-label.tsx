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
}

/** 남은 개수가 3개 이하일 때는 웹 담기 영역처럼 강조한다. */
export function RemainingLabel({ remaining }: RemainingLabelProps) {
  return (
    <Text
      allowFontScaling={SHARE_FONT_SCALING}
      style={[
        styles.label,
        isRemainingEmphasized(remaining) && styles.emphasized,
      ]}
    >
      {SHARE_COPY.remaining(remaining)}
    </Text>
  );
}

const styles = StyleSheet.create({
  label: { ...SHARE_TYPO.body2NormalMedium, color: SHARE_COLORS.remaining },
  emphasized: { color: SHARE_COLORS.primary },
});
