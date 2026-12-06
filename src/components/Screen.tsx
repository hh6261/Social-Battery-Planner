import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  I18nManager,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  View,
  ViewStyle,
} from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { makeStyles, useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';

interface ScreenProps {
  children: React.ReactNode;
  /** Wrap content in a ScrollView (default true). */
  scroll?: boolean;
  /** Pinned under the scroll area (e.g. the Skip / Next buttons). */
  footer?: React.ReactNode;
  /**
   * Safe-area edges. Screens inside the tab navigator should leave out
   * 'bottom' because the tab bar handles it.
   */
  edges?: Edge[];
  contentStyle?: StyleProp<ViewStyle>;
  /**
   * Scroll to the bottom when the keyboard opens. For screens whose text field is the last thing
   * on the page (check-in activity and note steps), so the field is never hidden by the keyboard.
   */
  scrollToEndOnKeyboard?: boolean;
}

/**
 * Height of the on-screen keyboard (0 when it is closed).
 * Android draws the app edge to edge, so the window no longer shrinks when the keyboard opens
 * and KeyboardAvoidingView without a behavior did nothing: the keyboard covered the text field
 * (heuristic evaluation H-03, severity 4). Measuring the keyboard lets the screen make room itself.
 */
function useKeyboardHeight() {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
}

/** Standard screen: themed background, safe areas, keyboard avoidance, scroll. */
export function Screen({
  children,
  scroll = true,
  footer,
  edges = ['top', 'bottom'],
  contentStyle,
  scrollToEndOnKeyboard = false,
}: ScreenProps) {
  const styles = useStyles();
  const scrollRef = useRef<ScrollView>(null);
  const keyboardHeight = useKeyboardHeight();

  useEffect(() => {
    if (!scrollToEndOnKeyboard || keyboardHeight === 0) return;
    // Wait one frame so the padding below is applied before scrolling.
    const id = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(id);
  }, [keyboardHeight, scrollToEndOnKeyboard]);

  const body = scroll ? (
    <ScrollView
      ref={scrollRef}
      contentContainerStyle={[styles.content, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.flex, contentStyle]}>{children}</View>
  );

  return (
    <SafeAreaView edges={edges} style={styles.root}>
      {/* iOS: KeyboardAvoidingView adds the padding. Android: we add the keyboard height ourselves. */}
      <KeyboardAvoidingView
        style={[styles.flex, Platform.OS === 'android' && { paddingBottom: keyboardHeight }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {body}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** "← Back" / "← Profile" link at the top of a screen. */
export function BackLink({ label, onPress }: { label?: string; onPress?: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const handle = onPress ?? (() => router.canGoBack() && router.back());
  return (
    <Pressable
      onPress={handle}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={label ? t('common.backTo', { label }) : t('common.goBack')}
      style={({ pressed }) => [styles.back, pressed && styles.pressed]}
    >
      <Feather name={I18nManager.isRTL ? 'arrow-right' : 'arrow-left'} size={18} color={theme.colors.detail} />
      <AppText variant="body" color="muted" style={styles.backLabel}>
        {label ?? t('common.back')}
      </AppText>
    </Pressable>
  );
}

/** "REMINDERS", "QUIET HOURS" … section headings. */
export function SectionLabel({ children, style }: { children: string; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  return (
    <View style={[styles.section, style]}>
      <AppText variant="eyebrow" accessibilityRole="header">
        {children}
      </AppText>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.colors.background },
  flex: { flex: 1 },
  content: {
    paddingHorizontal: t.spacing.xl,
    paddingTop: t.spacing.md,
    paddingBottom: t.spacing.xxl,
  },
  footer: {
    paddingHorizontal: t.spacing.xl,
    paddingTop: t.spacing.sm,
    paddingBottom: t.spacing.md,
    backgroundColor: t.colors.background,
  },
  back: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingVertical: t.spacing.xxs },
  backLabel: { marginStart: t.spacing.xs },
  pressed: { opacity: 0.6 },
  section: { marginTop: t.spacing.xl, marginBottom: t.spacing.sm },
}));
