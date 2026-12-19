'use client';

/**
 * 개인정보 및 데이터 관리 — 시안 `COMMON-03 / 개인정보 및 데이터 관리 (동의함)` · `(철회함)` 과 `동의 철회 확인` · `다시 동의 확인` 창.
 * 동의 상태 · 동의한 날은 동의 상태(A-6)의 외부 AI 전송 동의 줄. 창의 [철회하기]는 A-7, [동의하기]는 A-4(`AI_TRANSFER`)를 부른다.
 * 끝나면 내 정보 · 동의 상태를 다시 받아 화면이 바뀌고 창이 닫힌다. 창을 닫으면 저장 실패 문구를 지운다.
 * 창 문구 · 보낼 요청은 창을 연 때의 상태로 고정한다 — 다시 받기가 창 닫기보다 먼저 끝나 열린 창이 반대 창으로 바뀌지 않게(#347).
 * 불러오는 중 · 불러오기 실패는 부르는 쪽의 `QueryBoundary` 가 맡는다(C-17).
 * 저장 실패 문구는 시안에 없어 로그아웃 창처럼 창 설명 아래에 띄운다.
 * 시안: 동의함 2869:40944 · 철회함 2869:41217 · 철회 확인 창 2869:38009 · 다시 동의 확인 창 2869:38006(3177:30040 · 3177:30057 은 같은 그림).
 * 카드 사이 16, 둘째 카드 제목 `Body 1 Normal/Bold` `gray/800` · 설명 `Label 1 Reading/Regular` `gray/500` · 화살표 `gray/200` · 글과 화살표 사이 12.
 * 창 설명은 시안대로 점 없이 줄만 나눈다. 창은 두 시안 모두 Tone=Negative · Type=Double — 취소 Text · 동작 Negative(다시 동의도 시안대로 `primary/500` 글씨).
 * 창 문구는 시안 · PRD COMMON-03(12/3 확정) 그대로. 보내는 정보는 OQ-36 이 닫히면 맞춘다.
 */
import { useState } from 'react';

import { useSuspenseQuery } from '@tanstack/react-query';

import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';
import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import {
  ConsentCard,
  type ConsentStatus,
} from '@/features/consent/components/ConsentCard';
import { AI_REAGREE_COPY } from '@/features/consent/consent-copy';
import {
  memberQueries,
  useAgreeTerms,
  useWithdrawAiTransfer,
} from '@/features/member/member-queries';

interface ConsentAction {
  label: string;
  description: string;
  dialogTitle: string;
  dialogDescription: readonly string[];
  confirmLabel: string;
}

const ACTION: Record<ConsentStatus, ConsentAction> = {
  agreed: {
    label: '동의 철회하기',
    description:
      '철회는 탈퇴가 아니에요. 계정과 저장물, 대화는 그대로 남고 다시 동의하면 바로 쓸 수 있어요.',
    dialogTitle: '외부 AI 전송 동의를 철회할까요?',
    dialogDescription: [
      '새 링크 저장과 챗봇 질문을 쓸 수 없어요. 정리 중인 정보는 정리가 멈춰요.',
      '담아둔 정보와 대화는 그대로 볼 수 있고, 다시 동의하면 바로 이전처럼 쓸 수 있어요.',
      '이미 보낸 정보에는 적용되지 않아요. 데이터를 지우려면 회원 탈퇴를 이용해 주세요.',
    ],
    confirmLabel: '철회하기',
  },
  withdrawn: {
    label: '다시 동의하기',
    description:
      '지금은 외부 AI 전송이 멈춰 있어요. 계정과 저장물, 대화는 그대로 남아 있어요.',
    dialogTitle: AI_REAGREE_COPY.title,
    dialogDescription: AI_REAGREE_COPY.description,
    confirmLabel: AI_REAGREE_COPY.confirm,
  },
};

export function ConsentSettings() {
  const { data } = useSuspenseQuery(memberQueries.termsAgreements());
  const withdraw = useWithdrawAiTransfer();
  const agree = useAgreeTerms();
  // 창을 연 때의 동의 상태 — 열려 있는 동안 창 문구와 [철회하기]·[동의하기]가 이 값을 따른다
  const [dialogStatus, setDialogStatus] = useState<ConsentStatus | null>(null);
  const agreement = data.aiTransfer;
  const status: ConsentStatus = agreement.agreed ? 'agreed' : 'withdrawn';
  const action = ACTION[status];
  const dialogAction = ACTION[dialogStatus ?? status];
  const isSaving = withdraw.isPending || agree.isPending;
  // 창이 열린 동안 실패한 쪽의 문구 — 닫으면 지운다
  const saveError = withdraw.error ?? agree.error;

  const handleDialogOpenChange = (open: boolean) => {
    setDialogStatus(open ? status : null);
    if (!open) {
      withdraw.reset();
      agree.reset();
    }
  };

  const handleConfirm = () => {
    const onSuccess = () => handleDialogOpenChange(false);
    if (dialogStatus === 'agreed') withdraw.mutate(undefined, { onSuccess });
    else agree.mutate(['AI_TRANSFER'], { onSuccess });
  };

  return (
    <div className="flex flex-col gap-16 px-20 py-8">
      <ConsentCard status={status} agreedAt={agreement.agreedAt} />
      <button
        type="button"
        onClick={() => handleDialogOpenChange(true)}
        className="flex w-full items-center gap-12 rounded-12 bg-white p-16 text-left focus-visible:outline-2 focus-visible:outline-gray-900"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-4">
          <span className="typo-body-1-normal-bold text-gray-800">
            {action.label}
          </span>
          <span className="typo-label-1-reading-regular text-gray-500">
            {action.description}
          </span>
        </span>
        <CaretRightIcon className="size-dimension-20 shrink-0 text-gray-200" />
      </button>
      <Dialog
        open={dialogStatus !== null}
        onOpenChange={handleDialogOpenChange}
        tone="negative"
        variant="double"
        title={dialogAction.dialogTitle}
        actions={
          <>
            <Button
              variant="text"
              size="medium"
              disabled={isSaving}
              onClick={() => handleDialogOpenChange(false)}
            >
              취소
            </Button>
            <Button
              variant="negative"
              size="medium"
              disabled={isSaving}
              onClick={handleConfirm}
            >
              {dialogAction.confirmLabel}
            </Button>
          </>
        }
      >
        {dialogAction.dialogDescription.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
        {saveError !== null && (
          <span role="alert" className="block text-foreground-negative-primary">
            {saveError.message}
          </span>
        )}
      </Dialog>
    </div>
  );
}
