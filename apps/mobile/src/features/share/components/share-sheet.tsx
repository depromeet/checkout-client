import { type ReactNode, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import type { InitialProps } from 'expo-share-extension';

import { DevSessionInput } from '@/features/share/components/dev-session-input';
import { RemainingLabel } from '@/features/share/components/remaining-label';
import { ShareButton } from '@/features/share/components/share-button';
import { ShareButtonRow } from '@/features/share/components/share-button-row';
import { SHARE_COLORS } from '@/features/share/components/share-colors';
import { ShareForm } from '@/features/share/components/share-form';
import {
  SHARE_FONT_SCALING,
  SHARE_TYPO,
} from '@/features/share/components/share-typography';
import { SheetBody } from '@/features/share/components/sheet-body';
import { BLOCKED_COPY, SHARE_COPY } from '@/features/share/share-messages';
import type { useShareFlow } from '@/features/share/use-share-flow';
import {
  isRetryableSaveFailure,
  linkPreviewOf,
  pickSharedLink,
  remainingSaves,
  type ShareState,
} from '@/features/share/utils';

function remainingOf(state: ShareState): number | null {
  if (state.kind === 'limitReached') return 0;
  if (!('form' in state) || state.form.saveLimit === null) return null;
  return remainingSaves(state.form.saveLimit);
}

interface ShareSheetProps {
  source: InitialProps;
  flow: ReturnType<typeof useShareFlow>;
  onClose: () => void;
}

export function ShareSheet({ source, flow, onClose }: ShareSheetProps) {
  const { state, save, recheck, openApp } = flow;
  const sharedLink = pickSharedLink(source);
  const signedOut = state.kind === 'blocked' && state.reason === 'signedOut';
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
          <ShareForm
            onCancel={onClose}
            onSave={save}
            preview={linkPreviewOf(source, sharedLink)}
            state={state}
          />
        );
      break;
    case 'noLink':
      content = (
        <SheetBody footer={closeButton}>
          <Text allowFontScaling={SHARE_FONT_SCALING} style={styles.message}>
            {SHARE_COPY.noLink}
          </Text>
        </SheetBody>
      );
      break;
    case 'blocked':
      if (state.reason === 'signedOut') {
        content = (
          <SheetBody
            footerGap={34}
            footer={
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
            }
          >
            <Text
              allowFontScaling={SHARE_FONT_SCALING}
              style={styles.description}
            >
              {BLOCKED_COPY.signedOut}
            </Text>
            {__DEV__ && showDevInput && <DevSessionInput onStarted={recheck} />}
          </SheetBody>
        );
        break;
      }
      content = (
        <SheetBody
          footer={
            <>
              <ShareButton
                disabled={false}
                label={SHARE_COPY.openApp}
                leading={null}
                onPress={openApp}
                size="large"
                variant="primary"
              />
              {closeButton}
            </>
          }
        >
          <Text allowFontScaling={SHARE_FONT_SCALING} style={styles.message}>
            {BLOCKED_COPY[state.reason]}
          </Text>
        </SheetBody>
      );
      break;
    case 'ready':
    case 'saving':
    case 'saved':
    case 'duplicate':
    case 'limitReached':
      content = (
        <ShareForm
          onCancel={onClose}
          onSave={save}
          preview={linkPreviewOf(source, state.form.link)}
          state={state}
        />
      );
      break;
  }

  const remaining = remainingOf(state);
  const showSaveFailure = isRetryableSaveFailure(state);

  return (
    <View onAccessibilityEscape={onClose} style={styles.root}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.handleArea}
      >
        <View style={styles.handle} />
      </View>
      <View style={[styles.header, signedOut && styles.loginHeader]}>
        <View style={styles.titleRow}>
          <Text
            accessibilityRole="header"
            allowFontScaling={SHARE_FONT_SCALING}
            onLongPress={
              __DEV__ && signedOut
                ? () => setShowDevInput(!showDevInput)
                : undefined
            }
            style={styles.title}
          >
            {signedOut ? SHARE_COPY.loginRequired : SHARE_COPY.title}
          </Text>
          {remaining !== null && <RemainingLabel remaining={remaining} />}
        </View>
        {showSaveFailure && (
          <Text
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
            allowFontScaling={SHARE_FONT_SCALING}
            style={styles.saveFailure}
          >
            {SHARE_COPY.saveFailed}
          </Text>
        )}
      </View>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexShrink: 1 },
  handleArea: { alignItems: 'center', paddingVertical: 10 },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: SHARE_COLORS.handle,
  },
  header: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 14, gap: 8 },
  loginHeader: { paddingBottom: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  saveFailure: {
    ...SHARE_TYPO.body2NormalRegular,
    color: SHARE_COLORS.primary,
  },
  description: {
    ...SHARE_TYPO.body2NormalRegular,
    color: SHARE_COLORS.subText,
  },
  title: { ...SHARE_TYPO.heading2Bold, flex: 1, color: SHARE_COLORS.text },
  message: {
    ...SHARE_TYPO.body1NormalBold,
    color: SHARE_COLORS.text,
    paddingTop: 8,
  },
  checking: { paddingVertical: 48 },
});
