import {Linking, Pressable, StyleSheet, View} from "react-native";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

const SITE = "https://www.liamarketplace.com";

/* The website holds the only copy of the legal text. */
export const openCustomerTerms = () => void Linking.openURL(`${SITE}/legal/customer-terms`);
export const openPrivacyPolicy = () => void Linking.openURL(`${SITE}/legal/privacy`);
export const openRefundPolicy = () => void Linking.openURL(`${SITE}/legal/refund-policy`);

export interface LegalAnswers {
  terms: boolean;
  privacy: boolean;
}

export const NO_LEGAL_ANSWERS: LegalAnswers = {terms: false, privacy: false};

export function legalError({terms, privacy}: LegalAnswers): string {
  if (!terms) return "Accept the Customer Terms of Service to continue.";
  if (!privacy) return "Acknowledge the Privacy Policy to continue.";
  return "";
}

interface CheckRowProps {
  label: string;
  linkTitle: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  onOpen: () => void;
}

function CheckRow({label, linkTitle, checked, onChange, onOpen}: CheckRowProps) {
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={`${label} ${linkTitle}`}
        accessibilityState={{checked}}
        hitSlop={10}
        onPress={() => onChange(!checked)}
        style={[styles.box, checked && styles.boxChecked]}
      >
        {checked ? <Icon name="check" size={16} weight={3.5} color="#ffffff"/> : null}
      </Pressable>
      <Text style={styles.label}>
        <Text onPress={() => onChange(!checked)}>{label} </Text>
        <Text accessibilityRole="link" style={styles.link} onPress={onOpen}>{linkTitle}</Text>
      </Text>
    </View>
  );
}

interface LegalChecksProps {
  value: LegalAnswers;
  onChange: (value: LegalAnswers) => void;
}

export function LegalChecks({value, onChange}: LegalChecksProps) {
  return (
    <View style={styles.list}>
      <CheckRow
        label="I accept the"
        linkTitle="Customer Terms of Service"
        checked={value.terms}
        onChange={(terms) => onChange({...value, terms})}
        onOpen={openCustomerTerms}
      />
      <CheckRow
        label="I have read the"
        linkTitle="Privacy Policy"
        checked={value.privacy}
        onChange={(privacy) => onChange({...value, privacy})}
        onOpen={openPrivacyPolicy}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  list: {gap: 14},
  row: {flexDirection: "row", alignItems: "center", gap: 12},
  box: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  boxChecked: {borderColor: colors.primary, backgroundColor: colors.primary},
  label: {flex: 1, fontSize: 15, lineHeight: 21, color: colors.text},
  link: {fontWeight: "700", color: colors.primary},
});
