import {useRouter} from "expo-router";
import {useRef, useState} from "react";
import {AuthScreen} from "@/components/AuthScreen";
import {Button} from "@/components/Button";
import {emailFieldProps, Field, type FieldRef} from "@/components/Field";
import {LegalChecks, legalError, NO_LEGAL_ANSWERS} from "@/components/LegalChecks";
import {Message} from "@/components/Message";
import {TextLink} from "@/components/TextLink";
import {useSubmit} from "@/hooks/useSubmit";
import {registerCustomer} from "@/services/account";
import {emailError, profileError} from "@/utils/profileForm";
import {getPasswordPolicyError, PASSWORD_POLICY_DESCRIPTION} from "@shared/utils/passwordPolicy";
import {formatPhoneNumber} from "@shared/utils/phone";

export default function RegisterScreen() {
  const router = useRouter();
  const emailInput = useRef<FieldRef>(null);
  const phoneInput = useRef<FieldRef>(null);
  const confirmInput = useRef<FieldRef>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [legal, setLegal] = useState(NO_LEGAL_ANSWERS);
  const {loading, error, submit} = useSubmit();

  function check(): string {
    return profileError(fullName, phone)
      || emailError(email)
      || getPasswordPolicyError(password)
      || (password === confirmation ? "" : "The two passwords don't match.")
      || legalError(legal);
  }

  function register() {
    void submit(check, async () => {
      const {emailSent} = await registerCustomer({fullName, email, phone, password});
      router.replace({
        pathname: "/check-email",
        params: {email: email.trim(), sent: emailSent ? "yes" : "no"},
      });
    });
  }

  return (
    <AuthScreen title="Create your account" subtitle="Order from local stores near you.">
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
        onSubmitEditing={() => emailInput.current?.focus()}
      />
      <Field
        {...emailFieldProps}
        ref={emailInput}
        value={email}
        onChangeText={setEmail}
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
      <Field
        label="Password"
        hint={PASSWORD_POLICY_DESCRIPTION}
        password
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => confirmInput.current?.focus()}
      />
      <Field
        ref={confirmInput}
        label="Confirm password"
        password
        value={confirmation}
        onChangeText={setConfirmation}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
      />
      <LegalChecks value={legal} onChange={setLegal}/>
      <Message text={error}/>
      <Button title="Create account" loading={loading} onPress={register}/>
      <TextLink title="Already have an account? Sign in" onPress={() => router.dismissTo("/sign-in")}/>
    </AuthScreen>
  );
}
