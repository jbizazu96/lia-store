import {StyleSheet, View} from "react-native";
import {Icon, type IconName} from "@/components/Icon";
import {colors} from "@/theme";

/* The picture on pages that have only a message. */
export function IconCircle({name, color = colors.primary, background = colors.primarySoft}: {
  name: IconName;
  color?: string;
  background?: string;
}) {
  return (
    <View style={[styles.circle, {backgroundColor: background}]}>
      <Icon name={name} size={30} color={color}/>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {width: 68, height: 68, alignSelf: "center", alignItems: "center", justifyContent: "center", borderRadius: 34},
});
