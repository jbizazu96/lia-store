import Link from "next/link";
import type {Metadata} from "next";
import type {ReactNode} from "react";
import {ArrowRight, BarChart3, ChevronDown, ClipboardList, Package, Truck} from "lucide-react";
import {BrandBackdrop} from "@/components/auth/AuthPage";
import {HeroRoad} from "@/components/public/HeroRoad";
import {NewOrderExample, OrderProgressExample} from "@/components/public/HomeExamples";
import {PublicFooter} from "@/components/public/PublicFooter";
import {PublicHeader} from "@/components/public/PublicHeader";
import {PublicSupportButton} from "@/components/public/PublicSupportButton";
import {outlineButton, primaryButton, textLink, whiteButton} from "@/components/public/publicStyles";
import {OPEN_STORE_LINK} from "@/config/sites";
import {focusRing} from "@/components/store/StoreFormFields";

export const metadata: Metadata = {
  title: {absolute: "LIA Marketplace | Shop Independent Local Stores"},
  description: "Discover groceries and specialty products from independent local and international stores. Order online for convenient pickup or local delivery with LIA Marketplace.",
  alternates: {canonical: "/"},
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

const STORE_TYPES = [
  "African markets", "Bakeries", "Asian markets", "Caribbean restaurants", "Latin markets", "Corner groceries",
  "African restaurants", "Specialty food", "Food trucks", "International groceries", "Cafés",
];

const SHOPPING_STEPS = [
  {title: "Tell us where you are", text: "Enter your address to see the independent stores that serve it."},
  {title: "Fill your cart", text: "Choose pickup or delivery, and see your estimated total before you pay."},
  {title: "Follow your order", text: "We’ll update you from the moment the store accepts it."},
];

const STORE_TOOLS = [
  {icon: Package, title: "Your products", text: "Add photos, prices and stock, and change them whenever you like."},
  {icon: ClipboardList, title: "Your orders", text: "Accept them, pack them and mark them ready from a phone or computer."},
  {icon: Truck, title: "Delivery handled", text: "LIA connects your orders with drivers, so you can stay in the store."},
  {icon: BarChart3, title: "Your numbers", text: "See your sales, earnings and payouts in one place."},
];

const QUESTIONS: {question: string; answer: ReactNode}[] = [
  {question: "Can I pick up my order myself?", answer: "Yes, when the store offers pickup. You choose pickup or delivery when you order."},
  {question: "Which stores can deliver to me?", answer: "Each store has its own delivery area. Once you enter your address, LIA shows the stores that serve it."},
  {question: "What if something is wrong with my order?", answer: <>Open the order in your account and tell us what happened. LIA reviews every request. The <Link href="/legal/refund-policy" className={textLink}>refund policy</Link> explains how it works.</>},
  {question: "How is tax worked out?", answer: <>It depends on what you buy and where the order goes. You’ll see an estimate before you pay. <Link href="/taxes" className={textLink}>Read how taxes work</Link>.</>},
  {question: "How do I open my store on LIA?", answer: "Create a store account, answer a few short pages about your business, and send your application. LIA reviews it before your store opens to customers."},
];

const heading = "text-balance text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-5xl lg:leading-[1.1]";
const lead = "mt-4 max-w-xl text-lg leading-8 text-slate-600";
const section = "mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8";

export default function HomePage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://www.liamarketplace.com/#organization",
        name: "LIA Marketplace",
        alternateName: "LIA",
        url: "https://www.liamarketplace.com/",
        logo: {
          "@type": "ImageObject",
          url: "https://www.liamarketplace.com/brand/lia-logo-white-background-512.png",
          width: 512,
          height: 512,
        },
        email: "info@liamarketplace.com",
        telephone: "+1-833-672-4143",
        areaServed: {
          "@type": "Country",
          name: "United States",
        },
        description: "LIA Marketplace helps customers shop from independent local and international stores through pickup and delivery.",
      },
      {
        "@type": "WebSite",
        "@id": "https://www.liamarketplace.com/#website",
        name: "LIA Marketplace",
        alternateName: "LIA",
        url: "https://www.liamarketplace.com/",
        description: "Shop groceries and specialty products from independent local and international stores.",
        publisher: {"@id": "https://www.liamarketplace.com/#organization"},
        inLanguage: "en-US",
      },
    ],
  };
  return (
    <div className="bg-white text-slate-900">
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(structuredData)}} />
      <PublicHeader />

      <section className="relative overflow-hidden bg-orange-700 text-white lg:h-[min(47.5rem,calc(100dvh-4rem))] lg:min-h-[40rem]">
        <div className="relative z-10 mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-20 lg:px-8">
          <div className="max-w-xl xl:max-w-2xl">
            <h1 className="text-balance text-[2.75rem] font-bold leading-[1.05] tracking-tight sm:text-6xl xl:text-7xl xl:leading-[1.02]">Local stores, brought to your door.</h1>
            <p className="mt-5 max-w-lg text-lg leading-8 text-orange-50 sm:text-xl">Shop groceries, meals and specialty products from independent local and international stores.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/register?as=customer" className={whiteButton}>Start shopping <ArrowRight aria-hidden="true" className="h-5 w-5" /></Link>
              <a href={OPEN_STORE_LINK} className={`${outlineButton} bg-orange-700`}>Open your store</a>
            </div>
          </div>
        </div>
        <HeroRoad />
      </section>

      <section className={`${section} !pb-8 sm:!pb-12`}>
        <h2 className="text-lg font-semibold text-slate-600">Made for the stores that make a neighborhood</h2>
        <ul className="mt-5 flex flex-wrap gap-x-3 gap-y-1 text-2xl font-bold leading-snug tracking-tight sm:text-4xl sm:leading-snug">
          {STORE_TYPES.map((type, index) => (
            <li key={type} className={index % 3 === 0 ? "text-orange-700" : "text-slate-900"}>{type}{index < STORE_TYPES.length - 1 && <span aria-hidden="true" className="ml-3 font-normal text-orange-300">/</span>}</li>
          ))}
        </ul>
      </section>

      <section id="how-it-works" className={`${section} scroll-mt-16 lg:grid lg:grid-cols-2 lg:items-center lg:gap-20`}>
        <div>
          <h2 className={heading}>The food you grew up with, closer than you think</h2>
          <ol className="mt-10">
            {SHOPPING_STEPS.map(({title, text}, index) => (
              <li key={title} className="relative flex gap-5 pb-8 last:pb-0">
                {index < SHOPPING_STEPS.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-[21px] top-11 border-l-2 border-dashed border-orange-300" />}
                <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-700 text-lg font-bold text-white">{index + 1}</span>
                <div className="pt-1.5">
                  <h3 className="text-xl font-semibold">{title}</h3>
                  <p className="mt-1 max-w-md leading-7 text-slate-600">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link href="/register?as=customer" className={`${primaryButton} mt-10 w-full sm:w-auto`}>Create an account <ArrowRight aria-hidden="true" className="h-5 w-5" /></Link>
        </div>
        <div className="mt-14 lg:mt-0"><OrderProgressExample /></div>
      </section>

      <section id="partners" className="scroll-mt-16 bg-orange-50">
        <div className={`${section} lg:grid lg:grid-cols-2 lg:items-center lg:gap-20`}>
          <div className="lg:order-2">
            <h2 className={heading}>Your store, open to more of the neighborhood</h2>
            <p className={lead}>You know your customers and your shelves. LIA gives you a simple way to sell online and get orders delivered.</p>
            <dl className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2">
              {STORE_TOOLS.map(({icon: Icon, title, text}) => (
                <div key={title}>
                  <dt className="flex items-center gap-2.5 text-lg font-semibold"><Icon aria-hidden="true" className="h-5 w-5 text-orange-700" /> {title}</dt>
                  <dd className="mt-1.5 leading-7 text-slate-600">{text}</dd>
                </div>
              ))}
            </dl>
            <a href={OPEN_STORE_LINK} className={`${primaryButton} mt-10 w-full sm:w-auto`}>Open your store <ArrowRight aria-hidden="true" className="h-5 w-5" /></a>
          </div>
          <div className="mt-14 lg:order-1 lg:mt-0"><NewOrderExample /></div>
        </div>
      </section>

      <section id="drivers" className={`${section} scroll-mt-16`}>
        <div className="relative overflow-hidden rounded-3xl bg-orange-700 px-6 py-12 text-white sm:px-12 sm:py-16">
          <BrandBackdrop />
          <div className="relative max-w-xl">
            <h2 className="text-balance text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl lg:leading-[1.1]">Drive for the stores around you</h2>
            <p className="mt-4 text-lg leading-8 text-orange-50">Pick up orders from local stores and bring them to people nearby. Your deliveries and earnings stay together in one place.</p>
            <Link href="/register?as=driver" className={`${whiteButton} mt-8 w-full sm:w-auto`}>Apply to drive <ArrowRight aria-hidden="true" className="h-5 w-5" /></Link>
          </div>
        </div>
      </section>

      <section id="questions" className={`${section} scroll-mt-16 !pt-0 lg:grid lg:grid-cols-[1fr_1.5fr] lg:gap-20`}>
        <div>
          <h2 className={heading}>Good to know</h2>
          <p className={lead}>Didn’t find your answer? <PublicSupportButton className={textLink}>Ask LIA Support</PublicSupportButton></p>
        </div>
        <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200 lg:mt-0">
          {QUESTIONS.map(({question, answer}) => (
            <details key={question} className="group">
              <summary className={`flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden ${focusRing}`}>
                {question}
                <ChevronDown aria-hidden="true" className="h-5 w-5 shrink-0 text-orange-700 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
              </summary>
              <p className="max-w-2xl pb-6 leading-7 text-slate-600">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <div className="border-t border-slate-200"><PublicFooter /></div>
    </div>
  );
}
