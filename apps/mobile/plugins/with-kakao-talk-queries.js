// Android 11 부터 앱은 매니페스트 `<queries>` 에 적은 앱만 찾을 수 있다. 셸은 카카오 JS SDK 의 카카오톡 로그인 intent 를
// `Linking.sendIntent` 로 보내는데, 이 함수는 받을 앱을 먼저 찾고(`resolveActivity`) 못 찾으면 실패해 카카오톡이 있어도
// 카카오 계정 화면으로 간다(결정 기록 0024, PR #360 리뷰). Expo 기본 `<queries>` 는 https 링크뿐이라 카카오톡 패키지를 더한다.
// `android/` 는 생성물이라 손으로 고치지 않고 이 config plugin 으로 넣는다.
const { withAndroidManifest } = require('expo/config-plugins');

const KAKAO_TALK_PACKAGE = 'com.kakao.talk';

module.exports = function withKakaoTalkQueries(config) {
  return withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    const queries = manifest.queries ?? [];
    const declared = queries.some((query) =>
      (query.package ?? []).some(
        (item) => item.$['android:name'] === KAKAO_TALK_PACKAGE,
      ),
    );
    if (!declared)
      queries.push({
        package: [{ $: { 'android:name': KAKAO_TALK_PACKAGE } }],
      });
    manifest.queries = queries;
    return mod;
  });
};
