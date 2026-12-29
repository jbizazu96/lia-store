import {useLocalSearchParams, useRouter} from "expo-router";
import {useState} from "react";
import {Alert, StyleSheet, View} from "react-native";
import {Button} from "@/components/Button";
import {Field} from "@/components/Field";
import {FooterScreen} from "@/components/FooterScreen";
import {Message} from "@/components/Message";
import {SignInPrompt} from "@/components/SignInPrompt";
import {Text} from "@/components/Text";
import {TopBar} from "@/components/TopBar";
import {useAuth} from "@/context/AuthContext";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useSubmit} from "@/hooks/useSubmit";
import {requestArea} from "@/services/orderHelp";
import {colors, type} from "@/theme";

/* Opened from a store that is too far away, it asks for that store. */
export default function RequestAreaScreen() {
  const {storeId} = useLocalSearchParams<{storeId?: string}>();
  const {status, profile} = useAuth();
  const saved = profile?.defaultAddress;
  const store = useMarketplace().stores?.find(({id}) => id === storeId);
  return (
    <View style={styles.screen}>
      <TopBar title="Order from another area"/>
      {status === "ready" ? (
        <AreaForm
          key={store?.id}
          store={store}
          savedAddress={saved ? `${saved.street}, ${saved.city}, ${saved.state} ${saved.zip}` : ""}
        />
      ) : <SignInPrompt message="Sign in to ask for another area."/>}
    </View>
  );
}

function AreaForm({store, savedAddress}: {
  store?: {id: string; name: string; city?: string};
  savedAddress: string;
}) {
  const router = useRouter();
  const [address, setAddress] = useState(savedAddress);
  const [city, setCity] = useState(store?.city ?? "");
  const {loading, error, submit} = useSubmit();

  const send = () => void submit(
    () => {
      if (address.trim().length < 10) return "Enter your full address: street, city, state and ZIP code.";
      return city.trim().length < 2 ? "Enter the city of the store." : "";
    },
    async () => {
      await requestArea({address, storeCity: city, storeId: store?.id});
      router.back();
      Alert.alert("Request sent", "LIA will look at it and let you know.");
    },
  );

  return (
    <FooterScreen
      footer={(
        <>
          <Message text={error}/>
          <Button title="Send request" loading={loading} onPress={send}/>
        </>
      )}
    >
      <View>
        <Text accessibilityRole="header" style={styles.title}>
          {store ? `Want to order from ${store.name}?` : "Is a store too far away?"}
        </Text>
        <Text style={styles.text}>
          Tell us where you live and where the store is. LIA checks if we can deliver there. It isn&apos;t always possible.
        </Text>
      </View>
      <Field
        label="Your address"
        multiline
        placeholder="Street, city, state, ZIP code"
        value={address}
        onChangeText={setAddress}
        autoCapitalize="words"
        autoComplete="street-address"
        textContentType="fullStreetAddress"
        maxLength={300}
      />
      <Field
        label="City of the store"
        icon="store"
        placeholder="For example, Iowa City"
        value={city}
        onChangeText={setCity}
        autoCapitalize="words"
        maxLength={100}
      />
    </FooterScreen>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.surface},
  title: {...type.heading, marginBottom: 3},
  text: {fontSize: 15, lineHeight: 22, color: colors.muted},
});
