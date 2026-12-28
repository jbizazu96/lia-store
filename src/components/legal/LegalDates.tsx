interface LegalDatesProps {
  effectiveDate: string;
  lastUpdated: string;
  version: string;
}

export function LegalDates({effectiveDate, lastUpdated, version}: LegalDatesProps) {
  const rows = [["Effective date", effectiveDate], ["Last updated", lastUpdated], ["Version", version]];
  return (
    <dl className="grid gap-x-6 gap-y-4 border-b border-slate-200 pb-6 text-sm sm:grid-cols-3">
      {rows.map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-slate-500">{label}</dt><dd className="mt-0.5 break-words font-semibold text-slate-900">{value}</dd></div>)}
    </dl>
  );
}
