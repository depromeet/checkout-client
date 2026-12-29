// 공유 시트를 앱 번들에 등록한다 — iOS 는 공유 확장이 `index.share.js` 를 따로 번들해서 할 일이 없다. 안드로이드는 register-share-sheet.android.ts.
// 두 파일의 확장자를 같게 둔다 — Metro 는 `.android.ts` → `.ts` → `.android.tsx` 순으로 찾아서, 다르면 안드로이드에서도 이 파일을 고른다.
export {};
