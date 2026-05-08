import knowledgeBase from '@/data/str_legal_knowledge.json'
import municipalData from '@/data/str_andalucia_municipal_phase1.json'
import type {
  RegionKey,
  LegalResult,
  LegalKnowledgeBase,
  MunicipalRestriction,
  RiskAxis,
} from '@/types'

const db = knowledgeBase as LegalKnowledgeBase

// Base score voor Andalucia per metadata in municipal JSON
const ANDALUCIA_BASE_SCORE = 6.35

const REGIO_NAMEN: Record<RegionKey, string> = {
  comunidad_valenciana: 'Comunitat Valenciana',
  andalucia: 'Andalusië',
  islas_baleares: 'Balearen',
  murcia: 'Murcia',
  canarias: 'Canarische Eilanden',
}

const NEUTRALE_SCORE = 5.0
const RISICO_FACTOR = 0.006

// Gemeentenamen die overeenkomen met sleutels in de municipale JSON
const GEMEENTE_ALIASSEN: Record<string, string> = {
  malaga: 'malaga_stad',
  'malaga stad': 'malaga_stad',
  málaga: 'malaga_stad',
  'málaga stad': 'malaga_stad',
  marbella: 'marbella',
  estepona: 'estepona',
  fuengirola: 'fuengirola',
  mijas: 'mijas',
  torremolinos: 'torremolinos',
  benalmadena: 'benalmadena',
  benalmádena: 'benalmadena',
  nerja: 'nerja',
  sevilla: 'sevilla',
  seville: 'sevilla',
}

function normaliseer(naam: string): string {
  return naam
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
}

function vindMunicipalSleutel(gemeente: string): string | null {
  const genorm = normaliseer(gemeente)
  // Directe alias-match
  if (GEMEENTE_ALIASSEN[genorm]) return GEMEENTE_ALIASSEN[genorm]
  // Gedeeltelijke match op sleutel of common_name
  for (const [sleutel, data] of Object.entries(municipalData.gemeenten)) {
    if (
      normaliseer(sleutel).includes(genorm) ||
      genorm.includes(normaliseer(sleutel)) ||
      normaliseer(data.common_name).includes(genorm) ||
      genorm.includes(normaliseer(data.common_name))
    ) {
      return sleutel
    }
  }
  return null
}

function normaliseerGemeente(naam: string): string {
  return naam.toLowerCase().trim()
}

function vindGemeenteBeperking(
  restrictions: MunicipalRestriction[],
  gemeente: string,
): MunicipalRestriction | null {
  const genormaliseerd = normaliseerGemeente(gemeente)
  return (
    restrictions.find((r) =>
      normaliseerGemeente(r.municipality).includes(genormaliseerd) ||
      genormaliseerd.includes(normaliseerGemeente(r.municipality)),
    ) ?? null
  )
}

export function analyseerJuridisch(
  regio: RegionKey,
  gemeente: string,
  bruto_yield: number,
): LegalResult {
  const regionData = db.regions[regio]
  let weighted_total = regionData.weighted_total

  // Gemeentelijke risicoscore (alleen voor Andalucia)
  let gemeente_score: number | null = null
  let gemeente_status: string | null = null
  let gemeente_naam: string | null = null
  let knock_out_warning: string | null = null
  let saturatie_warning: string | null = null
  let gemeente_axes_aangepast = false

  // Start met een diepe kopie van de regionale risk_axes
  const risk_axes: Record<string, RiskAxis> = Object.fromEntries(
    Object.entries(regionData.risk_axes).map(([k, v]) => [k, { ...v }]),
  )

  if (regio === 'andalucia') {
    const sleutel = vindMunicipalSleutel(gemeente)
    if (sleutel) {
      const gemeenteData = municipalData.gemeenten[sleutel as keyof typeof municipalData.gemeenten]
      if (gemeenteData) {
        gemeente_naam = gemeenteData.common_name
        gemeente_status = gemeenteData.huidige_status

        // Bereken gemeente_score: basiscore + modificator, begrensd op [1.0, 10.0]
        const rawScore = ANDALUCIA_BASE_SCORE + gemeenteData.score_modificator
        gemeente_score = Math.min(10.0, Math.max(1.0, rawScore))

        // Overschrijf weighted_total met gemeentescore voor risico-berekening
        weighted_total = gemeente_score

        // ── As 1: vergunning_verkrijgbaarheid (entry barrier) ──────────────
        // Overschrijven op basis van huidige_status
        const statusScoreMap: Record<string, number> = {
          gesloten:     10,
          saturatie_cap: 8,
          beperkt:       7,
        }
        if (gemeenteData.huidige_status in statusScoreMap) {
          risk_axes['vergunning_verkrijgbaarheid'] = {
            ...risk_axes['vergunning_verkrijgbaarheid'],
            score: statusScoreMap[gemeenteData.huidige_status],
          }
          gemeente_axes_aangepast = true
        } else if (
          gemeenteData.huidige_status === 'open' &&
          gemeenteData.score_modificator > 0
        ) {
          risk_axes['vergunning_verkrijgbaarheid'] = {
            ...risk_axes['vergunning_verkrijgbaarheid'],
            score: 6,
          }
          gemeente_axes_aangepast = true
        }
        // open met modificator <= 0 → regionale score behouden (geen override)

        // ── As 2: regelgeving_stabiliteit (political trajectory) ───────────
        // Overschrijven op basis van politieke_richting
        const politiekeRichting = (gemeenteData as Record<string, unknown>).politieke_richting
        if (politiekeRichting === 'verstrengend') {
          risk_axes['regelgeving_stabiliteit'] = {
            ...risk_axes['regelgeving_stabiliteit'],
            score: 8,
          }
          gemeente_axes_aangepast = true
        } else if (politiekeRichting === 'versoepelend') {
          risk_axes['regelgeving_stabiliteit'] = {
            ...risk_axes['regelgeving_stabiliteit'],
            score: 3,
          }
          gemeente_axes_aangepast = true
        }
        // stabiel → regionale score behouden (geen override)

        // ── Knock-out bij gesloten status ──────────────────────────────────
        if (gemeenteData.huidige_status === 'gesloten') {
          const notitie = (gemeenteData as Record<string, unknown>).politieke_notitie as string | undefined
          knock_out_warning =
            `GESLOTEN: ${gemeenteData.common_name} staat gesloten voor nieuwe STR-registraties. ` +
            (notitie ? notitie : 'Nieuwe vergunningen worden niet verleend.')
        }

        // ── Saturatiewaarschuwing ──────────────────────────────────────────
        if (gemeenteData.huidige_status === 'saturatie_cap') {
          const openWijken: string[] = Array.isArray(gemeenteData.wijken?.open)
            ? (gemeenteData.wijken.open as string[])
            : []
          saturatie_warning =
            `SATURATIE CAP: ${gemeenteData.common_name} heeft een saturatielimiet. ` +
            (openWijken.length > 0
              ? `Alleen in open wijken mogelijk: ${openWijken.slice(0, 2).join('; ')}.`
              : 'Wijkcheck vereist — neem contact op met de gemeente.')
        }
      }
    }
  }

  // Fallback: check bestaande municipal_restrictions uit knowledge base
  if (!knock_out_warning) {
    const gemeenteBeperking = vindGemeenteBeperking(
      regionData.municipal_restrictions,
      gemeente,
    )
    if (
      gemeenteBeperking &&
      (gemeenteBeperking.status === 'moratorium' ||
        gemeenteBeperking.status === 'verbod')
    ) {
      const type =
        gemeenteBeperking.status === 'verbod' ? 'VERBOD' : 'MORATORIUM'
      knock_out_warning = `${type} in ${gemeenteBeperking.municipality}: ${gemeenteBeperking.description}`
    }
  }

  const risico_aanpassing = (NEUTRALE_SCORE - weighted_total) * RISICO_FACTOR

  return {
    regio,
    regio_naam: REGIO_NAMEN[regio],
    gemeente,
    weighted_total,
    license_name: regionData.license_name,
    license_cost_eur_min: regionData.license_cost_eur_min,
    transfer_on_sale: regionData.transfer_on_sale,
    knock_out_warning,
    saturatie_warning,
    risico_aanpassing,
    risk_axes,
    gemeente_score,
    gemeente_status,
    gemeente_naam,
    gemeente_axes_aangepast,
  }
}

export function getRegioNaam(regio: RegionKey): string {
  return REGIO_NAMEN[regio]
}

export function getVergunningskosten(regio: RegionKey): number {
  return db.regions[regio].license_cost_eur_min
}
