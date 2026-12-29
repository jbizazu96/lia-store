import {Image} from "expo-image";
import {useHeaderHeight} from "expo-router/react-navigation";
import type {ReactNode} from "react";
import {KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {LightStatusBar} from "@/components/LightStatusBar";
import {RoadBackdrop} from "@/components/Road";
import {Text} from "@/components/Text";
import {useShowInput} from "@/hooks/useShowInput";
import {colors} from "@/theme";

interface AuthScreenProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/* The website's sign-in look: a white card on orange, with the LIA road behind it. */
export function AuthScreen({title, subtitle, children}: AuthScreenProps) {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const {page, scroll} = useShowInput();
  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
      /* On iPhone the ScrollView does it, because the page is a sheet that starts lower. */
      enabled={Platform.OS === "android"}
    >
      <LightStatusBar/>
      <RoadBackdrop/>
      <View {...page} style={styles.page}>
        <ScrollView
          {...scroll}
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={[styles.content, {paddingBottom: insets.bottom + 32}]}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          <View style={styles.header}>
            <View style={styles.logoTile}>
              <Image source={require("../../assets/logo.png")} style={styles.logo} contentFit="contain"/>
            </View>
            <View style={styles.headings}>
              <Text accessibilityRole="header" style={styles.title}>{title}</Text>
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
          </View>
          <View style={styles.card}>{children}</View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.primary},
  page: {flex: 1},
  content: {flexGrow: 1, paddingHorizontal: 16},
  header: {flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 8, paddingTop: 4, paddingBottom: 22},
  logoTile: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  logo: {width: 50, height: 50},
  headings: {flex: 1, gap: 2},
  title: {fontSize: 25, lineHeight: 30, fontWeight: "800", letterSpacing: -0.5, color: "#ffffff"},
  subtitle: {fontSize: 15, lineHeight: 20, color: colors.onPrimary},
  card: {gap: 16, padding: 20, borderRadius: 26, backgroundColor: colors.surface},
});
