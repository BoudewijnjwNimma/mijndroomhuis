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
  purchase_price: number
  regio: RegionKey
  occupancy_rate: number
  avg_nightly_rate: number
  furnishing?: number
}

export interface YieldResult {
  gross_rental_income: number
  management_costs: number
  operational_costs: number
  net_operating_income: number
  total_investment: number
  gross_yield: number
  itp_amount: number
  itp_rate: number
  license_costs: number
  furnishing_costs: number
}

export interface LegalResult {
  regio: RegionKey
  region_name: string
  municipality: string
  weighted_total: number
  license_name: string
  license_cost_eur_min: number
  transfer_on_sale: boolean
  knock_out_warning: string | null
  saturation_warning: string | null
  risk_adjustment: number
  risk_axes: Record<string, RiskAxis>
  municipal_score: number | null
  municipal_status: string | null
  municipal_name: string | null
  municipal_axes_adjusted: boolean
}

export type Verdict = 'BUY' | 'NEUTRAL' | 'DO NOT BUY'

export interface AdviceResult {
  verdict: Verdict
  explanation: string
  risk_adjustment_pp: number
}

export interface MarketData {
  occupancy_rate: number
  avg_nightly_rate: number
  source: string
}

export interface AnalyseResult {
  address: string
  purchase_price: number
  yield: YieldResult
  legal: LegalResult
  advice: AdviceResult
  market_data: MarketData
  risk_adjusted_yield: number
  payback_period: number | null
  generated_at: string
}

export interface GeocodeResult {
  regio: RegionKey
  region_name: string
  municipality: string
  lat: number
  lon: number
}

export interface AnalyseInput {
  address: string
  purchase_price: number
  furnishing?: number
  bedrooms?: number
  baths?: number
  guests?: number
  occupancy_override?: number
  nightly_rate_override?: number
}
