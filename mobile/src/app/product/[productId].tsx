import {freeQuantity, lineTotal, nextIsFree} from "@shared/product/lineTotal";
import {
  initialMenuSelections,
  missingRequiredGroups,
  pickedMenuChoices,
} from "@shared/product/menuSelections";
import {getProductImageUrl} from "@shared/product/productImageSelector";
import {promotionService} from "@shared/product/promotionService";
import {MENU_OPTION_LIMITS, resolveStoreKind} from "@shared/config/storeKinds";
import {choicesExtraPrice} from "@shared/types/optionGroup";
import type {Product} from "@shared/types/product";
import type {Store} from "@shared/types/store";
import {formatMoney} from "@shared/utils/formatMoney";
import {formatProductName} from "@shared/utils/productDisplay";
import {Image} from "expo-image";
import {useLocalSearchParams, useRouter} from "expo-router";
import {useState} from "react";
import {FlatList, StyleSheet, useWindowDimensions, View} from "react-native";
import {Button} from "@/components/Button";
import {CartButton} from "@/components/CartButton";
import {Field} from "@/components/Field";
import {FooterScreen} from "@/components/FooterScreen";
import {FreshnessNote} from "@/components/FreshnessNote";
import {Icon} from "@/components/Icon";
import {MenuOptions} from "@/components/MenuOptions";
import {PageState} from "@/components/PageState";
import {Price} from "@/components/Price";
import {ProductSuggestions} from "@/components/ProductSuggestions";
import {QuantityStepper} from "@/components/QuantityStepper";
import {StoreRow} from "@/components/StoreRow";
import {Text} from "@/components/Text";
import {TopBar} from "@/components/TopBar";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useAddToCart} from "@/hooks/useAddToCart";
import {useLoad} from "@/hooks/useLoad";
import {getProduct, getStorePreview} from "@/services/catalog";
import {colors, GUTTER} from "@/theme";
import {cartLine, isPurchasable, maxQuantity} from "@/utils/cart";
import {saleEnd} from "@/utils/saleEnd";

export default function ProductScreen() {
  const {productId} = useLocalSearchParams<{productId: string}>();
  const {stores} = useMarketplace();
  const {data, failed, reload} = useLoad(`product ${productId}`, () => getProduct(productId));
  const store = data && stores?.find(({id}) => id === data.storeId);
  if (!data || !store) {
    return (
      <View style={styles.screen}>
        <TopBar title=""/>
        {failed ? <PageState message="We couldn't load this product." onRetry={() => void reload()}/>
          : data === undefined || !stores ? <PageState/>
            : <PageState icon="shopping-bag" message="This product isn't available right now."/>}
      </View>
    );
  }
  return <ProductDetails key={data.id} product={data} store={store}/>;
}

function stockLabel(product: Product, soldOut: boolean): string {
  const restaurant = product.storeKind === "restaurant";
  if (soldOut) return restaurant ? "Sold out" : "Out of stock";
  return !restaurant && product.stock <= 5 ? `Only ${product.stock} left` : "";
}

function ProductDetails({product, store}: {product: Product; store: Store}) {
  const router = useRouter();
  const delivery = useMarketplace().deliveries.get(store.id);
  const add = useAddToCart();
  const groups = product.storeKind === "restaurant" ? product.optionGroups ?? [] : [];
  const [selections, setSelections] = useState(() => initialMenuSelections(groups));
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");

  const soldOut = !isPurchasable(product);
  const missing = missingRequiredGroups(groups, selections);
  const choices = pickedMenuChoices(groups, selections);
  const line = {
    price: promotionService.getDiscountedPrice(product.price, product.promotion) + choicesExtraPrice(choices),
    quantity,
    stock: product.stock,
    choices,
    buyOneGetOne: promotionService.isBuyOneGetOne(product.promotion),
  };
  const stock = stockLabel(product, soldOut);
  const detail = [product.brand, product.size?.value ? `${product.size.value} ${product.size.unit}` : ""]
    .filter(Boolean).join(" · ");
  const offer = promotionService.getOffer(product);
  const ends = saleEnd(product);
  const storePage = {pathname: "/store/[storeId]", params: {storeId: store.id}} as const;

  const addToCart = () => add(store, cartLine(product, store, choices, note), quantity, () => {
    if (router.canGoBack()) router.back();
    else router.replace(storePage);
  });

  return (
    <View style={styles.screen}>
      <TopBar title={store.name} right={<CartButton/>}/>
      <FooterScreen
        flush
        footer={(
          <View style={styles.actions}>
            {soldOut ? null : (
              <QuantityStepper
                name={product.name}
                quantity={quantity}
                minimum={1}
                maximum={maxQuantity(product)}
                onChange={setQuantity}
              />
            )}
            <View style={styles.add}>
              <Button
                disabled={soldOut || missing.length > 0}
                title={soldOut
                  ? stock
                  : missing.length
                    ? `Choose: ${missing[0].name}`
                    : `Add · ${formatMoney(lineTotal(line))}`}
                onPress={addToCart}
              />
            </View>
          </View>
        )}
      >
          <Gallery product={product} offer={offer}/>
          <View style={styles.body}>
            <Text accessibilityRole="header" style={styles.name}>{formatProductName(product.name)}</Text>
            {detail ? <Text style={styles.detail}>{detail}</Text> : null}
            <Price product={product} large/>
            {line.buyOneGetOne && !soldOut ? (
              <View style={styles.free}>
                <Icon name="tag" size={20} color={colors.primary}/>
                <Text style={styles.freeWords}>
                  <Text style={styles.freeTitle}>Buy 1, get 1 free. </Text>
                  {nextIsFree(line)
                    ? "Add 1 more and it's free."
                    : freeQuantity(line) ? `${freeQuantity(line)} of your ${quantity} ${freeQuantity(line) === 1 ? "is" : "are"} free.` : ""}
                </Text>
              </View>
            ) : null}
            {ends ? (
              <View style={styles.ends}>
                <Icon name="clock" size={18} color={colors.primary}/>
                <Text style={styles.endsText}>{ends}</Text>
              </View>
            ) : null}
            {stock ? <Text style={[styles.stock, soldOut && styles.soldOut]}>{stock}</Text> : null}
            {product.description ? <Text style={styles.description}>{product.description}</Text> : null}
            {resolveStoreKind(store.storeKind) === "grocery" ? <Freshness product={product}/> : null}
            <MenuOptions groups={groups} selections={selections} onChange={setSelections}/>
            {product.storeKind === "restaurant" && product.allowSpecialInstructions ? (
              <Field
                label="Note for the restaurant (optional)"
                placeholder="For example: no onions"
                value={note}
                onChangeText={setNote}
                maxLength={MENU_OPTION_LIMITS.specialInstructionsLength}
              />
            ) : null}
            <View style={styles.store}>
              <StoreRow store={store} delivery={delivery} onPress={() => router.dismissTo(storePage)}/>
            </View>
          </View>
          {/* A dish page is long enough with its choices. */}
          {resolveStoreKind(store.storeKind) === "restaurant" ? null : <ProductSuggestions product={product}/>}
      </FooterScreen>
    </View>
  );
}

/* The same request as the suggestions below, so it costs nothing more. */
function Freshness({product: {storeId, category}}: {product: Product}) {
  const {data} = useLoad(`freshness ${storeId}`, () => getStorePreview(storeId));
  return data?.categories.find(({id}) => id === category)?.freshnessEligible ? <FreshnessNote/> : null;
}

function Gallery({product, offer}: {product: Product; offer: string}) {
  const {width} = useWindowDimensions();
  const [shown, setShown] = useState(0);
  const extra = (product.images ?? [])
    .filter((image) => image.status === "ready")
    .sort((first, second) => Number(second.isPrimary) - Number(first.isPrimary))
    .map((image) => getProductImageUrl(image, "details"))
    .filter(Boolean);
  const main = getProductImageUrl(product, "details");
  const images = extra.length ? extra : main ? [main] : [];
  if (images.length === 0) return offer ? <Text style={[styles.offer, styles.offerAlone]}>{offer}</Text> : null;
  return (
    <View style={styles.gallery}>
      <FlatList
        horizontal
        pagingEnabled
        data={images}
        keyExtractor={(url) => url}
        renderItem={({item}) => (
          <Image
            source={item}
            accessibilityLabel={product.name}
            style={[styles.image, {width}]}
            contentFit="contain"
            transition={150}
          />
        )}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={({nativeEvent}) => setShown(Math.round(nativeEvent.contentOffset.x / width))}
      />
      {offer ? <Text style={[styles.offer, styles.offerOver]}>{offer}</Text> : null}
      {images.length > 1 ? (
        <View accessible accessibilityLabel={`Photo ${shown + 1} of ${images.length}`} style={styles.dots}>
          {images.map((url, index) => <View key={url} style={[styles.dot, index === shown && styles.dotShown]}/>)}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1},
  gallery: {backgroundColor: colors.fill},
  image: {height: 320, mixBlendMode: "multiply"},
  dots: {position: "absolute", left: 0, right: 0, bottom: 14, flexDirection: "row", justifyContent: "center", gap: 6},
  dot: {width: 8, height: 8, borderRadius: 4, backgroundColor: "#c9c3bc"},
  dotShown: {width: 22, backgroundColor: colors.primary},
  body: {gap: 10, padding: GUTTER},
  offer: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    overflow: "hidden",
    fontSize: 14,
    fontWeight: "700",
    color: "#ffffff",
    backgroundColor: colors.accent,
  },
  offerOver: {position: "absolute", top: 14, left: GUTTER},
  offerAlone: {alignSelf: "flex-start", marginTop: GUTTER, marginLeft: GUTTER},
  free: {flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 16, backgroundColor: colors.primarySoft},
  freeWords: {flex: 1, fontSize: 15, lineHeight: 21, color: colors.text},
  freeTitle: {fontWeight: "800"},
  ends: {flexDirection: "row", alignItems: "center", gap: 7},
  endsText: {flex: 1, fontSize: 15, lineHeight: 20, fontWeight: "700", color: colors.primary},
  store: {marginTop: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border},
  name: {fontSize: 27, lineHeight: 32, fontWeight: "800", letterSpacing: -0.5, color: colors.text},
  detail: {fontSize: 15, color: colors.muted},
  stock: {fontSize: 14, fontWeight: "700", color: colors.primary},
  soldOut: {color: colors.red},
  description: {fontSize: 16, lineHeight: 24, color: colors.text},
  actions: {flexDirection: "row", alignItems: "center", gap: 14},
  add: {flex: 1},
});
