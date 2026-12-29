import {
  AppleAuthenticationButton,
  AppleAuthenticationButtonStyle,
  AppleAuthenticationButtonType,
} from "expo-apple-authentication";
import {Image} from "expo-image";
import {Platform, Pressable, StyleSheet, View} from "react-native";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

interface SocialButtonsProps {
  disabled: boolean;
  onGoogle: () => void;
  onApple: () => void;
}

export function SocialButtons({disabled, onGoogle, onApple}: SocialButtonsProps) {
  return (
    <View style={[styles.list, disabled && styles.disabled]} pointerEvents={disabled ? "none" : "auto"}>
      <View style={styles.divider}>
        <View style={styles.line}/>
        <Text style={styles.or}>or</Text>
        <View style={styles.line}/>
      </View>
      {Platform.OS === "ios" ? (
        <AppleAuthenticationButton
          buttonType={AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={AppleAuthenticationButtonStyle.BLACK}
          cornerRadius={16}
          style={styles.apple}
          onPress={onApple}
        />
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Continue with Apple"
          disabled={disabled}
          onPress={onApple}
          style={({pressed}) => [styles.button, styles.black, pressed && styles.disabled]}
        >
          <Text style={[styles.label, styles.whiteLabel]}>Continue with Apple</Text>
        </Pressable>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Continue with Google"
        disabled={disabled}
        onPress={onGoogle}
        style={({pressed}) => [styles.button, pressed && styles.disabled]}
      >
        <Image source={require("../../assets/google.svg")} style={styles.google}/>
        <Text style={styles.label}>Continue with Google</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  list: {gap: 12},
  disabled: {opacity: 0.6},
  divider: {flexDirection: "row", alignItems: "center", gap: 12},
  line: {flex: 1, height: 1, backgroundColor: colors.border},
  or: {fontSize: 14, color: colors.muted},
  apple: {height: 52},
  button: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  black: {borderColor: "#000000", backgroundColor: "#000000"},
  google: {width: 20, height: 20},
  label: {fontSize: 17, fontWeight: "600", color: colors.text},
  whiteLabel: {color: "#ffffff"},
});
