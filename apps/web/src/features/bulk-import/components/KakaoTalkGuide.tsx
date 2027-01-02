'use client';

/**
 * 카카오톡 내보내기 가이드 — 앱인지 웹인지, 어떤 기기인지에 맞는 것을 보여 준다(시안 4917:14983 · 휴대폰 웹 6147:12380).
 * 휴대폰인데 기기를 알 수 없으면 안드로이드 · iOS 를 고르는 줄을 위에 둔다(시안 `기기 구분 불가시` 5420:5982). 바꾸면 첫 단계부터 본다.
 * 앱은 늘 기기를 알 수 있어 이 화면은 웹에서만 나온다 — 휴대폰 웹의 가이드를 보여 준다(PRD IMPORT-08).
 * 기기는 브라우저만 알아 `useSyncExternalStore` 로 읽는다(C-18) — 서버가 그릴 때는 비워 둔다.
 */
import { useState, useSyncExternalStore } from 'react';

import { SegmentedControl } from '@/components/segmented-control/SegmentedControl';
import { SegmentedControlItem } from '@/components/segmented-control/SegmentedControlItem';
import { GuideSteps } from '@/features/bulk-import/components/GuideSteps';
import { KAKAO_TALK_GUIDES } from '@/features/bulk-import/guides';
import { toKakaoTalkGuideKind } from '@/features/bulk-import/utils';

// 앱인지 · 어떤 기기인지는 바뀌지 않아 들을 것이 없다
const subscribe = () => () => {};
const readKind = () => toKakaoTalkGuideKind(window.navigator);
const readServerKind = () => null;

export function KakaoTalkGuide() {
  const kind = useSyncExternalStore(subscribe, readKind, readServerKind);
  const [picked, setPicked] = useState<'androidWeb' | 'iosWeb'>('androidWeb');

  if (kind === null) return <div aria-busy="true" className="flex-1" />;
  if (kind !== 'unknown')
    return (
      <div className="flex flex-1 flex-col pt-24">
        <GuideSteps
          guide={KAKAO_TALK_GUIDES[kind]}
          source="KAKAO_TALK"
          spacing={
            kind === 'androidWeb' || kind === 'iosWeb' ? 'default' : 'wide'
          }
        />
      </div>
    );
  return (
    <div className="flex flex-1 flex-col pt-20">
      <SegmentedControl
        aria-label="기기"
        value={picked}
        onValueChange={(value) =>
          setPicked(value === 'iosWeb' ? 'iosWeb' : 'androidWeb')
        }
        className="mx-20 mb-40"
      >
        <SegmentedControlItem value="androidWeb">
          안드로이드
        </SegmentedControlItem>
        <SegmentedControlItem value="iosWeb">IOS</SegmentedControlItem>
      </SegmentedControl>
      <GuideSteps
        key={picked}
        guide={KAKAO_TALK_GUIDES[picked]}
        source="KAKAO_TALK"
        spacing="compact"
      />
    </div>
  );
}
