import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { SelectListItem } from '@/components/select-list-item/SelectListItem';

const meta = {
  title: '컴포넌트/Select List Item',
  component: SelectListItem,
  args: { children: '타이틀', description: '보조문구' },
  // 시안 줄 폭 353 위에 둔다
  decorators: [
    (Story) => (
      <div style={{ width: 353 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SelectListItem>;

export default meta;
type Story = StoryObj<typeof meta>;

// State=Pressed 는 누르는 동안의 브라우저 상태(`active:`)라 스토리로 두지 않는다

/** 시안 State=Default, Selected=True */
export const Selected: Story = { args: { 'aria-pressed': true } };

/** 시안 State=Default, Selected=False */
export const NotSelected: Story = { args: { 'aria-pressed': false } };
