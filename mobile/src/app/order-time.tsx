import {fulfillmentSlots, isSchedulingEnabled, storeTimezone} from "@shared/delivery/fulfillmentSlots";
import {useLocalSearchParams, useRouter} from "expo-router";
import {useMemo, useState} from "react";
import {Pressable, ScrollView, StyleSheet, View} from "react-native";
import {Button} from "@/components/Button";
import {ChoiceRow} from "@/components/ChoiceRow";
import {FooterScreen} from "@/components/FooterScreen";
import {PageState} from "@/components/PageState";
import {Text} from "@/components/Text";
import {TopBar} from "@/components/TopBar";
import {useOrder} from "@/hooks/useOrder";
import {colors, GUTTER} from "@/theme";
import {orderDays, slotTime} from "@/utils/orderTimes";

/* A day, then a time on that day. Checkout gets the chosen time back. */
export default function OrderTimeScreen() {
  const {time} = useLocalSearchParams<{time?: string}>();
  const router = useRouter();
  const {store, type, prices, failed, reload} = useOrder();
  const [openedAt] = useState(() => Date.now());
  const [start, setStart] = useState(time ?? "");
  const [day, setDay] = useState("");
  const policy = prices?.orderDeliveryPolicy;
  const timezone = store ? storeTimezone(store) : "";
  const days = useMemo(
    () => store && policy && isSchedulingEnabled(store, policy, type)
      ? orderDays(fulfillmentSlots(store, policy, type, openedAt), timezone, openedAt)
      : [],
    [store, policy, type, timezone, openedAt],
  );
  const has = (key: string) => days.find((entry) => entry.key === key);
  const slotsOf = (entry: (typeof days)[number]) => entry.parts.flatMap(({slots}) => slots);
  const shown = has(day) ?? days.find((entry) => slotsOf(entry).some((slot) => slot.start === start)) ?? days[0];
  const chosen = shown && slotsOf(shown).find((slot) => slot.start === start);
  const word = type === "delivery" ? "delivery" : "pickup";

  return (
    <View style={styles.screen}>
      <TopBar title={type === "delivery" ? "Delivery time" : "Pickup time"} subtitle={store?.name}/>
      {!shown ? (
        store && policy
          ? <PageState icon="clock" message={`There are no ${word} times to choose right now.`}/>
          : <PageState message={failed ? "We couldn't load the times." : undefined} onRetry={failed ? () => void reload() : undefined}/>
      ) : (
        <FooterScreen
          footer={(
            <Button
              title={chosen ? `Set for ${shown.name === "Today" || shown.name === "Tomorrow" ? shown.name.toLowerCase() : shown.name}, ${slotTime(chosen, timezone)}` : "Choose a time"}
              disabled={!chosen}
              onPress={() => router.dismissTo({pathname: "/checkout", params: {time: start, listedAt: String(openedAt)}})}
            />
          )}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.days}
            contentContainerStyle={styles.dayRow}
          >
            {days.map(({key, name, date}) => {
              const selected = key === shown.key;
              return (
                <Pressable
                  key={key}
                  accessibilityRole="tab"
                  accessibilityLabel={`${name}, ${date}`}
                  accessibilityState={{selected}}
                  onPress={() => setDay(key)}
                  style={({pressed}) => [styles.day, selected && styles.selected, pressed && styles.pressed]}
                >
                  <Text style={[styles.dayName, selected && styles.selectedText]}>{name}</Text>
                  <Text style={[styles.date, selected && styles.selectedText]}>{date}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          {shown.parts.map(({title, slots}) => (
            <View key={title} style={styles.part}>
              <Text accessibilityRole="header" style={styles.partName}>{title}</Text>
              <View accessibilityRole="radiogroup" style={styles.list}>
                {slots.map((slot, index) => (
                  <ChoiceRow
                    key={slot.start}
                    title={slotTime(slot, timezone)}
                    chosen={slot.start === start}
                    line={index > 0}
                    onPress={() => setStart(slot.start)}
                  />
                ))}
              </View>
            </View>
          ))}
          <Text style={styles.note}>These are the store&apos;s local times.</Text>
        </FooterScreen>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1},
  /* The days scroll to the edges of the screen. */
  days: {marginHorizontal: -GUTTER, flexGrow: 0},
  dayRow: {gap: 10, paddingHorizontal: GUTTER},
  day: {
    minWidth: 104,
    gap: 1,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: {borderColor: colors.primary, backgroundColor: colors.primary},
  selectedText: {color: "#ffffff"},
  pressed: {opacity: 0.6},
  dayName: {fontSize: 16, lineHeight: 21, fontWeight: "800", color: colors.text},
  date: {fontSize: 14, lineHeight: 19, color: colors.muted},
  part: {gap: 9},
  partName: {fontSize: 18, lineHeight: 23, fontWeight: "800", letterSpacing: -0.2, color: colors.text},
  list: {overflow: "hidden", borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface},
  note: {fontSize: 14, lineHeight: 20, color: colors.muted},
});
