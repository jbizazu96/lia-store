import {StyleSheet, View} from "react-native";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

export interface Step {
  title: string;
  detail?: string;
  done: boolean;
  current?: boolean;
  /* An ending the customer didn't want, such as "Cancelled". */
  bad?: boolean;
}

/* Progress from top to bottom, for an order or a refund request. */
export function Steps({steps}: {steps: Step[]}) {
  return (
    <View>
      {steps.map((step, index) => (
        <View
          key={step.title}
          accessible
          accessibilityLabel={[
            step.title,
            step.current ? "current step" : step.done ? "done" : "not yet",
            step.detail,
          ].filter(Boolean).join(", ")}
          style={styles.step}
        >
          {index < steps.length - 1
            ? <View style={[styles.line, step.done && !steps[index + 1].bad && styles.lineDone]}/>
            : null}
          <View style={[
            styles.dot,
            step.done && styles.done,
            step.current && styles.current,
            step.bad && styles.bad,
          ]}>
            {step.done || step.bad ? <Icon name={step.bad ? "close" : "check"} size={14} weight={3.5} color="#ffffff"/>
              : step.current ? <View style={styles.now}/> : null}
          </View>
          <View style={[styles.text, index < steps.length - 1 && styles.space]}>
            <Text style={[styles.title, !step.done && !step.current && !step.bad && styles.waiting]}>{step.title}</Text>
            {step.detail ? <Text style={styles.detail}>{step.detail}</Text> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  step: {flexDirection: "row", gap: 12},
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.border,
  },
  /* From this step's circle to the next one. */
  line: {position: "absolute", left: 11, top: 24, bottom: 0, width: 2, backgroundColor: colors.border},
  lineDone: {backgroundColor: colors.primary},
  done: {backgroundColor: colors.primary},
  current: {borderWidth: 3, borderColor: colors.primary, backgroundColor: colors.surface},
  now: {width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary},
  space: {paddingBottom: 14},
  bad: {backgroundColor: colors.red},
  text: {flex: 1, gap: 1},
  title: {fontSize: 15, lineHeight: 22, fontWeight: "600", color: colors.text},
  waiting: {color: colors.muted},
  detail: {fontSize: 13, lineHeight: 18, color: colors.muted},
});
