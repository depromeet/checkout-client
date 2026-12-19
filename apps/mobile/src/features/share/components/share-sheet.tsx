import { type ReactNode, useEffect } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { InitialProps } from 'expo-share-extension';

import { DevSessionInput } from '@/features/share/components/dev-session-input';
import { RemainingLabel } from '@/features/share/components/remaining-label';
import { ShareButton } from '@/features/share/components/share-button';
import { SHARE_COLORS } from '@/features/share/components/share-colors';
import { ShareForm } from '@/features/share/components/share-form';
import { ShareNotice } from '@/features/share/components/share-notice';
import {
  SHARE_FONT_SCALING,
  SHARE_TYPO,
} from '@/features/share/components/share-typography';
import { SheetBody } from '@/features/share/components/sheet-body';
import { BLOCKED_COPY, SHARE_COPY } from '@/features/share/share-messages';
import { useShareFlow } from '@/features/share/use-share-flow';
import {
  pickSharedLink,
  remainingSaves,
  type ShareState,
} from '@/features/share/utils';

/** 새로 담은 뒤 시트가 저절로 닫히기까지 — 임시 값, 시안에서 정한다 */
const AUTO_CLOSE_MS = 1_000;

/** 제목 줄 오른쪽 '남은 횟수' — 담기 영역일 때만, 한도를 받지 못했으면 그리지 않는다 */
function remainingOf(
  state: ShareState,
): { remaining: number; limit: number } | null {
  if (
    state.kind !== 'ready' &&
    state.kind !== 'saving' &&
    state.kind !== 'limitReached'
  )
    return null;
  const { saveLimit } = state.form;
  if (saveLimit === null) return null;
  const remaining =
    state.kind === 'limitReached' ? 0 : remainingSaves(saveLimit);
  return { remaining, limit: saveLimit.limit };
}

interface ShareSheetProps extends InitialProps {
  /** 시트를 닫는다 — 카드를 그리는 바깥이 정한다(iOS 는 카드를 내린 뒤 닫는다) */
  onClose: () => void;
}

/**
 * 공유 시트(공유 확장의 첫 화면) — 다른 앱에서 공유하기로 CheckOut 을 고르면 뜬다.
 * 웹 챗봇 [첫 링크 담기] 시트(CHAT-05)와 같은 모양이다 — 손잡이 · 제목 "새로운 링크 담기" 와 '남은 횟수' · 입력 묶음 · [링크 담기].
 * 그 시트처럼 닫기 버튼은 두지 않는다(12/10 팀 결정) — iOS 는 시트를 아래로 쓸어, 안드로이드는 딤 · 뒤로 가기로 닫는다.
 * 화면 읽기에서는 문지르기(escape) 동작으로 닫는다. 담음 · 안내처럼 할 일이 끝난 상태는 맨 아래 [닫기]를 둔다.
 * 흐름은 `useShareFlow` 가 정하고 여기서는 상태마다 그리기만 한다.
 */
export function ShareSheet({ onClose: close, ...props }: ShareSheetProps) {
  const { state, save, recheck, openApp } = useShareFlow(props);
  const sharedLink = pickSharedLink(props);
  const saved = state.kind === 'saved';

  // 새로 담았으면 결과를 읽어 주고 잠시 뒤 닫는다. 화면 읽기 프로그램을 쓰면 닫지 않는다 — 다 듣기 전에 사라지지 않게
  useEffect(() => {
    if (!saved) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    AccessibilityInfo.announceForAccessibility(SHARE_COPY.saved);
    void AccessibilityInfo.isScreenReaderEnabled().then((enabled) => {
      if (active && !enabled) timer = setTimeout(close, AUTO_CLOSE_MS);
    });
    return () => {
      active = false;
      if (timer !== null) clearTimeout(timer);
    };
  }, [saved, close]);

  const closeButton = (
    <ShareButton
      disabled={false}
      label={SHARE_COPY.close}
      leading={null}
      onPress={close}
      variant="secondary"
    />
  );

  let content: ReactNode;
  switch (state.kind) {
    case 'checking':
      // 링크가 있으면 담기 영역을 꺼 둔 채 미리 그린다 — 확인이 끝나 칸이 생기며 카드 높이가 뛰지 않게(대부분 담기 영역으로 간다)
      content =
        sharedLink === null ? (
          <SheetBody footer={null}>
            <ActivityIndicator
              accessibilityLabel={SHARE_COPY.checking}
              color={SHARE_COLORS.subText}
              style={styles.checking}
            />
          </SheetBody>
        ) : (
          <ShareForm initialLink={sharedLink} onSave={save} state={state} />
        );
      break;
    case 'noLink':
      content = (
        <SheetBody footer={closeButton}>
          <ShareNotice detail={null} message={SHARE_COPY.noLink} />
        </SheetBody>
      );
      break;
    case 'blocked':
      content = (
        <SheetBody
          footer={
            <>
              <ShareButton
                disabled={false}
                label={SHARE_COPY.openApp}
                leading={null}
                onPress={openApp}
                variant="primary"
              />
              {closeButton}
            </>
          }
        >
          <ShareNotice detail={null} message={BLOCKED_COPY[state.reason]} />
          {__DEV__ && state.reason === 'signedOut' && (
            <DevSessionInput onStarted={recheck} />
          )}
        </SheetBody>
      );
      break;
    case 'ready':
    case 'saving':
    case 'limitReached':
      content = (
        <ShareForm initialLink={state.form.link} onSave={save} state={state} />
      );
      break;
    case 'saved':
      content = (
        <SheetBody footer={closeButton}>
          <ShareNotice detail={state.item.title} message={SHARE_COPY.saved} />
        </SheetBody>
      );
      break;
    case 'duplicate':
      content = (
        <SheetBody footer={closeButton}>
          <ShareNotice
            detail={state.item.title}
            message={SHARE_COPY.duplicate}
          />
        </SheetBody>
      );
      break;
  }

  const remaining = remainingOf(state);

  return (
    // 키보드는 여기서 피하지 않는다 — 카드를 그리는 바깥(`IosShareSheet` · `AndroidShareSheet`)이 카드를 키보드 위로 올린다
    <View onAccessibilityEscape={close} style={styles.root}>
      {/* 손잡이 — 웹 시트와 같은 모양. 끌기는 iOS 시스템 시트가 맡는다 */}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.handleArea}
      >
        <View style={styles.handle} />
      </View>
      <View style={styles.header}>
        <Text
          accessibilityRole="header"
          allowFontScaling={SHARE_FONT_SCALING}
          style={styles.title}
        >
          {SHARE_COPY.title}
        </Text>
        {remaining !== null && (
          <RemainingLabel
            limit={remaining.limit}
            remaining={remaining.remaining}
          />
        )}
      </View>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  // 카드 안을 채운다. 높이는 내용만큼 — 카드가 줄면 같이 준다
  root: { flexShrink: 1, backgroundColor: SHARE_COLORS.background },
  // 웹 SheetHandle — 위아래 8 · 36 × 4 · gray-200
  handleArea: { alignItems: 'center', paddingVertical: 8 },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: SHARE_COLORS.handle,
  },
  // 웹 담기 영역 제목 줄 — 높이 56 · 좌우 20
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  title: { ...SHARE_TYPO.heading2Bold, flex: 1, color: SHARE_COLORS.text },
  checking: { paddingVertical: 48 },
});
