import { NextRequest, NextResponse } from 'next/server'
import { berekenYieldMetVergunning } from '@/lib/yield-calculator'
import { analyseerJuridisch, getVergunningskosten } from '@/lib/legal-engine'
import { bepaalAdvies } from '@/lib/advice-matrix'
import { geocodeerAdres } from '@/lib/geocode'
import type { AnalyseInput, AnalyseResult, RegionKey } from '@/types'

const MOCK_MARKTDATA: Record<RegionKey, { bezettingsgraad: number; nachtprijs: number }> = {
  comunidad_valenciana: { bezettingsgraad: 0.62, nachtprijs: 115 },
  andalucia:            { bezettingsgraad: 0.65, nachtprijs: 125 },
  islas_baleares:       { bezettingsgraad: 0.72, nachtprijs: 185 },
  murcia:               { bezettingsgraad: 0.55, nachtprijs: 90 },
  canarias:             { bezettingsgraad: 0.75, nachtprijs: 130 },
}

const AIRROI_BASE = 'https://api.airroi.com'

async function haalMarktData(
  regio: RegionKey,
  adres: string,
  bedrooms: number,
  baths: number,
  guests: number,
  bezettingsgraad_override?: number,
  nachtprijs_override?: number,
): Promise<{ bezettingsgraad: number; nachtprijs: number; bron: string }> {
  const apiKey = process.env.AIRROI_API_KEY
  const defaults = MOCK_MARKTDATA[regio]

  if (apiKey && apiKey !== 'your_airroi_api_key_here') {
    const url = new URL(`${AIRROI_BASE}/calculator/estimate`)
    url.searchParams.set('address', adres)
    url.searchParams.set('bedrooms', String(bedrooms))
    url.searchParams.set('baths', String(baths))
    url.searchParams.set('guests', String(guests))
    url.searchParams.set('currency', 'native')

    console.log(`[AirROI] GET ${url.toString()}`)

    try {
      const response = await fetch(url.toString(), {
        headers: { 'x-api-key': apiKey },
        signal: AbortSignal.timeout(8000),
      })

      console.log(`[AirROI] HTTP status: ${response.status}`)

      if (response.ok) {
        const data = await response.json()
        console.log('[AirROI] Response body:', JSON.stringify(data))

        // Accepteer beide mogelijke veldnamen voor bezettingsgraad en ADR
        const rawBezetting = data.occupancy_rate ?? data.occupancy ?? data.occupancyRate
        const rawNachtprijs = data.adr ?? data.average_daily_rate ?? data.averageDailyRate ?? data.avg_nightly_rate

        if (rawBezetting == null || rawNachtprijs == null) {
          console.warn('[AirROI] Verwachte velden ontbreken in response')
          console.warn('[AirROI] Beschikbare velden:', Object.keys(data).join(', '))
        } else {
          // Bezettingsgraad: normaliseer naar 0-1 als de API een percentage geeft
          const bezettingsgraad = bezettingsgraad_override
            ?? (rawBezetting > 1 ? rawBezetting / 100 : rawBezetting)
          const nachtprijs = nachtprijs_override ?? rawNachtprijs

          if (isNaN(bezettingsgraad) || isNaN(nachtprijs)) {
            console.warn('[AirROI] Velden aanwezig maar NaN na conversie:', { rawBezetting, rawNachtprijs })
          } else {
            console.log(`[AirROI] OK — bezetting: ${bezettingsgraad}, nachtprijs: ${nachtprijs}`)
            return { bezettingsgraad, nachtprijs, bron: 'AirROI API' }
          }
        }
      } else {
        const body = await response.text().catch(() => '(geen body)')
        console.error(`[AirROI] Foutresponse ${response.status}: ${body.slice(0, 300)}`)
      }
    } catch (err) {
      console.error('[AirROI] Verzoek mislukt:', err instanceof Error ? err.message : String(err))
    }

    return {
      bezettingsgraad: bezettingsgraad_override ?? defaults.bezettingsgraad,
      nachtprijs: nachtprijs_override ?? defaults.nachtprijs,
      bron: 'AirROI API (schatting op basis van regio)',
    }
  }

  console.log(`[AirROI] Geen API-sleutel — regionale schatting voor ${regio}`)
  return {
    bezettingsgraad: bezettingsgraad_override ?? defaults.bezettingsgraad,
    nachtprijs: nachtprijs_override ?? defaults.nachtprijs,
    bron: 'Regionale marktschatting (AirROI API-sleutel niet geconfigureerd)',
  }
}

export async function POST(request: NextRequest) {
  let body: AnalyseInput
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Ongeldige JSON invoer' }, { status: 400 })
  }

  const {
    adres, aankoopprijs, meubilair,
    bedrooms = 2, baths = 1, guests = 4,
    bezettingsgraad_override, nachtprijs_override,
  } = body
  console.log(`[Analyse] Verzoek ontvangen — adres: "${adres}", prijs: ${aankoopprijs}, bedrooms: ${bedrooms}, baths: ${baths}, guests: ${guests}`)

  if (!adres || typeof adres !== 'string' || adres.trim().length < 5) {
    return NextResponse.json(
      { error: 'Voer een geldig adres in (minimaal 5 tekens)' },
      { status: 400 },
    )
  }
  if (!aankoopprijs || aankoopprijs < 50_000 || aankoopprijs > 10_000_000) {
    return NextResponse.json(
      { error: 'Aankoopprijs moet tussen €50.000 en €10.000.000 liggen' },
      { status: 400 },
    )
  }

  try {
    console.log('[Analyse] Stap 1: geocoding…')
    const geocode = await geocodeerAdres(adres.trim())
    console.log(`[Analyse] Geocode OK — regio: ${geocode.regio}, gemeente: ${geocode.gemeente}`)

    console.log('[Analyse] Stap 2: marktdata ophalen…')
    const marktdata = await haalMarktData(
      geocode.regio,
      adres.trim(),
      bedrooms,
      baths,
      guests,
      bezettingsgraad_override,
      nachtprijs_override,
    )
    console.log(`[Analyse] Marktdata — bezetting: ${marktdata.bezettingsgraad}, nachtprijs: ${marktdata.nachtprijs}, bron: ${marktdata.bron}`)

    console.log('[Analyse] Stap 3: yield-berekening…')
    const vergunningskosten = getVergunningskosten(geocode.regio)
    const yieldResult = berekenYieldMetVergunning(
      {
        aankoopprijs,
        regio: geocode.regio,
        bezettingsgraad: marktdata.bezettingsgraad,
        gemiddelde_nachtprijs: marktdata.nachtprijs,
        meubilair,
      },
      vergunningskosten,
    )
    console.log(`[Analyse] Yield — bruto: ${(yieldResult.bruto_yield * 100).toFixed(2)}%, NOI: €${yieldResult.netto_operationele_inkomsten.toFixed(0)}`)

    console.log('[Analyse] Stap 4: juridische analyse…')
    const legalResult = analyseerJuridisch(
      geocode.regio,
      geocode.gemeente,
      yieldResult.bruto_yield,
    )
    console.log(`[Analyse] Legal — weighted_total: ${legalResult.weighted_total}, knock-out: ${legalResult.knock_out_warning ?? 'geen'}`)

    const risico_gecorrigeerde_yield =
      yieldResult.bruto_yield + legalResult.risico_aanpassing

    const advies = bepaalAdvies(legalResult, risico_gecorrigeerde_yield)
    console.log(`[Analyse] Advies: ${advies.verdict} (risico-gecorrigeerde yield: ${(risico_gecorrigeerde_yield * 100).toFixed(2)}%)`)

    const terugverdientijd =
      yieldResult.netto_operationele_inkomsten > 0
        ? yieldResult.totale_investering / yieldResult.netto_operationele_inkomsten
        : null

    const analyseResult: AnalyseResult = {
      adres: adres.trim(),
      aankoopprijs,
      yield: yieldResult,
      legal: legalResult,
      advies,
      marktdata: {
        bezettingsgraad: marktdata.bezettingsgraad,
        gemiddelde_nachtprijs: marktdata.nachtprijs,
        bron: marktdata.bron,
      },
      risico_gecorrigeerde_yield,
      terugverdientijd,
      gegenereerd_op: new Date().toISOString(),
    }

    console.log('[Analyse] Klaar — resultaat verstuurd')
    return NextResponse.json(analyseResult)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[Analyse] Fout tijdens verwerking:', message)
    if (error instanceof Error && error.stack) {
      console.error('[Analyse] Stack trace:', error.stack)
    }
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
