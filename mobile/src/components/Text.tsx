import {StyleSheet, Text as NativeText, type TextProps} from "react-native";
import {FONT} from "@/theme";

/* Use this instead of React Native's Text, so everything is in LIA's font. */
export function Text({style, ...props}: TextProps) {
  return <NativeText {...props} style={[styles.text, style]}/>;
}

const styles = StyleSheet.create({text: {fontFamily: FONT}});
