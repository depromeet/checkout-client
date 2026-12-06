// 잡으려는 실패: 글자를 눌러도 체크가 바뀌지 않거나(라벨 연결), 체크박스가 이름 없이 그려지는 것(C-43), 일부 선택(indeterminate)이 화면 낭독기에 전해지지 않는 것
import { createRef } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { Checkbox } from '@/components/checkbox/Checkbox';

describe('Checkbox', () => {
  it('글자를 이름으로 갖고, 글자를 눌러도 켜고 끈다', async () => {
    render(
      <Checkbox size="medium">채팅으로 원하는 정보를 찾기 어려워요</Checkbox>,
    );

    const checkbox = screen.getByRole('checkbox', {
      name: '채팅으로 원하는 정보를 찾기 어려워요',
    });
    expect(checkbox).not.toBeChecked();
    await userEvent.click(
      screen.getByText('채팅으로 원하는 정보를 찾기 어려워요'),
    );
    expect(checkbox).toBeChecked();
  });

  it('indeterminate 를 주면 일부 선택 상태가 되고, 끄면 풀린다', () => {
    const { rerender } = render(
      <Checkbox size="medium" indeterminate>
        모두 동의해요
      </Checkbox>,
    );

    expect(
      screen.getByRole('checkbox', { name: '모두 동의해요' }),
    ).toBePartiallyChecked();

    rerender(<Checkbox size="medium">모두 동의해요</Checkbox>);

    expect(
      screen.getByRole('checkbox', { name: '모두 동의해요' }),
    ).not.toBePartiallyChecked();
  });

  it('받은 ref 에 입력 요소를 넘긴다', () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <Checkbox size="small" ref={ref}>
        체크박스 레이블
      </Checkbox>,
    );

    expect(ref.current).toBe(screen.getByRole('checkbox'));
  });
});
