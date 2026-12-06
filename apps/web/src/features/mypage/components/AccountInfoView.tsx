/**
 * 계정 정보 카드 그리기 — 시안 `COMMON-04 / 계정 정보` · `(이메일 없음)`. 값은 내 정보(A-5): 로그인 방식 · 가린 카카오 이메일 · 가입일.
 * 카카오가 이메일을 주지 않은 회원은 "제공된 이메일 없음"(시안 #37383c 28% → gray-700/28, COMMON-04).
 * 불러오는 동안은 값 자리를 비워 두고(시안에 로딩 모양이 없다), 실패하면 카드 자리에 실패 문구를 띄운다.
 * ⚠️ 임시: 줄은 시안 `Settings/Info Row`(높이 52 · 위아래 14 · 양끝 정렬, 이름 `Foreground/Neutral/Tertiary`)를 옮긴 것 —
 * 공용 부품이 생기면 바꾼다. 카드는 흰 바탕 · 모서리 12 · 좌우 16 · 위아래 12(색은 시안에 변수 없음).
 */
import type { ReactNode } from 'react';

import type { MyInfo } from '@/features/member/api/get-my-info.schema';
import { formatDate } from '@/features/member/utils';

const LOGIN_PROVIDER_LABEL: Record<MyInfo['loginProvider'], string> = {
  KAKAO: '카카오',
};

const NO_EMAIL = <span className="text-gray-700/28">제공된 이메일 없음</span>;

const ROW_LABELS = ['로그인 방식', '카카오 계정', '가입일'] as const;

type RowLabel = (typeof ROW_LABELS)[number];

const EMPTY_VALUES: Record<RowLabel, ReactNode> = {
  '로그인 방식': null,
  '카카오 계정': null,
  가입일: null,
};

interface AccountInfoViewProps {
  /** 내 정보 — 받기 전이면 undefined */
  info: MyInfo | undefined;
  /** 불러오기 실패 문구 — 실패가 아니면 null */
  errorMessage: string | null;
}

export function AccountInfoView({ info, errorMessage }: AccountInfoViewProps) {
  if (errorMessage !== null)
    return (
      <p
        role="alert"
        className="mx-20 rounded-12 bg-white px-16 py-12 typo-body-2-normal-medium text-foreground-negative-primary"
      >
        {errorMessage}
      </p>
    );
  if (info === undefined) return <InfoRows busy values={EMPTY_VALUES} />;

  return (
    <InfoRows
      busy={false}
      values={{
        '로그인 방식': LOGIN_PROVIDER_LABEL[info.loginProvider],
        '카카오 계정': info.email ?? NO_EMAIL,
        가입일: formatDate(info.joinedAt),
      }}
    />
  );
}

interface InfoRowsProps {
  /** 불러오는 중이면 참 — 값 자리는 비어 있다 */
  busy: boolean;
  values: Record<RowLabel, ReactNode>;
}

function InfoRows({ busy, values }: InfoRowsProps) {
  return (
    <dl aria-busy={busy} className="mx-20 rounded-12 bg-white px-16 py-12">
      {ROW_LABELS.map((label) => (
        <div
          key={label}
          className="flex items-center justify-between gap-8 py-14 typo-body-1-normal-medium"
        >
          <dt className="text-gray-700/61">{label}</dt>
          <dd className="text-gray-900">{values[label]}</dd>
        </div>
      ))}
    </dl>
  );
}
