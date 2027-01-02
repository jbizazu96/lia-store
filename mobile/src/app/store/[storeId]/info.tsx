import {orderSchedule} from "@shared/store/orderHours";
import {formatStoreTime} from "@shared/store/storeSchedule";
import {websiteName} from "@shared/store/website";
import {formatPhoneNumber} from "@shared/utils/phone";
import {useLocalSearchParams} from "expo-router";
import {useState} from "react";
import {Linking, ScrollView, StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {LinkRow} from "@/components/LinkRow";
import {PageState} from "@/components/PageState";
import {Section} from "@/components/Section";
import {Segments} from "@/components/Segments";
import {StoreMap} from "@/components/StoreMap";
import {Text} from "@/components/Text";
import {TopBar} from "@/components/TopBar";
import {useMarketplace} from "@/context/MarketplaceContext";
import {colors, GUTTER} from "@/theme";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
type Whose = "lia" | "store";
const HOURS: {value: Whose; title: string}[] = [{value: "lia", title: "LIA"}, {value: "store", title: "Store"}];

export default function StoreInfoScreen() {
  const {storeId} = useLocalSearchParams<{storeId: string}>();
  const insets = useSafeAreaInsets();
  const {stores} = useMarketplace();
  /* LIA takes orders a little shorter than the store is open. */
  const [whose, setWhose] = useState<Whose>("lia");
  const store = stores?.find(({id}) => id === storeId);
  if (!store) {
    return (
      <View style={styles.screen}>
        <TopBar title="Store info"/>
        <PageState message={stores ? "This store isn't available right now." : undefined}/>
      </View>
    );
  }

  const today = DAYS[new Date().getDay()];
  const website = store.websiteUrl;
  const week = whose === "lia" ? orderSchedule(store.schedule, store.orderHours) : store.schedule ?? [];
  const phone = store.phone.replace(/\D/g, "").slice(-10);
  return (
    <View style={styles.screen}>
      <TopBar title="Store info" subtitle={store.name}/>
      <ScrollView contentContainerStyle={[styles.content, {paddingBottom: insets.bottom + 24}]}>
        <StoreMap store={store}/>
        {store.description ? <Text style={styles.text}>{store.description}</Text> : null}
        {phone.length === 10 ? (
          <LinkRow icon="phone" title={`Call ${formatPhoneNumber(phone)}`} onPress={() => void Linking.openURL(`tel:+1${phone}`)}/>
        ) : null}
        {website ? <LinkRow icon="globe" title={websiteName(website)} onPress={() => void Linking.openURL(website)}/> : null}
        {week.length ? (
          <Section title="Hours">
            <Segments label="Whose hours" options={HOURS} value={whose} onChange={setWhose}/>
            <Text style={styles.note}>{whose === "lia" ? "When you can order on LIA" : "When the store itself is open"}</Text>
            {week.map(({day, open, close, isClosed}) => (
              <View key={day} style={styles.day}>
                <Text style={[styles.text, day === today && styles.today]}>{day}</Text>
                <Text style={[styles.text, day === today && styles.today]}>
                  {isClosed || !open || !close ? "Closed" : `${formatStoreTime(open)} to ${formatStoreTime(close)}`}
                </Text>
              </View>
            ))}
          </Section>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1},
  content: {gap: 12, padding: GUTTER},
  today: {fontWeight: "800", color: colors.primary},
  text: {fontSize: 15, lineHeight: 22, color: colors.text},
  note: {fontSize: 14, lineHeight: 20, color: colors.muted},
  day: {flexDirection: "row", justifyContent: "space-between"},
});
