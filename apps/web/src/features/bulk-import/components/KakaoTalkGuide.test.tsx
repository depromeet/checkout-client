// 잡으려는 실패: 기기와 다른 가이드나 버튼이 나오는 것, 앱과 휴대폰 웹의 가이드가 바뀌는 것, 휴대폰 웹의 마지막 단계에서 파일을 올리지 못하는 것, 알 수 없는 기기에서 고르는 줄이 없거나 · 아는 기기에서 나오는 것, 리눅스 · 크롬북에서 휴대폰 가이드나 [카카오톡 열기]가 나오는 것,
// 안드로이드 · iOS 를 바꿨는데 내용이 그대로거나 첫 단계로 돌아가지 않는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';

import { ExportFileProvider } from '@/features/bulk-import/components/ExportFileProvider';
import { KakaoTalkGuide } from '@/features/bulk-import/components/KakaoTalkGuide';

// jsdom 에는 Next 라우터가 없다
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderOn(userAgent: string, maxTouchPoints = 0) {
  vi.stubGlobal('navigator', { userAgent, maxTouchPoints });
  render(<KakaoTalkGuide />, { wrapper: ExportFileProvider });
}

it.each([
  ['Android 15 CheckOutApp/1.0.0', '대화방 설정 열기', 3, '카카오톡 열기'],
  ['iPhone CheckOutApp/1.0.0', '대화방 설정 열기', 4, '카카오톡 열기'],
  ['Macintosh', '채팅방 설정 열기', 3, '파일 올리기'],
  ['Windows NT 10.0', '대화 내보내기 선택하기', 2, '파일 올리기'],
])(
  '%s — 맞는 가이드와 버튼을 고르는 줄 없이 보인다',
  (userAgent, title, count, action) => {
    renderOn(userAgent);
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^\d단계$/ })).toHaveLength(
      count,
    );
    expect(screen.getByRole('button', { name: action })).toBeInTheDocument();
    expect(
      screen.queryByRole('group', { name: '기기' }),
    ).not.toBeInTheDocument();
  },
);

it.each([
  [
    '앱',
    'Android 15 CheckOutApp/1.0.0',
    'Checkout으로 공유하기',
    '카카오톡 열기',
  ],
  ['휴대폰 웹', 'Android 15', 'CheckOut에 파일 올리기', '파일 올리기'],
  ['휴대폰 웹', 'iPhone', 'CheckOut에 파일 올리기', '파일 올리기'],
])(
  '%s(%s) — 마지막 단계는 %s, 버튼은 [%s]',
  async (_where, userAgent, title, action) => {
    renderOn(userAgent);
    expect(
      screen.getByRole('button', { name: '카카오톡 열기' }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: '3단계' }));
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: action })).toBeInTheDocument();
  },
);

it.each([
  ['X11; Linux x86_64', 0],
  ['X11; CrOS x86_64 14541.0.0', 10],
])(
  '%s — 고르는 줄 · 점 · [카카오톡 열기] 없이 파일 올리기 한 장만 보인다',
  (userAgent, maxTouchPoints) => {
    renderOn(userAgent, maxTouchPoints);
    expect(
      screen.getByRole('heading', { name: 'CheckOut에 파일 올리기' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toEqual([
      screen.getByRole('button', { name: '파일 올리기' }),
    ]);
    expect(screen.queryByText(/단계 중/)).not.toBeInTheDocument();
  },
);

it('알 수 없는 기기에서는 골라서 보고, 바꾸면 첫 단계부터 보인다', async () => {
  renderOn('X11; Linux x86_64', 5);
  await userEvent.click(screen.getByRole('button', { name: '2단계' }));
  expect(screen.getByText(/^3단계 중 2단계/)).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'IOS' }));
  expect(screen.getByText(/^3단계 중 1단계/)).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: '3단계' }));
  expect(screen.getByText(/나의 iPhone/)).toBeVisible();
  expect(
    screen.getByRole('button', { name: '파일 올리기' }),
  ).toBeInTheDocument();
});
