import {useState} from "react";
import {Button} from "@/components/Button";
import {Message} from "@/components/Message";
import {useLoad} from "@/hooks/useLoad";
import {useSubmit} from "@/hooks/useSubmit";
import {AccountError} from "@/services/account";
import {enablePush, isPushOn} from "@/services/push";

/* Offered after an order, when a customer can see why it helps. */
export function PushOffer() {
  const {data: on} = useLoad("push offer", isPushOn);
  const [done, setDone] = useState(false);
  const {loading, error, submit} = useSubmit();
  if (on !== false) return null;
  if (done) return <Message success text="We'll tell you when your order moves."/>;
  return (
    <>
      <Message text={error}/>
      <Button
        title="Notify me about this order"
        secondary
        loading={loading}
        onPress={() => void submit(() => "", async () => {
          if (!await enablePush()) {
            throw new AccountError("Your phone blocks LIA's notifications. You can allow them in its settings.");
          }
          setDone(true);
        })}
      />
    </>
  );
}
