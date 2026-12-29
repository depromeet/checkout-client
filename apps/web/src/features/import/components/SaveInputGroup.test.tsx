// 잡으려는 실패: 입력이 화면 값으로 올라가지 않는 것, 오류를 엉뚱한 칸에 보이거나 보이지 않는 것,
// 메모 카운터와 입력을 막는 기준이 어긋나는 것, 메모가 200자를 넘겨 입력되거나 200자에 닿아도 알리지 않는 것, 하루 한도를 다 써도 입력이 켜져 있는 것,
// 동의를 철회한 동안 칸이 켜진 모양으로 입력되거나, 칸을 눌러도 · 키보드로 쓰려 해도(한글 조합 · 붙여넣기 포함) 안내 창을 띄우지 않거나,
// 창을 닫은 뒤 꺼진 칸에 포커스가 남는 것
import { useState } from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SaveInputGroup } from '@/features/import/components/SaveInputGroup';
import type { SaveItemInput } from '@/features/import/import-api';
import type { SaveErrorKind } from '@/features/import/utils';

const RESET_AT = '2026-12-12T15:00:00Z';
const save = (used: number) => ({ used, limit: 20, resetAt: RESET_AT });

interface HarnessProps {
  initial?: SaveItemInput;
  error?: SaveErrorKind | null;
  used?: number;
  consentWithdrawn?: boolean;
  onConsentRequired?: () => void;
}

/** 화면처럼 값을 쥐고 내려 준다 */
function Harness({
  initial = { url: '', memo: '' },
  error = null,
  used = 0,
  consentWithdrawn = false,
  onConsentRequired = () => {},
}: HarnessProps) {
  const [value, setValue] = useState(initial);
  return (
    <SaveInputGroup
      memoPlaceholder="내용을 입력해주세요."
      value={value}
      onValueChange={setValue}
      error={error}
      save={save(used)}
      onUrlCheck={() => {}}
      consentWithdrawn={consentWithdrawn}
      onConsentRequired={onConsentRequired}
    />
  );
}

describe('SaveInputGroup', () => {
  it('링크 · 메모를 입력하면 값이 바뀌고 메모 글자 수를 보인다', async () => {
    render(<Harness />);

    await userEvent.type(
      screen.getByRole('textbox', { name: '링크' }),
      'https://brunch.co.kr/@example/123',
    );
    await userEvent.type(
      screen.getByRole('textbox', { name: '메모' }),
      '주말에 볼 것',
    );

    expect(screen.getByRole('textbox', { name: '링크' })).toHaveValue(
      'https://brunch.co.kr/@example/123',
    );
    expect(screen.getByText('7/200')).toBeInTheDocument();
  });

  it('끝 공백이 섞여도 카운터는 막는 기준과 같게 입력 그대로 센다', () => {
    render(
      <Harness
        initial={{ url: '', memo: `${'a'.repeat(190)}${' '.repeat(10)}` }}
      />,
    );

    // 공백까지 200자라 입력이 막히고 안내가 뜨는 때, 카운터도 200/200 이어야 어긋나지 않는다
    expect(screen.getByText('200/200')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: '메모' })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it.each([
    ['invalidUrl', '링크 주소가 맞는지 확인해 주세요.'],
    ['urlTooLong', '링크가 너무 길어요. 주소를 다시 확인해 주세요.'],
  ] as const)(
    '서버가 %s 로 거절하면 링크 칸 아래에 알린다',
    (error, message) => {
      render(<Harness error={error} />);

      const url = screen.getByRole('textbox', { name: '링크' });
      expect(url).toHaveAttribute('aria-invalid', 'true');
      expect(url).toHaveAccessibleDescription(message);
      expect(screen.getByRole('textbox', { name: '메모' })).toHaveAttribute(
        'aria-invalid',
        'false',
      );
    },
  );

  it('메모는 200자에서 더 입력되지 않고, 200자에 닿으면 메모 칸 아래에 알린다', async () => {
    render(<Harness initial={{ url: '', memo: 'a'.repeat(199) }} />);

    const memoField = screen.getByRole('textbox', { name: '메모' });
    expect(memoField).toHaveAttribute('aria-invalid', 'false');

    await userEvent.type(memoField, 'bc');
    expect(memoField).toHaveValue(`${'a'.repeat(199)}b`);
    expect(screen.getByText('200/200')).toBeInTheDocument();
    expect(memoField).toHaveAttribute('aria-invalid', 'true');
    expect(memoField).toHaveAccessibleDescription(
      '메모는 200자까지 입력할 수 있어요.',
    );
  });

  it('서버가 메모 200자 초과로 거절해도 메모 칸 아래에 알린다', () => {
    render(<Harness error="memoTooLong" />);

    expect(
      screen.getByRole('textbox', { name: '메모' }),
    ).toHaveAccessibleDescription('메모는 200자까지 입력할 수 있어요.');
  });

  it('입력 칸 오류가 아닌 실패(한도 · 연결)는 칸 아래에 보이지 않는다', () => {
    render(<Harness error="unknown" />);

    expect(screen.getByRole('textbox', { name: '링크' })).toHaveAttribute(
      'aria-invalid',
      'false',
    );
    expect(screen.getByRole('textbox', { name: '메모' })).toHaveAttribute(
      'aria-invalid',
      'false',
    );
  });

  it('하루 한도를 다 쓰면 안내 줄 없이 두 칸을 끈다', () => {
    render(<Harness used={20} />);

    // 시안(2782:17243)에 없는 안내 줄을 두지 않는다(#226)
    expect(screen.queryByText(/하루에 20개까지/)).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: '링크' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: '메모' })).toBeDisabled();
  });

  it('한도가 남았으면 안내 없이 두 칸이 켜져 있다', () => {
    render(<Harness used={19} />);

    expect(screen.queryByText(/하루에 20개까지/)).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: '링크' })).toBeEnabled();
    expect(screen.getByRole('textbox', { name: '메모' })).toBeEnabled();
  });

  it('동의를 철회한 동안은 두 칸이 꺼진 모양으로 입력되지 않고, 누르면 안내를 알리고 포커스를 남기지 않는다', async () => {
    const onConsentRequired = vi.fn();
    render(<Harness consentWithdrawn onConsentRequired={onConsentRequired} />);

    for (const name of ['링크', '메모']) {
      const field = screen.getByRole('textbox', { name });
      // 누르면 안내를 띄워야 해 disabled 가 아니다
      expect(field).toBeEnabled();
      expect(field).toHaveAttribute('aria-disabled', 'true');
      await userEvent.type(field, 'https://example.com');
      expect(field).toHaveValue('');
      expect(field).not.toHaveFocus();
    }
    expect(onConsentRequired).toHaveBeenCalledTimes(2);
  });

  it('동의를 철회한 동안 키보드로 들어온 칸에서 글자나 Enter 를 누르면 안내를 알리고 포커스를 남기지 않는다', async () => {
    const onConsentRequired = vi.fn();
    render(<Harness consentWithdrawn onConsentRequired={onConsentRequired} />);

    for (const [name, key, tabs] of [
      ['링크', 'a', 1],
      // 앞 칸에서 포커스가 빠져 처음부터 — 링크 칸을 지나 메모 칸으로
      ['메모', '{Enter}', 2],
    ] as const) {
      const field = screen.getByRole('textbox', { name });
      // 들어오기만 해서는 띄우지 않는다 — 창을 닫으면 포커스가 칸으로 돌아와 다시 열린다
      for (let i = 0; i < tabs; i += 1) await userEvent.tab();
      expect(field).toHaveFocus();
      expect(onConsentRequired).not.toHaveBeenCalled();
      await userEvent.keyboard(key);
      expect(field).toHaveValue('');
      expect(field).not.toHaveFocus();
      expect(onConsentRequired).toHaveBeenCalledOnce();
      onConsentRequired.mockClear();
    }
  });

  it('동의를 철회한 동안 한글 조합 입력 · 붙여넣기 · 잘라내기도 쓰려는 것으로 알리고, 복사는 지나간다', () => {
    const onConsentRequired = vi.fn();
    render(<Harness consentWithdrawn onConsentRequired={onConsentRequired} />);
    const field = screen.getByRole('textbox', { name: '메모' });

    // 한글 입력기는 글자 대신 key 'Process' 를 보낸다
    for (const init of [
      { key: 'Process', isComposing: true },
      { key: 'v', ctrlKey: true },
      { key: 'x', metaKey: true },
    ]) {
      field.focus();
      fireEvent.keyDown(field, init);
      expect(field).not.toHaveFocus();
    }
    expect(onConsentRequired).toHaveBeenCalledTimes(3);

    field.focus();
    fireEvent.keyDown(field, { key: 'c', ctrlKey: true });
    fireEvent.keyDown(field, { key: 'Tab' });
    expect(field).toHaveFocus();
    expect(onConsentRequired).toHaveBeenCalledTimes(3);
  });
});
