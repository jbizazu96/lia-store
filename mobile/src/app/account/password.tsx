import {getPasswordPolicyError, PASSWORD_POLICY_DESCRIPTION} from "@shared/utils/passwordPolicy";
import {useRouter} from "expo-router";
import {useRef, useState} from "react";
import {Alert, StyleSheet, View} from "react-native";
import {Button} from "@/components/Button";
import {Field, type FieldRef} from "@/components/Field";
import {FooterScreen} from "@/components/FooterScreen";
import {Message} from "@/components/Message";
import {SignInPrompt} from "@/components/SignInPrompt";
import {TopBar} from "@/components/TopBar";
import {useAuth} from "@/context/AuthContext";
import {useSubmit} from "@/hooks/useSubmit";
import {changePassword} from "@/services/accountSecurity";

export default function PasswordScreen() {
  const {status} = useAuth();
  return (
    <View style={styles.screen}>
      <TopBar title="Password"/>
      {status === "ready" ? <PasswordForm/> : <SignInPrompt message="Sign in to change your password."/>}
    </View>
  );
}

function PasswordForm() {
  const router = useRouter();
  const nextInput = useRef<FieldRef>(null);
  const confirmInput = useRef<FieldRef>(null);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const {loading, error, submit} = useSubmit();

  const save = () => void submit(
    () => {
      if (!current) return "Enter your current password.";
      return getPasswordPolicyError(next) || (next === confirmation ? "" : "The two new passwords don't match.");
    },
    async () => {
      await changePassword(current, next);
      router.back();
      Alert.alert("Password changed", "Use your new password the next time you sign in.");
    },
  );

  return (
    <FooterScreen
      footer={(
        <>
          <Message text={error}/>
          <Button title="Change password" loading={loading} onPress={save}/>
        </>
      )}
    >
      <Field
        label="Current password"
        password
        value={current}
        onChangeText={setCurrent}
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => nextInput.current?.focus()}
      />
      <Field
        ref={nextInput}
        label="New password"
        hint={PASSWORD_POLICY_DESCRIPTION}
        password
        value={next}
        onChangeText={setNext}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => confirmInput.current?.focus()}
      />
      <Field
        ref={confirmInput}
        label="Confirm new password"
        password
        value={confirmation}
        onChangeText={setConfirmation}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
      />
    </FooterScreen>
  );
}

const styles = StyleSheet.create({screen: {flex: 1}});
