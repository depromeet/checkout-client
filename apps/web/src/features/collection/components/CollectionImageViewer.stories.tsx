import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { CollectionImageViewer } from '@/features/collection/components/CollectionImageViewer';
import type { LoadedImage } from '@/features/collection/load-image';

/** 시안의 사진 대신 비율만 같은 그림 — 100px 마다 줄을 그어 잘림과 스크롤을 눈으로 본다 */
function sample(width: number, height: number): LoadedImage {
  const lines = Array.from(
    { length: Math.floor(height / 100) },
    (_, index) =>
      `<path d="M0 ${index * 100}H${width}" stroke="#fff" stroke-width="2"/><text x="${width / 2}" y="${index * 100 + 60}" fill="#fff" font-size="36" text-anchor="middle">${index + 1}</text>`,
  ).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#8ec5f7"/><stop offset="1" stop-color="#e88fb5"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/>${lines}</svg>`;
  return {
    src: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    width,
    height,
  };
}

const meta = {
  title: '컬렉션/이미지 크게 보기',
  component: CollectionImageViewer,
  parameters: { layout: 'fullscreen' },
  args: {
    image: sample(786, 542),
    alt: '이미지',
    open: true,
    onOpenChange: () => undefined,
  },
} satisfies Meta<typeof CollectionImageViewer>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 "이미지 크게보기 (세로)" 의 가로 사진 — 가운데 두고 남는 곳은 검정 */
export const Landscape: Story = {};

/** 시안 "이미지 크게보기 (세로)" 의 세로 사진 — 전체가 들어가게 맞추고 양옆이 검정, X 뒤에 어두운 원 */
export const Portrait: Story = { args: { image: sample(722, 1878) } };

/** 세로가 가로의 3배를 넘는 긴 캡처 — 가로를 채우고 맨 위부터 스크롤한다 */
export const LongCapture: Story = { args: { image: sample(786, 5200) } };

/** 실제 브라우저에서 본다 — jsdom 은 크기를 재지 못한다. 두 번 누르면 커지고 X 는 그대로 있다. 다시 두 번 누르면 돌아온다 */
export const DoubleTapZoom: Story = {
  play: async () => {
    const viewer = within(document.body);
    const image = await viewer.findByRole('img', { name: '이미지' });
    const close = viewer.getByRole('button', { name: '닫기' });
    const fitted = image.getBoundingClientRect().width;
    const closeLeft = close.getBoundingClientRect().left;

    await userEvent.dblClick(image);
    await waitFor(() =>
      expect(image.getBoundingClientRect().width).toBeCloseTo(fitted * 2, 0),
    );
    await expect(close.getBoundingClientRect().left).toBe(closeLeft);

    await userEvent.dblClick(image);
    await waitFor(() =>
      expect(image.getBoundingClientRect().width).toBeCloseTo(fitted, 0),
    );
  },
};
