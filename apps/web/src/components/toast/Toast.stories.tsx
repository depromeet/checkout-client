import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { CheckCircleIcon } from '@/components/icons/CheckCircleIcon';
import { WarningCircleIcon } from '@/components/icons/WarningCircleIcon';
import { Toast } from '@/components/toast/Toast';

// 글자는 시안 그대로 — "메시지" · 액션 "실행취소". 띄우고 닫는 시간은 시안에 없어 모양만
const BASE_ARGS = {
  variant: 'toast',
  status: 'default',
  children: '메시지',
} as const;

const meta = {
  title: '컴포넌트/Toast',
  component: Toast,
  decorators: [
    (Story) => (
      <div className="w-[335px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof Toast>;

/** 시안 Type=Toast, Status=Default */
export const ToastDefault: Story = {
  args: BASE_ARGS,
};

/** 시안 Type=Toast, Status=Positive */
export const ToastPositive: Story = {
  args: { ...BASE_ARGS, status: 'positive' },
};

/** 시안 Type=Toast, Status=Negative */
export const ToastNegative: Story = {
  args: { ...BASE_ARGS, status: 'negative' },
};

/** 시안 Icon Swap — 가져오기 저장 실패(2787:18052) */
export const ToastNegativeWarningIcon: Story = {
  args: {
    ...BASE_ARGS,
    status: 'negative',
    icon: WarningCircleIcon,
    children: '링크를 저장하지 못했어요. 다시 시도해주세요.',
  },
};

/** 시안 Icon Swap — 가져오기 정리 완료(3901:21792) */
export const ToastPositiveCheckIcon: Story = {
  args: {
    ...BASE_ARGS,
    status: 'positive',
    icon: CheckCircleIcon,
    children: '정리가 완료됐어요.',
  },
};

/** INSIGHT-06 북마크 변경 실패 */
export const ToastText: Story = {
  args: { variant: 'text', children: '북마크하지 못했어요.' },
};

const SNACKBAR_ARGS = {
  variant: 'snackbar',
  actionLabel: '실행취소',
  onAction: fn(),
} as const;

/** 시안 Type=Snackbar, Status=Default */
export const SnackbarDefault: Story = {
  args: { ...BASE_ARGS, ...SNACKBAR_ARGS, status: 'default' },
};

/** 시안 Type=Snackbar, Status=Positive */
export const SnackbarPositive: Story = {
  args: { ...BASE_ARGS, ...SNACKBAR_ARGS, status: 'positive' },
};

/** 시안 Type=Snackbar, Status=Negative */
export const SnackbarNegative: Story = {
  args: { ...BASE_ARGS, ...SNACKBAR_ARGS, status: 'negative' },
};

/** 화면 시안 메모 삭제(4005:22089) — Type=Snackbar, Status=Default 에서 아이콘 칸을 끔 */
export const SnackbarWithoutIcon: Story = {
  args: {
    ...BASE_ARGS,
    ...SNACKBAR_ARGS,
    status: 'default',
    icon: null,
    children: '메모를 삭제했어요.',
  },
};
