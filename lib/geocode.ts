import type { GeocodeResult, RegionKey } from '@/types'

const REGION_MAP: Record<string, RegionKey> = {
  'valencian community':        'comunidad_valenciana',
  'comunitat valenciana':       'comunidad_valenciana',
  'comunidad valenciana':       'comunidad_valenciana',
  'valencia':                   'comunidad_valenciana',
  'valenciaanse gemeenschap':   'comunidad_valenciana',
  'communauté valencienne':     'comunidad_valenciana',
  'andalusia':                  'andalucia',
  'andalucía':                  'andalucia',
  'andalucia':                  'andalucia',
  'andalusië':                  'andalucia',
  'andalousie':                 'andalucia',
  'balearic islands':           'islas_baleares',
  'illes balears':              'islas_baleares',
  'islas baleares':             'islas_baleares',
  'baleares':                   'islas_baleares',
  'balearen':                   'islas_baleares',
  'mallorca':                   'islas_baleares',
  'ibiza':                      'islas_baleares',
  'menorca':                    'islas_baleares',
  'region of murcia':           'murcia',
  'región de murcia':           'murcia',
  'murcia':                     'murcia',
  'canary islands':             'canarias',
  'canarias':                   'canarias',
  'islas canarias':             'canarias',
  'kanarische inseln':          'canarias',
  'canarische eilanden':        'canarias',
  'tenerife':                   'canarias',
  'gran canaria':               'canarias',
  'lanzarote':                  'canarias',
  'fuerteventura':              'canarias',
}

const REGION_NAMES: Record<RegionKey, string> = {
  comunidad_valenciana: 'Comunitat Valenciana',
  andalucia:            'Andalusia',
  islas_baleares:       'Balearic Islands',
  murcia:               'Murcia',
  canarias:             'Canary Islands',
}

function normalise(s: string): string {
  return s.toLowerCase().trim().normalize('NFD').replace(/[̀-ͯ]/g, '')
}

export function mapStateToRegion(state: string): RegionKey | null {
  const norm = normalise(state)
  for (const [key, region] of Object.entries(REGION_MAP)) {
    const nkey = normalise(key)
    if (norm.includes(nkey) || nkey.includes(norm)) return region
  }
  return null
}

export function extractMunicipality(address: Record<string, string>): string {
  return (
    address.city ||
    address.town ||
    address.village ||
    address.municipality ||
    address.county ||
    'Unknown'
  )
}

export async function geocodeAddress(address: string): Promise<GeocodeResult> {
  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.searchParams.set('q', address)
  url.searchParams.set('format', 'json')
  url.searchParams.set('addressdetails', '1')
  url.searchParams.set('limit', '1')
  url.searchParams.set('countrycodes', 'es')

  const response = await fetch(url.toString(), {
    headers: {
      'User-Agent':      'Mijndroomhuis/1.0 (contact@mijndroomhuis.nl)',
      'Accept-Language': 'nl,en',
    },
    next: { revalidate: 3600 },
  })

  if (!response.ok) {
    throw new Error(`Geocoding service unavailable (status ${response.status})`)
  }

  const results = await response.json()

  if (!results || results.length === 0) {
    throw new Error(
      'Address not found in Spain. Please check the address and try again.',
    )
  }

  const result  = results[0]
  const addr    = result.address as Record<string, string>
  const state   = addr.state || addr.region || ''
  const regio   = mapStateToRegion(state)

  if (!regio) {
    throw new Error(
      `Region '${state || 'unknown'}' is outside the supported Spanish regions (Comunitat Valenciana, Andalusia, Balearic Islands, Murcia, Canary Islands).`,
    )
  }

  return {
    regio,
    region_name: REGION_NAMES[regio],
    municipality: extractMunicipality(addr),
    lat: parseFloat(result.lat),
    lon: parseFloat(result.lon),
  }
}
