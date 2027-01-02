import {Pressable, StyleSheet, View} from "react-native";
import {Heading} from "@/components/Heading";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors, GUTTER} from "@/theme";

/* The last searches on this phone. One tap searches again. */
export function RecentSearches({searches, onSearch, onForget}: {
  searches: string[];
  onSearch: (search: string) => void;
  /* One of them, or all without one. */
  onForget: (search?: string) => void;
}) {
  return (
    <View>
      <Heading title="Recent searches" action="Clear all" onPress={() => onForget()}/>
      {searches.map((search) => (
        <View key={search} style={styles.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Search ${search}`}
            onPress={() => onSearch(search)}
            style={({pressed}) => [styles.search, pressed && styles.pressed]}
          >
            <Icon name="history" size={20} color={colors.muted}/>
            <Text style={styles.text} numberOfLines={1}>{search}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove ${search}`}
            onPress={() => onForget(search)}
            style={({pressed}) => [styles.remove, pressed && styles.pressed]}
          >
            <Icon name="close" size={18} color={colors.muted}/>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: "row", alignItems: "center", paddingLeft: GUTTER, paddingRight: GUTTER - 13},
  search: {flex: 1, minHeight: 46, flexDirection: "row", alignItems: "center", gap: 12},
  pressed: {opacity: 0.6},
  text: {flex: 1, fontSize: 16, lineHeight: 21, fontWeight: "600", color: colors.text},
  remove: {width: 44, height: 46, alignItems: "center", justifyContent: "center"},
});
