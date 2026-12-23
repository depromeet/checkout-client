// 잡으려는 실패: 부모 value 와 다른 칸이 골라진 것으로 읽히거나, 눌러도 onValueChange 가 불리지 않는 것
import { useState } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { SegmentedControl } from '@/components/segmented-control/SegmentedControl';
import { SegmentedControlItem } from '@/components/segmented-control/SegmentedControlItem';

function DeviceControl() {
  const [value, setValue] = useState('android');
  return (
    <SegmentedControl aria-label="기기" value={value} onValueChange={setValue}>
      <SegmentedControlItem value="android">안드로이드</SegmentedControlItem>
      <SegmentedControlItem value="ios">IOS</SegmentedControlItem>
    </SegmentedControl>
  );
}

it('부모 value 와 같은 칸만 골라진 것으로 읽히고, 누르면 그 칸으로 바뀐다', async () => {
  render(<DeviceControl />);
  const android = screen.getByRole('button', { name: '안드로이드' });
  const ios = screen.getByRole('button', { name: 'IOS' });
  expect(android).toHaveAttribute('aria-pressed', 'true');
  expect(ios).toHaveAttribute('aria-pressed', 'false');

  await userEvent.click(ios);
  expect(android).toHaveAttribute('aria-pressed', 'false');
  expect(ios).toHaveAttribute('aria-pressed', 'true');
});
