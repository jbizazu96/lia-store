import {useHeaderHeight} from "expo-router/react-navigation";
import {useState, type ReactNode} from "react";
import {KeyboardAvoidingView, ScrollView, StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {FloatingBar} from "@/components/FloatingBar";
import {useShowInput} from "@/hooks/useShowInput";
import {colors, GUTTER} from "@/theme";

interface FooterScreenProps {
  children: ReactNode;
  /* Floats over the end of the page and above the keyboard. */
  footer: ReactNode;
  /* No space around the content, for pictures that touch the edges. */
  flush?: boolean;
}

export function FooterScreen({children, footer, flush}: FooterScreenProps) {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const [footerHeight, setFooterHeight] = useState(0);
  const end = (footer ? footerHeight : insets.bottom) + 20;
  const {page, scroll} = useShowInput(footer ? footerHeight : 0);
  return (
    <KeyboardAvoidingView
      behavior="padding"
      /* The footer's space for the home bar may go under the keyboard. */
      keyboardVerticalOffset={headerHeight - insets.bottom}
      style={styles.screen}
    >
      <View {...page} style={styles.page}>
        <ScrollView
          {...scroll}
          contentContainerStyle={[!flush && styles.content, {paddingBottom: end}]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {children}
        </ScrollView>
        {footer ? <FloatingBar onHeight={setFooterHeight}>{footer}</FloatingBar> : null}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.surface},
  page: {flex: 1},
  content: {gap: 16, paddingHorizontal: GUTTER, paddingTop: 16},
});
