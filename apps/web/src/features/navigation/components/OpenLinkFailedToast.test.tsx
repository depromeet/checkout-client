// 잡으려는 실패: 앱이 링크를 못 열었다고 알려도 아무것도 안 뜸 · 다른 앱 메시지에도 뜸
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { OpenLinkFailedToast } from '@/features/navigation/components/OpenLinkFailedToast';

afterEach(() => {
  Reflect.deleteProperty(window, 'CheckOutBridge');
});

/** 셸이 웹뷰에서 부르는 것처럼 받는 쪽을 부른다 */
function receiveFromApp(type: string) {
  const receiver: unknown = Reflect.get(window, 'CheckOutBridge');
  if (typeof receiver !== 'object' || receiver === null)
    throw new Error('받는 쪽이 없다');
  act(() => {
    Reflect.apply(Reflect.get(receiver, 'receive'), receiver, [
      JSON.stringify({ type }),
    ]);
  });
}

const MESSAGE = '링크를 열 수 없어요. 잠시 후 다시 시도해 주세요.';

describe('OpenLinkFailedToast', () => {
  it('앱이 링크를 열지 못했다고 알리면 안내를 띄운다', () => {
    render(<OpenLinkFailedToast />);
    receiveFromApp('OPEN_LINK_FAILED');
    expect(screen.getByText(MESSAGE)).toBeInTheDocument();
  });

  it('다른 메시지에는 띄우지 않는다', () => {
    render(<OpenLinkFailedToast />);
    receiveFromApp('APP_ACTIVE');
    expect(screen.queryByText(MESSAGE)).not.toBeInTheDocument();
  });
});
