import {getMessaging, setBackgroundMessageHandler} from "@react-native-firebase/messaging";

/* The phone shows the notification itself, so there is nothing to do here. */
setBackgroundMessageHandler(getMessaging(), async () => undefined);
