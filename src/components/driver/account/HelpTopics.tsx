import {ChevronDown} from "lucide-react";

const TOPICS = [
  {question: "How is my pay worked out?", answer: "You get delivery pay for each delivery, and all of the tip. Tap a delivery in Earnings to see both."},
  {question: "When do I get my money?", answer: "LIA sends your pay to your Stripe account after the delivery. Stripe then sends it to your bank, which can take a few more days."},
  {question: "Where do I get new orders?", answer: "In the Shipday app. This site is for your pay, your documents and your account."},
  {question: "How do I change a document?", answer: "Open Account, then Documents. Send a clear photo and the new end date. LIA checks each new document."},
  {question: "Can I deliver farther away?", answer: "Enter the distance you want under Address and area. LIA decides the distance it approves."},
];

export function HelpTopics() {
  return (
    <section aria-label="Answers" className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
      {TOPICS.map(({question, answer}) => (
        <details key={question} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-slate-900 outline-none hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 [&::-webkit-details-marker]:hidden">
            {question}
            <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
          </summary>
          <p className="px-5 pb-5 text-sm leading-6 text-slate-600">{answer}</p>
        </details>
      ))}
    </section>
  );
}
