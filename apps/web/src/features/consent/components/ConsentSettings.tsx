'use client';

/**
 * 개인정보 및 데이터 관리 — 시안 `COMMON-03 / 개인정보 및 데이터 관리 (동의함)` · `(철회함)` 과 `동의 철회 확인` · `다시 동의 확인` 창.
 * 동의 상태 · 동의한 날은 동의 상태(A-6)의 외부 AI 전송 동의 줄. 창의 [철회하기]는 A-7, [동의하기]는 A-4(`AI_TRANSFER`)를 부른다.
 * 끝나면 내 정보 · 동의 상태를 다시 받아 화면이 바뀌고 창이 닫힌다. 창을 닫으면 저장 실패 문구를 지운다.
 * 불러오는 중 · 불러오기 실패는 부르는 쪽의 `QueryBoundary` 가 맡는다(C-63).
 * 저장 실패 문구는 시안에 없어 로그아웃 창처럼 창 설명 아래에 띄운다.
 * ⚠️ 임시: 시안 창은 설명이 점 목록 · 제목과 사이 12 인데 공용 `Dialog` 는 설명 한 칸 · 사이 8 이라,
 * 설명 칸 안에서 점 줄을 그리고 위 4 를 더 띄운다(점 위치 · 줄 사이 8 은 시안 사진에서 잰 값). 창은 Tone=Default · Type=Double, 버튼은 화면 시안대로 취소 Text · 동작 Primary.
 * 창 문구는 시안 · PRD COMMON-03(12/3 확정) 그대로. 보내는 정보는 OQ-36 이 닫히면 맞춘다.
 * 철회함일 때 시안 상단 제목("외부 AI 전송 동의")은 PRD 와 달라 바꾸지 않았다.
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
    dialogTitle: '외부 AI 전송에 다시 동의할까요?',
    dialogDescription: [
      '담아둔 정보를 정리하고 챗봇 답변을 만들 때 Anthropic(Claude)와 Google(Gemini)로 링크 내용, 메모, 질문을 보내요.',
      '동의하면 새 링크 저장과 챗봇 질문을 바로 다시 쓸 수 있어요. 멈춘 정리도 이어서 진행돼요.',
    ],
    confirmLabel: '동의하기',
  },
};

export function ConsentSettings() {
  const { data } = useSuspenseQuery(memberQueries.termsAgreements());
  const withdraw = useWithdrawAiTransfer();
  const agree = useAgreeTerms();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const agreement = data.aiTransfer;
  const status: ConsentStatus = agreement.agreed ? 'agreed' : 'withdrawn';
  const action = ACTION[status];
  const isSaving = withdraw.isPending || agree.isPending;
  // 창이 열린 동안 실패한 쪽의 문구 — 닫으면 지운다
  const saveError = withdraw.error ?? agree.error;

  const handleDialogOpenChange = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      withdraw.reset();
      agree.reset();
    }
  };

  const handleConfirm = () => {
    const onSuccess = () => handleDialogOpenChange(false);
    if (agreement.agreed) withdraw.mutate(undefined, { onSuccess });
    else agree.mutate(['AI_TRANSFER'], { onSuccess });
  };

  return (
    <div className="flex flex-col gap-12 px-20 py-8">
      <ConsentCard status={status} agreedAt={agreement.agreedAt} />
      <button
        type="button"
        onClick={() => handleDialogOpenChange(true)}
        className="flex w-full items-center gap-8 rounded-12 bg-white p-16 text-left focus-visible:outline-2 focus-visible:outline-gray-900"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-4">
          <span className="typo-body-1-normal-medium text-gray-900">
            {action.label}
          </span>
          <span className="typo-label-2-medium text-foreground-inactive-primary">
            {action.description}
          </span>
        </span>
        <CaretRightIcon className="size-dimension-20 shrink-0 text-text-assistive" />
      </button>
      <Dialog
        open={isDialogOpen}
        onOpenChange={handleDialogOpenChange}
        variant="double"
        align="left"
        title={action.dialogTitle}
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
              variant="primary"
              size="medium"
              disabled={isSaving}
              onClick={handleConfirm}
            >
              {action.confirmLabel}
            </Button>
          </>
        }
      >
        <span className="flex flex-col gap-8 pt-4">
          {action.dialogDescription.map((line) => (
            <span key={line} className="flex gap-10">
              <span aria-hidden="true" className="w-dimension-12 text-center">
                •
              </span>
              <span className="min-w-0 flex-1">{line}</span>
            </span>
          ))}
          {saveError !== null && (
            <span role="alert" className="text-foreground-negative-primary">
              {saveError.message}
            </span>
          )}
        </span>
      </Dialog>
    </div>
  );
}
