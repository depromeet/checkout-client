// 잡으려는 실패: 채팅에 들렀다 다른 화면으로 가면 숨은 채팅(<Activity>, DOM 에 남음) 때문에 그 화면도 키보드가 열릴 때 고정되는 것(#184).
// Next 는 cacheComponents 에서 떠난 화면을 <Activity> 로 숨기므로 같은 방식으로 숨겼다 보여 준다
import { Activity } from 'react';

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useFitsViewport } from '@/features/navigation/useFitsViewport';

function FitsViewportScreen() {
  useFitsViewport();
  return null;
}

const root = document.documentElement;

describe('useFitsViewport', () => {
  it('화면이 보이는 동안만 <html> 에 표시가 있고, 숨기면 빠졌다가 다시 보이면 달린다', () => {
    const view = render(
      <Activity mode="visible">
        <FitsViewportScreen />
      </Activity>,
    );
    expect(root).toHaveAttribute('data-fits-viewport');

    view.rerender(
      <Activity mode="hidden">
        <FitsViewportScreen />
      </Activity>,
    );
    expect(root).not.toHaveAttribute('data-fits-viewport');

    view.rerender(
      <Activity mode="visible">
        <FitsViewportScreen />
      </Activity>,
    );
    expect(root).toHaveAttribute('data-fits-viewport');
  });

  it('화면이 사라지면 표시도 빠진다', () => {
    const view = render(<FitsViewportScreen />);
    view.unmount();
    expect(root).not.toHaveAttribute('data-fits-viewport');
  });
});
