/**
 * 화면 아래 고정 요소(`data-bottom-bar` — 하단 탭, 상세 [보러가기] 칸, 채팅 입력 묶음) 중 가장 위 요소의 윗변이 화면 아래에서 떨어진 거리. 없으면 null.
 * 토스트 자리(`FloatingToast`)와 메모 200자 안내를 가리지 않게 올리기(`CollectionItemMemo`)가 같이 쓴다. 그때의 배치를 읽는다.
 * 숨은(크기 0) 요소는 뺀다 — 입력 중 숨긴 하단 탭(`AppBottomNav`)은 윗변이 0 으로 재어진다
 */
export function bottomBarHeight() {
  const tops = [...document.querySelectorAll('[data-bottom-bar]')]
    .map((bar) => bar.getBoundingClientRect())
    .filter((rect) => rect.height > 0)
    .map((rect) => rect.top);
  return tops.length === 0 ? null : window.innerHeight - Math.min(...tops);
}
