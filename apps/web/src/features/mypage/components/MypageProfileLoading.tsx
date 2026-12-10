/**
 * 마이페이지 프로필을 불러오는 동안의 스켈레톤 — 프로필(`MypageProfile`)과 같은 틀 · 크기로 자리를 잡아,
 * 받은 뒤 메뉴가 아래로 밀리지 않게 한다(#227). 사진 자리는 프로필과 같고, 이름 줄은 같은 글자 줄 높이 안에 회색 막대.
 * 시안에 스켈레톤 모양이 없어 사진 자리 바탕(`gray/150`)보다 옅은 `gray/100` 으로 그린다.
 */
export function MypageProfileLoading() {
  return (
    <div
      aria-busy="true"
      className="flex animate-pulse flex-col items-center gap-12 pt-12 pb-8 motion-reduce:animate-none"
    >
      <div
        aria-hidden="true"
        className="size-dimension-56 rounded-20 bg-gray-150"
      />
      <p aria-hidden="true" className="typo-headline-1-bold">
        <span className="inline-block h-dimension-20 w-dimension-64 rounded-6 bg-gray-100 align-middle" />
      </p>
    </div>
  );
}
