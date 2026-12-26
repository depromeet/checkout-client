import { type ReactNode, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { designTokens } from '@checkout/shared';

import { DevSessionInput } from '@/features/share/components/dev-session-input';
import { ShareButton } from '@/features/share/components/share-button';
import { ShareButtonRow } from '@/features/share/components/share-button-row';
import { SHARE_FONT_SCALING } from '@/features/share/components/share-font-scaling';
import { SharePanels } from '@/features/share/components/share-panels';
import { SheetBody } from '@/features/share/components/sheet-body';
import { SheetFooter } from '@/features/share/components/sheet-footer';
import { SheetHeader } from '@/features/share/components/sheet-header';
import { BLOCKED_COPY, SHARE_COPY } from '@/features/share/share-messages';
import type { useShareFlow } from '@/features/share/use-share-flow';
import {
  linkPreviewOf,
  pickSharedLink,
  type SharedContent,
} from '@/features/share/utils';

interface ShareSheetProps {
  source: SharedContent;
  flow: ReturnType<typeof useShareFlow>;
  onClose: () => void;
}

export function ShareSheet({ source, flow, onClose }: ShareSheetProps) {
  const { state, save, agree, recheck, openApp } = flow;
  const sharedLink = pickSharedLink(source);
  const [showDevInput, setShowDevInput] = useState(false);

  const closeButton = (
    <ShareButton
      disabled={false}
      label={SHARE_COPY.close}
      leading={null}
      onPress={onClose}
      size="large"
      variant="secondary"
    />
  );

  let content: ReactNode;
  switch (state.kind) {
    case 'noLink':
      content = (
        <>
          <SheetHeader title={SHARE_COPY.title} />
          <SheetBody>
            <Text allowFontScaling={SHARE_FONT_SCALING} style={styles.message}>
              {SHARE_COPY.noLink}
            </Text>
          </SheetBody>
          <SheetFooter>{closeButton}</SheetFooter>
        </>
      );
      break;
    case 'blocked':
      if (state.reason === 'signedOut') {
        content = (
          <>
            <SheetHeader
              onLongPressTitle={
                __DEV__ ? () => setShowDevInput(!showDevInput) : undefined
              }
              title={SHARE_COPY.loginRequired}
            >
              <Text
                allowFontScaling={SHARE_FONT_SCALING}
                style={styles.description}
              >
                {BLOCKED_COPY.signedOut}
              </Text>
            </SheetHeader>
            {__DEV__ && showDevInput && (
              <SheetBody>
                <DevSessionInput onStarted={recheck} />
              </SheetBody>
            )}
            <SheetFooter gap={20}>
              <ShareButtonRow>
                {closeButton}
                <ShareButton
                  disabled={false}
                  label={SHARE_COPY.login}
                  leading={null}
                  onPress={openApp}
                  size="large"
                  variant="primary"
                />
              </ShareButtonRow>
            </SheetFooter>
          </>
        );
        break;
      }
      content = (
        <>
          <SheetHeader title={SHARE_COPY.title} />
          <SheetBody>
            <Text allowFontScaling={SHARE_FONT_SCALING} style={styles.message}>
              {BLOCKED_COPY[state.reason]}
            </Text>
          </SheetBody>
          <SheetFooter>
            <ShareButton
              disabled={false}
              label={SHARE_COPY.openApp}
              leading={null}
              onPress={openApp}
              size="large"
              variant="primary"
            />
            {closeButton}
          </SheetFooter>
        </>
      );
      break;
    case 'checking':
    case 'consentRequired':
    case 'ready':
    case 'saving':
    case 'saved':
    case 'duplicate':
    case 'limitReached':
      // 링크가 있으면 확인 중에도 담기 화면을 꺼 둔 채 미리 그린다 — 확인이 끝나 칸이 생기며 카드 높이가 뛰지 않게(대부분 담기 화면으로 간다)
      content =
        sharedLink === null ? (
          <>
            <SheetHeader title={SHARE_COPY.title} />
            <SheetBody>
              <ActivityIndicator
                // aria-label 로 바꾸지 않는다 — RN 0.88 의 ActivityIndicator 는 props 를 View 가 아니라 네이티브 컴포넌트에 그대로 넘겨 aria-label 이 accessibilityLabel 로 바뀌지 않고, 네이티브는 accessibilityLabel 만 읽는다(M-12)
                accessibilityLabel={SHARE_COPY.checking}
                color={designTokens.colors['gray-500']}
                style={styles.checking}
              />
            </SheetBody>
          </>
        ) : (
          <SharePanels
            onAgree={agree}
            onCancel={onClose}
            onSave={save}
            preview={linkPreviewOf(source, sharedLink)}
            state={state}
          />
        );
      break;
  }

  return (
    <View onAccessibilityEscape={onClose} style={styles.root}>
      <View aria-hidden style={styles.handleArea}>
        <View style={styles.handle} />
      </View>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexShrink: 1 },
  handleArea: { alignItems: 'center', paddingTop: 10, paddingBottom: 14 },
  handle: {
    width: 36,
    height: 4,
    borderRadius: designTokens.radius.full,
    backgroundColor: designTokens.colors['gray-150'],
  },
  description: {
    ...designTokens.typography['body-2-normal-regular'],
    color: designTokens.colors['gray-500'],
  },
  message: {
    ...designTokens.typography['body-1-normal-bold'],
    color: designTokens.colors['gray-900'],
    paddingTop: 8,
  },
  checking: { paddingVertical: 48 },
});
