import { taxYearLabel } from './tax-year.ts'

export function TaxYearSelect({
  id,
  taxYear,
  years,
  onChange,
}: {
  id: string
  taxYear: number
  years: number[]
  onChange: (year: number) => void
}) {
  return (
    <div className="tax-year-field field">
      <label htmlFor={id}>Tax year</label>
      <select
        id={id}
        value={String(taxYear)}
        onChange={(event) => onChange(Number(event.target.value))}
      >
        {years.map((year) => (
          <option key={year} value={year}>
            {taxYearLabel(year)}
          </option>
        ))}
      </select>
    </div>
  )
}
