import type { YieldInput, YieldResult, RegionKey } from '@/types'

const ITP_RATES: Record<RegionKey, number> = {
  andalucia:            0.07,
  comunidad_valenciana: 0.10,
  islas_baleares:       0.08,
  murcia:               0.08,
  canarias:             0.065,
}

const FIXED_COSTS = {
  insurance:  600,
  utilities: 1440,
}

const PERCENTAGE_COSTS = {
  management:  0.20,
  maintenance: 0.01,
  ibi:         0.005,
  notary:      0.01,
  legal:       0.005,
}

export function calculateYield(input: YieldInput): YieldResult {
  const { purchase_price, regio, occupancy_rate, avg_nightly_rate } = input
  const furnishing = input.furnishing ?? 7500
  const itp_rate   = ITP_RATES[regio]

  const gross_rental_income = occupancy_rate * avg_nightly_rate * 365
  const management_costs    = gross_rental_income * PERCENTAGE_COSTS.management
  const maintenance         = purchase_price * PERCENTAGE_COSTS.maintenance
  const ibi                 = purchase_price * PERCENTAGE_COSTS.ibi

  const operational_costs =
    management_costs +
    maintenance +
    FIXED_COSTS.insurance +
    FIXED_COSTS.utilities +
    ibi

  const net_operating_income = gross_rental_income - operational_costs

  const itp_amount      = purchase_price * itp_rate
  const notary_costs    = purchase_price * PERCENTAGE_COSTS.notary
  const legal_costs     = purchase_price * PERCENTAGE_COSTS.legal
  const license_costs   = 0  // filled in by legal engine

  const total_investment =
    purchase_price +
    itp_amount +
    notary_costs +
    legal_costs +
    furnishing +
    license_costs

  const gross_yield =
    total_investment > 0
      ? net_operating_income / total_investment
      : 0

  return {
    gross_rental_income,
    management_costs,
    operational_costs,
    net_operating_income,
    total_investment,
    gross_yield,
    itp_amount,
    itp_rate,
    license_costs,
    furnishing_costs: furnishing,
  }
}

export function calculateYieldWithLicense(
  input: YieldInput,
  license_costs: number,
): YieldResult {
  const base        = calculateYield(input)
  const furnishing  = input.furnishing ?? 7500
  const itp_rate    = ITP_RATES[input.regio]
  const { purchase_price } = input

  const itp_amount   = purchase_price * itp_rate
  const notary_costs = purchase_price * PERCENTAGE_COSTS.notary
  const legal_costs  = purchase_price * PERCENTAGE_COSTS.legal

  const total_investment =
    purchase_price +
    itp_amount +
    notary_costs +
    legal_costs +
    furnishing +
    license_costs

  const gross_yield =
    total_investment > 0
      ? base.net_operating_income / total_investment
      : 0

  return {
    ...base,
    total_investment,
    gross_yield,
    itp_amount,
    itp_rate,
    license_costs,
    furnishing_costs: furnishing,
  }
}
