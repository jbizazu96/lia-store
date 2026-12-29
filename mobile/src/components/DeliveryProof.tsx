import {Image} from "expo-image";
import {StyleSheet} from "react-native";
import {Section} from "@/components/Section";
import {Text} from "@/components/Text";
import {useLoad} from "@/hooks/useLoad";
import {checkDelivery, getDeliveryProof} from "@/services/orders";
import {colors} from "@/theme";

/* When LIA has no proof yet, the server asks Shipday for it once more. */
async function loadProof(orderId: string) {
  const proof = await getDeliveryProof(orderId);
  if (proof) return proof;
  await checkDelivery(orderId);
  return getDeliveryProof(orderId);
}

/* The driver's photos and the signature, when there are any. */
export function DeliveryProof({orderId}: {orderId: string}) {
  const {data} = useLoad(`proof ${orderId}`, () => loadProof(orderId));
  if (!data || (!data.signatureUrl && data.imageUrls.length === 0)) return null;
  return (
    <Section icon="image" title="Proof of delivery">
      {data.imageUrls.map((url, index) => (
        <Image
          key={url}
          source={url}
          accessibilityLabel={`Delivery photo ${index + 1}`}
          /* The links are private and expire, so don't keep the pictures. */
          cachePolicy="none"
          contentFit="cover"
          style={styles.photo}
        />
      ))}
      {data.signatureUrl ? (
        <>
          <Text style={styles.label}>Signature</Text>
          <Image
            source={data.signatureUrl}
            accessibilityLabel="Delivery signature"
            cachePolicy="none"
            contentFit="contain"
            style={styles.signature}
          />
        </>
      ) : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  photo: {width: "100%", height: 240, borderRadius: 16, backgroundColor: colors.fill},
  label: {fontSize: 14, fontWeight: "600", color: colors.text},
  signature: {width: "100%", height: 130, borderRadius: 16, backgroundColor: colors.fill},
});
