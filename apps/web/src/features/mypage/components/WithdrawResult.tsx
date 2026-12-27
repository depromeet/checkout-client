/**
 * 회원 탈퇴 결과 — 시안 `COMMON-04 / 회원 탈퇴 완료`(2896:19761) · `회원 탈퇴 실패`(2896:19773)(PRD COMMON-04 12/3 확정).
 * ⚠️ 임시: 시안 결과 안내 블록(가운데 · 사이 `spacing/24` · 안쪽 32/20, 제목 · 설명 묶음 사이 `spacing/12`)을 옮긴 것 — 공용 컴포넌트가 생기면 바꾼다.
 * 제목 `Heading 2/Bold` `gray/900` · 설명 `Body 1 Reading/Regular` `gray/500`.
 * 그림 자리는 두지 않는다 — 시안대로(12/10 결정). PRD COMMON-04 "이미지 자리 포함"과 달라 기획에 PRD 수정을 요청한다.
 * 버튼 칸은 디자인 시스템 `CTA`(완료 Single · 실패 Double — 취소 Secondary · 다시 시도하기 Primary). 아래에 기기 아래 안전 영역을 비운다.
 */
import { Button } from '@/components/button/Button';
import { Cta } from '@/components/cta/Cta';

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
        <div className="flex flex-col gap-12">
          <h2 className="typo-heading-2-bold text-gray-900">{content.title}</h2>
          <p className="typo-body-1-reading-regular whitespace-pre-line text-gray-500">
            {content.description}
          </p>
        </div>
      </div>
      {props.variant === 'done' ? (
        <Cta safeArea>
          <Button variant="primary" size="large" onClick={props.onGoHome}>
            처음으로
          </Button>
        </Cta>
      ) : (
        <Cta variant="double" safeArea>
          <Button
            variant="secondary"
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
        </Cta>
      )}
    </div>
  );
}
