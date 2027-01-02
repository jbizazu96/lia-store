import type {RefundClaim, RefundReason} from "@shared/order/customerOrder";
import type {Order} from "@shared/types/order";
import {Image} from "expo-image";
import {useLocalSearchParams} from "expo-router";
import {useState} from "react";
import {StyleSheet, View} from "react-native";
import {Button} from "@/components/Button";
import {ChoiceRows} from "@/components/ChoiceRows";
import {Field} from "@/components/Field";
import {FooterScreen} from "@/components/FooterScreen";
import type {IconName} from "@/components/Icon";
import {IconCircle} from "@/components/IconCircle";
import {openRefundPolicy} from "@/components/LegalChecks";
import {Message} from "@/components/Message";
import {PageState} from "@/components/PageState";
import {Section} from "@/components/Section";
import {SignInPrompt} from "@/components/SignInPrompt";
import {Steps} from "@/components/Steps";
import {Text} from "@/components/Text";
import {TextLink} from "@/components/TextLink";
import {TopBar} from "@/components/TopBar";
import {useAuth} from "@/context/AuthContext";
import {useLoad} from "@/hooks/useLoad";
import {useOrderDetails} from "@/hooks/useOrderDetails";
import {useSubmit} from "@/hooks/useSubmit";
import {
  getRefundClaim,
  requestRefund,
} from "@/services/orderHelp";
import {pickPhoto, type Photo, type PhotoSource} from "@/services/photo";
import {colors, type} from "@/theme";
import {canRequestRefund, refundHeadline, refundNeedsPhoto, refundReasons, refundSteps} from "@/utils/orders";

const REASON_ICONS: Record<RefundReason, IconName> = {
  missing_items: "minus",
  incorrect_items: "refresh-cw",
  damaged_items: "close",
  quality_issue: "star",
  delivery_failed: "bike",
  pickup_failed: "store",
  duplicate_charge: "credit-card",
  other: "help",
};

export default function RefundScreen() {
  const {orderId} = useLocalSearchParams<{orderId: string}>();
  const {status} = useAuth();
  const order = useOrderDetails(orderId);
  return (
    <View style={styles.screen}>
      <TopBar title="Refund" subtitle={order?.store.name}/>
      {status !== "ready"
        ? <SignInPrompt message="Sign in to ask for a refund."/>
        : order
          ? <Refund order={order}/>
          : <PageState message={order === null ? "We couldn't find this order." : undefined}/>}
    </View>
  );
}

function Refund({order}: {order: Order}) {
  const {data, failed, reload} = useLoad(`refund ${order.id}`, () => getRefundClaim(order.id));
  if (failed) return <PageState message="We couldn't load this page." onRetry={() => void reload()}/>;
  if (data === undefined) return <PageState/>;
  if (data) return <SentClaim claim={data} order={order}/>;
  return canRequestRefund(order)
    ? <RefundForm order={order} onSent={reload}/>
    : <PageState message="You can ask for a refund once the order has ended. Until then, get help from the order page."/>;
}

function RefundForm({order, onSent}: {order: Order; onSent: () => Promise<void>}) {
  const reasons = refundReasons(order);
  const [reason, setReason] = useState<RefundReason | null>(reasons.length === 1 ? reasons[0][0] : null);
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const {loading, error, submit} = useSubmit();
  const needsPhoto = refundNeedsPhoto(reason);

  const choose = (source: PhotoSource) => void submit(() => "", async () => {
    const picked = await pickPhoto(source);
    if (picked) setPhoto(picked);
  });

  const send = () => void submit(
    () => {
      if (!reason) return "Choose what went wrong.";
      if (!description.trim()) return "Tell us what happened.";
      return needsPhoto && !photo ? "Add a photo that shows the problem." : "";
    },
    async () => {
      if (!reason) return;
      await requestRefund(order.id, reason, description, needsPhoto ? photo : null);
      await onSent();
    },
  );

  return (
    <FooterScreen
      footer={(
        <>
          <Message text={error}/>
          <Button title="Send request" loading={loading} onPress={send}/>
        </>
      )}
    >
      <View>
        <Text accessibilityRole="header" style={styles.title}>What went wrong?</Text>
        <Text style={styles.detail}>LIA reviews every request. You can send one per order.</Text>
      </View>
      <ChoiceRows options={reasons} icons={REASON_ICONS} value={reason} onChange={setReason}/>
      <Field
        label="What happened?"
        hint="Name the items or the delivery details."
        value={description}
        onChangeText={setDescription}
        multiline
        maxLength={2000}
      />
      {needsPhoto ? (
        <Section icon="camera" title="Photo of the problem">
          {photo
            ? <Image source={photo.uri} accessibilityLabel="Your photo" contentFit="cover" style={styles.photo}/>
            : <Text style={styles.detail}>Only LIA sees it.</Text>}
          <View style={styles.row}>
            <View style={styles.half}><Button title="Take photo" secondary disabled={loading} onPress={() => choose("camera")}/></View>
            <View style={styles.half}><Button title="Choose photo" secondary disabled={loading} onPress={() => choose("library")}/></View>
          </View>
        </Section>
      ) : null}
      <TextLink title="Read the Refund and Cancellation Policy" onPress={openRefundPolicy}/>
    </FooterScreen>
  );
}

function SentClaim({claim, order}: {claim: RefundClaim; order: Order}) {
  const title = refundReasons({...order, status: "completed"}).find(([value]) => value === claim.reason)?.[1];
  const rejected = claim.status === "rejected";
  return (
    <FooterScreen footer={null}>
      <View style={styles.headline}>
        {rejected ? <IconCircle name="close" color={colors.red} background={colors.redSoft}/>
          : claim.refundStatus === "completed" ? <IconCircle name="check" color="#ffffff" background={colors.green}/>
            : <IconCircle name={claim.status === "approved" ? "check" : "clock"}/>}
        <Text accessibilityRole="header" style={[styles.title, styles.center]}>{refundHeadline(claim)}</Text>
      </View>
      <Section icon="clock" title="Your request"><Steps steps={refundSteps(claim)}/></Section>
      {claim.decisionReason ? (
        <Section icon="info" title="Note from LIA"><Text style={styles.text}>{claim.decisionReason}</Text></Section>
      ) : null}
      <Section icon="file-text" title={title ?? "What you told us"}>
        <Text style={styles.text}>{claim.description}</Text>
        {claim.hasPhotoEvidence ? <Text style={styles.detail}>Photo attached</Text> : null}
      </Section>
    </FooterScreen>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.surface},
  title: {...type.heading, marginBottom: 3},
  text: {fontSize: 15, lineHeight: 22, color: colors.text},
  detail: {fontSize: 14, lineHeight: 20, color: colors.muted},
  photo: {width: "100%", height: 220, borderRadius: 16},
  headline: {gap: 12, paddingVertical: 8},
  center: {textAlign: "center"},
  row: {flexDirection: "row", gap: 10},
  half: {flex: 1},
});
