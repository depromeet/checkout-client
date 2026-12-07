'use client';

/**
 * 마이페이지 "로그아웃" 줄 — 누르면 시안 `COMMON-04 / 로그아웃 확인` 창이 열린다.
 * 줄은 공용 `ListCell`(Trailing=Chevron · 버튼 줄), 창은 공용 `Dialog`(Tone=Negative · Type=Double — 취소 Text · 로그아웃 Negative).
 * [로그아웃]은 `logout()` 을 부른다 — 끝나면 로그인 화면으로 간다. 토스트는 띄우지 않는다(PRD COMMON-04).
 * 실패 문구는 시안에 없어 `ApiError` 가 주는 문구를 창 설명 아래에 띄운다.
 */
import { useState } from 'react';

import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';
import { ListCell } from '@/components/list-cell/ListCell';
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
      <ListCell trailing="chevron" onClick={() => setIsOpen(true)}>
        로그아웃
      </ListCell>
      <Dialog
        open={isOpen}
        onOpenChange={handleOpenChange}
        variant="double"
        align="left"
        title="로그아웃할까요?"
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
      >
        다시 로그인하면 저장한 정보와 대화를 그대로 볼 수 있어요.
        {errorMessage !== null && (
          <span
            role="alert"
            className="mt-8 block text-foreground-negative-primary"
          >
            {errorMessage}
          </span>
        )}
      </Dialog>
    </>
  );
}
