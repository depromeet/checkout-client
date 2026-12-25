import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { FabAction } from '@/components/fab-action/FabAction';

const meta = {
  title: '컴포넌트/Fab Action',
  component: FabAction,
  // 흰 버튼이라 모양이 보이게 회색 바탕 위에 둔다
  decorators: [
    (Story) => (
      <div className="bg-gray-200 p-16">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FabAction>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 App Stack 끔 */
export const Default: Story = { args: { children: '링크로 담기' } };

/** 시안 App Stack 켬 — 실제 아이콘은 기능 폴더(`ImportAppStack`)에 있어 같은 크기의 자리표시를 둔다 */
export const WithAppStack: Story = {
  args: {
    leading: <span className="size-dimension-28 rounded-8 bg-gray-100" />,
    children: '앱에서 가져오기',
  },
};
