import type { YieldInput, YieldResult, RegionKey } from '@/types'

const ITP_RATES: Record<RegionKey, number> = {
  andalucia: 0.07,
  comunidad_valenciana: 0.10,
  islas_baleares: 0.08,
  murcia: 0.08,
  canarias: 0.065,
}

const VASTE_KOSTEN = {
  verzekering: 600,
  utilities: 1440,
}

const PERCENTAGE_KOSTEN = {
  beheer: 0.20,
  onderhoud: 0.01,
  ibi: 0.005,
  notaris: 0.01,
  juridisch: 0.005,
}

export function berekenYield(input: YieldInput): YieldResult {
  const { aankoopprijs, regio, bezettingsgraad, gemiddelde_nachtprijs } = input
  const meubilair = input.meubilair ?? 7500
  const itp_rate = ITP_RATES[regio]

  const bruto_huurinkomsten = bezettingsgraad * gemiddelde_nachtprijs * 365
  const beheerkosten = bruto_huurinkomsten * PERCENTAGE_KOSTEN.beheer
  const onderhoud = aankoopprijs * PERCENTAGE_KOSTEN.onderhoud
  const ibi = aankoopprijs * PERCENTAGE_KOSTEN.ibi

  const operationele_kosten =
    beheerkosten +
    onderhoud +
    VASTE_KOSTEN.verzekering +
    VASTE_KOSTEN.utilities +
    ibi

  const netto_operationele_inkomsten = bruto_huurinkomsten - operationele_kosten

  const itp_bedrag = aankoopprijs * itp_rate
  const notariskosten = aankoopprijs * PERCENTAGE_KOSTEN.notaris
  const juridische_kosten = aankoopprijs * PERCENTAGE_KOSTEN.juridisch

  // vergunningskosten worden ingevuld door legal-engine, hier 0 als placeholder
  const vergunningskosten = 0

  const totale_investering =
    aankoopprijs +
    itp_bedrag +
    notariskosten +
    juridische_kosten +
    meubilair +
    vergunningskosten

  const bruto_yield =
    totale_investering > 0
      ? netto_operationele_inkomsten / totale_investering
      : 0

  return {
    bruto_huurinkomsten,
    beheerkosten,
    operationele_kosten,
    netto_operationele_inkomsten,
    totale_investering,
    bruto_yield,
    itp_bedrag,
    itp_rate,
    vergunningskosten,
    meubilair,
  }
}

export function berekenYieldMetVergunning(
  input: YieldInput,
  vergunningskosten: number,
): YieldResult {
  const base = berekenYield(input)
  const meubilair = input.meubilair ?? 7500
  const itp_rate = ITP_RATES[input.regio]
  const { aankoopprijs } = input

  const notariskosten = aankoopprijs * PERCENTAGE_KOSTEN.notaris
  const juridische_kosten = aankoopprijs * PERCENTAGE_KOSTEN.juridisch
  const itp_bedrag = aankoopprijs * itp_rate

  const totale_investering =
    aankoopprijs +
    itp_bedrag +
    notariskosten +
    juridische_kosten +
    meubilair +
    vergunningskosten

  const bruto_yield =
    totale_investering > 0
      ? base.netto_operationele_inkomsten / totale_investering
      : 0

  return {
    ...base,
    totale_investering,
    bruto_yield,
    itp_bedrag,
    itp_rate,
    vergunningskosten,
    meubilair,
  }
}
