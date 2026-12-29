import {normalizeUsState} from "@shared/utils/usState";
import {useRouter} from "expo-router";
import {useRef, useState} from "react";
import {Alert, StyleSheet, View} from "react-native";
import {AddressMap} from "@/components/AddressMap";
import {Button} from "@/components/Button";
import {Field, type FieldRef} from "@/components/Field";
import {FooterScreen} from "@/components/FooterScreen";
import {Message} from "@/components/Message";
import {SignInPrompt} from "@/components/SignInPrompt";
import {Text} from "@/components/Text";
import {TextLink} from "@/components/TextLink";
import {TopBar} from "@/components/TopBar";
import {useAuth} from "@/context/AuthContext";
import {useAddressPlace} from "@/hooks/useAddressPlace";
import {useSubmit} from "@/hooks/useSubmit";
import {removeDefaultAddress, saveDefaultAddress, type CustomerAddress} from "@/services/account";
import {colors, type} from "@/theme";
import {addressError} from "@/utils/profileForm";

export default function AddressScreen() {
  const {status, profile} = useAuth();
  return (
    <View style={styles.screen}>
      <TopBar title="Delivery address"/>
      {status === "ready"
        ? <AddressForm saved={profile?.defaultAddress ?? null}/>
        : <SignInPrompt message="Sign in to add your address."/>}
    </View>
  );
}

function AddressForm({saved}: {saved: CustomerAddress | null}) {
  const router = useRouter();
  const {reload} = useAuth();
  const {loading, error, submit} = useSubmit();
  const [address, setAddress] = useState({
    street: saved?.street ?? "",
    city: saved?.city ?? "",
    state: saved?.state ?? "",
    zip: saved?.zip ?? "",
  });
  const {place, searching} = useAddressPlace(address, saved);
  const cityInput = useRef<FieldRef>(null);
  const stateInput = useRef<FieldRef>(null);
  const zipInput = useRef<FieldRef>(null);
  const set = (field: keyof typeof address) => (value: string) =>
    setAddress((current) => ({...current, [field]: value}));

  function save(askFirst: boolean) {
    void submit(
      () => addressError(address),
      async () => {
        const state = normalizeUsState(address.state) ?? address.state;
        if (!await saveDefaultAddress({...address, state}, askFirst)) {
          askAboutBuilding();
          return;
        }
        await reload();
        router.back();
      },
    );
  }

  const askAboutBuilding = () => Alert.alert(
    "Is this address right?",
    `We found the street but not the building at ${address.street.trim()}. Check the house number, and SW, NE or similar if your street has it.`,
    [
      {text: "Check it", style: "cancel"},
      {text: "It's right, save it", onPress: () => save(false)},
    ],
  );

  const remove = () => Alert.alert("Remove this address?", "You'll need one again for delivery.", [
    {text: "Keep it", style: "cancel"},
    {
      text: "Remove",
      style: "destructive",
      onPress: () => void submit(() => "", async () => {
        await removeDefaultAddress();
        await reload();
        router.back();
      }),
    },
  ]);

  return (
    <>
      <AddressMap place={place} searching={searching} hasStreet={address.street.trim() !== ""}/>
      <FooterScreen
        footer={(
          <>
            <Message text={error}/>
            <Button title="Save address" loading={loading} onPress={() => save(true)}/>
          </>
        )}
      >
        <View>
          <Text accessibilityRole="header" style={styles.title}>Where should we deliver?</Text>
          <Text style={styles.text}>This becomes your address for all orders.</Text>
        </View>
        <Field
          label="Street and apartment"
          icon="map-pin"
          value={address.street}
          onChangeText={set("street")}
          autoCapitalize="words"
          autoComplete="street-address"
          textContentType="streetAddressLine1"
          maxLength={200}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => cityInput.current?.focus()}
        />
        <Field
          ref={cityInput}
          label="City"
          value={address.city}
          onChangeText={set("city")}
          autoCapitalize="words"
          textContentType="addressCity"
          maxLength={100}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => stateInput.current?.focus()}
        />
        <View style={styles.row}>
          <View style={styles.half}>
            <Field
              ref={stateInput}
              label="State"
              placeholder="IA"
              value={address.state}
              onChangeText={set("state")}
              autoCapitalize="words"
              textContentType="addressState"
              maxLength={30}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => zipInput.current?.focus()}
            />
          </View>
          <View style={styles.half}>
            <Field
              ref={zipInput}
              label="ZIP code"
              value={address.zip}
              onChangeText={set("zip")}
              autoComplete="postal-code"
              keyboardType="number-pad"
              textContentType="postalCode"
              maxLength={10}
            />
          </View>
        </View>
        {saved ? <TextLink title="Remove this address" onPress={remove}/> : null}
      </FooterScreen>
    </>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1},
  title: {...type.heading, marginBottom: 4},
  text: {fontSize: 15, lineHeight: 21, color: colors.muted},
  row: {flexDirection: "row", gap: 12},
  half: {flex: 1},
});
