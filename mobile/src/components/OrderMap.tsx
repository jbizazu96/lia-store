import {hasValidRouteCoordinates} from "@shared/delivery/routing";
import {Image} from "expo-image";
import {Pressable, StyleSheet, useWindowDimensions, View} from "react-native";
import Svg from "react-native-svg";
import {DirectionsLabel, openDirections} from "@/components/Directions";
import {Icon} from "@/components/Icon";
import {MapPin, pinHeight} from "@/components/MapPin";
import {RoadLines} from "@/components/Road";
import {StreetMap} from "@/components/StreetMap";
import {useMarketplace} from "@/context/MarketplaceContext";
import {colors, GUTTER} from "@/theme";
import {viewOfBoth, type MapPlace} from "@/utils/mapView";

const HEIGHT = 210;
const PIN = 46;

/*
 * From the store to the customer's home, or only the store for a pickup. The
 * road between them is LIA's own, not the driver's way: nobody follows that.
 */
export function OrderMap({store, home, pickup}: {
  store: MapPlace & {id: string; name: string; address: string};
  /* Null while the customer has no address. */
  home: MapPlace | null;
  pickup: boolean;
}) {
  /* The card's width, inside its border. */
  const width = useWindowDimensions().width - 2 * GUTTER - 2;
  const known = useMarketplace().stores?.find(({id}) => id === store.id);
  const logo = known?.logoImageVariants?.small || known?.logoUrl;
  const storePin = logo
    ? <Image source={logo} style={StyleSheet.absoluteFill} contentFit="cover"/>
    : <Icon name="store" size={22} color={colors.primary}/>;
  if (!hasValidRouteCoordinates(store)) return null;

  if (pickup) {
    const address = known?.formattedAddress || store.address;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Directions to ${store.name}, ${address}`}
        accessibilityHint="Opens your maps app"
        onPress={() => openDirections(address)}
        style={({pressed}) => pressed && styles.pressed}
      >
        <StreetMap latitude={store.latitude} longitude={store.longitude} zoom={14.5} pin={storePin} style={styles.map}>
          <View style={styles.directions}><DirectionsLabel/></View>
        </StreetMap>
      </Pressable>
    );
  }

  if (!home || !hasValidRouteCoordinates(home)) return null;
  const {center, zoom, first, second} = viewOfBoth(store, home, {
    width, height: HEIGHT, top: pinHeight(PIN) + 14, bottom: 30, side: PIN,
  });
  const bend = {
    x: (first.x + second.x) / 2 + (second.y - first.y) * 0.22,
    y: (first.y + second.y) / 2 - (second.x - first.x) * 0.22,
  };
  const at = ({x, y}: {x: number; y: number}) => ({left: x - PIN / 2, top: y - pinHeight(PIN)});
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Map from ${store.name} to your address`}
    >
      {/* A new address gets a new map, so the pins never wait for it to travel. */}
      <StreetMap key={`${home.latitude},${home.longitude}`} {...center} zoom={zoom} style={styles.map}>
        <Svg pointerEvents="none" width={width} height={HEIGHT} style={StyleSheet.absoluteFill}>
          <RoadLines path={`M${first.x} ${first.y} Q ${bend.x} ${bend.y} ${second.x} ${second.y}`} width={11}/>
        </Svg>
        <MapPin size={PIN} style={at(first)}>{storePin}</MapPin>
        <MapPin size={PIN} style={at(second)}><Icon name="house" size={22} color={colors.primary}/></MapPin>
      </StreetMap>
    </View>
  );
}

const styles = StyleSheet.create({
  map: {height: HEIGHT},
  pressed: {opacity: 0.8},
  directions: {position: "absolute", top: 12, right: 12},
});
