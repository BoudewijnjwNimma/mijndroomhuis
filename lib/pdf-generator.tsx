import React from 'react'
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from '@react-pdf/renderer'
import type { AnalyseResult, Verdict } from '@/types'


const COLORS = {
  green:      '#388A6B',
  dark:       '#30342D',
  muted:      '#555C51',
  terracotta: '#894732',
  sand:       '#E7DDD9',
  blue:       '#3A768B',
  lightblue:  '#DDE4E8',
  lightgreen: '#E3EBE0',
  white:      '#FFFFFF',
}

function verdictKleur(verdict: Verdict): string {
  switch (verdict) {
    case 'KOPEN':      return COLORS.green
    case 'NEUTRAAL':   return COLORS.blue
    case 'NIET KOPEN': return COLORS.terracotta
  }
}

function risicoBalKleur(score: number): string {
  if (score <= 4) return COLORS.green
  if (score <= 7) return COLORS.blue
  return COLORS.terracotta
}

function formatEuro(bedrag: number | null | undefined): string {
  if (bedrag == null || !isFinite(bedrag)) return '—'
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(bedrag)
}

function formatPct(getal: number | null | undefined, decimalen = 1): string {
  if (getal == null || !isFinite(getal)) return '—'
  return `${(getal * 100).toFixed(decimalen)}%`
}

function formatGetal(n: number | null | undefined, decimalen = 1): string {
  if (n == null || !isFinite(n)) return '—'
  return n.toFixed(decimalen)
}

function formatDatum(iso: string): string {
  return new Date(iso).toLocaleDateString('nl-NL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    backgroundColor: COLORS.white,
    padding: 36,
    fontSize: 9,
    color: COLORS.dark,
  },
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.sand,
  },
  logo: {
    fontSize: 18,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.green,
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  datumText: {
    fontSize: 8,
    color: COLORS.muted,
  },
  adresText: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.dark,
    marginTop: 4,
  },
  // Verdict blok
  verdictBox: {
    borderRadius: 6,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  verdictLabel: {
    fontSize: 22,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.white,
  },
  verdictUitleg: {
    fontSize: 8,
    color: COLORS.white,
    maxWidth: '60%',
    lineHeight: 1.4,
  },
  verdictYield: {
    fontSize: 26,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.white,
    textAlign: 'right',
  },
  verdictYieldLabel: {
    fontSize: 8,
    color: COLORS.white,
    textAlign: 'right',
    opacity: 0.85,
  },
  // Secties
  sectionTitle: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.dark,
    marginBottom: 5,
    marginTop: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.sand,
    paddingBottom: 2,
  },
  // Grid rijen
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 3,
    paddingVertical: 1,
  },
  rowLabel: {
    color: COLORS.muted,
    fontSize: 8.5,
    flex: 1,
  },
  rowValue: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.5,
    textAlign: 'right',
  },
  rowValuePositief: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.5,
    textAlign: 'right',
    color: COLORS.green,
  },
  rowValueNegatief: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.5,
    textAlign: 'right',
    color: COLORS.terracotta,
  },
  // Risico assen
  risicoRow: {
    marginBottom: 5,
  },
  risicoLabel: {
    fontSize: 8,
    color: COLORS.muted,
    marginBottom: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  risicoLabelText: {
    fontSize: 8,
    color: COLORS.muted,
  },
  risicoScore: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
  },
  risicoBar: {
    height: 6,
    backgroundColor: COLORS.lightblue,
    borderRadius: 3,
  },
  risicoBarFill: {
    height: 6,
    borderRadius: 3,
  },
  // Knock-out
  knockOutBox: {
    backgroundColor: COLORS.terracotta,
    borderRadius: 4,
    padding: 8,
    marginTop: 6,
  },
  knockOutLabel: {
    fontFamily: 'Helvetica-Bold',
    color: COLORS.white,
    fontSize: 8.5,
    marginBottom: 2,
  },
  knockOutText: {
    color: COLORS.white,
    fontSize: 8,
    lineHeight: 1.4,
  },
  // Transfer badge
  transferBox: {
    backgroundColor: COLORS.lightgreen,
    borderRadius: 4,
    padding: 6,
    marginTop: 6,
  },
  transferText: {
    color: COLORS.green,
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
  },
  // Twee kolommen
  twoCol: {
    flexDirection: 'row',
    gap: 12,
  },
  col: {
    flex: 1,
  },
  // Footer
  footer: {
    position: 'absolute',
    bottom: 24,
    left: 36,
    right: 36,
    borderTopWidth: 1,
    borderTopColor: COLORS.sand,
    paddingTop: 6,
  },
  disclaimerText: {
    fontSize: 6.5,
    color: COLORS.muted,
    lineHeight: 1.5,
    marginBottom: 2,
  },
  footerLogo: {
    fontSize: 7,
    color: COLORS.green,
    fontFamily: 'Helvetica-Bold',
    textAlign: 'right',
  },
})

interface Props {
  data: AnalyseResult
}

export function AnalysePDF({ data }: Props) {
  const { adres, aankoopprijs, yield: y, legal, advies, marktdata, risico_gecorrigeerde_yield, terugverdientijd, gegenereerd_op } = data
  const vkleur = advies?.verdict ? verdictKleur(advies.verdict) : COLORS.blue
  const datum = formatDatum(gegenereerd_op ?? new Date().toISOString())
  const risico_pp = advies?.risico_aanpassing_pp ?? 0
  const risicoAanpassingTeken = risico_pp >= 0 ? '+' : ''

  return (
    <Document title={`Mijndroomhuis analyse – ${adres}`} author="Mijndroomhuis">
      <Page size="A4" style={styles.page}>

        {/* BLOK 1 – HEADER */}
        <View style={styles.header}>
          <Text style={styles.logo}>Mijndroomhuis</Text>
          <View style={styles.headerRight}>
            <Text style={styles.datumText}>Rapport: {datum}</Text>
            <Text style={styles.adresText}>{adres}</Text>
          </View>
        </View>

        {/* BLOK 2 – VERDICT */}
        <View style={[styles.verdictBox, { backgroundColor: vkleur }]}>
          <View>
            <Text style={styles.verdictLabel}>{advies.verdict}</Text>
            <Text style={styles.verdictUitleg}>{advies.uitleg}</Text>
          </View>
          <View>
            <Text style={styles.verdictYield}>
              {formatPct(risico_gecorrigeerde_yield)}
            </Text>
            <Text style={styles.verdictYieldLabel}>risico-gecorrigeerd rendement</Text>
            <Text style={[styles.verdictYieldLabel, { marginTop: 2 }]}>
              risico-aanpassing: {risicoAanpassingTeken}{formatGetal(risico_pp, 2)}pp
            </Text>
          </View>
        </View>

        {/* BLOK 3 & 4 – twee kolommen */}
        <View style={styles.twoCol}>

          {/* Financiële kerncijfers */}
          <View style={styles.col}>
            <Text style={styles.sectionTitle}>Financiële kerncijfers</Text>

            <View style={styles.row}>
              <Text style={styles.rowLabel}>Aankoopprijs</Text>
              <Text style={styles.rowValue}>{formatEuro(aankoopprijs)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>ITP / IGIC ({formatPct(y.itp_rate, 1)})</Text>
              <Text style={styles.rowValue}>{formatEuro(y.itp_bedrag)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Vergunningskosten</Text>
              <Text style={styles.rowValue}>{formatEuro(y.vergunningskosten)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Meubilair</Text>
              <Text style={styles.rowValue}>{formatEuro(y.meubilair)}</Text>
            </View>
            <View style={[styles.row, { borderTopWidth: 1, borderTopColor: COLORS.sand, marginTop: 2, paddingTop: 3 }]}>
              <Text style={[styles.rowLabel, { fontFamily: 'Helvetica-Bold' }]}>Totale investering</Text>
              <Text style={[styles.rowValue, { fontSize: 9 }]}>{formatEuro(y.totale_investering)}</Text>
            </View>

            <Text style={[styles.sectionTitle, { marginTop: 10 }]}>Jaarlijkse exploitatie</Text>

            <View style={styles.row}>
              <Text style={styles.rowLabel}>Bruto huurinkomsten</Text>
              <Text style={styles.rowValuePositief}>{formatEuro(y.bruto_huurinkomsten)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Beheerkosten (20%)</Text>
              <Text style={styles.rowValueNegatief}>−{formatEuro(y.beheerkosten)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Operationele kosten</Text>
              <Text style={styles.rowValueNegatief}>−{formatEuro((y?.operationele_kosten ?? 0) - (y?.beheerkosten ?? 0))}</Text>
            </View>
            <View style={[styles.row, { borderTopWidth: 1, borderTopColor: COLORS.sand, marginTop: 2, paddingTop: 3 }]}>
              <Text style={[styles.rowLabel, { fontFamily: 'Helvetica-Bold' }]}>Netto operationele inkomsten</Text>
              <Text style={[(y?.netto_operationele_inkomsten ?? 0) >= 0 ? styles.rowValuePositief : styles.rowValueNegatief, { fontSize: 9 }]}>
                {formatEuro(y.netto_operationele_inkomsten)}
              </Text>
            </View>

            <Text style={[styles.sectionTitle, { marginTop: 10 }]}>Rendementen</Text>

            <View style={styles.row}>
              <Text style={styles.rowLabel}>Bruto yield</Text>
              <Text style={styles.rowValue}>{formatPct(y.bruto_yield)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Risico-aanpassing</Text>
              <Text style={risico_pp >= 0 ? styles.rowValuePositief : styles.rowValueNegatief}>
                {risicoAanpassingTeken}{formatGetal(risico_pp, 2)}pp
              </Text>
            </View>
            <View style={[styles.row, { borderTopWidth: 1, borderTopColor: COLORS.sand, marginTop: 2, paddingTop: 3 }]}>
              <Text style={[styles.rowLabel, { fontFamily: 'Helvetica-Bold' }]}>Risico-gecorrigeerd rendement</Text>
              <Text style={[styles.rowValue, { fontSize: 10, color: vkleur }]}>
                {formatPct(risico_gecorrigeerde_yield)}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Terugverdientijd</Text>
              <Text style={styles.rowValue}>
                {terugverdientijd != null ? `${formatGetal(terugverdientijd, 1)} jaar` : '—'}
              </Text>
            </View>

            {/* Marktdata */}
            <Text style={[styles.sectionTitle, { marginTop: 10 }]}>Marktdata</Text>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Bezettingsgraad</Text>
              <Text style={styles.rowValue}>{formatPct(marktdata.bezettingsgraad, 0)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Gem. nachtprijs</Text>
              <Text style={styles.rowValue}>{formatEuro(marktdata.gemiddelde_nachtprijs)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Bron</Text>
              <Text style={[styles.rowValue, { color: COLORS.muted, fontFamily: 'Helvetica' }]}>{marktdata.bron}</Text>
            </View>
          </View>

          {/* Juridische analyse */}
          <View style={styles.col}>
            <Text style={styles.sectionTitle}>Juridische analyse</Text>

            <View style={styles.row}>
              <Text style={styles.rowLabel}>Regio</Text>
              <Text style={styles.rowValue}>{legal.regio_naam}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Gemeente</Text>
              <Text style={styles.rowValue}>{legal.gemeente}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Vergunningstype</Text>
              <Text style={[styles.rowValue, { fontSize: 7.5 }]}>{legal.license_name}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Vergunningskosten (min.)</Text>
              <Text style={styles.rowValue}>{formatEuro(legal.license_cost_eur_min)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Risicoscore totaal</Text>
              <Text style={[styles.rowValue, { color: risicoBalKleur(legal?.weighted_total ?? 5) }]}>
                {formatGetal(legal?.weighted_total)} / 10
              </Text>
            </View>

            {legal.transfer_on_sale && (
              <View style={styles.transferBox}>
                <Text style={styles.transferText}>✓ Vergunning overdraagbaar bij verkoop</Text>
              </View>
            )}

            <Text style={[styles.sectionTitle, { marginTop: 10 }]}>Risico-assen (1–10)</Text>

            {Object.entries(legal.risk_axes).map(([key, axis]) => {
              const kleur = risicoBalKleur(axis.score)
              const breedte = `${(axis.score / 10) * 100}%`
              return (
                <View key={key} style={styles.risicoRow}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 }}>
                    <Text style={styles.risicoLabelText}>{axis.label}</Text>
                    <Text style={[styles.risicoScore, { color: kleur }]}>{axis.score}/10</Text>
                  </View>
                  <View style={styles.risicoBar}>
                    <View style={[styles.risicoBarFill, { width: breedte, backgroundColor: kleur }]} />
                  </View>
                </View>
              )
            })}

            {legal.knock_out_warning && (
              <View style={styles.knockOutBox}>
                <Text style={styles.knockOutLabel}>⚠ KNOCK-OUT WAARSCHUWING</Text>
                <Text style={styles.knockOutText}>{legal.knock_out_warning}</Text>
              </View>
            )}
          </View>
        </View>

        {/* BLOK 6 – FOOTER */}
        <View style={styles.footer}>
          <Text style={styles.disclaimerText}>
            Disclaimer: Deze analyse is een momentopname op basis van publiek beschikbare regelgeving en marktdata.
            Spaanse STR-regelgeving verandert snel. Verifieer altijd via een lokale jurist voor definitieve aankoopbeslissingen.
          </Text>
          <Text style={styles.footerLogo}>Gegenereerd op {datum} door Mijndroomhuis</Text>
        </View>

      </Page>
    </Document>
  )
}
