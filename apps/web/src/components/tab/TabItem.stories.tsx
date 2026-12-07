import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { Tab } from '@/components/tab/Tab';
import { TabItem } from '@/components/tab/TabItem';

interface TabItemExampleProps {
  /** 감싼 `Tab` 이 고른 값 — 칸의 value("탭")와 같으면 Active */
  selectedValue: string;
}

/** 칸 하나만 — 상태는 감싼 `Tab` 의 value 로 정해진다. 칸만 보이게 탭 줄의 아래 선은 숨긴다 */
function TabItemExample({ selectedValue }: TabItemExampleProps) {
  return (
    <Tab
      variant="scrollable"
      aria-label="탭"
      value={selectedValue}
      onValueChange={fn()}
      className="inline-flex px-0 before:hidden"
    >
      <TabItem value="탭">탭</TabItem>
    </Tab>
  );
}

const meta = {
  title: '컴포넌트/Tab Item',
  component: TabItemExample,
} satisfies Meta<typeof TabItemExample>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 State=Active */
export const Active: Story = {
  args: { selectedValue: '탭' },
};

/** 시안 State=Inactive */
export const Inactive: Story = {
  args: { selectedValue: '' },
};
