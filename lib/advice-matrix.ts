import type { Verdict, AdviceResult, LegalResult } from '@/types'

const REGION_NAMES_EN: Record<string, string> = {
  comunidad_valenciana: 'the Comunitat Valenciana',
  andalucia:            'Andalusia',
  islas_baleares:       'the Balearic Islands',
  murcia:               'Murcia',
  canarias:             'the Canary Islands',
}

function determineVerdictMatrix(
  weighted_total: number,
  gross_yield: number,
): Verdict {
  const yieldPct = gross_yield * 100

  if (weighted_total <= 5.5) {
    if (yieldPct >= 6) return 'BUY'
    if (yieldPct >= 4) return 'NEUTRAL'
    return 'DO NOT BUY'
  }

  if (weighted_total <= 7.5) {
    if (yieldPct >= 4) return 'NEUTRAL'
    return 'DO NOT BUY'
  }

  // weighted_total > 7.5
  if (yieldPct >= 6) return 'NEUTRAL'
  return 'DO NOT BUY'
}

function buildExplanation(
  verdict: Verdict,
  legal: LegalResult,
  risk_adjusted_yield: number,
  has_knock_out: boolean,
): string {
  const region    = REGION_NAMES_EN[legal.regio] ?? legal.regio
  const yieldPct  = (risk_adjusted_yield * 100).toFixed(1)
  const riskScore = legal.weighted_total.toFixed(1)

  if (has_knock_out) {
    return `Due to an active moratorium or ban in ${legal.municipality}, the maximum recommendation is NEUTRAL regardless of yield. Consult a local lawyer for the current licence status.`
  }

  switch (verdict) {
    case 'BUY':
      return `The combination of an attractive risk-adjusted yield of ${yieldPct}% and a relatively favourable regulatory climate in ${region} (risk score ${riskScore}/10) makes this a compelling investment opportunity. Verify the licence status locally before purchasing.`
    case 'NEUTRAL':
      if (legal.weighted_total > 7.5) {
        return `The legal risk in ${region} is high (score ${riskScore}/10), which significantly impacts potential returns. A risk-adjusted yield of ${yieldPct}% does not justify a buy recommendation without thorough legal due diligence.`
      }
      return `The risk-adjusted yield of ${yieldPct}% in ${region} offers moderate prospects. Investigate the local licence market further and consider a second opinion from a Spanish lawyer before making a decision.`
    case 'DO NOT BUY':
      return `The risk-adjusted yield of ${yieldPct}% is too low relative to the legal risk in ${region} (score ${riskScore}/10). Based on current figures, the risks do not justify the expected return.`
  }
}

export function determineAdvice(
  legal: LegalResult,
  risk_adjusted_yield: number,
): AdviceResult {
  let verdict = determineVerdictMatrix(legal.weighted_total, risk_adjusted_yield)

  const has_knock_out = legal.knock_out_warning !== null
  if (has_knock_out && verdict === 'BUY') {
    verdict = 'NEUTRAL'
  }

  const explanation = buildExplanation(verdict, legal, risk_adjusted_yield, has_knock_out)

  return {
    verdict,
    explanation,
    risk_adjustment_pp: legal.risk_adjustment * 100,
  }
}
