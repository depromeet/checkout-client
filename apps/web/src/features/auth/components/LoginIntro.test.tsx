// 잡으려는 실패: 이미지를 다 받기 전에 모션이 시작돼 받는 대로 하나씩 보임,
// 이미지 하나가 실패하면 모션이 끝내 시작되지 않음, 망이 느리면 그래픽 자리가 끝없이 빔,
// 제한 시간을 넘긴 뒤 이미지가 다 오면 그제야 모션이 시작됨
import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LoginIntro } from '@/features/auth/components/LoginIntro';

function renderScene() {
  const { container } = render(<LoginIntro />);
  const images = Array.from(container.querySelectorAll('img'));
  const scene = container.firstElementChild;
  if (scene === null) throw new Error('장면이 그려지지 않았다');
  return { scene, images };
}

describe('LoginIntro', () => {
  it('이미지를 다 받기 전에는 재생하지 않는다', async () => {
    const { scene, images } = renderScene();

    images.slice(1).forEach((image) => fireEvent.load(image));
    // 기다리는 약속이 풀릴 틈을 준 뒤에 본다 — 기다리지 않는 코드라면 이때 이미 재생이 켜진다
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));

    expect(scene).not.toHaveAttribute('data-ready');
  });

  it('이미지를 다 받으면 재생한다 — 하나가 실패해도', async () => {
    const { scene, images } = renderScene();

    const [failed, ...loaded] = images;
    if (failed === undefined) throw new Error('이미지가 없다');
    fireEvent.error(failed);
    loaded.forEach((image) => fireEvent.load(image));

    await expect.poll(() => scene.hasAttribute('data-ready')).toBe(true);
  });

  describe('3초 제한', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it('3초 안에 이미지를 못 받으면 모션 없이 완성 화면을 보이고, 늦게 다 받아도 재생하지 않는다', async () => {
      vi.useFakeTimers();
      const { scene, images } = renderScene();

      await act(() => vi.advanceTimersByTimeAsync(2_999));
      expect(scene).not.toHaveAttribute('data-still');

      await act(() => vi.advanceTimersByTimeAsync(1));
      expect(scene).toHaveAttribute('data-still');

      images.forEach((image) => fireEvent.load(image));
      await act(() => vi.advanceTimersByTimeAsync(0));
      expect(scene).not.toHaveAttribute('data-ready');
    });

    it('3초 안에 다 받으면 재생하고, 3초가 지나도 완성 화면으로 바꾸지 않는다', async () => {
      vi.useFakeTimers();
      const { scene, images } = renderScene();

      images.forEach((image) => fireEvent.load(image));
      await act(() => vi.advanceTimersByTimeAsync(0));
      expect(scene).toHaveAttribute('data-ready');

      await act(() => vi.advanceTimersByTimeAsync(3_000));
      expect(scene).toHaveAttribute('data-ready');
      expect(scene).not.toHaveAttribute('data-still');
    });
  });
});
