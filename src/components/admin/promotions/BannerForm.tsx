"use client";

import {useEffect, useState, type FormEvent, type ReactNode} from "react";
import {LoaderCircle} from "lucide-react";
import {AdminFormCard} from "@/components/admin/AdminFormCard";
import {BANNER_COLORS, bannerBackground, BannerPicture, BannerPreview, BannerStatusBadge} from "@/components/admin/promotions/BannerParts";
import {BannerStores} from "@/components/admin/promotions/BannerStores";
import {PromotionIdeas} from "@/components/admin/promotions/PromotionIdeas";
import {requestCardClass} from "@/components/admin/requests/RequestParts";
import {focusRing, FormField, inputClass, SwitchField} from "@/components/store/StoreFormFields";
import {DateInput} from "@/components/ui/DateInput";
import {HOME_PROMOTION_PICTURES, MOST_PROMOTION_STORES, type HomePromotionPicture, type HomePromotionTheme} from "@/types/homePromotion";
import {getTopCardStores} from "@/services/admin/adminBannerService";
import type {AdminTopCardStore} from "@/types/adminWorkspace";
import {bannerStatus, datesProblem, datesText, fromLocalInput, isAboutFirstOrder, pageFromLink, pictureForTitle, timeZoneNote, toLocalInput, type BannerDraft} from "@/utils/homeBanners";
import {promisesIn, STORE_BLANK, withAmount, type PromotionIdea} from "@/utils/promotionIdeas";
import {numberProblem, numberToText, textToNumber, type NumberRule} from "@/utils/settingsNumbers";
import {PROMOTION_PICTURES} from "../../../../shared/config/promotionLooks";
import {freeDeliveryAmount, HIGHEST_FREE_DELIVERY_CENTS, LOWEST_FREE_DELIVERY_CENTS} from "../../../../shared/config/promotionOffer";

type Destination = "none" | "stores" | "store" | "some" | "search" | "page" | "saved";

interface BannerFormProps {
  initial: BannerDraft;
  isNew: boolean;
  writable: boolean;
  /** Resolves to false when the admin changes their mind. Should throw when saving fails. */
  onSave: (draft: BannerDraft) => Promise<boolean>;
  /** More to do with it, below Save. */
  children?: ReactNode;
}

const THEMES = Object.keys(BANNER_COLORS) as HomePromotionTheme[];
/* The website shows every store on Home; the app opens their list. */
const STORES_PATH = "/home";
const AMOUNT: NumberRule = {label: "Free delivery from", kind: "money", min: LOWEST_FREE_DELIVERY_CENTS / 100, max: HIGHEST_FREE_DELIVERY_CENTS / 100};
const amountIn = (title: string, message: string) => freeDeliveryAmount(`${title}. ${message}`);

function destinationOf(path: string | null): Destination {
  if (!path) return "none";
  if (path === "/search") return "search";
  if (path === STORES_PATH || path === "/") return "stores";
  if (path.startsWith("/store/") && pageFromLink(path)) return "store";
  return pageFromLink(path) ? "page" : "saved";
}

export function BannerForm({initial, isNew, writable, onSave, children}: BannerFormProps) {
  const savedDestination = initial.storeIds.length ? "some" : destinationOf(initial.targetPath);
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
  /* The amount in dollars, or "" for only a message. Null follows the words, until the admin types another. */
  const [chosenAmount, setAmount] = useState<{on: boolean; text: string} | null>(() =>
    isNew || initial.freeDeliveryFromCents === amountIn(initial.title, initial.subtitle)
      ? null
      : {on: initial.freeDeliveryFromCents !== null, text: numberToText(initial.freeDeliveryFromCents, AMOUNT)});
  const written = amountIn(title, message);
  const promises = promisesIn(title, message);
  /* A first order has free delivery already, so it needs no amount. */
  const offer = chosenAmount ?? {on: written !== null || (promises.freeDelivery && !promises.firstOrder), text: numberToText(written, AMOUNT)};
  const [idea, setIdea] = useState<PromotionIdea | null>(null);
  const [storeId, setStoreId] = useState(savedDestination === "store" ? initial.targetPath?.split("/")[2] ?? "" : "");
  const [storeIds, setStoreIds] = useState(initial.storeIds);
  const [stores, setStores] = useState<AdminTopCardStore[] | null>(null);
  const [storesFailed, setStoresFailed] = useState(false);
  /* The name now in the words, to replace when another store is chosen. */
  const [storeName, setStoreName] = useState(STORE_BLANK);
  const [errors, setErrors] = useState<{title?: string; message?: string; amount?: string; store?: string; stores?: string; link?: string; ends?: string}>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const targetPath = destination === "none" ? null : destination === "search" ? "/search" : destination === "stores" || destination === "some" ? STORES_PATH : destination === "saved" ? initial.targetPath : destination === "store" ? (storeId ? `/store/${storeId}` : null) : pageFromLink(link);

  const needsStores = (destination === "store" || destination === "some") && !stores && !storesFailed;
  useEffect(() => {
    if (!needsStores) return;
    let current = true;
    getTopCardStores()
      .then((loaded) => { if (current) setStores(loaded); })
      .catch(() => { if (current) setStoresFailed(true); });
    return () => { current = false; };
  }, [needsStores]);

  const pick = (next: PromotionIdea) => {
    const dates = next.dates?.(new Date());
    setIdea(next);
    setTitle(next.title);
    setMessage(next.message);
    setPicture(next.picture);
    setTheme(next.theme ?? null);
    setButton(next.button);
    setDestination(next.opens ?? "stores");
    setStoreId("");
    setStoreIds([]);
    setStoreName(STORE_BLANK);
    setAmount(null);
    setFirstOrder(null);
    setStarts(toLocalInput(dates?.starts?.toISOString() ?? null));
    setEnds(toLocalInput(dates?.ends?.toISOString() ?? null));
    setIsActive(true);
    setErrors({});
    setError("");
  };

  const chooseStore = (id: string) => {
    const name = stores?.find((store) => store.id === id)?.name;
    setStoreId(id);
    setErrors({...errors, store: undefined, title: undefined});
    if (!name) return;
    setTitle(title.replaceAll(storeName, name).slice(0, 80));
    setMessage(message.replaceAll(storeName, name).slice(0, 180));
    setStoreName(name);
  };

  const chooseDestination = (next: Destination) => {
    setDestination(next);
    setErrors({...errors, store: undefined, stores: undefined, link: undefined, title: undefined});
    /* A ready promotion has words for one store and for several. Words the admin changed stay. */
    if (!idea?.several) return;
    const named = (words: string) => words.replaceAll(STORE_BLANK, storeName).trim();
    const one = {title: named(idea.title), message: named(idea.message), button: idea.button};
    const [from, to] = next === "some" ? [one, idea.several] : next === "store" ? [idea.several, one] : [];
    if (!from || !to) return;
    if (title === from.title.slice(0, 80)) setTitle(to.title.slice(0, 80));
    if (message === from.message.slice(0, 180)) setMessage(to.message.slice(0, 180));
    if (button === from.button) setButton(to.button);
  };

  const typeAmount = (text: string) => {
    setAmount({on: true, text});
    setErrors({...errors, amount: undefined});
    if (written === null || numberProblem(text, AMOUNT)) return;
    setTitle(withAmount(title, written, textToNumber(text, AMOUNT)).slice(0, 80));
    setMessage(withAmount(message, written, textToNumber(text, AMOUNT)).slice(0, 180));
  };

  const amountProblem = () => {
    if (!offer.on) return written === null ? null : `Your message promises free delivery from $${numberToText(written, AMOUNT)}. Turn this on, or change the message.`;
    const problem = numberProblem(offer.text, AMOUNT);
    if (problem) return problem;
    return written !== null && written !== textToNumber(offer.text, AMOUNT) ? `Your message says $${numberToText(written, AMOUNT)}. Use the same amount.` : null;
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const wrongAmount = amountProblem();
    const wrongDates = datesProblem(starts, ends, isActive);
    const next = {
      ...(!title.trim() ? {title: "Enter a title."} : `${title}${message}`.includes(STORE_BLANK) && destination !== "store" ? {title: `Write the store’s name in place of ${STORE_BLANK}.`} : {}),
      ...(message.trim() ? {} : {message: "Enter a message."}),
      ...(wrongAmount ? {amount: wrongAmount} : {}),
      ...(destination === "store" && !storeId ? {store: "Choose a store."} : {}),
      ...(destination !== "some" ? {} : storeIds.length < 2 ? {stores: "Choose two or more stores, or pick “One store” above."}
        : storeIds.length > MOST_PROMOTION_STORES ? {stores: `Choose up to ${MOST_PROMOTION_STORES} stores.`} : {}),
      ...(destination === "page" && !targetPath ? {link: "Paste the link of a LIA product page."} : {}),
      ...(wrongDates ? {ends: wrongDates} : {}),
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
        storeIds: destination === "some" ? storeIds : [],
        theme,
        picture,
        /* The field has no seconds, so an unchanged time keeps its saved value. */
        startsAt: starts === toLocalInput(initial.startsAt) ? initial.startsAt : fromLocalInput(starts),
        endsAt: ends === toLocalInput(initial.endsAt) ? initial.endsAt : fromLocalInput(ends),
        position: initial.position,
        isActive,
        firstOrderOnly,
        freeDeliveryFromCents: offer.on ? textToNumber(offer.text, AMOUNT) : null,
      });
      if (!saved) setSaving(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The promotion could not be saved. Please try again.");
      setSaving(false);
    }
  };

  const dates = {startsAt: fromLocalInput(starts), endsAt: fromLocalInput(ends)};
  const after = bannerStatus({...dates, isActive});
  const ending = (
    <>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800">{error}</p>}
      {writable && (
        <button type="submit" disabled={saving} className={`mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 ${focusRing}`}>
          {saving && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} {isNew ? "Add promotion" : "Save changes"}
        </button>
      )}
      {children && <div className="mt-2">{children}</div>}
    </>
  );

  return (
    <form noValidate onSubmit={(event) => void save(event)} className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="min-w-0 space-y-5">
      {isNew && writable && <PromotionIdeas picked={idea} onPick={pick} />}
      {idea?.note && <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-900">{idea.note}</p>}
      <fieldset disabled={!writable || saving} className="min-w-0 space-y-5">
        <AdminFormCard title="What it says">
          <FormField id="banner-title" label="Title" error={errors.title}>
            {(control) => <input {...control} value={title} maxLength={80} placeholder="Fresh plantains are here" onChange={(event) => { setTitle(event.target.value); setErrors({...errors, title: undefined}); }} className={inputClass} />}
          </FormField>
          <FormField id="banner-message" label="Message" hint={`${message.length} of 180 letters`} error={errors.message}>
            {(control) => <textarea {...control} rows={2} value={message} maxLength={180} onChange={(event) => { setMessage(event.target.value); setErrors({...errors, message: undefined}); }} className={`${inputClass} !h-auto py-3 leading-6`} />}
          </FormField>
          {promises.discount && <p className="rounded-xl bg-amber-50 p-3.5 text-sm text-amber-900">Checkout can’t take this off by itself. LIA only gives free delivery, and stores set their own sale prices.</p>}
        </AdminFormCard>

        {promises.freeDelivery && promises.firstOrder && !offer.on && !errors.amount ? (
          <AdminFormCard title="What customers get">
            <p className="text-sm text-slate-600">Checkout gives free delivery on a first order by itself, so there is nothing to fill in here. Keep it on in Customer prices.</p>
          </AdminFormCard>
        ) : (promises.freeDelivery || offer.on || errors.amount) && <AdminFormCard title="What customers get">
          <SwitchField label="Free delivery on big orders" description="While this promotion shows, the app and checkout use this amount in place of the usual one, in every zone and at every store. LIA covers the delivery." checked={offer.on} onChange={(on) => { setAmount({on, text: offer.text || numberToText(written, AMOUNT)}); setErrors({...errors, amount: undefined}); }} />
          {offer.on ? (
            <FormField id="banner-amount" label="Free delivery from" hint={written === null ? "Say this amount in your message too." : "The amount in your message changes with it."} error={errors.amount}>
              {(control) => (
                <span className="relative block sm:max-w-56">
                  <span aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-500">$</span>
                  <input {...control} inputMode="decimal" autoComplete="off" value={offer.text} placeholder="200.00" onChange={(event) => typeAmount(event.target.value)} className={`${inputClass} !pl-8 tabular-nums`} />
                </span>
              )}
            </FormField>
          ) : errors.amount && <p id="banner-amount" tabIndex={-1} role="alert" className="text-sm font-medium text-red-700">{errors.amount}</p>}
        </AdminFormCard>}

        <AdminFormCard title="Picture and color">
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
        </AdminFormCard>

        <AdminFormCard title="Button">
          <FormField id="banner-destination" label="Where it goes" hint={destination === "saved" ? "This page may not open in the app." : undefined}>
            {(control) => (
              <select {...control} value={destination} onChange={(event) => chooseDestination(event.target.value as Destination)} className={inputClass}>
                <option value="none">No button</option>
                <option value="stores">All stores</option>
                <option value="store">One store</option>
                <option value="some">Some stores</option>
                <option value="page">A product or other page</option>
                <option value="search">Search</option>
                {savedDestination === "saved" && <option value="saved">{initial.targetPath}</option>}
              </select>
            )}
          </FormField>
          {destination === "store" && (
            <FormField id="banner-store" label="Which store" hint={storesFailed ? undefined : stores ? "Its name goes into the words that need it." : "Loading the stores…"} error={errors.store ?? (storesFailed ? "The stores didn’t load." : undefined)}>
              {(control) => (
                <select {...control} value={storeId} onChange={(event) => chooseStore(event.target.value)} className={inputClass}>
                  <option value="">Choose a store</option>
                  {storeId && !stores?.some((store) => store.id === storeId) && <option value={storeId}>{stores ? "The saved store, not on LIA now" : "The saved store"}</option>}
                  {stores?.map((store) => <option key={store.id} value={store.id}>{store.city ? `${store.name}, ${store.city}` : store.name}</option>)}
                </select>
              )}
            </FormField>
          )}
          {destination === "some" && <BannerStores stores={stores} failed={storesFailed} chosen={storeIds} error={errors.stores} onChange={(ids) => { setStoreIds(ids); setErrors({...errors, stores: undefined}); }} />}
          {(destination === "store" || destination === "some") && storesFailed && <button type="button" onClick={() => setStoresFailed(false)} className={`rounded text-sm font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>Try again</button>}
          {destination === "page" && (
            <FormField id="banner-link" label="Link to the page" hint="Open the product on the LIA website, then copy its address here." error={errors.link}>
              {(control) => <input {...control} inputMode="url" autoCapitalize="none" spellCheck={false} value={link} placeholder="https://liamarketplace.com/product/…" onChange={(event) => { setLink(event.target.value); setErrors({...errors, link: undefined}); }} className={inputClass} />}
            </FormField>
          )}
          {destination !== "none" && (
            <FormField id="banner-button" label="Words on the button">
              {(control) => <input {...control} value={button} maxLength={40} placeholder="Shop now" onChange={(event) => setButton(event.target.value)} className={inputClass} />}
            </FormField>
          )}
        </AdminFormCard>

        <AdminFormCard title="When it shows" description={`It turns off by itself when it ends. Leave a date empty for no limit. ${timeZoneNote()}`}>
          <div className="grid gap-5 lg:grid-cols-2">
            <FormField id="banner-starts" label="Starts" optional>
              {(control) => <DateInput {...control} type="datetime-local" value={starts} onChange={(event) => { setStarts(event.target.value); setErrors({...errors, ends: undefined}); }} className={inputClass} />}
            </FormField>
            <FormField id="banner-ends" label="Ends" optional error={errors.ends}>
              {(control) => <DateInput {...control} type="datetime-local" value={ends} onChange={(event) => { setEnds(event.target.value); setErrors({...errors, ends: undefined}); }} className={inputClass} />}
            </FormField>
          </div>
          {(promises.firstOrder || firstOrderOnly) && <SwitchField label="Only for a first order" description="It disappears for a customer once they have ordered." checked={firstOrderOnly} onChange={setFirstOrder} />}
          <SwitchField label="Show this promotion" description="Turn it off to keep it without showing it." checked={isActive} onChange={setIsActive} />
        </AdminFormCard>
      </fieldset>
      </div>

      {/* Phones: the preview comes first, and Save at the end. */}
      <aside className={`order-first p-4 sm:p-5 lg:sticky lg:top-20 lg:order-last ${requestCardClass}`}>
        <h2 className="text-lg font-semibold text-slate-900">How it looks</h2>
        <div className="mt-3"><BannerPreview wide banner={{title, subtitle: message, ctaLabel: button, theme, picture, targetPath: destination === "none" ? null : ""}} /></div>
        <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600"><BannerStatusBadge status={after} /> {datesText(dates, after)}</p>
        {writable && <p className="mt-1 text-sm text-slate-600">This is how it will be once you save.</p>}
        <div className="hidden lg:block">{ending}</div>
      </aside>
      <div className="lg:hidden">{ending}</div>
    </form>
  );
}
