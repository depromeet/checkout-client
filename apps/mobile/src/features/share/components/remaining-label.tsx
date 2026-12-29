import { StyleSheet, Text } from 'react-native';

import { designTokens } from '@checkout/shared';

import { SHARE_FONT_SCALING } from '@/features/share/components/share-font-scaling';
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
  label: {
    ...designTokens.typography['body-2-normal-medium'],
    color: designTokens.colors['gray-400'],
  },
  emphasized: { color: designTokens.colors['primary-500'] },
});
