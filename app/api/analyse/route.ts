import { NextRequest, NextResponse } from 'next/server'
import { calculateYieldWithLicense } from '@/lib/yield-calculator'
import { analyzeLegal, getLicenseCosts } from '@/lib/legal-engine'
import { determineAdvice } from '@/lib/advice-matrix'
import { geocodeAddress } from '@/lib/geocode'
import type { AnalyseInput, AnalyseResult, RegionKey } from '@/types'

const MOCK_MARKET_DATA: Record<RegionKey, { occupancy_rate: number; avg_nightly_rate: number }> = {
  comunidad_valenciana: { occupancy_rate: 0.62, avg_nightly_rate: 115 },
  andalucia:            { occupancy_rate: 0.65, avg_nightly_rate: 125 },
  islas_baleares:       { occupancy_rate: 0.72, avg_nightly_rate: 185 },
  murcia:               { occupancy_rate: 0.55, avg_nightly_rate:  90 },
  canarias:             { occupancy_rate: 0.75, avg_nightly_rate: 130 },
}

const AIRROI_BASE = 'https://api.airroi.com'

async function fetchMarketData(
  regio: RegionKey,
  address: string,
  bedrooms: number,
  baths: number,
  guests: number,
  occupancy_override?: number,
  nightly_rate_override?: number,
): Promise<{ occupancy_rate: number; avg_nightly_rate: number; source: string }> {
  const apiKey   = process.env.AIRROI_API_KEY
  const defaults = MOCK_MARKET_DATA[regio]

  if (apiKey && apiKey !== 'your_airroi_api_key_here') {
    const url = new URL(`${AIRROI_BASE}/calculator/estimate`)
    url.searchParams.set('address',  address)
    url.searchParams.set('bedrooms', String(bedrooms))
    url.searchParams.set('baths',    String(baths))
    url.searchParams.set('guests',   String(guests))
    url.searchParams.set('currency', 'native')

    console.log(`[AirROI] GET ${url.toString()}`)

    try {
      const response = await fetch(url.toString(), {
        headers: { 'x-api-key': apiKey },
        signal:  AbortSignal.timeout(8000),
      })

      console.log(`[AirROI] HTTP status: ${response.status}`)

      if (response.ok) {
        const data = await response.json()
        console.log('[AirROI] Response body:', JSON.stringify(data))

        const rawOccupancy   = data.occupancy_rate ?? data.occupancy ?? data.occupancyRate
        const rawNightlyRate = data.adr ?? data.average_daily_rate ?? data.averageDailyRate ?? data.avg_nightly_rate

        if (rawOccupancy == null || rawNightlyRate == null) {
          console.warn('[AirROI] Expected fields missing in response')
          console.warn('[AirROI] Available fields:', Object.keys(data).join(', '))
        } else {
          const occupancy_rate   = occupancy_override   ?? (rawOccupancy > 1 ? rawOccupancy / 100 : rawOccupancy)
          const avg_nightly_rate = nightly_rate_override ?? rawNightlyRate

          if (isNaN(occupancy_rate) || isNaN(avg_nightly_rate)) {
            console.warn('[AirROI] Fields present but NaN after conversion:', { rawOccupancy, rawNightlyRate })
          } else {
            console.log(`[AirROI] OK — occupancy: ${occupancy_rate}, nightly rate: ${avg_nightly_rate}`)
            return { occupancy_rate, avg_nightly_rate, source: 'AirROI API' }
          }
        }
      } else {
        const body = await response.text().catch(() => '(no body)')
        console.error(`[AirROI] Error response ${response.status}: ${body.slice(0, 300)}`)
      }
    } catch (err) {
      console.error('[AirROI] Request failed:', err instanceof Error ? err.message : String(err))
    }

    return {
      occupancy_rate:   occupancy_override   ?? defaults.occupancy_rate,
      avg_nightly_rate: nightly_rate_override ?? defaults.avg_nightly_rate,
      source: 'AirROI API (regional estimate)',
    }
  }

  console.log(`[AirROI] No API key — using regional estimate for ${regio}`)
  return {
    occupancy_rate:   occupancy_override   ?? defaults.occupancy_rate,
    avg_nightly_rate: nightly_rate_override ?? defaults.avg_nightly_rate,
    source: 'Regional market estimate (AirROI API key not configured)',
  }
}

export async function POST(request: NextRequest) {
  let body: AnalyseInput
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON input' }, { status: 400 })
  }

  const {
    address, purchase_price, furnishing,
    bedrooms = 2, baths = 1, guests = 4,
    occupancy_override, nightly_rate_override,
  } = body

  console.log(`[Analysis] Request received — address: "${address}", price: ${purchase_price}, bedrooms: ${bedrooms}, baths: ${baths}, guests: ${guests}`)

  if (!address || typeof address !== 'string' || address.trim().length < 5) {
    return NextResponse.json(
      { error: 'Please enter a valid address (minimum 5 characters)' },
      { status: 400 },
    )
  }
  if (!purchase_price || purchase_price < 50_000 || purchase_price > 10_000_000) {
    return NextResponse.json(
      { error: 'Purchase price must be between €50,000 and €10,000,000' },
      { status: 400 },
    )
  }

  try {
    console.log('[Analysis] Step 1: geocoding…')
    const geocode = await geocodeAddress(address.trim())
    console.log(`[Analysis] Geocode OK — region: ${geocode.regio}, municipality: ${geocode.municipality}`)

    console.log('[Analysis] Step 2: fetching market data…')
    const market = await fetchMarketData(
      geocode.regio,
      address.trim(),
      bedrooms,
      baths,
      guests,
      occupancy_override,
      nightly_rate_override,
    )
    console.log(`[Analysis] Market data — occupancy: ${market.occupancy_rate}, nightly rate: ${market.avg_nightly_rate}, source: ${market.source}`)

    console.log('[Analysis] Step 3: yield calculation…')
    const license_costs = getLicenseCosts(geocode.regio)
    const yieldResult   = calculateYieldWithLicense(
      {
        purchase_price,
        regio:            geocode.regio,
        occupancy_rate:   market.occupancy_rate,
        avg_nightly_rate: market.avg_nightly_rate,
        furnishing,
      },
      license_costs,
    )
    console.log(`[Analysis] Yield — gross: ${(yieldResult.gross_yield * 100).toFixed(2)}%, NOI: €${yieldResult.net_operating_income.toFixed(0)}`)

    console.log('[Analysis] Step 4: legal analysis…')
    const legalResult = analyzeLegal(
      geocode.regio,
      geocode.municipality,
      yieldResult.gross_yield,
    )
    console.log(`[Analysis] Legal — weighted_total: ${legalResult.weighted_total}, knock-out: ${legalResult.knock_out_warning ?? 'none'}`)

    const risk_adjusted_yield = yieldResult.gross_yield + legalResult.risk_adjustment
    const advice              = determineAdvice(legalResult, risk_adjusted_yield)
    console.log(`[Analysis] Advice: ${advice.verdict} (risk-adjusted yield: ${(risk_adjusted_yield * 100).toFixed(2)}%)`)

    const payback_period =
      yieldResult.net_operating_income > 0
        ? yieldResult.total_investment / yieldResult.net_operating_income
        : null

    const result: AnalyseResult = {
      address:      address.trim(),
      purchase_price,
      yield:        yieldResult,
      legal:        legalResult,
      advice,
      market_data: {
        occupancy_rate:   market.occupancy_rate,
        avg_nightly_rate: market.avg_nightly_rate,
        source:           market.source,
      },
      risk_adjusted_yield,
      payback_period,
      generated_at: new Date().toISOString(),
    }

    console.log('[Analysis] Done — result sent')
    return NextResponse.json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[Analysis] Error during processing:', message)
    if (error instanceof Error && error.stack) {
      console.error('[Analysis] Stack trace:', error.stack)
    }
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
