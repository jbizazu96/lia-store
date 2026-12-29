import {Image} from "expo-image";
import {StyleSheet, View} from "react-native";
import {colors} from "@/theme";

/* A small picture of something in an order. The name beside it says what it is. */
export function ProductTile({imageUrl, size}: {imageUrl?: string; size: number}) {
  return (
    <View style={[styles.tile, {width: size, height: size, borderRadius: size / 4}]}>
      <Image source={imageUrl ?? null} accessible={false} style={styles.image} contentFit="contain"/>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {padding: 5, overflow: "hidden", backgroundColor: colors.fill},
  image: {flex: 1, mixBlendMode: "multiply"},
});
