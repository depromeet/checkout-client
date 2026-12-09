import { useState } from 'react';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, within } from 'storybook/test';

import { Tab, type TabVariant } from '@/components/tab/Tab';
import { TabItem } from '@/components/tab/TabItem';

/** 시안 탭 글자 그대로 — Fixed 는 "탭 1 · 2 · 3", Scrollable 은 분류 다섯 */
const LABELS: Record<TabVariant, readonly string[]> = {
  fixed: ['탭 1', '탭 2', '탭 3'],
  scrollable: ['전체', '업무', '학습', '자기계발', '기타'],
};

interface TabExampleProps {
  variant: TabVariant;
}

/** 부모가 value 를 쥐는 실제 쓰임새(C-62) — 첫 칸이 골라진 채 시작한다 */
function TabExample({ variant }: TabExampleProps) {
  const labels = LABELS[variant];
  const [value, setValue] = useState(labels[0]);

  return (
    // 시안 화면 폭 375 위에 둔다
    <div style={{ width: 375 }}>
      <Tab
        variant={variant}
        aria-label="탭"
        value={value}
        onValueChange={setValue}
      >
        {labels.map((label) => (
          <TabItem key={label} value={label}>
            {label}
          </TabItem>
        ))}
      </Tab>
    </div>
  );
}

const meta = {
  title: '컴포넌트/Tab',
  component: TabExample,
} satisfies Meta<typeof TabExample>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Type=Fixed — 칸을 균등 분할. 실제 브라우저에서 클릭 · 좌우 화살표로 고르는지 본다 */
export const Fixed: Story = {
  args: { variant: 'fixed' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const first = canvas.getByRole('tab', { name: '탭 1' });
    const second = canvas.getByRole('tab', { name: '탭 2' });

    await userEvent.click(second);
    await expect(second).toHaveAttribute('aria-selected', 'true');

    await userEvent.keyboard('{ArrowLeft}');
    await expect(first).toHaveFocus();
    await expect(first).toHaveAttribute('aria-selected', 'true');
  },
};

/** 시안 Type=Scrollable — 칸은 글자 폭 */
export const Scrollable: Story = {
  args: { variant: 'scrollable' },
};
