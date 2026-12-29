import {Camera, Map} from "@maplibre/maplibre-react-native";
import {useState, type ReactNode} from "react";
import {StyleSheet, View, type StyleProp, type ViewStyle} from "react-native";
import {MapPin, pinHeight} from "@/components/MapPin";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

/* OpenFreeMap: free for businesses and without a key, if the credit below stays on the map. */
const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const CREDIT = "OpenFreeMap © OpenMapTiles, data from OpenStreetMap";

const PIN = 56;

interface StreetMapProps {
  latitude: number;
  longitude: number;
  zoom: number;
  /* What the pin holds. Without it there is no pin. */
  pin?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /* Over the map, such as a hint or other pins. */
  children?: ReactNode;
}

/*
 * Streets around a place. A picture, not a map to move: a finger on it scrolls
 * the page. When the place changes, the map travels there.
 */
export function StreetMap({latitude, longitude, zoom, pin, style, children}: StreetMapProps) {
  const [loaded, setLoaded] = useState(false);
  const [start] = useState({center: [longitude, latitude] as [number, number], zoom});
  return (
    <View style={[styles.map, style]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, !loaded && styles.loading]}>
        <Map
          mapStyle={MAP_STYLE}
          androidView="texture"
          dragPan={false}
          touchZoom={false}
          doubleTapZoom={false}
          doubleTapHoldZoom={false}
          touchRotate={false}
          touchPitch={false}
          compass={false}
          logo={false}
          attribution={false}
          onDidFinishLoadingStyle={() => setLoaded(true)}
        >
          <Camera initialViewState={start} center={[longitude, latitude]} zoom={zoom} duration={1200} easing="fly"/>
        </Map>
      </View>
      {/* The map is centered on the place, so the pin is too. */}
      {pin ? <MapPin size={PIN} style={styles.pin}>{pin}</MapPin> : null}
      <Text style={styles.credit}>{CREDIT}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  map: {overflow: "hidden", backgroundColor: colors.fill},
  loading: {opacity: 0},
  /* The point touches the middle of the map. */
  pin: {left: "50%", top: "50%", marginLeft: -PIN / 2, marginTop: -pinHeight(PIN)},
  credit: {
    position: "absolute",
    right: 0,
    bottom: 0,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderTopLeftRadius: 8,
    fontSize: 10,
    lineHeight: 13,
    color: colors.muted,
    backgroundColor: "rgba(255, 255, 255, 0.85)",
  },
});
