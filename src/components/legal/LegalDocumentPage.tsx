import {PublicBackLink, PublicCard, PublicPage} from "@/components/public/PublicPage";
import {textLink} from "@/components/public/publicStyles";
import type {LegalSection} from "@/content/legal/customerTerms";
import {LegalDates} from "./LegalDates";
import {ManagedLegalDocumentContent} from "./ManagedLegalDocumentContent";

interface LegalDocumentPageProps {
  title: string;
  documentKey: string;
  /** Shown inside the review popup, which has its own title. */
  embedded: boolean;
  effectiveDate: string;
  lastUpdated: string;
  version: string;
  introduction: readonly string[];
  sections: readonly LegalSection[];
}

/** One legal document. The built-in text shows until the managed version loads. */
export function LegalDocumentPage({title, documentKey, embedded, effectiveDate, lastUpdated, version, introduction, sections}: LegalDocumentPageProps) {
  const document = (
    <ManagedLegalDocumentContent documentKey={documentKey} fallback={
      <>
        <LegalDates effectiveDate={effectiveDate} lastUpdated={lastUpdated} version={version} />
        <div className="mt-7 space-y-4 leading-7 text-slate-700">{introduction.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div>
        <div className="mt-10 space-y-9">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">{section.title}</h2>
              <div className="mt-3 space-y-3 leading-7 text-slate-700">{section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div>
            </section>
          ))}
        </div>
      </>
    } />
  );

  if (embedded) return <main className="min-h-screen bg-white px-5 py-6 text-slate-900 sm:px-8">{document}</main>;
  return (
    <PublicPage title={title} back={<PublicBackLink href="/legal">Legal documents</PublicBackLink>}>
      <PublicCard>{document}</PublicCard>
      <p className="mt-6 text-center text-sm text-slate-600">Questions? <a href="mailto:info@liamarketplace.com" className={textLink}>info@liamarketplace.com</a></p>
    </PublicPage>
  );
}
