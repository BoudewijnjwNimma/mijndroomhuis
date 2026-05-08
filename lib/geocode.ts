import type { GeocodeResult, RegionKey } from '@/types'

const REGIO_MAP: Record<string, RegionKey> = {
  'valencian community': 'comunidad_valenciana',
  'comunitat valenciana': 'comunidad_valenciana',
  'comunidad valenciana': 'comunidad_valenciana',
  'valencia': 'comunidad_valenciana',
  'valenciaanse gemeenschap': 'comunidad_valenciana',
  'communauté valencienne': 'comunidad_valenciana',
  'andalusia': 'andalucia',
  'andalucía': 'andalucia',
  'andalucia': 'andalucia',
  'andalusië': 'andalucia',
  'andalousie': 'andalucia',
  'balearic islands': 'islas_baleares',
  'illes balears': 'islas_baleares',
  'islas baleares': 'islas_baleares',
  'baleares': 'islas_baleares',
  'balearen': 'islas_baleares',
  'mallorca': 'islas_baleares',
  'ibiza': 'islas_baleares',
  'menorca': 'islas_baleares',
  'region of murcia': 'murcia',
  'región de murcia': 'murcia',
  'murcia': 'murcia',
  'canary islands': 'canarias',
  'canarias': 'canarias',
  'islas canarias': 'canarias',
  'kanarische inseln': 'canarias',
  'canarische eilanden': 'canarias',
  'tenerife': 'canarias',
  'gran canaria': 'canarias',
  'lanzarote': 'canarias',
  'fuerteventura': 'canarias',
}

const REGIO_NAMEN: Record<RegionKey, string> = {
  comunidad_valenciana: 'Comunitat Valenciana',
  andalucia: 'Andalusië',
  islas_baleares: 'Balearen',
  murcia: 'Murcia',
  canarias: 'Canarische Eilanden',
}

function normaliseer(s: string): string {
  return s.toLowerCase().trim().normalize('NFD').replace(/[̀-ͯ]/g, '')
}

export function mapStateToRegio(state: string): RegionKey | null {
  const normalized = normaliseer(state)
  for (const [key, regio] of Object.entries(REGIO_MAP)) {
    const nkey = normaliseer(key)
    if (normalized.includes(nkey) || nkey.includes(normalized)) {
      return regio
    }
  }
  return null
}

export function extractGemeente(address: Record<string, string>): string {
  return (
    address.city ||
    address.town ||
    address.village ||
    address.municipality ||
    address.county ||
    'Onbekend'
  )
}

export async function geocodeerAdres(adres: string): Promise<GeocodeResult> {
  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.searchParams.set('q', adres)
  url.searchParams.set('format', 'json')
  url.searchParams.set('addressdetails', '1')
  url.searchParams.set('limit', '1')
  url.searchParams.set('countrycodes', 'es')

  const response = await fetch(url.toString(), {
    headers: {
      'User-Agent': 'Mijndroomhuis/1.0 (contact@mijndroomhuis.nl)',
      'Accept-Language': 'nl,en',
    },
    next: { revalidate: 3600 },
  })

  if (!response.ok) {
    throw new Error(`Geocoding-dienst niet bereikbaar (status ${response.status})`)
  }

  const results = await response.json()

  if (!results || results.length === 0) {
    throw new Error(
      'Adres niet gevonden in Spanje. Controleer het adres en probeer opnieuw.',
    )
  }

  const result = results[0]
  const address = result.address as Record<string, string>
  const state = address.state || address.region || ''
  const regio = mapStateToRegio(state)

  if (!regio) {
    throw new Error(
      `Regio '${state || 'onbekend'}' valt buiten de ondersteunde Spaanse regio's (Comunitat Valenciana, Andalusië, Balearen, Murcia, Canarische Eilanden).`,
    )
  }

  return {
    regio,
    regio_naam: REGIO_NAMEN[regio],
    gemeente: extractGemeente(address),
    lat: parseFloat(result.lat),
    lon: parseFloat(result.lon),
  }
}
