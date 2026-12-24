/** The header and sign-off lines of a printed report. Invisible on screen; `print.css` shows them when printing. */
export interface PrintInfo { company_name: string; generated: string; period_label: string; filter_text: string; landscape: boolean }

export function PrintHead({ title, info }: { title: string; info: PrintInfo | undefined }) {
  if (!info) return null
  return (
    <>
      <style>{`@media print { @page { size: A4 ${info.landscape ? 'landscape' : 'portrait'}; margin: 12mm; } }`}</style>
      <div className="rp-head">
        <div className="rp-head__org">{info.company_name}</div>
        <div className="rp-head__title">{title}</div>
        <div className="rp-head__meta">
          {info.period_label && <span>Period: {info.period_label}</span>}
          <span>Filters: {info.filter_text}</span>
          <span>Generated: {info.generated}</span>
        </div>
      </div>
      <div className="rp-sign"><div>Prepared by</div><div>Approved by</div></div>
    </>
  )
}
