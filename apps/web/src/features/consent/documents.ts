/**
 * 약관 셋의 글 — 시안 `COMMON-04 / 서비스 이용약관` · `개인정보 처리방침` · `COMMON-03 / 외부 AI 처리 동의 전문` 의 와이어프레임 글 그대로.
 * 시안 노트 "[미정] 내용 반영 아직 안 함" · PRD COMMON-03 "정책 화면은 논의" — `[업체명]` 같은 자리 글자까지 시안대로 두고, 확정 글이 오면 이 파일만 바꾼다.
 * 서비스명 자리만 정해진 이름 `CheckOut` 으로 채웠다(PRD 결정 기록 12/3).
 * 처리방침의 "2. 처리하는 개인정보"는 시안이 "1. 처리 목적"을 복사해 둔 상태 그대로다.
 */

interface PolicySection {
  title: string;
  /** 번호 목록 — 없으면 빈 배열 */
  items: readonly string[];
  /** 목록 아래(목록이 없으면 제목 아래) 문단 */
  body: string | null;
}

export interface PolicyDocument {
  /** 맨 위 회색 한 줄(시행일 · 동의한 날) */
  meta: string;
  intro: string;
  sections: readonly PolicySection[];
  /** 맨 아래 회색 안내 칸 — 없으면 null */
  caution: string | null;
}

const CATEGORY_NOTE =
  '카테고리는 AI가 자동으로 정하지만 회원의 권리나 의무에 영향을 주는 결정이 아니며, 회원이 직접 바꿀 수 있습니다.';

const POLICY_INTRO =
  '운영 주체는 CheckOut 이용자의 개인정보를 개인정보 보호법에 따라 처리하며, 그 기준을 아래와 같이 알립니다.';

const PROCESSING_PURPOSES = [
  '회원 식별, 로그인 유지, 문의 대응',
  '링크 저장과 정리(요약 · 주제어 · 카테고리 · 썸네일 생성)',
  '저장물을 바탕으로 한 채팅 답변',
  '컬렉션 현황과 확인 상태 관리',
  '이용 분석과 서비스 개선, 하루 이용 한도 등 부정 이용 방지',
] as const;

export const TERMS_DOCUMENT: PolicyDocument = {
  meta: '시행일: 2026년 12월 12일',
  intro: POLICY_INTRO,
  sections: [
    {
      title: '제1조 (목적)',
      items: [],
      body: '이 약관은 운영 주체가 제공하는 CheckOut 의 이용 조건과 절차, 운영자와 회원의 권리 · 의무를 정합니다.',
    },
    {
      title: '제2조 (용어)',
      items: [
        '회원: 이 약관에 동의하고 카카오 계정으로 가입한 사람',
        '저장물: 회원이 링크로 저장한 콘텐츠 하나와 그에 딸린 메모 · 정리 정보',
        '정리: 저장물에서 제목 · 요약 · 주제어 · 카테고리 · 썸네일을 자동으로 만드는 것',
        '채팅(챗봇): 회원의 질문에 회원의 저장물을 바탕으로 답하는 기능',
        '컬렉션: 저장물 목록과 현황을 보여 주는 화면',
        '원문: 링크가 가리키는 원래 사이트의 콘텐츠',
      ],
      body: null,
    },
    {
      title: '제3조 (약관의 게시와 변경)',
      items: [
        '운영자는 이 약관을 마이페이지에 게시합니다.',
        '약관을 바꾸면 시행일 7일 전부터 서비스 안에 알립니다. 회원에게 불리한 변경은 30일 전부터 알립니다.',
        '바뀐 약관에 동의하지 않는 회원은 탈퇴할 수 있습니다.',
      ],
      body: CATEGORY_NOTE,
    },
  ],
  caution: null,
};

export const PRIVACY_POLICY_DOCUMENT: PolicyDocument = {
  meta: '시행일: 2026년 12월 12일',
  intro: POLICY_INTRO,
  sections: [
    { title: '1. 처리 목적', items: PROCESSING_PURPOSES, body: CATEGORY_NOTE },
    {
      title: '2. 처리하는 개인정보',
      items: PROCESSING_PURPOSES,
      body: CATEGORY_NOTE,
    },
  ],
  caution: null,
};

export const AI_CONSENT_DOCUMENT: PolicyDocument = {
  meta: '동의한 날 2026.12.12',
  intro:
    '담아둔 정보를 정리하고 챗봇 답변을 만들기 위해, 아래 정보를 외부 AI 서비스로 보내요.',
  sections: [
    {
      title: '받는 곳',
      items: [],
      body: '[업체명] ([국가])\n개인정보 담당: [연락처]',
    },
    {
      title: '보내는 정보',
      items: [],
      body: '저장한 링크에서 가져온 내용, 메모, 챗봇 질문, 답변에 쓰는 저장물 정보(제목 · 요약 · 주제어 · 메모)',
    },
    {
      title: '보내는 때',
      items: [],
      body: '링크를 저장해 정리할 때, 챗봇에 질문할 때',
    },
    {
      title: '받는 곳의 보관',
      items: [],
      body: '[업체 정책에 따른 기간] 동안 보관한 뒤 지워요. AI 학습에는 쓰이지 않아요. [확인 후 기재]',
    },
    {
      title: '동의를 철회하면',
      items: [],
      body: '링크 저장, 저장물 목록, 챗봇을 쓸 수 없어요. 계정과 저장물, 대화는 그대로 남고 다시 동의하면 바로 쓸 수 있어요. 이미 보낸 정보에는 철회가 적용되지 않아요. 자세한 내용은 개인정보 처리방침의 처리위탁 · 국외 이전 항목에서 볼 수 있어요.',
    },
  ],
  caution:
    '주민등록번호 · 계좌번호 · 비밀번호 같은 정보는 메모나 질문에 적지 마세요.',
};
