import {Stack, useNavigation, useRouter} from "expo-router";
import {useEffect} from "react";
import {Platform, Pressable, StyleSheet} from "react-native";
import {Text} from "@/components/Text";
import {useAuth} from "@/context/AuthContext";
import {colors} from "@/theme";

export default function AuthLayout() {
  const {status} = useAuth();
  const navigation = useNavigation();
  const router = useRouter();

  /* Signed in: close every account screen and return to where they were. */
  useEffect(() => {
    if (status === "ready" && navigation.canGoBack()) navigation.goBack();
  }, [status, navigation]);

  const close = () => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Close"
      hitSlop={12}
      onPress={() => navigation.canGoBack() ? navigation.goBack() : router.replace("/")}
      style={styles.close}
    >
      <Text style={styles.closeText}>Close</Text>
    </Pressable>
  );

  return (
    <Stack
      screenOptions={{
        title: "",
        headerTransparent: false,
        headerStyle: {backgroundColor: colors.primary},
        headerShadowVisible: false,
        headerTintColor: "#ffffff",
        headerBackButtonDisplayMode: "minimal",
        contentStyle: {backgroundColor: colors.primary},
      }}
    >
      <Stack.Screen name="sign-in" options={{headerLeft: Platform.OS === "ios" ? close : undefined}}/>
      <Stack.Screen name="register"/>
      <Stack.Screen name="forgot-password"/>
      <Stack.Screen name="check-email"/>
      {/* These two are left by finishing or signing out, not by going back. */}
      <Stack.Screen name="complete-profile" options={{headerBackVisible: false, gestureEnabled: false}}/>
      <Stack.Screen name="accept-terms" options={{headerBackVisible: false, gestureEnabled: false}}/>
    </Stack>
  );
}

const styles = StyleSheet.create({
  close: {minHeight: 36, paddingHorizontal: 8, justifyContent: "center"},
  closeText: {fontSize: 16, fontWeight: "600", color: "#ffffff"},
});
