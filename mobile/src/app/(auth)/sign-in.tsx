import {useRouter} from "expo-router";
import {useEffect, useRef, useState} from "react";
import {StyleSheet, View} from "react-native";
import {AuthScreen} from "@/components/AuthScreen";
import {Button} from "@/components/Button";
import {emailFieldProps, Field, type FieldRef} from "@/components/Field";
import {Message} from "@/components/Message";
import {SocialButtons} from "@/components/SocialButtons";
import {Text} from "@/components/Text";
import {TextLink} from "@/components/TextLink";
import {useAuth} from "@/context/AuthContext";
import {useSubmit} from "@/hooks/useSubmit";
import {signInWithPassword} from "@/services/account";
import {signInWithApple, signInWithGoogle} from "@/services/socialSignIn";
import {colors} from "@/theme";

export default function SignInScreen() {
  const router = useRouter();
  const {status, notice, clearNotice, reload} = useAuth();
  const passwordInput = useRef<FieldRef>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [unverified, setUnverified] = useState(false);
  const {loading, error, submit} = useSubmit();

  /* A refusal belongs to one attempt; don't show it on the next visit. */
  const clear = useRef(clearNotice);
  useEffect(() => clear.current, []);

  function signIn() {
    setUnverified(false);
    clearNotice();
    void submit(
      () => email.trim() && password ? "" : "Enter your email and password.",
      () => signInWithPassword(email, password),
      (reason) => setUnverified(reason.needsVerification),
    );
  }

  function signInWith(provider: () => Promise<void>) {
    setUnverified(false);
    clearNotice();
    void submit(() => "", provider);
  }

  const busy = loading || status === "loading";

  if (status === "failed") {
    return (
      <AuthScreen title="Welcome back">
        <Message text="We couldn't load your account. Check your internet connection and try again."/>
        <Button title="Try again" onPress={() => void reload()}/>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Welcome to LIA" subtitle="Sign in to order from local stores.">
      <Field
        {...emailFieldProps}
        value={email}
        onChangeText={setEmail}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordInput.current?.focus()}
      />
      <Field
        ref={passwordInput}
        label="Password"
        password
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={signIn}
      />
      <View style={styles.forgot}>
        <TextLink
          title="Forgot your password?"
          onPress={() => router.push({pathname: "/forgot-password", params: {email: email.trim()}})}
        />
      </View>
      <Message text={error || notice}/>
      {unverified ? (
        <TextLink
          title="Send the verification email again"
          onPress={() => router.push({pathname: "/check-email", params: {email: email.trim()}})}
        />
      ) : null}
      <Button title="Sign in" loading={busy} onPress={signIn}/>
      <SocialButtons
        disabled={busy}
        onGoogle={() => signInWith(signInWithGoogle)}
        onApple={() => signInWith(signInWithApple)}
      />
      <View style={styles.join}>
        <Text style={styles.new}>New to LIA?</Text>
        <Button title="Create an account" secondary onPress={() => router.push("/register")}/>
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  forgot: {alignItems: "flex-end", marginTop: -6},
  join: {gap: 10, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.border},
  new: {fontSize: 15, color: colors.muted, textAlign: "center"},
});
