import type {ReactNode} from "react";
import {Modal, Pressable, ScrollView, StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {Button} from "@/components/Button";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors, GUTTER} from "@/theme";

/* Explains something over the bottom of a page. */
export function InfoSheet({open, title, onClose, buttons, children}: {
  open: boolean;
  title: string;
  onClose: () => void;
  /* Instead of "Got it". */
  buttons?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Modal visible={open} transparent statusBarTranslucent navigationBarTranslucent animationType="slide" onRequestClose={onClose}>
      <Sheet title={title} onClose={onClose} buttons={buttons}>{children}</Sheet>
    </Modal>
  );
}

function Sheet({title, onClose, buttons, children}: {title: string; onClose: () => void; buttons?: ReactNode; children: ReactNode}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={styles.shade}/>
      <View accessibilityViewIsModal style={styles.sheet}>
        <View style={styles.top}>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={onClose}
            style={({pressed}) => [styles.close, pressed && styles.pressed]}
          >
            <Icon name="close" size={22}/>
          </Pressable>
        </View>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>{children}</ScrollView>
        <View style={[styles.bottom, {paddingBottom: Math.max(insets.bottom, 12) + 4}]}>
          {buttons ?? <Button title="Got it" onPress={onClose}/>}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: {opacity: 0.6},
  screen: {flex: 1, justifyContent: "flex-end"},
  shade: {...StyleSheet.absoluteFill, backgroundColor: "rgba(15, 23, 42, 0.45)"},
  sheet: {
    maxHeight: "88%",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: colors.surface,
  },
  top: {flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: GUTTER, paddingTop: 16, paddingBottom: 6},
  title: {flex: 1, fontSize: 22, lineHeight: 28, fontWeight: "800", letterSpacing: -0.4, color: colors.text},
  close: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    backgroundColor: colors.fill,
  },
  scroll: {flexGrow: 0, flexShrink: 1},
  content: {gap: 18, paddingHorizontal: GUTTER, paddingBottom: 12},
  bottom: {gap: 10, paddingHorizontal: GUTTER, paddingTop: 8},
});
