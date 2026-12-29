"use client";

import {useState, type FormEvent} from "react";
import {LoaderCircle} from "lucide-react";
import {BANNER_COLORS, bannerBackground, BannerPicture, BannerPreview} from "@/components/admin/promotions/BannerParts";
import {focusRing, FormCard, FormField, inputClass, SwitchField} from "@/components/store/StoreFormFields";
import {HOME_PROMOTION_PICTURES, type HomePromotionPicture, type HomePromotionTheme} from "@/types/homePromotion";
import {fromLocalInput, isAboutFirstOrder, pageFromLink, pictureForTitle, toLocalInput, type BannerDraft} from "@/utils/homeBanners";
import {PROMOTION_PICTURES} from "../../../../shared/config/promotionLooks";

type Destination = "none" | "stores" | "search" | "page" | "saved";

interface BannerFormProps {
  initial: BannerDraft;
  isNew: boolean;
  writable: boolean;
  /** Resolves to false when the admin changes their mind. Should throw when saving fails. */
  onSave: (draft: BannerDraft) => Promise<boolean>;
}

const THEMES = Object.keys(BANNER_COLORS) as HomePromotionTheme[];
/* The website shows every store on Home; the app opens their list. */
const STORES_PATH = "/home";

function destinationOf(path: string | null): Destination {
  if (!path) return "none";
  if (path === "/search") return "search";
  if (path === STORES_PATH || path === "/") return "stores";
  return pageFromLink(path) ? "page" : "saved";
}

export function BannerForm({initial, isNew, writable, onSave}: BannerFormProps) {
  const savedDestination = destinationOf(initial.targetPath);
  const [title, setTitle] = useState(initial.title);
  const [message, setMessage] = useState(initial.subtitle);
  /* Null follows the title, until the admin chooses. */
  const [chosenPicture, setPicture] = useState<HomePromotionPicture | null>(isNew ? null : initial.picture);
  const [chosenTheme, setTheme] = useState<HomePromotionTheme | null>(isNew ? null : initial.theme);
  const picture = chosenPicture ?? pictureForTitle(title);
  const theme = chosenTheme ?? PROMOTION_PICTURES[picture].theme;
  const [destination, setDestination] = useState(savedDestination);
  const [link, setLink] = useState(savedDestination === "page" ? initial.targetPath ?? "" : "");
  const [button, setButton] = useState(initial.ctaLabel);
  const [starts, setStarts] = useState(toLocalInput(initial.startsAt));
  const [ends, setEnds] = useState(toLocalInput(initial.endsAt));
  const [isActive, setIsActive] = useState(initial.isActive);
  /* Null follows the title, until the admin chooses. */
  const [chosenFirstOrder, setFirstOrder] = useState<boolean | null>(isNew ? null : initial.firstOrderOnly);
  const firstOrderOnly = chosenFirstOrder ?? isAboutFirstOrder(title);
  const [errors, setErrors] = useState<{title?: string; message?: string; link?: string; ends?: string}>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const targetPath = destination === "none" ? null : destination === "search" ? "/search" : destination === "stores" ? STORES_PATH : destination === "saved" ? initial.targetPath : pageFromLink(link);
  const zone = new Intl.DateTimeFormat("en-US", {timeZoneName: "long"}).formatToParts().find((part) => part.type === "timeZoneName")?.value;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const next = {
      ...(title.trim() ? {} : {title: "Enter a title."}),
      ...(message.trim() ? {} : {message: "Enter a message."}),
      ...(destination === "page" && !targetPath ? {link: "Paste the link of a LIA store or product page."} : {}),
      ...(starts && ends && ends <= starts ? {ends: "Choose an end after the start."}
        : isActive && ends && new Date(ends).getTime() <= Date.now() ? {ends: "This end has passed. Choose a later one, or leave it empty."} : {}),
    };
    setErrors(next);
    setError("");
    const problem = Object.keys(next)[0];
    if (problem) {
      document.getElementById(`banner-${problem}`)?.focus();
      return;
    }
    setSaving(true);
    try {
      const saved = await onSave({
        title: title.trim(),
        subtitle: message.trim(),
        ctaLabel: button.trim() || "Shop now",
        targetPath,
        theme,
        picture,
        /* The field has no seconds, so an unchanged time keeps its saved value. */
        startsAt: starts === toLocalInput(initial.startsAt) ? initial.startsAt : fromLocalInput(starts),
        endsAt: ends === toLocalInput(initial.endsAt) ? initial.endsAt : fromLocalInput(ends),
        position: initial.position,
        isActive,
        firstOrderOnly,
      });
      if (!saved) setSaving(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The promotion could not be saved. Please try again.");
      setSaving(false);
    }
  };

  return (
    <form noValidate onSubmit={(event) => void save(event)} className="space-y-5">
      <section aria-label="Preview">
        <BannerPreview banner={{title, subtitle: message, ctaLabel: button, theme, picture, targetPath: destination === "none" ? null : ""}} />
        <p className="mt-2 text-sm text-slate-500">How it looks in the app</p>
      </section>

      <fieldset disabled={!writable || saving} className="min-w-0 space-y-5">
        <FormCard title="What it says" description="A promotion is only a message. It doesn’t change any price or fee, so only offer what customers really get.">
          <FormField id="banner-title" label="Title" error={errors.title}>
            {(control) => <input {...control} value={title} maxLength={80} placeholder="Fresh plantains are here" onChange={(event) => { setTitle(event.target.value); setErrors({...errors, title: undefined}); }} className={inputClass} />}
          </FormField>
          <FormField id="banner-message" label="Message" hint={`${message.length} of 180 letters`} error={errors.message}>
            {(control) => <textarea {...control} rows={2} value={message} maxLength={180} onChange={(event) => { setMessage(event.target.value); setErrors({...errors, message: undefined}); }} className={`${inputClass} !h-auto py-3 leading-6`} />}
          </FormField>
        </FormCard>

        <FormCard title="How it looks">
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-slate-700">Picture</legend>
            <p className="mb-3 text-sm text-slate-500">
              {chosenPicture === null && chosenTheme === null ? "LIA picks the picture and color from your title. Choose others if you like." : <button type="button" onClick={() => { setPicture(null); setTheme(null); }} className={`rounded font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>Pick from the title</button>}
            </p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {HOME_PROMOTION_PICTURES.map((value) => (
                <label key={value} className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border border-slate-200 p-2 text-center text-xs text-slate-800 transition-colors hover:bg-slate-50 has-[:checked]:border-orange-400 has-[:checked]:bg-orange-50 has-[:checked]:font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-orange-500">
                  <input type="radio" name="banner-picture" checked={picture === value} onChange={() => setPicture(value)} className="sr-only" />
                  <span aria-hidden="true" style={bannerBackground(theme)} className="flex h-20 w-full items-center justify-center overflow-hidden rounded-lg"><BannerPicture moves picture={value} className="h-14 w-14" /></span>
                  {PROMOTION_PICTURES[value].label}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-slate-700">Color</legend>
            <div className="flex flex-wrap gap-2">
              {THEMES.map((value) => (
                <label key={value} className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-800 transition-colors hover:bg-slate-50 has-[:checked]:border-orange-400 has-[:checked]:bg-orange-50 has-[:checked]:font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-orange-500">
                  <input type="radio" name="banner-theme" checked={theme === value} onChange={() => setTheme(value)} className="sr-only" />
                  <span aria-hidden="true" style={bannerBackground(value)} className="h-5 w-5 rounded-full" /> {BANNER_COLORS[value]}
                </label>
              ))}
            </div>
          </fieldset>
        </FormCard>

        <FormCard title="Button">
          <FormField id="banner-destination" label="Where it goes" hint={destination === "saved" ? "This page may not open in the app." : undefined}>
            {(control) => (
              <select {...control} value={destination} onChange={(event) => setDestination(event.target.value as Destination)} className={inputClass}>
                <option value="none">No button</option>
                <option value="stores">All stores</option>
                <option value="page">A store or product</option>
                <option value="search">Search</option>
                {savedDestination === "saved" && <option value="saved">{initial.targetPath}</option>}
              </select>
            )}
          </FormField>
          {destination === "page" && (
            <FormField id="banner-link" label="Link to the page" hint="Open the store or product on the LIA website, then copy its address here." error={errors.link}>
              {(control) => <input {...control} inputMode="url" autoCapitalize="none" spellCheck={false} value={link} placeholder="https://liamarketplace.com/store/…" onChange={(event) => { setLink(event.target.value); setErrors({...errors, link: undefined}); }} className={inputClass} />}
            </FormField>
          )}
          {destination !== "none" && (
            <FormField id="banner-button" label="Words on the button">
              {(control) => <input {...control} value={button} maxLength={40} placeholder="Shop now" onChange={(event) => setButton(event.target.value)} className={inputClass} />}
            </FormField>
          )}
        </FormCard>

        <FormCard title="When it shows" description={`It turns off by itself when it ends. Leave a date empty for no limit.${zone ? ` Times are in ${zone}.` : ""}`}>
          <div className="grid gap-5 lg:grid-cols-2">
            <FormField id="banner-starts" label="Starts" optional>
              {(control) => <input {...control} type="datetime-local" value={starts} onChange={(event) => { setStarts(event.target.value); setErrors({...errors, ends: undefined}); }} className={inputClass} />}
            </FormField>
            <FormField id="banner-ends" label="Ends" optional error={errors.ends}>
              {(control) => <input {...control} type="datetime-local" value={ends} onChange={(event) => { setEnds(event.target.value); setErrors({...errors, ends: undefined}); }} className={inputClass} />}
            </FormField>
          </div>
          <SwitchField label="Only for a first order" description="It disappears for a customer once they have ordered." checked={firstOrderOnly} onChange={setFirstOrder} />
          <SwitchField label="Show this promotion" description="Turn it off to keep it without showing it." checked={isActive} onChange={setIsActive} />
        </FormCard>
      </fieldset>
      {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}
      {writable && (
        <button type="submit" disabled={saving} className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 sm:h-11 sm:w-auto ${focusRing}`}>
          {saving && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} {isNew ? "Add promotion" : "Save changes"}
        </button>
      )}
    </form>
  );
}
