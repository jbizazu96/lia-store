import {freeQuantity, lineTotalCents, nextIsFree, usualLineTotalCents} from "@shared/product/lineTotal";
import {cartLineKey, type CartItem} from "@shared/types/cart";
import {formatMoney} from "@shared/utils/formatMoney";
import {formatProductName} from "@shared/utils/productDisplay";
import {Image} from "expo-image";
import {useRouter} from "expo-router";
import {Alert, Pressable, StyleSheet, View} from "react-native";
import {Button} from "@/components/Button";
import {CartSummary} from "@/components/CartSummary";
import {EmptyCart} from "@/components/EmptyCart";
import {FooterScreen} from "@/components/FooterScreen";
import {FreeDelivery} from "@/components/FreeDelivery";
import {Icon} from "@/components/Icon";
import {Message} from "@/components/Message";
import {MinimumRoad} from "@/components/MinimumRoad";
import {OrderTypePicker} from "@/components/OrderTypePicker";
import {PageState} from "@/components/PageState";
import {ProductTile} from "@/components/ProductTile";
import {QuantityStepper} from "@/components/QuantityStepper";
import {SignInPrompt} from "@/components/SignInPrompt";
import {Text} from "@/components/Text";
import {TopBar} from "@/components/TopBar";
import {useAuth} from "@/context/AuthContext";
import {useCart} from "@/context/CartContext";
import {useLoad} from "@/hooks/useLoad";
import {useOrder} from "@/hooks/useOrder";
import {colors} from "@/theme";
import {cartTotalCents, maxQuantity} from "@/utils/cart";
import {storeHours} from "@/utils/stores";

export default function CartScreen() {
  const {status} = useAuth();
  const {items, refresh, clear} = useCart();
  /* Without internet the saved cart still shows; the server checks it when paying. */
  const check = useLoad(`cart check ${status}`, refresh);
  const checking = !check.data && !check.failed;
  const changes = check.data?.join("\n") ?? "";
  const open = status === "ready" || status === "signedOut";
  const filled = open && !checking && items.length > 0;
  const askToClear = () => Alert.alert("Empty your cart?", undefined, [
    {text: "Cancel", style: "cancel"},
    {text: "Empty cart", style: "destructive", onPress: clear},
  ]);
  return (
    <View style={styles.screen}>
      <TopBar
        title="Cart"
        right={filled ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Empty cart"
            hitSlop={12}
            onPress={askToClear}
            style={({pressed}) => pressed && styles.pressed}
          >
            <Text style={styles.link}>Empty cart</Text>
          </Pressable>
        ) : null}
      />
      {!open
        ? <SignInPrompt message="Sign in to see your cart."/>
        : checking
          ? <PageState/>
          : items.length ? <CartDetails changes={changes}/> : <EmptyCart changes={changes}/>}
    </View>
  );
}

function CartDetails({changes}: {changes: string}) {
  const router = useRouter();
  /* Fees depend on the address, so a guest sees them at checkout. */
  const guest = useAuth().status !== "ready";
  const {items, setQuantity} = useCart();
  const {store, storeGone, type, problems, subtotal, prices, quote, failed, reload} = useOrder();
  const delivery = type === "delivery";
  const missing = quote?.missingCents ?? 0;
  const total = quote ? cartTotalCents(type, subtotal, quote, prices?.distanceMiles ?? null) : null;
  const logo = store?.logoImageVariants?.small || store?.logoUrl;

  return (
    <FooterScreen
      footer={(
        <>
          <Message text={storeGone ? "This store isn't available right now." : ""}/>
          <Button
            title={guest ? "Sign in to check out" : missing ? `Add ${formatMoney(missing / 100)} to check out`
              : total === null ? "Checkout" : `Checkout · ${formatMoney(total / 100)}`}
            disabled={storeGone || missing > 0}
            onPress={() => router.push("/checkout")}
          />
        </>
      )}
    >
      {/* The minimum order differs, so the choice belongs here as well as at checkout. */}
      <OrderTypePicker type={type} problems={problems}/>
      <Message text={changes}/>

      <View style={styles.card}>
        <View style={styles.store}>
          <Image source={logo || null} style={styles.logo} contentFit="cover"/>
          <View style={styles.info}>
            <Text accessibilityRole="header" style={styles.storeName} numberOfLines={2}>{items[0].storeName}</Text>
            {store ? <Text style={styles.detail} numberOfLines={1}>{storeHours(store)}</Text> : null}
          </View>
        </View>
        {items.map((item) => (
          <CartRow key={cartLineKey(item)} item={item} onQuantity={(quantity) => setQuantity(cartLineKey(item), quantity)}/>
        ))}
        {store ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.dismissTo({pathname: "/store/[storeId]", params: {storeId: store.id}})}
            style={({pressed}) => [styles.more, pressed && styles.pressed]}
          >
            <Icon name="plus" size={20} weight={2.5} color={colors.primary}/>
            <Text style={styles.link}>Add more items</Text>
          </Pressable>
        ) : null}
      </View>

      {quote && missing ? <MinimumRoad missingCents={missing} minimumCents={quote.minimumCents} type={type}/> : null}
      {prices && delivery && !missing && !problems.delivery
        ? (
          <FreeDelivery
            subtotalCents={subtotal}
            neededCents={prices.store.policy.freeDeliveryMinimumCents}
            firstOrder={prices.firstOrder}
          />
        )
        : null}

      <CartSummary
        items={items}
        type={type}
        subtotal={subtotal}
        prices={prices}
        quote={quote}
        guest={guest}
        failed={failed}
        reload={reload}
      />
    </FooterScreen>
  );
}

function CartRow({item, onQuantity}: {item: CartItem; onQuantity: (quantity: number) => void}) {
  const name = formatProductName(item.name);
  const size = item.size ? `${item.size.value} ${item.size.unit}` : "";
  const details = [size, item.quantity > 1 ? `${formatMoney(item.price)} each` : ""].filter(Boolean).join("  ·  ");
  const total = lineTotalCents(item);
  const usual = usualLineTotalCents(item);
  const free = freeQuantity(item);
  return (
    <View style={styles.row}>
      <ProductTile imageUrl={item.imageUrl} size={76}/>
      <View style={styles.info}>
        <Text style={styles.name}>{name}</Text>
        {details ? <Text style={styles.detail}>{details}</Text> : null}
        {item.choices?.length ? <Text style={styles.detail}>{item.choices.map((choice) => choice.name).join(", ")}</Text> : null}
        {item.specialInstructions ? <Text style={styles.detail}>Note: {item.specialInstructions}</Text> : null}
        {item.buyOneGetOne ? (
          <Text style={styles.offer}>
            {nextIsFree(item) ? "Buy 1, get 1 free: add 1 more, it's free" : `Buy 1, get 1 free${free ? `: ${free} free` : ""}`}
          </Text>
        ) : null}
        <View style={styles.bottom}>
          <View>
            <Text style={[styles.price, total < usual && styles.sale]}>{formatMoney(total / 100)}</Text>
            {total < usual ? <Text style={styles.old}>{formatMoney(usual / 100)}</Text> : null}
          </View>
          <QuantityStepper
            name={name}
            quantity={item.quantity}
            minimum={0}
            maximum={maxQuantity(item)}
            onChange={onQuantity}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1},
  pressed: {opacity: 0.6},
  link: {fontSize: 15, lineHeight: 20, fontWeight: "700", color: colors.primary},
  card: {
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  store: {flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14},
  logo: {width: 44, height: 44, borderRadius: 22, backgroundColor: colors.fill},
  storeName: {fontSize: 18, lineHeight: 23, fontWeight: "800", letterSpacing: -0.2, color: colors.text},
  row: {flexDirection: "row", gap: 14, paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.border},
  info: {flex: 1, gap: 2},
  name: {fontSize: 16, lineHeight: 21, fontWeight: "600", color: colors.text},
  detail: {fontSize: 14, lineHeight: 19, color: colors.muted},
  offer: {fontSize: 14, lineHeight: 19, fontWeight: "700", color: colors.primary},
  bottom: {flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4},
  price: {fontSize: 17, lineHeight: 22, fontWeight: "800", color: colors.text},
  sale: {color: colors.red},
  old: {fontSize: 13, lineHeight: 17, color: colors.muted, textDecorationLine: "line-through"},
  more: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
