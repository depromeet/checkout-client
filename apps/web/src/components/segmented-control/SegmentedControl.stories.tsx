import { useState } from 'react';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { SegmentedControl } from '@/components/segmented-control/SegmentedControl';
import { SegmentedControlItem } from '@/components/segmented-control/SegmentedControlItem';

/** 부모가 value 를 쥐는 실제 쓰임새(C-62) */
function SegmentedControlExample() {
  const [value, setValue] = useState('android');
  return (
    <SegmentedControl
      aria-label="기기"
      value={value}
      onValueChange={setValue}
      className="w-full"
    >
      <SegmentedControlItem value="android">안드로이드</SegmentedControlItem>
      <SegmentedControlItem value="ios">IOS</SegmentedControlItem>
    </SegmentedControl>
  );
}

const meta = {
  title: '컴포넌트/Segmented Control',
  component: SegmentedControlExample,
} satisfies Meta<typeof SegmentedControlExample>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 기본 모양 */
export const Default: Story = {};
