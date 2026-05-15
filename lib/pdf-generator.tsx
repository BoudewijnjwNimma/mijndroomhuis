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
  green:      '#1F5C4A',
  dark:       '#1D1D1B',
  muted:      '#6B6459',
  terracotta: '#894732',
  sand:       '#D8CBB8',
  blue:       '#6F8F7B',
  lightblue:  '#E5EBE7',
  lightgreen: '#E8EDE8',
  white:      '#FBFAF7',   // warm card white for PDF background
}

function verdictColor(verdict: Verdict): string {
  switch (verdict) {
    case 'BUY':        return COLORS.green
    case 'NEUTRAL':    return COLORS.blue
    case 'DO NOT BUY': return COLORS.terracotta
  }
}

function riskBarColor(score: number): string {
  if (score <= 4) return COLORS.green
  if (score <= 7) return COLORS.blue
  return COLORS.terracotta
}

function formatEuro(amount: number | null | undefined): string {
  if (amount == null || !isFinite(amount)) return '—'
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatPct(value: number | null | undefined, decimals = 1): string {
  if (value == null || !isFinite(value)) return '—'
  return `${(value * 100).toFixed(decimals)}%`
}

function formatNum(n: number | null | undefined, decimals = 1): string {
  if (n == null || !isFinite(n)) return '—'
  return n.toFixed(decimals)
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

const styles = StyleSheet.create({
  page: {
    fontFamily:      'Helvetica',
    backgroundColor: COLORS.white,
    padding:         36,
    fontSize:        9,
    color:           COLORS.dark,
  },
  header: {
    flexDirection:     'row',
    justifyContent:    'space-between',
    alignItems:        'flex-end',
    marginBottom:      8,
    paddingBottom:     8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.sand,
  },
  logo: {
    fontSize:   18,
    fontFamily: 'Helvetica-Bold',
    color:      COLORS.green,
  },
  headerRight:  { alignItems: 'flex-end' },
  dateText:     { fontSize: 8, color: COLORS.muted },
  addressText:  { fontSize: 11, fontFamily: 'Helvetica-Bold', color: COLORS.dark, marginTop: 4 },
  verdictBox: {
    borderRadius:    6,
    padding:         14,
    marginBottom:    10,
    flexDirection:   'row',
    justifyContent:  'space-between',
    alignItems:      'center',
  },
  verdictLabel:      { fontSize: 22, fontFamily: 'Helvetica-Bold', color: COLORS.white },
  verdictExplanation:{ fontSize: 8,  color: COLORS.white, maxWidth: '60%', lineHeight: 1.4 },
  verdictYield:      { fontSize: 26, fontFamily: 'Helvetica-Bold', color: COLORS.white, textAlign: 'right' },
  verdictYieldLabel: { fontSize: 8,  color: COLORS.white, textAlign: 'right', opacity: 0.85 },
  sectionTitle: {
    fontSize:          10,
    fontFamily:        'Helvetica-Bold',
    color:             COLORS.dark,
    marginBottom:      5,
    marginTop:         8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.sand,
    paddingBottom:     2,
  },
  row:            { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3, paddingVertical: 1 },
  rowLabel:       { color: COLORS.muted,  fontSize: 8.5, flex: 1 },
  rowValue:       { fontFamily: 'Helvetica-Bold', fontSize: 8.5, textAlign: 'right' },
  rowValuePos:    { fontFamily: 'Helvetica-Bold', fontSize: 8.5, textAlign: 'right', color: COLORS.green },
  rowValueNeg:    { fontFamily: 'Helvetica-Bold', fontSize: 8.5, textAlign: 'right', color: COLORS.terracotta },
  riskRow:        { marginBottom: 5 },
  riskLabelText:  { fontSize: 8, color: COLORS.muted },
  riskScore:      { fontSize: 8, fontFamily: 'Helvetica-Bold' },
  riskBar:        { height: 6, backgroundColor: COLORS.lightblue, borderRadius: 3 },
  riskBarFill:    { height: 6, borderRadius: 3 },
  knockOutBox:    { backgroundColor: COLORS.terracotta, borderRadius: 4, padding: 8, marginTop: 6 },
  knockOutLabel:  { fontFamily: 'Helvetica-Bold', color: COLORS.white, fontSize: 8.5, marginBottom: 2 },
  knockOutText:   { color: COLORS.white, fontSize: 8, lineHeight: 1.4 },
  transferBox:    { backgroundColor: COLORS.lightgreen, borderRadius: 4, padding: 6, marginTop: 6 },
  transferText:   { color: COLORS.green, fontSize: 8, fontFamily: 'Helvetica-Bold' },
  twoCol:         { flexDirection: 'row', gap: 12 },
  col:            { flex: 1 },
  footer: {
    position:        'absolute',
    bottom:          24,
    left:            36,
    right:           36,
    borderTopWidth:  1,
    borderTopColor:  COLORS.sand,
    paddingTop:      6,
  },
  disclaimerText: { fontSize: 6.5, color: COLORS.muted, lineHeight: 1.5, marginBottom: 2 },
  footerLogo:     { fontSize: 7, color: COLORS.green, fontFamily: 'Helvetica-Bold', textAlign: 'right' },
})

interface Props { data: AnalyseResult }

export function AnalysePDF({ data }: Props) {
  const {
    address, purchase_price,
    yield: y, legal, advice,
    market_data, risk_adjusted_yield,
    payback_period, generated_at,
  } = data

  const vColor     = advice?.verdict ? verdictColor(advice.verdict) : COLORS.blue
  const date       = formatDate(generated_at ?? new Date().toISOString())
  const adj_pp     = advice?.risk_adjustment_pp ?? 0
  const adjSign    = adj_pp >= 0 ? '+' : ''

  return (
    <Document title={`Mijndroomhuis analysis – ${address}`} author="Mijndroomhuis">
      <Page size="A4" style={styles.page}>

        {/* HEADER */}
        <View style={styles.header}>
          <Text style={styles.logo}>Mijndroomhuis</Text>
          <View style={styles.headerRight}>
            <Text style={styles.dateText}>Report: {date}</Text>
            <Text style={styles.addressText}>{address}</Text>
          </View>
        </View>

        {/* VERDICT */}
        <View style={[styles.verdictBox, { backgroundColor: vColor }]}>
          <View>
            <Text style={styles.verdictLabel}>{advice.verdict}</Text>
            <Text style={styles.verdictExplanation}>{advice.explanation}</Text>
          </View>
          <View>
            <Text style={styles.verdictYield}>{formatPct(risk_adjusted_yield)}</Text>
            <Text style={styles.verdictYieldLabel}>risk-adjusted yield</Text>
            <Text style={[styles.verdictYieldLabel, { marginTop: 2 }]}>
              risk adjustment: {adjSign}{formatNum(adj_pp, 2)}pp
            </Text>
          </View>
        </View>

        {/* TWO COLUMNS */}
        <View style={styles.twoCol}>

          {/* Financial figures */}
          <View style={styles.col}>
            <Text style={styles.sectionTitle}>Financial Overview</Text>

            <View style={styles.row}>
              <Text style={styles.rowLabel}>Purchase price</Text>
              <Text style={styles.rowValue}>{formatEuro(purchase_price)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>ITP / IGIC ({formatPct(y.itp_rate, 1)})</Text>
              <Text style={styles.rowValue}>{formatEuro(y.itp_amount)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Licence costs</Text>
              <Text style={styles.rowValue}>{formatEuro(y.license_costs)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Furnishing</Text>
              <Text style={styles.rowValue}>{formatEuro(y.furnishing_costs)}</Text>
            </View>
            <View style={[styles.row, { borderTopWidth: 1, borderTopColor: COLORS.sand, marginTop: 2, paddingTop: 3 }]}>
              <Text style={[styles.rowLabel, { fontFamily: 'Helvetica-Bold' }]}>Total investment</Text>
              <Text style={[styles.rowValue, { fontSize: 9 }]}>{formatEuro(y.total_investment)}</Text>
            </View>

            <Text style={[styles.sectionTitle, { marginTop: 10 }]}>Annual Operations</Text>

            <View style={styles.row}>
              <Text style={styles.rowLabel}>Gross rental income</Text>
              <Text style={styles.rowValuePos}>{formatEuro(y.gross_rental_income)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Management costs (20%)</Text>
              <Text style={styles.rowValueNeg}>−{formatEuro(y.management_costs)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Other operational costs</Text>
              <Text style={styles.rowValueNeg}>−{formatEuro((y?.operational_costs ?? 0) - (y?.management_costs ?? 0))}</Text>
            </View>
            <View style={[styles.row, { borderTopWidth: 1, borderTopColor: COLORS.sand, marginTop: 2, paddingTop: 3 }]}>
              <Text style={[styles.rowLabel, { fontFamily: 'Helvetica-Bold' }]}>Net operating income</Text>
              <Text style={[(y?.net_operating_income ?? 0) >= 0 ? styles.rowValuePos : styles.rowValueNeg, { fontSize: 9 }]}>
                {formatEuro(y.net_operating_income)}
              </Text>
            </View>

            <Text style={[styles.sectionTitle, { marginTop: 10 }]}>Returns</Text>

            <View style={styles.row}>
              <Text style={styles.rowLabel}>Gross yield</Text>
              <Text style={styles.rowValue}>{formatPct(y.gross_yield)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Risk adjustment</Text>
              <Text style={adj_pp >= 0 ? styles.rowValuePos : styles.rowValueNeg}>
                {adjSign}{formatNum(adj_pp, 2)}pp
              </Text>
            </View>
            <View style={[styles.row, { borderTopWidth: 1, borderTopColor: COLORS.sand, marginTop: 2, paddingTop: 3 }]}>
              <Text style={[styles.rowLabel, { fontFamily: 'Helvetica-Bold' }]}>Risk-adjusted yield</Text>
              <Text style={[styles.rowValue, { fontSize: 10, color: vColor }]}>
                {formatPct(risk_adjusted_yield)}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Payback period</Text>
              <Text style={styles.rowValue}>
                {payback_period != null ? `${formatNum(payback_period, 1)} years` : '—'}
              </Text>
            </View>

            <Text style={[styles.sectionTitle, { marginTop: 10 }]}>Market Data</Text>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Occupancy rate</Text>
              <Text style={styles.rowValue}>{formatPct(market_data.occupancy_rate, 0)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Avg. nightly rate</Text>
              <Text style={styles.rowValue}>{formatEuro(market_data.avg_nightly_rate)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Source</Text>
              <Text style={[styles.rowValue, { color: COLORS.muted, fontFamily: 'Helvetica' }]}>{market_data.source}</Text>
            </View>
          </View>

          {/* Legal analysis */}
          <View style={styles.col}>
            <Text style={styles.sectionTitle}>Legal Analysis</Text>

            <View style={styles.row}>
              <Text style={styles.rowLabel}>Region</Text>
              <Text style={styles.rowValue}>{legal.region_name}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Municipality</Text>
              <Text style={styles.rowValue}>{legal.municipal_name ?? legal.municipality}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Licence type</Text>
              <Text style={[styles.rowValue, { fontSize: 7.5 }]}>{legal.license_name}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Licence costs (min.)</Text>
              <Text style={styles.rowValue}>{formatEuro(legal.license_cost_eur_min)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Total risk score</Text>
              <Text style={[styles.rowValue, { color: riskBarColor(legal?.weighted_total ?? 5) }]}>
                {formatNum(legal?.weighted_total)} / 10
              </Text>
            </View>

            {legal.transfer_on_sale && (
              <View style={styles.transferBox}>
                <Text style={styles.transferText}>✓ Licence transferable on sale</Text>
              </View>
            )}

            <Text style={[styles.sectionTitle, { marginTop: 10 }]}>Risk Axes (1–10)</Text>

            {Object.entries(legal.risk_axes).map(([key, axis]) => {
              const color = riskBarColor(axis.score)
              const width = `${(axis.score / 10) * 100}%`
              return (
                <View key={key} style={styles.riskRow}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 }}>
                    <Text style={styles.riskLabelText}>{axis.label}</Text>
                    <Text style={[styles.riskScore, { color }]}>{axis.score}/10</Text>
                  </View>
                  <View style={styles.riskBar}>
                    <View style={[styles.riskBarFill, { width, backgroundColor: color }]} />
                  </View>
                </View>
              )
            })}

            {legal.knock_out_warning && (
              <View style={styles.knockOutBox}>
                <Text style={styles.knockOutLabel}>⚠ KNOCK-OUT WARNING</Text>
                <Text style={styles.knockOutText}>{legal.knock_out_warning}</Text>
              </View>
            )}
          </View>
        </View>

        {/* FOOTER */}
        <View style={styles.footer}>
          <Text style={styles.disclaimerText}>
            Disclaimer: This analysis is a snapshot based on publicly available regulations and market data.
            Spanish STR regulations change rapidly. Always verify with a local lawyer before making a final purchase decision.
          </Text>
          <Text style={styles.footerLogo}>Generated on {date} by Mijndroomhuis</Text>
        </View>

      </Page>
    </Document>
  )
}
