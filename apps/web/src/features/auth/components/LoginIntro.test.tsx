// 잡으려는 실패: 이미지를 다 받기 전에 모션이 시작돼 받는 대로 하나씩 보임,
// 이미지 하나가 실패하면 모션이 끝내 시작되지 않음
import { act, fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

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
});
