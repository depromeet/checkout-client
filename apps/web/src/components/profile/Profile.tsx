/**
 * 시안 `Profile` 세트(1팀 파일)의 기본 변형 — 서비스 기본 프로필 그림. 회원 사진은 쓰지 않는다(PRD COMMON-04).
 * 바탕 `dimension/56` · 모서리 `radius/20` · `gray/150`, 사람 모양은 시안 벡터 그대로 `white`.
 * 이름이 옆에 글자로 있어 그림은 화면 낭독기에 숨긴다.
 */
export function Profile() {
  return (
    <div
      aria-hidden="true"
      className="size-dimension-56 rounded-20 bg-gray-150 text-white"
    >
      <svg viewBox="0 0 56 56" fill="currentColor" className="size-full">
        <circle cx="28.45" cy="22.35" r="6.35" />
        <path
          transform="translate(16.5 30.8)"
          d="M12 0C3.78292 0 0 4.10841 0 9.17639H24C24 4.10841 20.2171 0 12 0Z"
        />
      </svg>
    </div>
  );
}
