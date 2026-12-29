import {useState} from "react";
import {Pressable, StyleSheet, View} from "react-native";
import {Button} from "@/components/Button";
import {Icon} from "@/components/Icon";
import {Message} from "@/components/Message";
import {Section} from "@/components/Section";
import {Text} from "@/components/Text";
import {useLoad} from "@/hooks/useLoad";
import {useSubmit} from "@/hooks/useSubmit";
import {getRating, sendRating} from "@/services/orders";
import {colors} from "@/theme";

/* Stars for the store. Each order can be rated once. */
export function OrderRating({orderId, storeName}: {orderId: string; storeName: string}) {
  const saved = useLoad(`rating ${orderId}`, () => getRating(orderId));
  const [chosen, setChosen] = useState(0);
  const {loading, error, submit} = useSubmit();
  /* Not worth an error message on a page about the order. */
  if (saved.data === undefined) return null;
  const rated = saved.data > 0;
  const stars = saved.data || chosen;
  return (
    <Section icon="star" title={rated ? "Your rating" : `How was ${storeName}?`}>
      <View accessibilityRole="radiogroup" style={styles.stars}>
        {[1, 2, 3, 4, 5].map((value) => (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityLabel={`${value} ${value === 1 ? "star" : "stars"}`}
            accessibilityState={{checked: value === stars, disabled: rated}}
            disabled={rated || loading}
            onPress={() => setChosen(value)}
            style={styles.star}
          >
            <Icon name="star" size={36} filled color={value <= stars ? colors.primary : colors.border}/>
          </Pressable>
        ))}
      </View>
      <Message text={error}/>
      {!rated && chosen ? (
        <Button
          title="Send rating"
          loading={loading}
          onPress={() => void submit(() => "", async () => {
            await sendRating(orderId, chosen);
            await saved.reload();
          })}
        />
      ) : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  stars: {flexDirection: "row", justifyContent: "space-between"},
  star: {minWidth: 46, minHeight: 46, alignItems: "center", justifyContent: "center"},
});
