// 잡으려는 실패: 확인 전 · 실패 · 로그인으로 옮기는 중에 안쪽 화면이 보이는 것, 실패 문구 · 다시 시도가 안 보이는 것, 401 에 실패 문구가 뜨는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { MemberGateView } from '@/features/member/components/MemberGateView';
import type { MemberGateState } from '@/features/member/utils';

const NETWORK_MESSAGE = '서버에 연결하지 못했어요. 연결 상태를 확인해 주세요.';

function renderView(state: MemberGateState, onRetry = vi.fn()) {
  render(
    <MemberGateView
      state={state}
      errorMessage={NETWORK_MESSAGE}
      isRetrying={false}
      onRetry={onRetry}
    >
      <p>안쪽 화면</p>
    </MemberGateView>,
  );
}

describe('MemberGateView', () => {
  it('확인이 끝나면 안쪽 화면을 보인다', () => {
    renderView('ready');

    expect(screen.getByText('안쪽 화면')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each<MemberGateState>(['checking', 'needs-consent', 'leaving'])(
    '%s 이면 안쪽 화면을 그리되 가리고, 실패 문구는 없다',
    (state) => {
      renderView(state);

      expect(screen.getByText('안쪽 화면')).not.toBeVisible();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    },
  );

  it('실패면 문구를 띄우고, [다시 시도하기]가 다시 받는다', async () => {
    const onRetry = vi.fn();
    renderView('failed', onRetry);

    expect(screen.getByRole('alert')).toHaveTextContent(NETWORK_MESSAGE);
    expect(screen.getByText('안쪽 화면')).not.toBeVisible();

    await userEvent.click(
      screen.getByRole('button', { name: '다시 시도하기' }),
    );
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
