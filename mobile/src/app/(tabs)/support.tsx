import {useRouter} from "expo-router";
import {Linking, ScrollView, StyleSheet, View} from "react-native";
import {Button} from "@/components/Button";
import {Icon} from "@/components/Icon";
import {openCustomerTerms, openPrivacyPolicy, openRefundPolicy} from "@/components/LegalChecks";
import {Menu} from "@/components/Menu";
import {TabScreen} from "@/components/TabScreen";
import {Text} from "@/components/Text";
import {useTabBarScroll, useTabBarSpace} from "@/context/TabBarContext";
import {colors, GUTTER, type} from "@/theme";

export default function SupportScreen() {
  const router = useRouter();
  const onScroll = useTabBarScroll();
  const space = useTabBarSpace();
  return (
    <TabScreen title="Support">
      <ScrollView
        contentContainerStyle={[styles.content, {paddingBottom: space}]}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        <View style={styles.order}>
          <Text accessibilityRole="header" style={type.heading}>A problem with an order?</Text>
          <Text style={styles.text}>
            Late, missing or damaged items, or a refund: open the order, then choose what you need under Need help.
          </Text>
          <Button title="See my orders" onPress={() => router.navigate("/orders")}/>
        </View>

        <Menu
          title="Something else?"
          items={[
            {
              icon: "message-circle",
              title: "Contact LIA Support",
              detail: "By chat or by email",
              onPress: () => router.push("/contact-support"),
            },
            {
              icon: "history",
              title: "Support history",
              detail: "Read what we already solved",
              onPress: () => router.push("/support-history"),
            },
            {
              icon: "map-pin",
              title: "Order from another area",
              detail: "Ask LIA to open stores that are too far away",
              onPress: () => router.push("/request-area"),
            },
            {
              icon: "help",
              title: "Help center",
              detail: "Opens the LIA website",
              onPress: () => void Linking.openURL("https://www.liamarketplace.com/help"),
            },
          ]}
        />
        <Menu
          title="Legal"
          items={[
            {
              icon: "file-text",
              title: "Customer Terms of Service",
              detail: "Opens the LIA website",
              onPress: openCustomerTerms,
            },
            {
              icon: "refresh-cw",
              title: "Refund and Cancellation Policy",
              detail: "Opens the LIA website",
              onPress: openRefundPolicy,
            },
            {icon: "lock", title: "Privacy Policy", detail: "Opens the LIA website", onPress: openPrivacyPolicy},
          ]}
        />

        <View style={styles.note}>
          <Icon name="check" size={20} color={colors.green}/>
          <Text style={styles.noteText}>You only talk to LIA. We contact the store for you when needed.</Text>
        </View>
      </ScrollView>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  content: {gap: 22, paddingHorizontal: GUTTER, paddingTop: 6},
  order: {gap: 10, padding: 18, borderRadius: 22, backgroundColor: colors.primarySoft},
  text: {marginBottom: 4, fontSize: 15, lineHeight: 21, color: colors.text},
  note: {flexDirection: "row", gap: 10, padding: 14, borderRadius: 18, backgroundColor: colors.greenSoft},
  noteText: {flex: 1, fontSize: 14, lineHeight: 20, color: colors.text},
});
