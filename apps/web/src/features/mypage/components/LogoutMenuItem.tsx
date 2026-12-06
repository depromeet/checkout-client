'use client';

/**
 * 마이페이지 "로그아웃" 줄 — 누르면 시안 `COMMON-04 / 로그아웃 확인` 창이 열린다.
 * 줄 모양은 공용 `ListCell` 과 같다. `ListCell` 이 링크만 받아서, 버튼 변형이 생기면 그것으로 바꾼다.
 * [로그아웃]은 `logout()` 을 부른다 — 끝나면 로그인 화면으로 가서 "로그아웃했어요." 를 띄운다(PRD COMMON-04).
 * 실패 문구는 시안에 없어 `ApiError` 가 주는 문구를 창 설명 아래에 띄운다.
 */
import { useState } from 'react';

import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';
import { ChevronRightTightSmallIcon } from '@/components/icons/ChevronRightTightSmallIcon';
import { ApiError } from '@/lib/api/api-error';
import { logout } from '@/lib/api/session';

export function LogoutMenuItem() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) setErrorMessage(null);
  };

  // 성공하면 logout() 이 페이지를 옮기므로 isPending 을 되돌리지 않는다 — 옮기는 사이 다시 누르지 못하게
  const handleLogout = async () => {
    setIsPending(true);
    setErrorMessage(null);
    try {
      await logout();
    } catch (error) {
      setIsPending(false);
      // logout() 은 실패를 모두 ApiError 로 바꿔 던진다 — 그 밖의 것은 코드 버그라 그대로 올린다
      if (!(error instanceof ApiError)) throw error;
      setErrorMessage(error.message);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex w-full items-center gap-8 py-12 text-left typo-body-1-normal-medium text-gray-900 focus-visible:outline-2 focus-visible:outline-gray-900"
      >
        <span className="min-w-0 flex-1">로그아웃</span>
        <ChevronRightTightSmallIcon className="h-dimension-16 w-auto shrink-0 text-gray-700/28" />
      </button>
      <Dialog
        open={isOpen}
        onOpenChange={handleOpenChange}
        title="로그아웃할까요?"
        description={
          <>
            다시 로그인하면 저장한 정보와 대화를 그대로 볼 수 있어요.
            {errorMessage !== null && (
              <span
                role="alert"
                className="mt-8 block text-foreground-negative-primary"
              >
                {errorMessage}
              </span>
            )}
          </>
        }
        actions={
          <>
            <Button
              variant="text"
              size="medium"
              disabled={isPending}
              onClick={() => handleOpenChange(false)}
            >
              취소
            </Button>
            <Button
              variant="negative"
              size="medium"
              disabled={isPending}
              onClick={handleLogout}
            >
              로그아웃
            </Button>
          </>
        }
      />
    </>
  );
}
