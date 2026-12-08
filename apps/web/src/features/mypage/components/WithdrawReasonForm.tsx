'use client';

/**
 * 회원 탈퇴 사유 · 확인 시트 그리기 — 시안 `COMMON-04 / 회원 탈퇴 · 사유` · `사유 선택함` · `회원 탈퇴 확인`.
 * 사유를 하나라도 고르면 [탈퇴하기]가 켜지고, 누르면 확인 바텀시트가 열린다(PRD COMMON-04). [취소]는 시트만 닫는다.
 * 시트의 [탈퇴하기]는 고른 사유를 넘긴다 — 요청과 결과는 `WithdrawForm` 이 맡는다.
 * 아래 버튼 칸 · 시트 버튼은 디자인 시스템 `CTA`(Single · Vertical), 시트는 `Bottom Sheet` 핸들 + 푸터.
 * 머리 글 위아래 `spacing/24` · 좌우 `spacing/20` · `Heading 2/Bold` `gray/900`, 사유 줄 위아래 `spacing/12`(2896:19725).
 * ⚠️ 확인 단계는 PRD "확인 시트"대로 바텀시트다 — 지금 시안(2896:21183)은 가운데 `Dialog` 라 어느 쪽으로 할지 정해야 한다.
 * 웹에서는 Safe Area 를 비우지 않는다(옛 ActionArea 판단 그대로).
 */
import { useState } from 'react';

import { BottomSheet } from '@/components/bottom-sheet/BottomSheet';
import { Button } from '@/components/button/Button';
import { Checkbox } from '@/components/checkbox/Checkbox';
import { Cta } from '@/components/cta/Cta';
import {
  WITHDRAWAL_REASONS,
  type WithdrawalReason,
} from '@/features/member/api/withdraw-member.schema';

// 사유 문구는 PRD COMMON-04 · 시안 순서 그대로, 값은 서버 `WithdrawalReason`
const REASON_LABEL: Record<WithdrawalReason, string> = {
  ITEMS_POORLY_ORGANIZED: '담아둔 정보가 잘 정리되지 않아요',
  CHAT_HARD_TO_FIND: '채팅으로 원하는 정보를 찾기 어려워요',
  ANSWER_INACCURATE: '찾은 답변이 정확하지 않아요',
  USE_LESS_THAN_EXPECTED: '생각보다 자주 쓰지 않게 돼요',
  USING_OTHER_SERVICE: '다른 서비스를 쓰고 있어요',
  OTHER: '기타',
};

interface WithdrawReasonFormProps {
  isConfirmOpen: boolean;
  onConfirmOpenChange: (open: boolean) => void;
  /** 탈퇴를 요청하는 중이면 시트 버튼을 잠근다 */
  isWithdrawing: boolean;
  /** 시트의 [탈퇴하기] — 고른 사유 */
  onWithdraw: (reasons: readonly WithdrawalReason[]) => void;
}

export function WithdrawReasonForm({
  isConfirmOpen,
  onConfirmOpenChange,
  isWithdrawing,
  onWithdraw,
}: WithdrawReasonFormProps) {
  const [reasons, setReasons] = useState<WithdrawalReason[]>([]);

  const handleToggleReason = (reason: WithdrawalReason, checked: boolean) => {
    setReasons((prev) =>
      checked ? [...prev, reason] : prev.filter((item) => item !== reason),
    );
  };

  return (
    <div className="flex flex-1 flex-col">
      <h2 className="px-20 py-24 typo-heading-2-bold whitespace-pre-line text-gray-900">
        {'떠나시는 이유를 알려주세요\n더 나은 서비스를 만드는 데 참고할게요'}
      </h2>
      <fieldset className="flex flex-1 flex-col px-20">
        <legend className="sr-only">탈퇴 사유</legend>
        {WITHDRAWAL_REASONS.map((reason) => (
          <Checkbox
            key={reason}
            className="py-12"
            checked={reasons.includes(reason)}
            onChange={(event) =>
              handleToggleReason(reason, event.target.checked)
            }
          >
            {REASON_LABEL[reason]}
          </Checkbox>
        ))}
      </fieldset>
      <Cta safeArea={false}>
        <Button
          variant="primary"
          size="large"
          disabled={reasons.length === 0}
          onClick={() => onConfirmOpenChange(true)}
        >
          탈퇴하기
        </Button>
      </Cta>
      <BottomSheet
        open={isConfirmOpen}
        onOpenChange={onConfirmOpenChange}
        aria-label="탈퇴할까요?"
        handle
        footer={
          <Cta variant="vertical" safeArea={false}>
            <Button
              variant="primary"
              size="large"
              disabled={isWithdrawing}
              onClick={() => onWithdraw(reasons)}
            >
              탈퇴하기
            </Button>
            <Button
              variant="outlined"
              size="large"
              disabled={isWithdrawing}
              onClick={() => onConfirmOpenChange(false)}
            >
              취소
            </Button>
          </Cta>
        }
      >
        <div className="flex flex-col items-center gap-12 pt-24 pb-12 text-center">
          <p className="typo-heading-1-bold text-gray-900">탈퇴할까요?</p>
          <p className="typo-body-1-reading-regular whitespace-pre-line text-gray-900">
            {'모아둔 정보와 메모, 챗봇과 나눈 대화를\n다시 볼 수 없어요.'}
          </p>
        </div>
      </BottomSheet>
    </div>
  );
}
