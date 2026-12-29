import {formatPhoneNumber} from "@shared/utils/phone";
import {useRouter} from "expo-router";
import {useState} from "react";
import {StyleSheet, View} from "react-native";
import {Avatar} from "@/components/Avatar";
import {Button} from "@/components/Button";
import {Field} from "@/components/Field";
import {FooterScreen} from "@/components/FooterScreen";
import {Message} from "@/components/Message";
import {SignInPrompt} from "@/components/SignInPrompt";
import {Text} from "@/components/Text";
import {TopBar} from "@/components/TopBar";
import {useAuth} from "@/context/AuthContext";
import {useSubmit} from "@/hooks/useSubmit";
import {updateProfile, type CustomerProfile} from "@/services/account";
import {pickPhoto, type PhotoSource} from "@/services/photo";
import {changeProfilePhoto} from "@/services/profilePhoto";
import {colors} from "@/theme";
import {MAX_DISPLAY_NAME, profileError} from "@/utils/profileForm";

export default function DetailsScreen() {
  const {status, profile} = useAuth();
  return (
    <View style={styles.screen}>
      <TopBar title="Personal details"/>
      {status === "ready" && profile
        ? <DetailsForm profile={profile}/>
        : <SignInPrompt message="Sign in to change your details."/>}
    </View>
  );
}

function DetailsForm({profile}: {profile: CustomerProfile}) {
  const router = useRouter();
  const {reload} = useAuth();
  const [fullName, setFullName] = useState(profile.displayName);
  const [phone, setPhone] = useState(formatPhoneNumber(profile.phone));
  const {loading, error, submit} = useSubmit();

  const save = () => void submit(
    () => profileError(fullName, phone, MAX_DISPLAY_NAME),
    async () => {
      await updateProfile({fullName, phone});
      await reload();
      router.back();
    },
  );

  return (
    <FooterScreen
      footer={(
        <>
          <Message text={error}/>
          <Button title="Save" loading={loading} onPress={save}/>
        </>
      )}
    >
      <ProfilePhoto profile={profile}/>
      <Field
        label="Full name"
        icon="user"
        value={fullName}
        onChangeText={setFullName}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        maxLength={MAX_DISPLAY_NAME}
      />
      <Field
        label="Phone"
        icon="phone"
        value={phone}
        onChangeText={(value) => setPhone(formatPhoneNumber(value))}
        autoComplete="tel"
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
      />
      <Field icon="mail" label="Email" hint="Contact LIA Support to change your email." value={profile.email} editable={false}/>
    </FooterScreen>
  );
}

/* Saved as soon as it is chosen, apart from the form. */
function ProfilePhoto({profile}: {profile: CustomerProfile}) {
  const {reload} = useAuth();
  const [chosen, setChosen] = useState("");
  const {loading, error, submit} = useSubmit();

  const change = (source: PhotoSource) => void submit(() => "", async () => {
    const photo = await pickPhoto(source, true);
    if (!photo) return;
    setChosen(photo.uri);
    try {
      await changeProfilePhoto(photo);
      await reload();
    } finally {
      setChosen("");
    }
  });

  return (
    <View style={styles.photo}>
      <Avatar name={profile.displayName} photo={chosen || profile.profileImageUrl} size={104}/>
      <View style={styles.row}>
        <View style={styles.half}>
          <Button title="Take photo" secondary disabled={loading} onPress={() => change("camera")}/>
        </View>
        <View style={styles.half}>
          <Button title="Choose photo" secondary disabled={loading} onPress={() => change("library")}/>
        </View>
      </View>
      {chosen ? <Text accessibilityLiveRegion="polite" style={styles.saving}>Saving your photo…</Text> : null}
      <Message text={error}/>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1},
  photo: {alignItems: "center", gap: 14, paddingBottom: 4},
  row: {flexDirection: "row", gap: 10},
  half: {flex: 1},
  saving: {fontSize: 14, lineHeight: 20, color: colors.muted},
});
