export type RegionKey =
  | 'comunidad_valenciana'
  | 'andalucia'
  | 'islas_baleares'
  | 'murcia'
  | 'canarias'

export interface RiskAxis {
  score: number
  label: string
}

export interface MunicipalRestriction {
  municipality: string
  status: 'active' | 'moratorium' | 'verbod' | 'beperkt'
  description: string
}

export interface RegionData {
  weighted_total: number
  license_name: string
  license_cost_eur_min: number
  transfer_on_sale: boolean
  municipal_restrictions: MunicipalRestriction[]
  risk_axes: Record<string, RiskAxis>
}

export interface LegalKnowledgeBase {
  regions: Record<RegionKey, RegionData>
}

export interface YieldInput {
  aankoopprijs: number
  regio: RegionKey
  bezettingsgraad: number
  gemiddelde_nachtprijs: number
  meubilair?: number
}

export interface YieldResult {
  bruto_huurinkomsten: number
  beheerkosten: number
  operationele_kosten: number
  netto_operationele_inkomsten: number
  totale_investering: number
  bruto_yield: number
  itp_bedrag: number
  itp_rate: number
  vergunningskosten: number
  meubilair: number
}

export interface LegalResult {
  regio: RegionKey
  regio_naam: string
  gemeente: string
  weighted_total: number
  license_name: string
  license_cost_eur_min: number
  transfer_on_sale: boolean
  knock_out_warning: string | null
  saturatie_warning: string | null
  risico_aanpassing: number
  risk_axes: Record<string, RiskAxis>
  gemeente_score: number | null
  gemeente_status: string | null
  gemeente_naam: string | null
  gemeente_axes_aangepast: boolean
}

export type Verdict = 'KOPEN' | 'NEUTRAAL' | 'NIET KOPEN'

export interface AdviesResult {
  verdict: Verdict
  uitleg: string
  risico_aanpassing_pp: number
}

export interface MarktData {
  bezettingsgraad: number
  gemiddelde_nachtprijs: number
  bron: string
}

export interface AnalyseResult {
  adres: string
  aankoopprijs: number
  yield: YieldResult
  legal: LegalResult
  advies: AdviesResult
  marktdata: MarktData
  risico_gecorrigeerde_yield: number
  terugverdientijd: number | null
  gegenereerd_op: string
}

export interface GeocodeResult {
  regio: RegionKey
  regio_naam: string
  gemeente: string
  lat: number
  lon: number
}

export interface AnalyseInput {
  adres: string
  aankoopprijs: number
  meubilair?: number
  bedrooms?: number
  baths?: number
  guests?: number
  bezettingsgraad_override?: number
  nachtprijs_override?: number
}
