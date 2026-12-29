import {useRouter} from "expo-router";
import {ActivityIndicator, ScrollView, StyleSheet, useWindowDimensions, View} from "react-native";
import Svg from "react-native-svg";
import {Button} from "@/components/Button";
import {Icon, type IconName} from "@/components/Icon";
import {RoadLines, RoadStop} from "@/components/Road";
import {Text} from "@/components/Text";
import {useAuth} from "@/context/AuthContext";
import {useTabBarSpace} from "@/context/TabBarContext";
import {colors, GUTTER, type} from "@/theme";

const REASONS: {icon: IconName; title: string; detail: string}[] = [
  {icon: "shopping-bag", title: "Order food and groceries", detail: "From restaurants and stores near you"},
  {icon: "bike", title: "Follow your order", detail: "See each step until it reaches you"},
  {icon: "heart", title: "Save your favorite stores", detail: "Find them again in one tap"},
];

/* What a page shows until the customer's account is ready to use. */
export function SignInPrompt({message}: {message: string}) {
  const router = useRouter();
  const {status, reload} = useAuth();
  const space = useTabBarSpace();
  if (status === "loading") {
    return <View style={styles.box}><ActivityIndicator size="large" color={colors.primary}/></View>;
  }
  if (status === "failed") {
    return (
      <View style={styles.box}>
        <Text style={styles.problem}>We couldn&apos;t load your account. Check your internet connection.</Text>
        <Button title="Try again" onPress={() => void reload()}/>
      </View>
    );
  }
  return (
    <ScrollView style={styles.page} contentContainerStyle={[styles.content, {paddingBottom: space}]}>
      <RoadCard/>
      <View style={styles.actions}>
        <Text accessibilityRole="header" style={styles.title}>{message}</Text>
        <Button title="Sign in" onPress={() => router.push("/sign-in")}/>
        <Button title="Create an account" secondary onPress={() => router.push("/register")}/>
      </View>
      <View style={styles.reasons}>
        <Text accessibilityRole="header" style={type.heading}>With your account</Text>
        {REASONS.map(({icon, title, detail}) => (
          <View key={icon} accessible style={styles.reason}>
            <View style={styles.circle}><Icon name={icon} size={21} color={colors.primary}/></View>
            <View style={styles.words}>
              <Text style={styles.name}>{title}</Text>
              <Text style={styles.detail}>{detail}</Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const CARD_HEIGHT = 172;

/* The road from a store to the customer's door. */
function RoadCard() {
  const width = useWindowDimensions().width - 2 * GUTTER;
  const middle = width / 2;
  const end = width - 46;
  const road = `M-30 132 C 0 134, 20 134, 46 130 C 100 122, ${middle - 60} 98, ${middle} 98`
    + ` C ${middle + 60} 98, ${end - 50} 132, ${end} 130 C ${end + 25} 129, ${end + 50} 118, ${end + 90} 104`;
  return (
    <View style={styles.card}>
      <Svg width={width} height={CARD_HEIGHT} style={StyleSheet.absoluteFill}><RoadLines path={road} width={36}/></Svg>
      <Text style={styles.cardTitle}>From local stores to your door</Text>
      <RoadStop icon="store" x={46} y={130}/>
      <RoadStop icon="bike" x={middle} y={98}/>
      <RoadStop icon="house" x={end} y={130}/>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {flex: 1, backgroundColor: colors.surface},
  content: {gap: 26, paddingHorizontal: GUTTER, paddingTop: 10},
  box: {flex: 1, justifyContent: "center", gap: 14, padding: 24},
  problem: {marginBottom: 6, fontSize: 16, lineHeight: 23, color: colors.muted, textAlign: "center"},
  card: {height: CARD_HEIGHT, paddingHorizontal: 18, paddingTop: 18, borderRadius: 26, overflow: "hidden", backgroundColor: colors.primary},
  cardTitle: {fontSize: 21, lineHeight: 26, fontWeight: "800", letterSpacing: -0.3, color: "#ffffff"},
  actions: {gap: 12},
  title: {marginBottom: 4, fontSize: 24, lineHeight: 30, fontWeight: "800", letterSpacing: -0.4, color: colors.text},
  reasons: {gap: 16},
  reason: {flexDirection: "row", alignItems: "center", gap: 12},
  circle: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 21,
    backgroundColor: colors.primarySoft,
  },
  words: {flex: 1, gap: 1},
  name: {fontSize: 16, lineHeight: 21, fontWeight: "700", color: colors.text},
  detail: {fontSize: 14, lineHeight: 19, color: colors.muted},
});
