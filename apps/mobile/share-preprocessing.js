// 사파리 공유 사전 처리 — 사파리에서 공유하기로 CheckOut 을 고르면, 확장이 뜨기 전에 사파리가 보던 페이지 안에서 이 파일을 돌린다.
// 확장은 페이지를 열어 보지 않아 제목을 모르니, 여기서 페이지 제목 · 주소를 받아 `preprocessingResults` 로 넘긴다.
// 넘긴 값은 확장에서 `preprocessingResultsSchema`(src/features/share/preprocessing-results.schema.ts)로 검사한다.
// 형식은 iOS 가 정한다 — `run` 이 있는 객체를 전역 `var ExtensionPreprocessingJS` 로 둔다.
// https://developer.apple.com/library/archive/documentation/General/Conceptual/ExtensibilityPG/ExtensionScenarios.html
// 앱 번들이 아니라 페이지(브라우저)에서 도는 코드라 앱 코드 규칙 밖이다 — 확장 타깃에 그대로 복사된다(app.json `preprocessingFile`).

/**
 * 글 제목 — 기준은 탭 제목(`document.title`)이다. `og:title` 은 사이트 이름이 붙지 않은 제목이라
 * 탭 제목 안에 들어 있을 때만 쓴다("제목 - YouTube" 안의 "제목").
 * 유튜브처럼 페이지를 다시 불러오지 않고 화면 안에서 넘어가는 사이트는 탭 제목만 바뀌고 `og:title` 은 처음 연 글로 남는다
 * (12/20 시뮬레이터 — 다른 영상으로 넘어간 뒤 공유하면 이전 영상 제목이 왔다). 그때는 탭 제목을 쓴다.
 * @returns {string}
 */
function sharedPageTitle() {
  const tabTitle = document.title.trim();
  const meta = document.querySelector('meta[property="og:title"]');
  const ogTitle =
    meta === null ? '' : (meta.getAttribute('content') || '').trim();
  if (ogTitle !== '' && (tabTitle === '' || tabTitle.includes(ogTitle)))
    return ogTitle;
  return tabTitle;
}

class ShareExtensionPreprocessor {
  run(args) {
    args.completionFunction({
      url: window.location.href,
      title: sharedPageTitle(),
    });
  }
}

// eslint-disable-next-line no-var, no-unused-vars -- iOS 가 전역 변수 ExtensionPreprocessingJS 를 찾아 부른다
var ExtensionPreprocessingJS = new ShareExtensionPreprocessor();
