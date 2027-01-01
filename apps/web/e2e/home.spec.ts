import { expect, test } from '@playwright/test';

// 탭 화면은 로그인한 회원만 본다 — 로그인 여부는 proxy 가 로그인됨 표시 쿠키로 그리기 전에 가른다.
// CI 에는 서버가 없어 로그인할 수 없으므로, 로그인하지 않은 사람이 보는 화면만 본다
test('로그인 화면이 열린다', async ({ page }) => {
  await page.goto('/login');

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: '카카오 로그인' })).toBeVisible();
});

test('로그인하지 않은 채 회원 화면을 열면 로그인 화면으로 간다 — 돌아올 곳을 싣는다', async ({
  page,
}) => {
  await page.goto('/collection');

  await expect(page).toHaveURL(/\/login\?next=%2Fcollection$/);
  await expect(page.getByRole('link', { name: '카카오 로그인' })).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: '하단 탭' }),
  ).not.toBeVisible();
});

// 이미 설치된 앱의 공유 시트가 정리 중인 저장물의 [보러가기]로 여는 주소다 — 화면은 지웠어도 없는 페이지가 되면 안 된다
test('지운 가져오기 화면 주소는 컬렉션 전체 목록으로 넘긴다', async ({
  page,
}) => {
  await page.goto('/import');

  await expect(page).toHaveURL(/\/login\?next=%2Fcollection%2Fall$/);
});
