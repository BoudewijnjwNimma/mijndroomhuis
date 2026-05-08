'use client'

import { useState, useRef } from 'react'
import dynamic from 'next/dynamic'
import type { AnalyseResult, Verdict } from '@/types'

type Fase = 'formulier' | 'laden' | 'gate' | 'resultaat'

const PDFExportKnop = dynamic(
  () => import('@/app/components/PDFExportKnop'),
  { ssr: false, loading: () => null },
)

// ─── helpers ─────────────────────────────────────────────────────────────────

function num(n: unknown): n is number {
  return typeof n === 'number' && isFinite(n)
}

function formatEuro(n: unknown): string {
  if (!num(n)) return '—'
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(n)
}

function formatPct(n: unknown, decimalen = 1): string {
  if (!num(n)) return '—'
  return `${(n * 100).toFixed(decimalen)}%`
}

function formatGetal(n: unknown, decimalen = 1): string {
  if (!num(n)) return '—'
  return n.toFixed(decimalen)
}

const VERDICT_STYLES: Record<Verdict, { bg: string; text: string; border: string }> = {
  KOPEN:       { bg: 'bg-brand-green',      text: 'text-white', border: 'border-brand-green' },
  NEUTRAAL:    { bg: 'bg-brand-blue',       text: 'text-white', border: 'border-brand-blue' },
  'NIET KOPEN':{ bg: 'bg-brand-terracotta', text: 'text-white', border: 'border-brand-terracotta' },
}

function risicoKleur(score: number): string {
  if (score <= 4) return 'bg-brand-green'
  if (score <= 7) return 'bg-brand-blue'
  return 'bg-brand-terracotta'
}

function risicoTekstKleur(score: number): string {
  if (score <= 4) return 'text-brand-green'
  if (score <= 7) return 'text-brand-blue'
  return 'text-brand-terracotta'
}

// ─── sub-componenten ──────────────────────────────────────────────────────────

function VerdictBadge({ verdict }: { verdict: Verdict }) {
  const s = VERDICT_STYLES[verdict] ?? VERDICT_STYLES['NEUTRAAL']
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-bold tracking-wide ${s.bg} ${s.text}`}>
      {verdict}
    </span>
  )
}

function KerncijferRij({
  label,
  waarde,
  kleur,
  groot,
}: {
  label: string
  waarde: string
  kleur?: string
  groot?: boolean
}) {
  return (
    <div className="flex justify-between items-center py-1.5 border-b border-brand-sand last:border-0">
      <span className="text-brand-muted text-sm">{label}</span>
      <span className={`font-semibold text-sm ${kleur ?? 'text-brand-dark'} ${groot ? 'text-base' : ''}`}>
        {waarde}
      </span>
    </div>
  )
}

function RisicoAs({ label, score }: { label: string; score: number }) {
  const pct = (score / 10) * 100
  return (
    <div className="mb-3">
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs text-brand-muted">{label}</span>
        <span className={`text-xs font-bold ${risicoTekstKleur(score)}`}>{score}/10</span>
      </div>
      <div className="h-2 bg-brand-lightblue rounded-full overflow-hidden">
        <div
          className={`h-2 rounded-full transition-all duration-500 ${risicoKleur(score)}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

function Spinner() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-12">
      <div className="w-12 h-12 border-4 border-brand-lightgreen border-t-brand-green rounded-full animate-spin" />
      <p className="text-brand-muted text-sm">Analyse wordt uitgevoerd…</p>
      <p className="text-brand-muted text-xs">Dit duurt maximaal 30 seconden</p>
    </div>
  )
}

// ─── analyse gate (leadmagnet tussenpagina) ───────────────────────────────────

function AnalyseGate({
  data,
  onDownload,
}: {
  data: AnalyseResult
  onDownload: () => void
}) {
  return (
    <div className="flex flex-col items-center text-center py-12 px-4 space-y-6">
      {/* Grote groene vinkje */}
      <div className="w-20 h-20 rounded-full bg-brand-green flex items-center justify-center shadow-lg">
        <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
      </div>

      {/* Kopij */}
      <div className="space-y-2">
        <h2 className="text-2xl sm:text-3xl font-bold text-brand-dark">Uw analyse is klaar</h2>
        <p className="text-brand-muted text-base max-w-sm mx-auto">
          Download uw persoonlijk STR-koopadvies als PDF
        </p>
      </div>

      {/* Adres + prijs samenvatting */}
      <div className="bg-brand-sand rounded-2xl px-6 py-3 text-sm text-brand-dark max-w-md w-full">
        <p className="font-medium truncate">{data.adres}</p>
        <p className="text-brand-muted text-xs mt-0.5">
          {new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(data.aankoopprijs)}
          {' · '}
          {data.legal?.regio_naam ?? ''}
        </p>
      </div>

      {/* Download-knop (PDFExportKnop in gate-variant) */}
      <PDFExportKnop data={data} variant="gate" onDownload={onDownload} />

      <p className="text-xs text-brand-muted">
        Geen account nodig&nbsp;·&nbsp;Direct beschikbaar
      </p>
    </div>
  )
}

// ─── resultaat weergave ───────────────────────────────────────────────────────

function ResultaatWeergave({ data }: { data: AnalyseResult }) {
  // Alle waarden via optionele chaining veiligstellen
  const verdict   = data?.advies?.verdict
  const uitleg    = data?.advies?.uitleg ?? ''
  const risico_pp = data?.advies?.risico_aanpassing_pp ?? 0
  const ryield    = data?.risico_gecorrigeerde_yield
  const tvt       = data?.terugverdientijd
  const y         = data?.yield
  const legal     = data?.legal
  const markt     = data?.marktdata
  const prijs     = data?.aankoopprijs

  const vStijl    = VERDICT_STYLES[verdict as Verdict] ?? VERDICT_STYLES['NEUTRAAL']
  const rTeken    = num(risico_pp) && risico_pp >= 0 ? '+' : ''

  // Overige operationele kosten (excl. beheer)
  const overigeOps = num(y?.operationele_kosten) && num(y?.beheerkosten)
    ? y!.operationele_kosten - y!.beheerkosten
    : null

  // Notaris + juridisch (1% + 0.5% = 1.5% van aankoopprijs)
  const notarisJur = num(prijs) ? prijs * 0.015 : null

  return (
    <div className="space-y-5 mt-6">

      {/* ── BLOK 1: VERDICT ── */}
      <div className={`rounded-2xl p-6 ${vStijl.bg}`}>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex-1">
            <p className="text-white text-3xl font-bold tracking-tight mb-2">
              {verdict ?? '—'}
            </p>
            <p className="text-white/90 text-sm leading-relaxed max-w-lg">
              {uitleg}
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-white text-4xl font-bold">{formatPct(ryield)}</p>
            <p className="text-white/75 text-xs mt-1">risico-gecorrigeerd rendement</p>
            <p className="text-white/75 text-xs">
              risico-aanpassing: {rTeken}{formatGetal(risico_pp, 2)}pp
            </p>
          </div>
        </div>

        {typeof legal?.knock_out_warning === 'string' && legal.knock_out_warning.length > 0 && (
          <div className="mt-4 bg-white/15 rounded-xl p-4 border border-white/25 flex gap-2 items-start">
            <span className="text-white text-lg shrink-0">⚠</span>
            <div>
              <p className="text-white font-semibold text-sm mb-1">Knock-out waarschuwing</p>
              <p className="text-white/90 text-sm">{legal.knock_out_warning}</p>
            </div>
          </div>
        )}

        {typeof legal?.saturatie_warning === 'string' && legal.saturatie_warning.length > 0 && (
          <div className="mt-3 bg-white/15 rounded-xl p-4 border border-white/25 flex gap-2 items-start">
            <span className="text-white text-lg shrink-0">⚡</span>
            <div>
              <p className="text-white font-semibold text-sm mb-1">Saturatiewaarschuwing</p>
              <p className="text-white/90 text-sm">{legal.saturatie_warning}</p>
            </div>
          </div>
        )}
      </div>

      {/* ── BLOKKEN 2 & 3: twee kolommen ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* BLOK 2: Financiële kerncijfers */}
        <div className="bg-brand-sand rounded-2xl p-5">
          <h3 className="font-semibold text-brand-dark mb-4 text-base">Financiële kerncijfers</h3>

          <p className="text-xs font-semibold text-brand-muted uppercase tracking-wide mb-2">Investering</p>
          <KerncijferRij label="Aankoopprijs"              waarde={formatEuro(prijs)} />
          <KerncijferRij label={`ITP/IGIC (${formatPct(y?.itp_rate, 0)})`} waarde={formatEuro(y?.itp_bedrag)} />
          <KerncijferRij label="Notaris &amp; juridisch"   waarde={formatEuro(notarisJur)} />
          <KerncijferRij label="Vergunningskosten"         waarde={formatEuro(y?.vergunningskosten)} />
          <KerncijferRij label="Meubilair"                 waarde={formatEuro(y?.meubilair)} />
          <KerncijferRij label="Totale investering"        waarde={formatEuro(y?.totale_investering)} groot />

          <p className="text-xs font-semibold text-brand-muted uppercase tracking-wide mb-2 mt-4">Exploitatie (per jaar)</p>
          <KerncijferRij
            label="Bruto huurinkomsten"
            waarde={formatEuro(y?.bruto_huurinkomsten)}
            kleur="text-brand-green"
          />
          <KerncijferRij
            label="Beheerkosten (20%)"
            waarde={`−${formatEuro(y?.beheerkosten)}`}
            kleur="text-brand-terracotta"
          />
          <KerncijferRij
            label="Overige operationele kosten"
            waarde={`−${formatEuro(overigeOps)}`}
            kleur="text-brand-terracotta"
          />
          <KerncijferRij
            label="Netto operationele inkomsten"
            waarde={formatEuro(y?.netto_operationele_inkomsten)}
            kleur={num(y?.netto_operationele_inkomsten) && y!.netto_operationele_inkomsten >= 0
              ? 'text-brand-green' : 'text-brand-terracotta'}
            groot
          />

          <p className="text-xs font-semibold text-brand-muted uppercase tracking-wide mb-2 mt-4">Rendementen</p>
          <KerncijferRij label="Bruto yield" waarde={formatPct(y?.bruto_yield)} />
          <KerncijferRij
            label="Risico-aanpassing"
            waarde={`${rTeken}${formatGetal(risico_pp, 2)}pp`}
            kleur={num(risico_pp) && risico_pp >= 0 ? 'text-brand-green' : 'text-brand-terracotta'}
          />
          <KerncijferRij
            label="Risico-gecorrigeerd rendement"
            waarde={formatPct(ryield)}
            kleur={`font-bold ${vStijl.bg.replace('bg-', 'text-')}`}
            groot
          />
          <KerncijferRij
            label="Terugverdientijd"
            waarde={num(tvt) ? `${formatGetal(tvt, 1)} jaar` : '—'}
          />
        </div>

        {/* BLOK 3: Juridische analyse */}
        <div className="bg-white rounded-2xl p-5 border border-brand-sand">
          <h3 className="font-semibold text-brand-dark mb-4 text-base">Juridische analyse</h3>

          <KerncijferRij label="Regio"                    waarde={legal?.regio_naam ?? '—'} />
          <KerncijferRij label="Gemeente"                 waarde={legal?.gemeente_naam ?? legal?.gemeente ?? '—'} />
          <KerncijferRij label="Vergunningstype"          waarde={legal?.license_name ?? '—'} />
          <KerncijferRij label="Vergunningskosten (min.)" waarde={formatEuro(legal?.license_cost_eur_min)} />
          <KerncijferRij
            label="Regionale risicoscore"
            waarde={`${formatGetal(legal?.weighted_total)} / 10`}
            kleur={risicoTekstKleur(num(legal?.weighted_total) ? legal!.weighted_total : 5)}
          />
          {num(legal?.gemeente_score) && (
            <>
              <KerncijferRij
                label={`Gemeentelijke risicoscore${typeof legal?.gemeente_status === 'string' ? ` (${legal.gemeente_status})` : ''}`}
                waarde={`${formatGetal(legal!.gemeente_score)} / 10`}
                kleur={risicoTekstKleur(legal!.gemeente_score!)}
                groot
              />
            </>
          )}

          {legal?.transfer_on_sale === true && (
            <div className="mt-3 mb-3 bg-brand-lightgreen rounded-xl px-4 py-2 border border-brand-green/20">
              <p className="text-brand-green text-sm font-semibold">
                ✓ Vergunning overdraagbaar bij verkoop
              </p>
            </div>
          )}

          <div className="mt-4">
            <p className="text-xs font-semibold text-brand-muted uppercase tracking-wide mb-3">
              Risico-assen (1 = laag, 10 = hoog)
            </p>
            {Object.entries(legal?.risk_axes ?? {}).map(([key, axis]) => {
              const score = num(axis?.score) ? axis!.score : 5
              const label = typeof axis?.label === 'string' ? axis.label : key
              return <RisicoAs key={key} label={label} score={score} />
            })}
            {legal?.gemeente_axes_aangepast === true && (
              <p className="text-xs text-brand-muted mt-2 italic">
                * Aangepast op basis van gemeentelijke data
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── BLOK 4: Marktdata ── */}
      <div className="bg-brand-lightblue rounded-2xl p-5">
        <h3 className="font-semibold text-brand-dark mb-3 text-base">Marktdata</h3>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold text-brand-blue">{formatPct(markt?.bezettingsgraad, 0)}</p>
            <p className="text-xs text-brand-muted mt-1">Bezettingsgraad</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-brand-blue">{formatEuro(markt?.gemiddelde_nachtprijs)}</p>
            <p className="text-xs text-brand-muted mt-1">Gem. nachtprijs</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-brand-blue pt-2 break-words">
              {typeof markt?.bron === 'string' ? markt.bron : '—'}
            </p>
            <p className="text-xs text-brand-muted mt-1">Databron</p>
          </div>
        </div>
      </div>

      {/* ── BLOK 5: PDF-knop ── */}
      <div className="flex justify-center">
        <PDFExportKnop data={data} />
      </div>

      {/* ── BLOK 6: Disclaimer ── */}
      <p className="text-xs text-brand-muted text-center max-w-2xl mx-auto leading-relaxed">
        Deze analyse is een momentopname op basis van publiek beschikbare regelgeving en marktdata.
        Spaanse STR-regelgeving verandert snel. Verifieer altijd via een lokale jurist voor definitieve aankoopbeslissingen.
      </p>
    </div>
  )
}

// ─── hoofdpagina ──────────────────────────────────────────────────────────────

export default function Home() {
  const [adres, setAdres] = useState('')
  const [aankoopprijs, setAankoopprijs] = useState('')
  const [slaapkamers, setSlaapkamers] = useState('2')
  const [badkamers, setBadkamers] = useState('1')
  const [gasten, setGasten] = useState('4')
  const [meubilair, setMeubilair] = useState('7500')
  const [bezettingsgraadOverride, setBezettingsgraadOverride] = useState('')
  const [nachtprijsOverride, setNachtprijsOverride] = useState('')
  const [opties, setOpties] = useState(false)

  const [fase, setFase] = useState<Fase>('formulier')
  const [error, setError] = useState<string | null>(null)
  const [resultaat, setResultaat] = useState<AnalyseResult | null>(null)

  const gateRef = useRef<HTMLDivElement>(null)
  const resultaatRef = useRef<HTMLDivElement>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setResultaat(null)
    setFase('laden')

    try {
      const prijsGetal = parseFloat(aankoopprijs.replace(/[^0-9,]/g, '').replace(',', '.'))
      if (isNaN(prijsGetal) || prijsGetal < 50_000) {
        throw new Error('Voer een geldige aankoopprijs in (minimaal €50.000)')
      }

      const body: Record<string, unknown> = {
        adres: adres.trim(),
        aankoopprijs: prijsGetal,
        bedrooms: Math.max(1, parseInt(slaapkamers) || 2),
        baths: Math.max(1, parseFloat(badkamers) || 1),
        guests: Math.max(1, parseInt(gasten) || 4),
      }

      const meubilairGetal = parseFloat(meubilair)
      if (!isNaN(meubilairGetal) && meubilairGetal >= 0) {
        body.meubilair = meubilairGetal
      }
      if (bezettingsgraadOverride) {
        const bz = parseFloat(bezettingsgraadOverride.replace(',', '.')) / 100
        if (!isNaN(bz) && bz > 0 && bz <= 1) body.bezettingsgraad_override = bz
      }
      if (nachtprijsOverride) {
        const np = parseFloat(nachtprijsOverride.replace(',', '.'))
        if (!isNaN(np) && np > 0) body.nachtprijs_override = np
      }

      let res: Response
      try {
        res = await fetch('/api/analyse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
      } catch {
        throw new Error('Geen verbinding met de server. Controleer je internetverbinding en probeer opnieuw.')
      }

      let data: unknown
      try {
        data = await res.json()
      } catch {
        throw new Error(`De server stuurde een onleesbaar antwoord (HTTP ${res.status}). Probeer het opnieuw.`)
      }

      if (!res.ok) {
        const serverMsg = (data as Record<string, unknown>)?.error
        throw new Error(
          typeof serverMsg === 'string' && serverMsg.length > 0
            ? serverMsg
            : `Analysefout (HTTP ${res.status}). Probeer het opnieuw.`,
        )
      }

      // Valideer dat het resultaat de verwachte structuur heeft
      const result = data as AnalyseResult
      if (!result?.advies?.verdict || !result?.yield || !result?.legal) {
        throw new Error('De server stuurde een onvolledig resultaat. Probeer het opnieuw.')
      }

      setResultaat(result)
      setFase('gate')

      setTimeout(() => {
        gateRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 100)
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === 'string'
          ? err
          : 'Er is een onbekende fout opgetreden. Probeer het opnieuw.'
      setError(msg)
      setFase('formulier')
    }
  }

  function handleDownload() {
    setFase('resultaat')
    setTimeout(() => {
      resultaatRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 150)
  }

  function handleNieuwAnalyse() {
    setResultaat(null)
    setError(null)
    setFase('formulier')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen bg-brand-lightgreen">
      {/* Navigatiebalk */}
      <header className="bg-brand-dark sticky top-0 z-50 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-brand-green font-bold text-xl tracking-tight">Mijndroomhuis</span>
            <span className="hidden sm:block text-brand-muted text-sm">· STR Koopadvies Spanje</span>
          </div>
          <div className="text-brand-muted text-xs">
            ⚡ Analyse in 30 seconden
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">

        {/* Hero */}
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-brand-dark mb-3">
            Juridisch-financieel koopadvies
            <br />
            <span className="text-brand-green">Spaanse vakantiewoningen</span>
          </h1>
          <p className="text-brand-muted text-base max-w-xl mx-auto">
            Voer het adres en de aankoopprijs in en ontvang binnen 30 seconden een compleet STR-koopadvies — inclusief juridisch risicorapport en PDF-export.
          </p>
        </div>

        {/* Formulier */}
        <div className="bg-white rounded-2xl shadow-sm border border-brand-sand p-6 mb-4">
          <form onSubmit={handleSubmit} className="space-y-4">

            <div>
              <label className="block text-sm font-medium text-brand-dark mb-1.5" htmlFor="adres">
                Adres van de woning
              </label>
              <input
                id="adres"
                type="text"
                value={adres}
                onChange={(e) => setAdres(e.target.value)}
                placeholder="bijv. Calle del Mar 12, Torrevieja, Alicante"
                required
                minLength={5}
                className="w-full px-4 py-3 rounded-xl border border-brand-sand focus:border-brand-green focus:ring-2 focus:ring-brand-green/20 outline-none transition text-brand-dark placeholder:text-brand-muted/60 text-sm"
              />
              <p className="mt-1 text-xs text-brand-muted">
                Ondersteunde regio's: Comunitat Valenciana, Andalusië, Balearen, Murcia, Canarische Eilanden
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-brand-dark mb-1.5" htmlFor="aankoopprijs">
                Aankoopprijs (€)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-muted font-medium">€</span>
                <input
                  id="aankoopprijs"
                  type="text"
                  inputMode="numeric"
                  value={aankoopprijs}
                  onChange={(e) => setAankoopprijs(e.target.value)}
                  placeholder="250.000"
                  required
                  className="w-full pl-8 pr-4 py-3 rounded-xl border border-brand-sand focus:border-brand-green focus:ring-2 focus:ring-brand-green/20 outline-none transition text-brand-dark placeholder:text-brand-muted/60 text-sm"
                />
              </div>
            </div>

            {/* Woning-eigenschappen (zichtbaar, nodig voor AirROI) */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium text-brand-dark mb-1.5" htmlFor="slaapkamers">
                  Slaapkamers
                </label>
                <input
                  id="slaapkamers"
                  type="number"
                  value={slaapkamers}
                  onChange={(e) => setSlaapkamers(e.target.value)}
                  min={1}
                  max={20}
                  required
                  className="w-full px-4 py-3 rounded-xl border border-brand-sand focus:border-brand-green focus:ring-2 focus:ring-brand-green/20 outline-none transition text-brand-dark text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark mb-1.5" htmlFor="badkamers">
                  Badkamers
                </label>
                <input
                  id="badkamers"
                  type="number"
                  value={badkamers}
                  onChange={(e) => setBadkamers(e.target.value)}
                  min={1}
                  max={20}
                  step={0.5}
                  required
                  className="w-full px-4 py-3 rounded-xl border border-brand-sand focus:border-brand-green focus:ring-2 focus:ring-brand-green/20 outline-none transition text-brand-dark text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark mb-1.5" htmlFor="gasten">
                  Max. gasten
                </label>
                <input
                  id="gasten"
                  type="number"
                  value={gasten}
                  onChange={(e) => setGasten(e.target.value)}
                  min={1}
                  max={30}
                  required
                  className="w-full px-4 py-3 rounded-xl border border-brand-sand focus:border-brand-green focus:ring-2 focus:ring-brand-green/20 outline-none transition text-brand-dark text-sm"
                />
              </div>
            </div>

            {/* Geavanceerde opties */}
            <div>
              <button
                type="button"
                onClick={() => setOpties(!opties)}
                className="flex items-center gap-2 text-sm text-brand-blue hover:text-brand-blue/80 transition-colors"
              >
                <svg
                  className={`w-4 h-4 transition-transform ${opties ? 'rotate-90' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
                Geavanceerde opties
              </button>

              {opties && (
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-brand-lightblue rounded-xl p-4">
                  <div>
                    <label className="block text-xs font-medium text-brand-muted mb-1" htmlFor="meubilair">
                      Meubilair (€)
                    </label>
                    <input
                      id="meubilair"
                      type="number"
                      value={meubilair}
                      onChange={(e) => setMeubilair(e.target.value)}
                      min={0}
                      className="w-full px-3 py-2 rounded-lg border border-brand-sand focus:border-brand-green outline-none text-sm text-brand-dark bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-brand-muted mb-1" htmlFor="bezetting">
                      Bezettingsgraad override (%)
                    </label>
                    <input
                      id="bezetting"
                      type="number"
                      value={bezettingsgraadOverride}
                      onChange={(e) => setBezettingsgraadOverride(e.target.value)}
                      placeholder="bijv. 65"
                      min={1}
                      max={100}
                      className="w-full px-3 py-2 rounded-lg border border-brand-sand focus:border-brand-green outline-none text-sm text-brand-dark bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-brand-muted mb-1" htmlFor="nachtprijs">
                      Nachtprijs override (€)
                    </label>
                    <input
                      id="nachtprijs"
                      type="number"
                      value={nachtprijsOverride}
                      onChange={(e) => setNachtprijsOverride(e.target.value)}
                      placeholder="bijv. 120"
                      min={1}
                      className="w-full px-3 py-2 rounded-lg border border-brand-sand focus:border-brand-green outline-none text-sm text-brand-dark bg-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="flex gap-2 items-start bg-brand-terracotta/10 border border-brand-terracotta/30 rounded-xl px-4 py-3">
                <span className="text-brand-terracotta mt-0.5">⚠</span>
                <p className="text-brand-terracotta text-sm">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={fase === 'laden'}
              className="w-full py-3.5 bg-brand-green text-white font-semibold rounded-xl hover:bg-brand-green/90 disabled:opacity-60 transition-colors text-sm flex items-center justify-center gap-2"
            >
              {fase === 'laden' ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Analyse wordt uitgevoerd…
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  Analyseer woning
                </>
              )}
            </button>
          </form>
        </div>

        {/* Laadscherm */}
        {fase === 'laden' && <Spinner />}

        {/* Gate: tussenpagina na succesvolle analyse */}
        {fase === 'gate' && resultaat && (
          <div ref={gateRef} className="bg-white rounded-2xl shadow-sm border border-brand-sand">
            <AnalyseGate data={resultaat} onDownload={handleDownload} />
          </div>
        )}

        {/* Volledige resultaten: pas zichtbaar na de download */}
        {fase === 'resultaat' && resultaat && (
          <div ref={resultaatRef}>
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-semibold text-brand-dark">Analyseresultaat</h2>
              <button
                onClick={handleNieuwAnalyse}
                className="text-sm text-brand-blue hover:underline"
              >
                ← Nieuwe analyse
              </button>
            </div>
            <ResultaatWeergave data={resultaat} />
          </div>
        )}

        {/* Hoe werkt het */}
        {fase === 'formulier' && (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                icon: '📍',
                titel: 'Adres invoeren',
                tekst: 'Voer het adres van de woning in Spanje in. We detecteren automatisch de regio en gemeente.',
              },
              {
                icon: '⚖',
                titel: 'Juridisch & financieel',
                tekst: 'We analyseren de STR-regelgeving per regio en berekenen het risico-gecorrigeerde rendement.',
              },
              {
                icon: '📄',
                titel: 'Advies & PDF',
                tekst: 'Ontvang een helder KOPEN / NEUTRAAL / NIET KOPEN advies en download een volledig PDF-rapport.',
              },
            ].map((item) => (
              <div key={item.titel} className="bg-white rounded-2xl p-5 border border-brand-sand">
                <div className="text-2xl mb-2">{item.icon}</div>
                <h3 className="font-semibold text-brand-dark text-sm mb-1">{item.titel}</h3>
                <p className="text-brand-muted text-xs leading-relaxed">{item.tekst}</p>
              </div>
            ))}
          </div>
        )}

      </main>

      <footer className="mt-12 py-6 border-t border-brand-sand bg-white/40">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <p className="text-xs text-brand-muted">
            © {new Date().getFullYear()} Mijndroomhuis · Koopadvies op basis van publiek beschikbare regelgeving · Geen juridisch advies
          </p>
        </div>
      </footer>
    </div>
  )
}
