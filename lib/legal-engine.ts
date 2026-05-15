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

// Base score for Andalucia per municipal JSON metadata
const ANDALUCIA_BASE_SCORE = 6.35

const REGION_NAMES: Record<RegionKey, string> = {
  comunidad_valenciana: 'Comunitat Valenciana',
  andalucia:            'Andalusia',
  islas_baleares:       'Balearic Islands',
  murcia:               'Murcia',
  canarias:             'Canary Islands',
}

const NEUTRAL_SCORE  = 5.0
const RISK_FACTOR    = 0.006

// Map normalised municipality input to JSON key
const MUNICIPALITY_ALIASES: Record<string, string> = {
  malaga:          'malaga_stad',
  'malaga stad':   'malaga_stad',
  málaga:          'malaga_stad',
  'málaga stad':   'malaga_stad',
  marbella:        'marbella',
  estepona:        'estepona',
  fuengirola:      'fuengirola',
  mijas:           'mijas',
  torremolinos:    'torremolinos',
  benalmadena:     'benalmadena',
  benalmádena:     'benalmadena',
  nerja:           'nerja',
  sevilla:         'sevilla',
  seville:         'sevilla',
}

// Map Dutch status values to English
const STATUS_EN: Record<string, string> = {
  gesloten:     'closed',
  saturatie_cap: 'saturation cap',
  beperkt:      'restricted',
  open:         'open',
}

function normalise(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
}

function findMunicipalKey(municipality: string): string | null {
  const norm = normalise(municipality)
  if (MUNICIPALITY_ALIASES[norm]) return MUNICIPALITY_ALIASES[norm]
  for (const [key, data] of Object.entries(municipalData.gemeenten)) {
    if (
      normalise(key).includes(norm) ||
      norm.includes(normalise(key)) ||
      normalise(data.common_name).includes(norm) ||
      norm.includes(normalise(data.common_name))
    ) {
      return key
    }
  }
  return null
}

function findMunicipalRestriction(
  restrictions: MunicipalRestriction[],
  municipality: string,
): MunicipalRestriction | null {
  const norm = municipality.toLowerCase().trim()
  return (
    restrictions.find((r) =>
      r.municipality.toLowerCase().includes(norm) ||
      norm.includes(r.municipality.toLowerCase()),
    ) ?? null
  )
}

export function analyzeLegal(
  regio: RegionKey,
  municipality: string,
  gross_yield: number,
): LegalResult {
  const regionData = db.regions[regio]
  let weighted_total = regionData.weighted_total

  let municipal_score: number | null         = null
  let municipal_status: string | null        = null
  let municipal_name: string | null          = null
  let knock_out_warning: string | null       = null
  let saturation_warning: string | null      = null
  let municipal_axes_adjusted               = false

  // Deep-copy regional risk axes so we never mutate the JSON
  const risk_axes: Record<string, RiskAxis> = Object.fromEntries(
    Object.entries(regionData.risk_axes).map(([k, v]) => [k, { ...v }]),
  )

  if (regio === 'andalucia') {
    const key = findMunicipalKey(municipality)
    if (key) {
      const mData = municipalData.gemeenten[key as keyof typeof municipalData.gemeenten]
      if (mData) {
        municipal_name   = mData.common_name
        municipal_status = STATUS_EN[mData.huidige_status] ?? mData.huidige_status

        // Municipality score: base + modifier, clamped to [1.0, 10.0]
        const rawScore = ANDALUCIA_BASE_SCORE + mData.score_modificator
        municipal_score = Math.min(10.0, Math.max(1.0, rawScore))
        weighted_total  = municipal_score

        // ── Axis 1: license obtainability ─────────────────────────────────
        const statusScoreMap: Record<string, number> = {
          gesloten:      10,
          saturatie_cap:  8,
          beperkt:        7,
        }
        if (mData.huidige_status in statusScoreMap) {
          risk_axes['vergunning_verkrijgbaarheid'] = {
            ...risk_axes['vergunning_verkrijgbaarheid'],
            score: statusScoreMap[mData.huidige_status],
          }
          municipal_axes_adjusted = true
        } else if (mData.huidige_status === 'open' && mData.score_modificator > 0) {
          risk_axes['vergunning_verkrijgbaarheid'] = {
            ...risk_axes['vergunning_verkrijgbaarheid'],
            score: 6,
          }
          municipal_axes_adjusted = true
        }

        // ── Axis 2: regulatory stability (political trajectory) ───────────
        const politiekeRichting = (mData as Record<string, unknown>).politieke_richting
        if (politiekeRichting === 'verstrengend') {
          risk_axes['regelgeving_stabiliteit'] = {
            ...risk_axes['regelgeving_stabiliteit'],
            score: 8,
          }
          municipal_axes_adjusted = true
        } else if (politiekeRichting === 'versoepelend') {
          risk_axes['regelgeving_stabiliteit'] = {
            ...risk_axes['regelgeving_stabiliteit'],
            score: 3,
          }
          municipal_axes_adjusted = true
        }

        // ── Knock-out: closed status ───────────────────────────────────────
        if (mData.huidige_status === 'gesloten') {
          const note = (mData as Record<string, unknown>).politieke_notitie as string | undefined
          knock_out_warning =
            `CLOSED: ${mData.common_name} is closed to new STR registrations. ` +
            (note ?? 'No new licences are being granted.')
        }

        // ── Saturation warning ─────────────────────────────────────────────
        if (mData.huidige_status === 'saturatie_cap') {
          const openDistricts: string[] = Array.isArray(mData.wijken?.open)
            ? (mData.wijken.open as string[])
            : []
          saturation_warning =
            `SATURATION CAP: ${mData.common_name} has an active saturation limit. ` +
            (openDistricts.length > 0
              ? `Only open districts are viable: ${openDistricts.slice(0, 2).join('; ')}.`
              : 'A district check is required — contact the local authority.')
        }
      }
    }
  }

  // Fallback: check knowledge-base municipal restrictions
  if (!knock_out_warning) {
    const restriction = findMunicipalRestriction(
      regionData.municipal_restrictions,
      municipality,
    )
    if (restriction && (restriction.status === 'moratorium' || restriction.status === 'verbod')) {
      const type = restriction.status === 'verbod' ? 'BAN' : 'MORATORIUM'
      knock_out_warning = `${type} in ${restriction.municipality}: ${restriction.description}`
    }
  }

  const risk_adjustment = (NEUTRAL_SCORE - weighted_total) * RISK_FACTOR

  return {
    regio,
    region_name: REGION_NAMES[regio],
    municipality,
    weighted_total,
    license_name:        regionData.license_name,
    license_cost_eur_min: regionData.license_cost_eur_min,
    transfer_on_sale:    regionData.transfer_on_sale,
    knock_out_warning,
    saturation_warning,
    risk_adjustment,
    risk_axes,
    municipal_score,
    municipal_status,
    municipal_name,
    municipal_axes_adjusted,
  }
}

export function getRegionName(regio: RegionKey): string {
  return REGION_NAMES[regio]
}

export function getLicenseCosts(regio: RegionKey): number {
  return db.regions[regio].license_cost_eur_min
}
