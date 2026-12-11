'use client';

/**
 * 마이페이지 "로그아웃" 줄 — 누르면 시안 `COMMON-04 / 로그아웃 확인` 창이 열린다.
 * 줄은 공용 `ListCell`(Trailing=Chevron · 버튼 줄), 창은 공용 `Dialog`(Tone=Negative · Type=Double — 취소 Text · 로그아웃 Negative).
 * [로그아웃]은 `useLogout` 으로 이 기기 로그인을 지우고, 끝나면 로그인 화면으로 간다. 토스트는 띄우지 않는다(PRD COMMON-04).
 * 실패 문구는 시안에 없어 `ApiError` 가 주는 문구를 창 설명 아래에 띄운다.
 */
import { useState } from 'react';

import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';
import { leaveModalHistory } from '@/components/dialog/useModalHistory';
import { ListCell } from '@/components/list-cell/ListCell';
import { useLogout } from '@/features/auth/auth-queries';
import { ROUTES } from '@/lib/routes';

export function LogoutMenuItem() {
  const [isOpen, setIsOpen] = useState(false);
  const { mutate: logout, isPending, isSuccess, error, reset } = useLogout();
  // 성공하면 페이지를 옮긴다 — 옮기는 사이 다시 누르지 못하게 성공 뒤에도 잠가 둔다
  const isLocked = isPending || isSuccess;

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    // 열 때도 되돌린다 — 보내는 중 닫은 뒤 도착한 실패가 다음에 연 창에 남지 않게.
    // 보내는 중에는 reset 하지 않는다 — reset 하면 mutate 의 onSuccess 가 끊겨, 로그아웃은 됐는데 로그인 화면으로 가지 않는다
    if (!isPending) reset();
  };

  const handleLogout = () => {
    logout(undefined, {
      // 창이 쌓은 기록 칸을 먼저 걷고 떠난다 — 남기면 로그인 화면에서 뒤로 가기가 같은 마이페이지 칸을 한 번 더 지난다
      onSuccess: () =>
        leaveModalHistory(() => window.location.assign(ROUTES.login)),
    });
  };

  return (
    <>
      <ListCell trailing="chevron" onClick={() => handleOpenChange(true)}>
        로그아웃
      </ListCell>
      <Dialog
        open={isOpen}
        onOpenChange={handleOpenChange}
        tone="negative"
        variant="double"
        title="로그아웃할까요?"
        actions={
          <>
            <Button
              variant="text"
              size="medium"
              disabled={isLocked}
              onClick={() => handleOpenChange(false)}
            >
              취소
            </Button>
            <Button
              variant="negative"
              size="medium"
              disabled={isLocked}
              onClick={handleLogout}
            >
              로그아웃
            </Button>
          </>
        }
      >
        다시 로그인하면 저장한 정보와 대화를 그대로 볼 수 있어요.
        {error !== null && (
          <span
            role="alert"
            className="mt-8 block text-foreground-negative-primary"
          >
            {error.message}
          </span>
        )}
      </Dialog>
    </>
  );
}
