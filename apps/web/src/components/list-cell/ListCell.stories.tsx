import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { ListCell } from '@/components/list-cell/ListCell';

// Trailing 마다 요소가 갈리는 유니온 props 라 meta args 를 두지 않고, 공통 args 를 스토리마다 펼친다
const meta = {
  title: '컴포넌트/List Cell',
  component: ListCell,
  // 시안 화면 폭 375 위에 둔다
  decorators: [
    (Story) => (
      <div style={{ width: 375 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ListCell>;

export default meta;
type Story = StoryObj<typeof ListCell>;

/** 시안 글자 */
const LABEL = { children: '메뉴 이름' };

// State=Pressed 는 누르는 동안의 브라우저 상태(`active:`)라 스토리로 두지 않는다

/** 시안 Trailing=Chevron, State=Default — 버튼 줄 */
export const ChevronDefault: Story = {
  args: { ...LABEL, trailing: 'chevron' },
};

/** 시안 Trailing=Chevron, State=Disabled */
export const ChevronDisabled: Story = {
  args: { ...LABEL, trailing: 'chevron', disabled: true },
};

/** 시안 Trailing=Switch, State=Default — 줄 전체가 스위치 이름 */
export const SwitchDefault: Story = {
  args: { ...LABEL, trailing: 'switch' },
};

/** 시안 Trailing=Switch, State=Disabled */
export const SwitchDisabled: Story = {
  args: { ...LABEL, trailing: 'switch', disabled: true },
};

/** 시안 Trailing=None, State=Default */
export const NoneDefault: Story = {
  args: { ...LABEL, trailing: 'none' },
};

/** 시안 Trailing=None, State=Disabled */
export const NoneDisabled: Story = {
  args: { ...LABEL, trailing: 'none', disabled: true },
};
