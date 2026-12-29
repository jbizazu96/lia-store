import {useRouter} from "expo-router";
import {useState} from "react";
import {AuthScreen} from "@/components/AuthScreen";
import {Button} from "@/components/Button";
import {LegalChecks, legalError, NO_LEGAL_ANSWERS} from "@/components/LegalChecks";
import {Message} from "@/components/Message";
import {TextLink} from "@/components/TextLink";
import {useAuth} from "@/context/AuthContext";
import {useSubmit} from "@/hooks/useSubmit";
import {acceptPendingTerms, signOutCustomer} from "@/services/account";

/* LIA's legal documents changed since this customer last accepted them. */
export default function AcceptTermsScreen() {
  const router = useRouter();
  const {reload} = useAuth();
  const [legal, setLegal] = useState(NO_LEGAL_ANSWERS);
  const {loading, error, submit} = useSubmit();

  function accept() {
    void submit(() => legalError(legal), async () => {
      await acceptPendingTerms();
      await reload();
    });
  }

  return (
    <AuthScreen title="Our terms have changed" subtitle="Please review them before you continue.">
      <LegalChecks value={legal} onChange={setLegal}/>
      <Message text={error}/>
      <Button title="Continue" loading={loading} onPress={accept}/>
      <TextLink
        title="Not now, sign out"
        onPress={() => void signOutCustomer().then(() => router.dismissTo("/sign-in"))}
      />
    </AuthScreen>
  );
}
