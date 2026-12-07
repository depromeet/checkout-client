'use client';

/**
 * 회원 탈퇴 사유 → 확인 — 시안 `COMMON-04 / 회원 탈퇴 · 사유` · `사유 선택함` · `회원 탈퇴 확인`.
 * 사유를 하나라도 고르면 [탈퇴하기]가 켜지고, 누르면 확인 바텀시트가 열린다(PRD COMMON-04). [취소]는 시트만 닫는다.
 * 시트의 [탈퇴하기]를 누르면 완료 화면으로 넘어간다 — 탈퇴 API 가 생기면 그 결과로 완료 · 실패를 가른다. 지금은 실패로 가는 길이 없다.
 * 완료 [처음으로]는 로그인 화면, 실패 [취소]는 마이페이지로 간다(PRD COMMON-04). 사유를 꼭 골라야 하는지는 PRD 논의.
 * ⚠️ 임시 시안 값: 머리 글 위아래 24 · 좌우 20, 아래 버튼 칸 위 12(공용 `ActionArea` 는 20), 시트 제목 묶음 위 32 · 사이 12. 머리 글 #000000 은 시안에 변수 없어 gray-900.
 */
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { ActionArea } from '@/components/action-area/ActionArea';
import { BottomSheet } from '@/components/bottom-sheet/BottomSheet';
import { Button } from '@/components/button/Button';
import { Checkbox } from '@/components/checkbox/Checkbox';
import { WithdrawResult } from '@/features/mypage/components/WithdrawResult';
import { ROUTES } from '@/lib/routes';

const WITHDRAW_REASONS = [
  '담아둔 정보가 잘 정리되지 않아요',
  '채팅으로 원하는 정보를 찾기 어려워요',
  '찾은 답변이 정확하지 않아요',
  '생각보다 자주 쓰지 않게 돼요',
  '다른 서비스를 쓰고 있어요',
] as const;

type WithdrawReason = (typeof WITHDRAW_REASONS)[number];

type WithdrawStep = 'reason' | 'done' | 'failed';

export function WithdrawForm() {
  const router = useRouter();
  const [reasons, setReasons] = useState<WithdrawReason[]>([]);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [step, setStep] = useState<WithdrawStep>('reason');

  const handleToggleReason = (reason: WithdrawReason, checked: boolean) => {
    setReasons((prev) =>
      checked ? [...prev, reason] : prev.filter((item) => item !== reason),
    );
  };

  const handleWithdraw = () => {
    setIsConfirmOpen(false);
    setStep('done');
  };

  if (step === 'done') {
    return (
      <WithdrawResult
        variant="done"
        onGoHome={() => router.push(ROUTES.login)}
      />
    );
  }
  if (step === 'failed') {
    return (
      <WithdrawResult
        variant="failed"
        onCancel={() => router.push(ROUTES.mypage)}
        onRetry={handleWithdraw}
      />
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <h2 className="px-20 py-24 typo-heading-2-bold whitespace-pre-line text-gray-900">
        {'떠나시는 이유를 알려주세요\n더 나은 서비스를 만드는 데 참고할게요'}
      </h2>
      <fieldset className="flex flex-1 flex-col px-20">
        <legend className="sr-only">탈퇴 사유</legend>
        {WITHDRAW_REASONS.map((reason) => (
          <Checkbox
            key={reason}
            size="medium"
            className="py-14"
            checked={reasons.includes(reason)}
            onChange={(event) =>
              handleToggleReason(reason, event.target.checked)
            }
          >
            {reason}
          </Checkbox>
        ))}
      </fieldset>
      <div className="px-20 pt-12 pb-20">
        <Button
          variant="primary"
          size="large"
          disabled={reasons.length === 0}
          onClick={() => setIsConfirmOpen(true)}
          className="w-full"
        >
          탈퇴하기
        </Button>
      </div>
      <BottomSheet
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        aria-label="탈퇴할까요?"
      >
        <div className="flex flex-col items-center gap-12 px-20 pt-32 pb-20 text-center">
          <p className="typo-heading-1-bold text-gray-900">탈퇴할까요?</p>
          <p className="typo-body-1-reading-regular whitespace-pre-line text-gray-900">
            {'모아둔 정보와 메모, 챗봇과 나눈 대화를\n다시 볼 수 없어요.'}
          </p>
        </div>
        <ActionArea variant="strong">
          <Button variant="primary" size="large" onClick={handleWithdraw}>
            탈퇴하기
          </Button>
          <Button
            variant="outlined"
            size="large"
            onClick={() => setIsConfirmOpen(false)}
          >
            취소
          </Button>
        </ActionArea>
      </BottomSheet>
    </div>
  );
}
