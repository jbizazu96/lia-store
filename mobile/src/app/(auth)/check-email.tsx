import {useLocalSearchParams, useRouter} from "expo-router";
import {useState} from "react";
import {AuthScreen} from "@/components/AuthScreen";
import {Button} from "@/components/Button";
import {emailFieldProps, Field} from "@/components/Field";
import {Message} from "@/components/Message";
import {useSubmit} from "@/hooks/useSubmit";
import {resendVerificationEmail} from "@/services/account";
import {emailError} from "@/utils/profileForm";

/* After registration (`sent` is set), or to ask for a new link. */
export default function CheckEmailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{email?: string; sent?: "yes" | "no"}>();
  const registered = Boolean(params.sent);
  const [email, setEmail] = useState(params.email ?? "");
  const [sentTo, setSentTo] = useState("");
  const {loading, error, submit} = useSubmit();

  function send() {
    setSentTo("");
    void submit(() => emailError(email), async () => {
      await resendVerificationEmail(email);
      setSentTo(email.trim());
    });
  }

  return (
    <AuthScreen
      title={registered ? "Your account is ready" : "Verify your email"}
      subtitle="Open the link in the email from LIA, then sign in here."
    >
      {registered && !sentTo && !error ? (
        <Message
          success={params.sent === "yes"}
          text={params.sent === "yes"
            ? `We sent a link to ${params.email}. If you don't see it, check your spam folder.`
            : "Your account was created, but we couldn't send the email. Send it again below."}
        />
      ) : null}
      {registered ? null : (
        <Field
          {...emailFieldProps}
          value={email}
          onChangeText={setEmail}
          returnKeyType="send"
          onSubmitEditing={send}
        />
      )}
      <Message text={error}/>
      <Message
        success
        text={sentTo && `If ${sentTo} has an account waiting to be verified, we'll send it a new link.`}
      />
      <Button title="Go to sign in" onPress={() => router.dismissTo("/sign-in")}/>
      <Button title="Send the email again" secondary loading={loading} onPress={send}/>
    </AuthScreen>
  );
}
