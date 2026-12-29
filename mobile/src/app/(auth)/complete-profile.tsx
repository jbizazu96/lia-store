import {useRouter} from "expo-router";
import {useRef, useState} from "react";
import {AuthScreen} from "@/components/AuthScreen";
import {Button} from "@/components/Button";
import {Field, type FieldRef} from "@/components/Field";
import {LegalChecks, legalError, NO_LEGAL_ANSWERS} from "@/components/LegalChecks";
import {Message} from "@/components/Message";
import {TextLink} from "@/components/TextLink";
import {useAuth} from "@/context/AuthContext";
import {useSubmit} from "@/hooks/useSubmit";
import {createCustomerProfile, signOutCustomer} from "@/services/account";
import {profileError} from "@/utils/profileForm";
import {formatPhoneNumber} from "@shared/utils/phone";

/* First Google or Apple sign-in: they gave us an email, we need the rest. */
export default function CompleteProfileScreen() {
  const router = useRouter();
  const {user, reload} = useAuth();
  const phoneInput = useRef<FieldRef>(null);
  const [fullName, setFullName] = useState(user?.displayName ?? "");
  const [phone, setPhone] = useState("");
  const [legal, setLegal] = useState(NO_LEGAL_ANSWERS);
  const {loading, error, submit} = useSubmit();

  function save() {
    void submit(
      () => profileError(fullName, phone) || legalError(legal),
      async () => {
        await createCustomerProfile({fullName, phone});
        await reload();
      },
    );
  }

  return (
    <AuthScreen title="Finish your profile" subtitle="Stores and drivers use this for your orders.">
      <Field
        label="Full name"
        icon="user"
        value={fullName}
        onChangeText={setFullName}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        maxLength={100}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => phoneInput.current?.focus()}
      />
      <Field
        ref={phoneInput}
        label="Phone"
        icon="phone"
        value={phone}
        onChangeText={(value) => setPhone(formatPhoneNumber(value))}
        autoComplete="tel"
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
      />
      <LegalChecks value={legal} onChange={setLegal}/>
      <Message text={error}/>
      <Button title="Continue" loading={loading} onPress={save}/>
      <TextLink
        title="Cancel and sign out"
        onPress={() => void signOutCustomer().then(() => router.dismissTo("/sign-in"))}
      />
    </AuthScreen>
  );
}
