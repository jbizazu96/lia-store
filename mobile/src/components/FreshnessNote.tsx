import {useState} from "react";
import {Pressable, StyleSheet} from "react-native";
import {Icon} from "@/components/Icon";
import {InfoSheet} from "@/components/InfoSheet";
import {openRefundPolicy} from "@/components/LegalChecks";
import {Text} from "@/components/Text";
import {TextLink} from "@/components/TextLink";
import {colors} from "@/theme";

/*
 * On categories with the freshness switch on in the admin. It says what the
 * Refund and Cancellation Policy says: LIA looks at each request, so this is
 * not a promise to always give the money back.
 */
export function FreshnessNote() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Explains how"
        onPress={() => setOpen(true)}
        style={({pressed}) => [styles.note, pressed && styles.pressed]}
      >
        <Icon name="check" size={20} color={colors.green}/>
        <Text style={styles.words}>Not fresh when it arrives? Ask for a refund.</Text>
        <Icon name="info" size={18} color={colors.green}/>
      </Pressable>
      <InfoSheet open={open} title="Not fresh when it arrives?" onClose={() => setOpen(false)}>
        <Text style={styles.text}>
          Open the order, choose Need help, then ask for a refund. Take a photo first: LIA needs one that shows the problem.
        </Text>
        <Text style={styles.text}>
          LIA looks at every request and answers you. An approved refund goes back to the way you paid.
        </Text>
        <TextLink title="Read the Refund and Cancellation Policy" onPress={openRefundPolicy}/>
      </InfoSheet>
    </>
  );
}

const styles = StyleSheet.create({
  note: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: colors.greenSoft,
  },
  pressed: {opacity: 0.6},
  words: {flex: 1, fontSize: 15, lineHeight: 20, fontWeight: "700", color: colors.text},
  text: {fontSize: 16, lineHeight: 23, color: colors.muted},
});
