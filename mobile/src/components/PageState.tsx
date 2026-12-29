import {ActivityIndicator, StyleSheet, View} from "react-native";
import {Button} from "@/components/Button";
import type {IconName} from "@/components/Icon";
import {IconCircle} from "@/components/IconCircle";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

/* Fills a page while it loads, or when there is nothing to show. */
export function PageState({message, icon, onRetry}: {
  message?: string;
  icon?: IconName;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.box}>
      {icon ? <IconCircle name={icon}/> : null}
      {message
        ? <Text style={styles.text}>{message}</Text>
        : <ActivityIndicator size="large" color={colors.primary}/>}
      {onRetry ? <Button title="Try again" onPress={onRetry}/> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {flex: 1, minHeight: 200, justifyContent: "center", gap: 16, padding: 24},
  text: {fontSize: 16, lineHeight: 23, color: colors.muted, textAlign: "center"},
});
