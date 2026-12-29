import {useCallback, useEffect, useState} from "react";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useUnsavedChanges} from "@/hooks/useUnsavedChanges";
import {numberProblem, type NumberRule} from "@/utils/settingsNumbers";

/** What the form holds: switches, and text boxes exactly as typed. */
export type SettingsValues = Record<string, string | boolean>;

interface SettingsFormOptions<T> {
  /** Must be stable. */
  load: () => Promise<T>;
  /** Must be stable. */
  toValues: (saved: T) => SettingsValues;
  /** Resolves to false when the person changed their mind. */
  save: (values: SettingsValues, saved: T) => Promise<unknown>;
  rules?: Record<string, NumberRule>;
  /** Problems between fields, checked once each number is fine by itself. */
  check?: (values: SettingsValues) => Record<string, string>;
  writable: boolean;
}

export function useSettingsForm<T>({load, toValues, save, rules = {}, check, writable}: SettingsFormOptions<T>) {
  const {showSuccess} = useSuccessToast();
  const [saved, setSaved] = useState<T | null>(null);
  const [initial, setInitial] = useState<SettingsValues>({});
  const [values, setValues] = useState<SettingsValues>({});
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const changed = Object.keys(values).some((key) => values[key] !== initial[key]);
  useUnsavedChanges(changed && !saving);

  const reload = useCallback(async () => {
    try {
      const next = await load();
      setSaved(next);
      setInitial(toValues(next));
      setValues(toValues(next));
      setErrors({});
      setFailed(false);
    } catch (reason) {
      console.error("Failed to load settings:", reason);
      setFailed(true);
    }
  }, [load, toValues]);

  useEffect(() => {
    queueMicrotask(() => void reload());
  }, [reload]);

  const set = (key: string, value: string | boolean) => {
    setValues((current) => ({...current, [key]: value}));
    setErrors((current) => ({...current, [key]: undefined}));
    setError("");
  };

  const discard = () => {
    setValues(initial);
    setErrors({});
    setError("");
  };

  const submit = async () => {
    if (saved === null || saving) return;
    let problems = Object.fromEntries(Object.entries(rules).flatMap(([key, rule]) => {
      const problem = key in values ? numberProblem(String(values[key]), rule) : null;
      return problem ? [[key, problem]] : [];
    }));
    if (Object.keys(problems).length === 0) problems = check?.(values) ?? {};
    setErrors(problems);
    setError("");
    /* The first one on the page, which may not be the first one checked. */
    const first = [...document.querySelectorAll<HTMLElement>("[id^='setting-']")].find(({id}) => id.slice(8) in problems);
    if (Object.keys(problems).length > 0) {
      setError("Fix the marked fields first.");
      first?.focus({preventScroll: true});
      first?.scrollIntoView({block: "center"});
      return;
    }
    setSaving(true);
    try {
      if (await save(values, saved) === false) return;
      /* Saved, even if loading it again fails. */
      setInitial(values);
      showSuccess("Changes saved.");
      await reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your changes couldn’t be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return {saved, values, errors, changed, saving, error, failed, writable, rules, set, setError, discard, submit, reload};
}

export type SettingsForm<T = unknown> = ReturnType<typeof useSettingsForm<T>>;
