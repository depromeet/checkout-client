'use client';

/**
 * 회원 탈퇴 사유 · 확인 창 그리기 — 시안 `COMMON-04 / 회원 탈퇴 · 사유` · `사유 선택함` · `회원 탈퇴 확인`.
 * 사유를 하나라도 고르면 [탈퇴하기]가 켜지고, 누르면 확인 창이 열린다. [취소]는 창만 닫는다.
 * 창의 [탈퇴하기]는 고른 사유를 넘긴다 — 요청과 결과는 `WithdrawForm` 이 맡는다.
 * 아래 버튼 칸은 디자인 시스템 `CTA`(Single), 확인 창은 공용 `Dialog`(Tone=Negative · Type=Double — 취소 Text · 탈퇴하기 Negative, 2896:21183).
 * 머리 글 위아래 `spacing/24` · 좌우 `spacing/20` · `Heading 2/Bold` `gray/900`, 사유 줄 위아래 `spacing/12`(2896:19725).
 * 확인 창은 시안대로 가운데 `Dialog` 다(12/10 결정) — PRD COMMON-04 의 "확인 시트"와 달라 기획에 PRD 수정을 요청한다.
 * 버튼 칸 아래에 기기 아래 안전 영역을 비운다 — iPhone 앱에서 버튼이 홈 바 자리에 붙는다(#387).
 */
import { useState } from 'react';

import { Button } from '@/components/button/Button';
import { Checkbox } from '@/components/checkbox/Checkbox';
import { Cta } from '@/components/cta/Cta';
import { Dialog } from '@/components/dialog/Dialog';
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
  /** 탈퇴를 요청하는 중이면 창 버튼을 잠근다 */
  isWithdrawing: boolean;
  /** 창의 [탈퇴하기] — 고른 사유 */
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
      <Cta safeArea>
        <Button
          variant="primary"
          size="large"
          disabled={reasons.length === 0}
          onClick={() => onConfirmOpenChange(true)}
        >
          탈퇴하기
        </Button>
      </Cta>
      <Dialog
        open={isConfirmOpen}
        onOpenChange={onConfirmOpenChange}
        tone="negative"
        variant="double"
        title="탈퇴할까요?"
        actions={
          <>
            <Button
              variant="text"
              size="medium"
              disabled={isWithdrawing}
              onClick={() => onConfirmOpenChange(false)}
            >
              취소
            </Button>
            <Button
              variant="negative"
              size="medium"
              disabled={isWithdrawing}
              onClick={() => onWithdraw(reasons)}
            >
              탈퇴하기
            </Button>
          </>
        }
      >
        <span className="whitespace-pre-line">
          {'모아둔 정보와 메모, 채팅에서 나눈 대화를\n다시 볼 수 없어요.'}
        </span>
      </Dialog>
    </div>
  );
}
