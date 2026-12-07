/**
 * 회원 탈퇴 결과 — 시안 `COMMON-04 / 회원 탈퇴 완료` · `회원 탈퇴 실패`(PRD COMMON-04 12/3 확정).
 * ⚠️ 임시: 시안 결과 안내 블록(그림 64 · 모서리 16, 그 아래 제목 · 설명 묶음 사이 12 — 가운데 · 사이 24 · 안쪽 32/20)을 옮긴 것 — 공용 부품이 생기면 바꾼다.
 * 그림은 시안이 자리 그림(이미지 채움)이라 자리만 `gray-100` 으로 둔다. 버튼 칸은 시안 `Bottom Action`(위 12 · 좌우 20 · 아래 20).
 */
import { ActionArea } from '@/components/action-area/ActionArea';
import { Button } from '@/components/button/Button';

interface WithdrawDoneProps {
  variant: 'done';
  onGoHome: () => void;
}

interface WithdrawFailedProps {
  variant: 'failed';
  /** 다시 요청하는 중 — 두 버튼을 끈다 */
  isRetrying: boolean;
  onCancel: () => void;
  onRetry: () => void;
}

type WithdrawResultProps = WithdrawDoneProps | WithdrawFailedProps;

const CONTENT = {
  done: {
    title: '회원 탈퇴가 완료됐어요!',
    description:
      '그동안 이용해 주셔서 감사해요.\n다시 찾아 주실 때는 더 나은 모습으로 맞이할게요.',
  },
  failed: {
    title: '탈퇴하지 못했어요',
    description:
      '잠시 후 다시 시도해 주세요.\n문제가 계속되면 고객센터로 문의해 주세요.',
  },
} as const;

export function WithdrawResult(props: WithdrawResultProps) {
  const content = CONTENT[props.variant];

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col items-center justify-center gap-24 px-20 py-32 text-center">
        <div
          aria-hidden="true"
          className="size-dimension-64 rounded-16 bg-gray-100"
        />
        <div className="flex flex-col gap-12">
          <h2 className="typo-heading-2-bold text-gray-900">{content.title}</h2>
          <p className="typo-body-1-reading-regular whitespace-pre-line text-gray-900">
            {content.description}
          </p>
        </div>
      </div>
      {props.variant === 'done' ? (
        <div className="px-20 pt-12 pb-20">
          <Button
            variant="primary"
            size="large"
            className="w-full"
            onClick={props.onGoHome}
          >
            처음으로
          </Button>
        </div>
      ) : (
        <ActionArea variant="neutral">
          <Button
            variant="outlined"
            size="large"
            disabled={props.isRetrying}
            onClick={props.onCancel}
          >
            취소
          </Button>
          <Button
            variant="primary"
            size="large"
            disabled={props.isRetrying}
            onClick={props.onRetry}
          >
            다시 시도하기
          </Button>
        </ActionArea>
      )}
    </div>
  );
}
