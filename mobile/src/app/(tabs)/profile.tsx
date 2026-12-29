import {formatPhoneNumber} from "@shared/utils/phone";
import {useRouter} from "expo-router";
import {useState} from "react";
import {Pressable, ScrollView, StyleSheet, View} from "react-native";
import {Avatar} from "@/components/Avatar";
import {Button} from "@/components/Button";
import {Icon} from "@/components/Icon";
import {Menu} from "@/components/Menu";
import {Section} from "@/components/Section";
import {SignInPrompt} from "@/components/SignInPrompt";
import {TabScreen} from "@/components/TabScreen";
import {Text} from "@/components/Text";
import {useAuth} from "@/context/AuthContext";
import {useFavorites} from "@/context/FavoritesContext";
import {useTabBarScroll, useTabBarSpace} from "@/context/TabBarContext";
import {useUnreadCount} from "@/hooks/useUnreadCount";
import {signOutCustomer, type CustomerProfile} from "@/services/account";
import {signInMethod} from "@/services/accountSecurity";
import {colors, GUTTER} from "@/theme";

export default function ProfileScreen() {
  const router = useRouter();
  const {status, user, profile} = useAuth();
  const unread = useUnreadCount();
  const {storeIds} = useFavorites();
  const address = profile?.defaultAddress?.formattedAddress;
  const onScroll = useTabBarScroll();
  const space = useTabBarSpace();
  const [leaving, setLeaving] = useState(false);

  async function leave() {
    setLeaving(true);
    try {
      await signOutCustomer();
    } finally {
      setLeaving(false);
    }
  }

  return (
    <TabScreen title="Profile">
      {status === "ready" && profile ? (
        <ScrollView
          contentContainerStyle={[styles.content, {paddingBottom: space}]}
          onScroll={onScroll}
          scrollEventThrottle={16}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Changes your photo, name and phone number"
            onPress={() => router.push("/account/details")}
            style={({pressed}) => [styles.me, pressed && styles.pressed]}
          >
            <Avatar name={profile.displayName} photo={profile.profileImageUrl} size={68}/>
            <View style={styles.words}>
              <Text style={styles.name} numberOfLines={2}>{profile.displayName}</Text>
              <Text style={styles.detail} numberOfLines={1}>{profile.email}</Text>
              {profile.phone ? <Text style={styles.detail}>{formatPhoneNumber(profile.phone)}</Text> : null}
            </View>
            <Icon name="pencil" size={20} color={colors.primary}/>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/address")}
            style={({pressed}) => [styles.address, pressed && styles.pressed]}
          >
            <Icon name="map-pin" size={24} color={colors.primary}/>
            <View style={styles.words}>
              <Text style={styles.detail}>Delivering to</Text>
              <Text style={styles.place} numberOfLines={2}>{address ?? "No address yet"}</Text>
            </View>
            <Text style={styles.change}>{address ? "Change" : "Add"}</Text>
          </Pressable>

          <DeliveryAreas zones={profile.deliveryZones}/>

          <Menu
            title="Your account"
            items={[
              {
                icon: "bell",
                title: "Notifications",
                detail: "Order updates and news",
                badge: unread ? `${unread} new` : undefined,
                onPress: () => router.push("/notifications"),
              },
              {
                icon: "heart",
                title: "Saved stores",
                detail: storeIds.length ? `${storeIds.length} saved` : "Stores you tap the heart on",
                onPress: () => router.push("/account/favorites"),
              },
            ]}
          />
          <Menu
            title="Settings"
            items={[
              {
                icon: "user",
                title: "Personal details",
                detail: "Your photo, name and phone number",
                onPress: () => router.push("/account/details"),
              },
              {
                icon: "sliders-horizontal",
                title: "Notification settings",
                detail: "Choose what LIA sends you",
                onPress: () => router.push("/account/notification-settings"),
              },
              ...(signInMethod(user) === "password" ? [{
                icon: "lock" as const,
                title: "Password",
                detail: "Change your password",
                onPress: () => router.push("/account/password"),
              }] : []),
            ]}
          />
          <Menu
            title="Account access"
            items={[
              {
                icon: "log-out",
                title: leaving ? "Signing out…" : "Sign out",
                detail: "You can sign in again any time",
                disabled: leaving,
                onPress: () => void leave(),
              },
              {
                icon: "trash",
                title: "Delete account",
                detail: "Ask LIA to delete your account and data",
                danger: true,
                onPress: () => router.push("/account/delete"),
              },
            ]}
          />
        </ScrollView>
      ) : <SignInPrompt message="Sign in to see your profile."/>}
    </TabScreen>
  );
}

/* Where this customer can order from. Only LIA can change it. */
function DeliveryAreas({zones: {homeZone, orderZones}}: {zones: CustomerProfile["deliveryZones"]}) {
  const router = useRouter();
  return (
    <Section icon="store" title="Where you can order">
      <View style={styles.area}>
        <Text style={styles.detail}>Your area</Text>
        <Text style={styles.areaName}>{homeZone?.name ?? "Stores close to your address"}</Text>
      </View>
      {orderZones.length ? (
        <View style={styles.area}>
          <Text style={styles.detail}>Also approved by LIA</Text>
          {orderZones.map((zone) => <Text key={zone.id} style={styles.areaName}>{zone.name}</Text>)}
        </View>
      ) : null}
      <Button title="Ask for another area" secondary onPress={() => router.push("/request-area")}/>
    </Section>
  );
}

const styles = StyleSheet.create({
  area: {gap: 1},
  areaName: {fontSize: 16, lineHeight: 22, fontWeight: "700", color: colors.text},
  content: {gap: 22, paddingHorizontal: GUTTER, paddingTop: 6},
  pressed: {opacity: 0.6},
  me: {flexDirection: "row", alignItems: "center", gap: 14},
  words: {flex: 1, gap: 1},
  name: {fontSize: 21, lineHeight: 26, fontWeight: "800", letterSpacing: -0.3, color: colors.text},
  detail: {fontSize: 14, lineHeight: 20, color: colors.muted},
  address: {flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 22, backgroundColor: colors.primarySoft},
  place: {fontSize: 16, lineHeight: 21, fontWeight: "700", color: colors.text},
  change: {fontSize: 15, fontWeight: "700", color: colors.primary},
});
