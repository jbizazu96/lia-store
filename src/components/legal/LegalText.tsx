/** The text of a managed legal document. Paragraphs that start with a number, such as "1. Returns", are headings. */
export function LegalText({content}: {content: string}) {
  const paragraphs = content.split(/\n\s*\n/).map((value) => value.trim()).filter(Boolean);
  return (
    <div className="mt-7 space-y-4 leading-7 text-slate-700">
      {paragraphs.map((paragraph, index) => /^\d+\./.test(paragraph)
        ? <h2 key={index} className="pt-5 text-xl font-bold tracking-tight text-slate-900">{paragraph}</h2>
        : <p key={index}>{paragraph}</p>)}
    </div>
  );
}
