import {useStripe} from "@stripe/stripe-react-native";
import {getEstimatedTime} from "@shared/delivery/distance";
import {fulfillmentSlots, isSchedulingEnabled, storeTimezone} from "@shared/delivery/fulfillmentSlots";
import {getStoreStatus} from "@shared/store/storeSchedule";
import {formatMoney} from "@shared/utils/formatMoney";
import {formatPhoneNumber} from "@shared/utils/phone";
import {useLocalSearchParams, useRouter} from "expo-router";
import {useEffect, useMemo, useRef, useState} from "react";
import {Alert, Pressable, StyleSheet, View} from "react-native";
import {Button} from "@/components/Button";
import {CartSummary} from "@/components/CartSummary";
import {Chip} from "@/components/Chip";
import {ChoiceRow} from "@/components/ChoiceRow";
import {Field} from "@/components/Field";
import {FooterScreen} from "@/components/FooterScreen";
import {Icon} from "@/components/Icon";
import {Message} from "@/components/Message";
import {OrderItems} from "@/components/OrderItems";
import {OrderMap} from "@/components/OrderMap";
import {OrderTypePicker} from "@/components/OrderTypePicker";
import {PageState} from "@/components/PageState";
import {Section} from "@/components/Section";
import {SignInPrompt} from "@/components/SignInPrompt";
import {Text} from "@/components/Text";
import {TopBar} from "@/components/TopBar";
import {useAuth} from "@/context/AuthContext";
import {useCart} from "@/context/CartContext";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useOrder} from "@/hooks/useOrder";
import {useSubmit} from "@/hooks/useSubmit";
import {useTaxEstimate} from "@/hooks/useTaxEstimate";
import {AccountError, type CustomerProfile} from "@/services/account";
import {preparePayment} from "@/services/checkout";
import {colors} from "@/theme";
import {slotName} from "@/utils/orderTimes";
import {profileError} from "@/utils/profileForm";
import {DEFAULT_TIP_CENTS, parseTip, TIP_CHOICES_CENTS} from "@/utils/tip";

const money = (cents: number) => formatMoney(cents / 100);

export default function CheckoutScreen() {
  const {status, profile} = useAuth();
  const storeName = useCart().items[0]?.storeName;
  return (
    <View style={styles.screen}>
      <TopBar title="Checkout" subtitle={status === "ready" ? storeName : undefined}/>
      {status === "ready" && profile
        ? <Checkout profile={profile}/>
        : <SignInPrompt message="Sign in to check out."/>}
    </View>
  );
}

/* The server's total can differ a little, for example when a price just changed. */
function acceptHigherTotal(total: number): Promise<boolean> {
  return new Promise((resolve) => Alert.alert(
    "The total changed",
    `Your order now comes to ${money(total)}, including tax.`,
    [
      {text: "Go back", style: "cancel", onPress: () => resolve(false)},
      {text: "Continue", onPress: () => resolve(true)},
    ],
    {cancelable: true, onDismiss: () => resolve(false)},
  ));
}

function Checkout({profile}: {profile: CustomerProfile}) {
  const router = useRouter();
  /* The time chosen on its own page, and when that page made its list. */
  const {time = "", listedAt} = useLocalSearchParams<{time?: string; listedAt?: string}>();
  const {initPaymentSheet, presentPaymentSheet} = useStripe();
  const cart = useCart();
  const {watchOrder} = useMarketplace();
  const {store, storeGone, address, type, problems, subtotal, prices, quote, failed, reload} = useOrder();
  const {loading, error, submit} = useSubmit();
  /* Never open the payment sheet over another page after the customer goes back. */
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => { open.current = false; };
  }, []);
  const [openedAt] = useState(() => Date.now());
  const from = Number(listedAt) || openedAt;
  const [editContact, setEditContact] = useState(() => Boolean(profileError(profile.displayName, profile.phone)));
  const [instructions, setInstructions] = useState("");
  const [contactName, setContactName] = useState(profile.displayName);
  const [contactPhone, setContactPhone] = useState(formatPhoneNumber(profile.phone));
  const [tipChoice, setTipChoice] = useState<number | "other">(DEFAULT_TIP_CENTS);
  const [typedTip, setTypedTip] = useState("");

  const delivery = type === "delivery";
  const usable = quote && !problems[type] && (address || !delivery) ? quote : null;
  const tax = useTaxEstimate(usable && cart.items.length ? {
    type,
    items: cart.items,
    address,
    deliveryFeeCents: usable.deliveryFeeCents,
    serviceFeeCents: usable.serviceFeeCents,
  } : null);
  const policy = prices?.orderDeliveryPolicy;
  const slots = useMemo(
    () => store && policy && isSchedulingEnabled(store, policy, type)
      ? fulfillmentSlots(store, policy, type, from)
      : [],
    [store, policy, type, from],
  );

  if (cart.items.length === 0) return <PageState icon="shopping-bag" message="Your cart is empty."/>;
  if (storeGone) return <PageState icon="store" message="This store isn't available right now."/>;
  if (failed) return <PageState message="We couldn't load your order." onRetry={() => void reload()}/>;
  if (!store || !prices || !quote || !policy) return <PageState/>;

  const {isOpen} = getStoreStatus(store.schedule, store.isOpen);
  /* A closed store can only take orders for later. */
  const later = slots.length > 0 && (Boolean(time) || !isOpen);
  const slot = later ? slots.find(({start}) => start === time) ?? null : null;
  const typedTipCents = parseTip(typedTip);
  const tipCents = !delivery ? 0 : tipChoice === "other" ? typedTipCents ?? 0 : tipChoice;
  /* The delivery fee depends on the distance, so it needs an address. */
  const deliveryFeeCents = address ? quote.deliveryFeeCents : 0;
  const total = subtotal + deliveryFeeCents + quote.serviceFeeCents + (tax ?? 0) + tipCents;
  const readyIn = delivery
    ? prices.distanceMiles === null ? "" : getEstimatedTime(prices.distanceMiles, policy)
    : `${store.pickupPreparationMinutes ?? policy.defaultPreparationMinutes} min`;

  function problem(): string {
    if (problems[type]) return problems[type];
    if (delivery && !address) return "Add your delivery address.";
    if (quote?.missingCents) {
      return `Add ${money(quote.missingCents)} more to reach the ${money(quote.minimumCents)} ${type} minimum.`;
    }
    if (!isOpen && slots.length === 0) return "This store is closed right now. Try again when it opens.";
    if (later && !slot) return `Choose a ${type} time.`;
    if (delivery && tipChoice === "other" && typedTipCents === null) return "Enter a tip between $0 and $500.";
    const contactProblem = profileError(contactName, contactPhone);
    if (contactProblem) setEditContact(true);
    return contactProblem;
  }

  async function pay() {
    const prepared = await preparePayment({
      type,
      items: cart.items,
      address,
      window: slot,
      contactName,
      contactPhone,
      instructions,
      tipCents,
    });
    if (!open.current) return;
    const {totalAmount} = prepared.pricing;
    if (totalAmount > total && !await acceptHigherTotal(totalAmount)) return;

    const setup = await initPaymentSheet({
      merchantDisplayName: "LIA",
      paymentIntentClientSecret: prepared.clientSecret,
      returnURL: "lia://stripe-redirect",
      primaryButtonLabel: `Pay ${money(totalAmount)}`,
      ...(prepared.customerId ? {
        customerId: prepared.customerId,
        customerSessionClientSecret: prepared.customerSessionClientSecret,
      } : {}),
    });
    if (setup.error) throw new AccountError(setup.error.message);
    if (!open.current) return;
    const result = await presentPaymentSheet();
    if (result.error?.code === "Canceled") return;
    if (result.error) throw new AccountError(result.error.message);

    watchOrder(prepared.checkoutSessionId);
    cart.clear();
    router.dismissAll();
    router.push({
      pathname: "/order-confirmed",
      params: {
        sessionId: prepared.checkoutSessionId,
        orderId: prepared.orderId,
        orderNumber: prepared.orderNumber,
      },
    });
  }

  const chooseTime = () => router.push({pathname: "/order-time", params: {time: slot?.start ?? ""}});
  /* The button leads to what is still missing before it pays. */
  const next = delivery && !address
    ? {title: "Add your delivery address", open: () => router.push("/address")}
    : later && !slot
      ? {title: `Choose a ${type} time`, open: chooseTime}
      : null;

  return (
    <FooterScreen
      footer={(
        <>
          <Message text={error}/>
          <Button
            title={next?.title ?? (typeof tax === "number" ? `Pay ${money(total)}` : "Continue to payment")}
            loading={loading}
            onPress={next?.open ?? (() => void submit(problem, pay))}
          />
        </>
      )}
    >
      <OrderTypePicker type={type} problems={problems}/>

      <Section
        icon={delivery ? "map-pin" : "store"}
        title={delivery ? "Deliver to" : "Pick up at"}
        picture={delivery && !address ? null : <OrderMap store={store} home={address} pickup={!delivery}/>}
        /* Pickup needs an address too, but only when there is none yet. */
        action={delivery || !address ? address ? "Change" : "Add address" : undefined}
        onAction={() => router.push("/address")}
      >
        <Text style={styles.text}>
          {delivery
            ? address?.formattedAddress ?? "No address yet."
            : store.formattedAddress || `${store.address}, ${store.city}`}
        </Text>
        <View style={styles.line}/>
        {editContact ? (
          <>
            <Field
              label="Name"
              value={contactName}
              onChangeText={setContactName}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              maxLength={100}
            />
            <Field
              label="Phone"
              value={contactPhone}
              onChangeText={(value) => setContactPhone(formatPhoneNumber(value))}
              autoComplete="tel"
              keyboardType="phone-pad"
              textContentType="telephoneNumber"
            />
          </>
        ) : (
          <View style={styles.contact}>
            <Icon name="user" size={20} color={colors.primary}/>
            <View style={styles.words}>
              <Text style={styles.name}>{contactName}</Text>
              <Text style={styles.muted}>{contactPhone}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Change name and phone"
              hitSlop={12}
              onPress={() => setEditContact(true)}
              style={({pressed}) => pressed && styles.pressed}
            >
              <Text style={styles.link}>Change</Text>
            </Pressable>
          </View>
        )}
        <Field
          label={delivery ? "Note for the driver (optional)" : "Note for the store (optional)"}
          placeholder={delivery ? "For example: ring the doorbell" : undefined}
          value={instructions}
          onChangeText={setInstructions}
          maxLength={500}
        />
      </Section>

      <Section icon="clock" title={delivery ? "Delivery time" : "Pickup time"}>
        <View accessibilityRole="radiogroup" style={styles.times}>
          <ChoiceRow
            title="As soon as possible"
            detail={isOpen
              ? readyIn && (delivery ? `Arrives in about ${readyIn}` : `Ready in about ${readyIn}`)
              : "The store is closed right now"}
            chosen={isOpen && !later}
            disabled={!isOpen}
            line
            onPress={() => router.setParams({time: ""})}
          />
          {slots.length ? (
            <ChoiceRow
              title="Schedule for later"
              detail={slot ? slotName(slot, storeTimezone(store)) : `Next: ${slotName(slots[0], storeTimezone(store))}`}
              chosen={Boolean(slot)}
              line
              hint="Opens the days and times"
              onPress={chooseTime}
            />
          ) : null}
        </View>
      </Section>

      <OrderItems items={cart.items} onEdit={() => router.dismissTo("/cart")}/>

      {delivery ? (
        <Section icon="heart" title="Driver tip">
          <Text style={styles.muted}>All of it goes to your driver.</Text>
          <View style={styles.chips}>
            {TIP_CHOICES_CENTS.map((cents) => (
              <Chip key={cents} title={money(cents)} selected={tipChoice === cents} onPress={() => setTipChoice(cents)}/>
            ))}
            <Chip title="Other" selected={tipChoice === "other"} onPress={() => setTipChoice("other")}/>
          </View>
          {tipChoice === "other" ? (
            <Field
              label="Tip amount in dollars"
              placeholder="0.00"
              value={typedTip}
              onChangeText={setTypedTip}
              keyboardType="decimal-pad"
              maxLength={7}
            />
          ) : null}
        </Section>
      ) : null}

      <CartSummary
        items={cart.items}
        type={type}
        subtotal={subtotal}
        prices={prices}
        quote={quote}
        failed={failed}
        reload={reload}
        checkout={{
          tax: typeof tax === "number" ? money(tax) : tax === null || !usable ? "Added when you pay" : "Calculating…",
          tipCents,
          totalCents: total,
        }}
      />
    </FooterScreen>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1},
  line: {height: 1, backgroundColor: colors.border},
  text: {fontSize: 15, lineHeight: 21, color: colors.text},
  muted: {fontSize: 14, lineHeight: 19, color: colors.muted},
  chips: {flexDirection: "row", flexWrap: "wrap", gap: 8},
  contact: {flexDirection: "row", alignItems: "center", gap: 12},
  words: {flex: 1, gap: 1},
  name: {fontSize: 16, lineHeight: 21, fontWeight: "600", color: colors.text},
  link: {fontSize: 15, fontWeight: "700", color: colors.primary},
  pressed: {opacity: 0.6},
  /* Up to the edges of the box. */
  times: {marginHorizontal: -16, marginBottom: -16},
});
