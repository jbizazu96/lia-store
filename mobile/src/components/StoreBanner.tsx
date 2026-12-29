import {formatDistance} from "@shared/delivery/distance";
import type {Store} from "@shared/types/store";
import {formatMoney} from "@shared/utils/formatMoney";
import {Image} from "expo-image";
import {useRouter} from "expo-router";
import {Platform, Pressable, StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {Icon, type IconName} from "@/components/Icon";
import {PricingFees} from "@/components/PricingFees";
import {STORE_BAR} from "@/components/StoreTopBar";
import {Text} from "@/components/Text";
import {useMarketplace} from "@/context/MarketplaceContext";
import {colors, GUTTER} from "@/theme";
import {storeHours, storeTypeLabel} from "@/utils/stores";

/* How much of the banner is free of text, under the buttons. */
const PICTURE = 96;
const TALL_PICTURE = 150;

/* Where the store's name reaches the buttons, for the white bar to take over. */
export const STORE_NAME_END = PICTURE + 4;
export const TALL_STORE_NAME_END = TALL_PICTURE + 4;

/*
 * A store's banner, from the top of the phone down to the white page. The
 * tall one, for restaurants, shows more of the picture, and the kind of food
 * instead of the address.
 */
export function StoreBanner({store, tall}: {store: Store; tall?: boolean}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const delivery = useMarketplace().deliveries.get(store.id);
  const openInfo = () => router.push({pathname: "/store/[storeId]/info", params: {storeId: store.id}});
  const hours = storeHours(store);
  const rating = store.rating ? `${store.rating.toFixed(1)} (${store.reviewCount ?? 0})` : "New";
  /* Android makes the words smaller even with room left, so only ask for it when they are long. */
  const long = Platform.OS === "ios" || hours.length + rating.length > 26;
  const detail = tall ? storeTypeLabel(store) : [store.address, store.city].filter(Boolean).join(", ");
  return (
    <View style={[styles.banner, {paddingTop: insets.top + STORE_BAR + (tall ? TALL_PICTURE : PICTURE)}]}>
      {/* The same dark brown above, for when the page is pulled down. */}
      <View style={styles.above}/>
      {/* One picture behind everything, under a thin dark layer. */}
      <Image
        source={store.bannerImageVariants?.large || store.bannerUrl || store.logoUrl || null}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
      />
      <View style={[StyleSheet.absoluteFill, tall ? styles.tallShade : styles.shade]}/>
      <View style={styles.store}>
        <Image
          source={store.logoImageVariants?.small || store.logoUrl || null}
          style={styles.logo}
          contentFit="cover"
        />
        <View style={styles.names}>
          <Text accessibilityRole="header" style={styles.name} numberOfLines={2}>{store.name}</Text>
          {detail ? <Text style={styles.detail} numberOfLines={1}>{detail}</Text> : null}
        </View>
      </View>
      {delivery ? (
        <View style={styles.facts}>
          {delivery.canDeliver ? (
            <>
              <Icon name="clock" size={17} color="#ffffff"/>
              <Text style={styles.fact}>{delivery.estimatedTime}  ·</Text>
              <Icon name="bike" size={18} color="#ffffff"/>
              <Text style={styles.fact}>
                {delivery.deliveryFee ? `${formatMoney(delivery.deliveryFee)} delivery` : "Free delivery"}
                {`  ·  ${formatDistance(delivery.distanceMiles)}`}
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.fact}>{formatDistance(delivery.distanceMiles)}  ·  Too far for delivery</Text>
              <Pressable
                accessibilityRole="button"
                hitSlop={12}
                onPress={() => router.push({pathname: "/request-area", params: {storeId: store.id}})}
                style={({pressed}) => pressed && styles.pressed}
              >
                <Text style={[styles.fact, styles.ask]}>Ask LIA to deliver here</Text>
              </Pressable>
            </>
          )}
        </View>
      ) : null}
      <View style={[styles.facts, styles.fees]}><PricingFees store={store}/></View>
      <View style={styles.pills}>
        <Pill icon="info" title="Store info" shrink={long} onPress={openInfo}/>
        <Pill icon="clock" title={hours} shrink={long} onPress={openInfo}/>
        <Pill icon="star" title={rating} shrink={long} onPress={openInfo}/>
      </View>
      <View style={styles.sheet}/>
    </View>
  );
}

function Pill({icon, title, shrink, onPress}: {
  icon: IconName;
  title: string;
  shrink: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Opens the address, phone number and hours"
      onPress={onPress}
      style={({pressed}) => [styles.pill, pressed && styles.pressed]}
    >
      <Icon name={icon} size={17} color="#ffffff"/>
      <Text style={styles.pillText} numberOfLines={1} adjustsFontSizeToFit={shrink} minimumFontScale={0.75}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {backgroundColor: "#2b1a10"},
  above: {position: "absolute", top: -600, left: 0, right: 0, height: 600, backgroundColor: "#2b1a10"},
  /* Dark behind the clock and behind the text, clear in between. */
  shade: {
    experimental_backgroundImage:
      "linear-gradient(to bottom, rgba(43, 26, 16, 0.5) 0%, rgba(43, 26, 16, 0.05) 24%, rgba(43, 26, 16, 0.82) 56%, rgba(43, 26, 16, 0.94) 100%)",
  },
  tallShade: {
    experimental_backgroundImage:
      "linear-gradient(to bottom, rgba(43, 26, 16, 0.45) 0%, rgba(43, 26, 16, 0) 24%, rgba(43, 26, 16, 0.05) 42%, rgba(43, 26, 16, 0.78) 64%, rgba(43, 26, 16, 0.95) 100%)",
  },
  store: {flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: GUTTER},
  logo: {width: 62, height: 62, borderRadius: 16, backgroundColor: colors.surface},
  names: {flex: 1, gap: 3},
  name: {fontSize: 24, lineHeight: 28, fontWeight: "800", letterSpacing: -0.4, color: "#ffffff"},
  detail: {fontSize: 15, lineHeight: 19, fontWeight: "500", color: "#f1e7df"},
  facts: {flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6, paddingHorizontal: GUTTER, marginTop: 14},
  fact: {fontSize: 15, lineHeight: 20, fontWeight: "600", color: "#ffffff"},
  ask: {textDecorationLine: "underline"},
  fees: {marginTop: 8},
  /* Together they fill the line, whatever their words are. */
  pills: {flexDirection: "row", gap: 6, marginTop: 14, paddingHorizontal: GUTTER},
  pill: {
    flexGrow: 1,
    flexShrink: 1,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 8,
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  pressed: {opacity: 0.6},
  pillText: {flexShrink: 1, fontSize: 14, fontWeight: "600", color: "#ffffff"},
  /* The round top of the white page. */
  sheet: {
    height: 28,
    marginTop: 18,
    marginBottom: -1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: colors.surface,
  },
});
