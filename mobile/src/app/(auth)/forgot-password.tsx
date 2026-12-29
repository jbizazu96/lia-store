import {useLocalSearchParams} from "expo-router";
import {useState} from "react";
import {AuthScreen} from "@/components/AuthScreen";
import {Button} from "@/components/Button";
import {emailFieldProps, Field} from "@/components/Field";
import {Message} from "@/components/Message";
import {useSubmit} from "@/hooks/useSubmit";
import {requestPasswordReset} from "@/services/account";
import {emailError} from "@/utils/profileForm";

export default function ForgotPasswordScreen() {
  const params = useLocalSearchParams<{email?: string}>();
  const [email, setEmail] = useState(params.email ?? "");
  const [sentTo, setSentTo] = useState("");
  const {loading, error, submit} = useSubmit();

  function send() {
    setSentTo("");
    void submit(() => emailError(email), async () => {
      await requestPasswordReset(email);
      setSentTo(email.trim());
    });
  }

  return (
    <AuthScreen
      title="Reset your password"
      subtitle="We'll email you a link to choose a new one."
    >
      <Field
        {...emailFieldProps}
        value={email}
        onChangeText={setEmail}
        returnKeyType="send"
        onSubmitEditing={send}
      />
      <Message text={error}/>
      {/* Never says whether the account exists. */}
      <Message success text={sentTo && `If ${sentTo} has a LIA account, we'll send it a link.`}/>
      <Button title="Send link" loading={loading} onPress={send}/>
    </AuthScreen>
  );
}
