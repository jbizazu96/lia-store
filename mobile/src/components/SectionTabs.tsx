import {useEffect, useRef, type ComponentRef} from "react";
import {Pressable, ScrollView, StyleSheet, View} from "react-native";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors, GUTTER} from "@/theme";

export const SECTION_TABS = 46;

/* The parts of a page, with a line under the chosen one. */
export function SectionTabs({titles, active, onPress, saleIndex}: {
  titles: string[];
  active: number;
  onPress: (index: number) => void;
  /* The tab with what is on sale, which has a small picture. */
  saleIndex?: number;
}) {
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const places = useRef<number[]>([]);
  /* Keeps the chosen one in view. */
  useEffect(() => {
    list.current?.scrollTo({x: Math.max(0, (places.current[active] ?? 0) - GUTTER - 40), animated: true});
  }, [active]);
  return (
    <ScrollView
      ref={list}
      horizontal
      accessibilityRole="tablist"
      showsHorizontalScrollIndicator={false}
      style={styles.tabs}
      contentContainerStyle={styles.list}
    >
      {titles.map((title, index) => {
        const chosen = index === active;
        return (
          <Pressable
            key={`${index} ${title}`}
            accessibilityRole="tab"
            accessibilityState={{selected: chosen}}
            onLayout={({nativeEvent}) => { places.current[index] = nativeEvent.layout.x; }}
            onPress={() => onPress(index)}
            style={styles.tab}
          >
            <View style={styles.words}>
              {index === saleIndex ? <Icon name="tag" size={17} color={colors.primary}/> : null}
              <Text style={[styles.title, (chosen || index === saleIndex) && styles.chosen]}>{title}</Text>
            </View>
            <View style={[styles.line, chosen && styles.shown]}/>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tabs: {
    height: SECTION_TABS,
    flexGrow: 0,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  list: {gap: 22, paddingHorizontal: GUTTER},
  tab: {height: SECTION_TABS - 1, justifyContent: "center"},
  words: {flexDirection: "row", alignItems: "center", gap: 5},
  title: {fontSize: 16, fontWeight: "600", color: colors.muted},
  chosen: {color: colors.primary},
  line: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 4,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  shown: {backgroundColor: colors.primary},
});
