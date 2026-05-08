import type { Verdict, AdviesResult, LegalResult } from '@/types'

const REGIO_NAMEN_NL: Record<string, string> = {
  comunidad_valenciana: 'de Comunitat Valenciana',
  andalucia: 'Andalusië',
  islas_baleares: 'de Balearen',
  murcia: 'Murcia',
  canarias: 'de Canarische Eilanden',
}

function bepaalVerdictMatrix(
  weighted_total: number,
  bruto_yield: number,
): Verdict {
  const yieldPct = bruto_yield * 100

  if (weighted_total <= 5.5) {
    if (yieldPct >= 6) return 'KOPEN'
    if (yieldPct >= 4) return 'NEUTRAAL'
    return 'NIET KOPEN'
  }

  if (weighted_total <= 7.5) {
    if (yieldPct >= 4) return 'NEUTRAAL'
    return 'NIET KOPEN'
  }

  // weighted_total > 7.5
  if (yieldPct >= 6) return 'NEUTRAAL'
  return 'NIET KOPEN'
}

function stelUitleg(
  verdict: Verdict,
  legal: LegalResult,
  risico_gecorrigeerde_yield: number,
  heeft_knock_out: boolean,
): string {
  const regio = REGIO_NAMEN_NL[legal.regio] ?? legal.regio
  const yieldPct = (risico_gecorrigeerde_yield * 100).toFixed(1)
  const risicoScore = legal.weighted_total.toFixed(1)

  if (heeft_knock_out) {
    return `Vanwege een actief moratorium of verbod in ${legal.gemeente} is het maximale advies NEUTRAAL, ongeacht het rendement. Raadpleeg een lokale jurist voor de actuele vergunningsstatus.`
  }

  switch (verdict) {
    case 'KOPEN':
      return `De combinatie van een aantrekkelijk risico-gecorrigeerd rendement van ${yieldPct}% en een relatief gunstig juridisch klimaat in ${regio} (risicoscore ${risicoScore}/10) maakt dit een interessante investeringskans. Verifieer de vergunningsstatus lokaal vóór aankoop.`
    case 'NEUTRAAL':
      if (legal.weighted_total > 7.5) {
        return `Het juridisch risico in ${regio} is hoog (score ${risicoScore}/10), wat de potentiële rendementen sterk beïnvloedt. Een risico-gecorrigeerd rendement van ${yieldPct}% rechtvaardigt geen koopadvies zonder grondige juridische due diligence.`
      }
      return `Het risico-gecorrigeerd rendement van ${yieldPct}% in ${regio} biedt matige perspectieven. Verdiep u in de lokale vergunningsmarkt en overweeg een second opinion van een Spaanse jurist voordat u een beslissing neemt.`
    case 'NIET KOPEN':
      return `Het risico-gecorrigeerd rendement van ${yieldPct}% is te laag in verhouding tot het juridisch risico in ${regio} (score ${risicoScore}/10). Op basis van de huidige cijfers wegen de risico's niet op tegen het verwachte rendement.`
  }
}

export function bepaalAdvies(
  legal: LegalResult,
  risico_gecorrigeerde_yield: number,
): AdviesResult {
  let verdict = bepaalVerdictMatrix(
    legal.weighted_total,
    risico_gecorrigeerde_yield,
  )

  const heeft_knock_out = legal.knock_out_warning !== null
  if (heeft_knock_out && verdict === 'KOPEN') {
    verdict = 'NEUTRAAL'
  }

  const uitleg = stelUitleg(verdict, legal, risico_gecorrigeerde_yield, heeft_knock_out)

  return {
    verdict,
    uitleg,
    risico_aanpassing_pp: legal.risico_aanpassing * 100,
  }
}
