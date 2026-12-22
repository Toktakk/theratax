import { useEffect } from 'react'
import { useSearchParams } from 'react-router'
import {
  defaultTaxYear,
  isSupportedTaxYear,
  supportedTaxYears,
} from './tax-year.ts'

const STORAGE_KEY = 'theratax.taxYear'

function readStoredYear(): number | null {
  const raw = sessionStorage.getItem(STORAGE_KEY)
  if (raw === null || raw === '') return null
  const year = Number(raw)
  return Number.isInteger(year) ? year : null
}

function resolveTaxYear(raw: string | null): number {
  const years = supportedTaxYears()
  const fromUrl = raw === null || raw === '' ? null : Number(raw)
  if (fromUrl !== null && isSupportedTaxYear(fromUrl) && years.includes(fromUrl)) {
    return fromUrl
  }
  const stored = readStoredYear()
  if (stored !== null && isSupportedTaxYear(stored) && years.includes(stored)) {
    return stored
  }
  return defaultTaxYear()
}

export function useTaxYear(): {
  taxYear: number
  years: number[]
  setTaxYear: (year: number) => void
} {
  const [params, setParams] = useSearchParams()
  const years = supportedTaxYears()
  const taxYear = resolveTaxYear(params.get('taxYear'))

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, String(taxYear))
    if (params.get('taxYear') === String(taxYear)) return
    const next = new URLSearchParams(params)
    next.set('taxYear', String(taxYear))
    setParams(next, { replace: true })
  }, [params, setParams, taxYear])

  function setTaxYear(year: number) {
    if (!isSupportedTaxYear(year)) return
    sessionStorage.setItem(STORAGE_KEY, String(year))
    const next = new URLSearchParams(params)
    next.set('taxYear', String(year))
    setParams(next, { replace: true })
  }

  return { taxYear, years, setTaxYear }
}
