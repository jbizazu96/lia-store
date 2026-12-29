import {Image} from "expo-image";
import {StyleSheet, View} from "react-native";
import {Text} from "@/components/Text";
import {colors} from "@/theme";
import {initials} from "@/utils/profileForm";

/* The customer's photo, or their initials. */
export function Avatar({name, photo, size}: {name: string; photo: string; size: number}) {
  return (
    <View style={[styles.circle, {width: size, height: size, borderRadius: size / 2}]}>
      <Text style={[styles.initials, {fontSize: size * 0.35}]}>{initials(name)}</Text>
      {photo ? <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" transition={150}/> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {alignItems: "center", justifyContent: "center", overflow: "hidden", backgroundColor: colors.primary},
  initials: {fontWeight: "800", color: "#ffffff"},
});
