'use client'

import { useState, useRef } from 'react'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence, useInView } from 'framer-motion'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts'
import {
  ComposableMap, Geographies, Geography, Marker,
} from 'react-simple-maps'
import spainTopoJSON from '@/public/data/spain-regions.json'
import type { AnalyseResult, Verdict } from '@/types'

type Fase = 'form' | 'loading' | 'gate' | 'results'

const PDFExportKnop = dynamic(
  () => import('@/app/components/PDFExportKnop'),
  { ssr: false, loading: () => null },
)

// ─── helpers ──────────────────────────────────────────────────────────────────

function num(n: unknown): n is number {
  return typeof n === 'number' && isFinite(n)
}
function formatEuro(n: unknown): string {
  if (!num(n)) return '—'
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n)
}
function formatPct(n: unknown, decimals = 1): string {
  if (!num(n)) return '—'
  return `${(n * 100).toFixed(decimals)}%`
}
function formatNum(n: unknown, decimals = 1): string {
  if (!num(n)) return '—'
  return n.toFixed(decimals)
}

// ─── motion ───────────────────────────────────────────────────────────────────

const ease = [0.25, 0.46, 0.45, 0.94] as const

const pageVariant = {
  hidden:  { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0,   transition: { duration: 0.45, ease } },
  exit:    { opacity: 0, y: -10, transition: { duration: 0.25, ease } },
}

function FadeUp({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref    = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 28 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay, ease }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

// ─── verdict styles ───────────────────────────────────────────────────────────

const VERDICT_STYLES: Record<Verdict, { bg: string; text: string }> = {
  'BUY':        { bg: 'bg-brand-green',      text: 'text-white' },
  'NEUTRAL':    { bg: 'bg-brand-blue',       text: 'text-white' },
  'DO NOT BUY': { bg: 'bg-brand-terracotta', text: 'text-white' },
}

function riskColor(score: number)     { return score <= 4 ? 'bg-brand-green'   : score <= 7 ? 'bg-brand-blue'   : 'bg-brand-terracotta' }
function riskTextColor(score: number) { return score <= 4 ? 'text-brand-green' : score <= 7 ? 'text-brand-blue' : 'text-brand-terracotta' }

// ─── nav ──────────────────────────────────────────────────────────────────────

function Nav({ onScrollToForm }: { onScrollToForm: () => void }) {
  return (
    <motion.header
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease }}
      className="fixed top-0 inset-x-0 z-50 bg-brand-cream/92 backdrop-blur-md border-b border-brand-sand/60"
    >
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-brand-green" />
          <span className="font-bold text-brand-dark text-lg tracking-tight">Mijndroomhuis</span>
          <span className="hidden sm:block text-brand-muted text-sm">· STR Purchase Advice</span>
        </div>
        <div className="flex items-center gap-5">
          <a href="#how-it-works" className="hidden sm:block text-sm text-brand-muted hover:text-brand-dark transition-colors">
            How it works
          </a>
          <motion.button
            whileHover={{ scale: 1.04, boxShadow: '0 6px 24px rgba(31,92,74,0.22)' }}
            whileTap={{ scale: 0.96 }}
            onClick={onScrollToForm}
            className="px-4 py-2 bg-brand-green text-white text-sm font-semibold rounded-xl transition-colors"
          >
            Start analysis
          </motion.button>
        </div>
      </div>
    </motion.header>
  )
}

// ─── hero ─────────────────────────────────────────────────────────────────────

function Hero({ onScrollToForm }: { onScrollToForm: () => void }) {
  return (
    <section className="relative pt-28 lg:pt-32 bg-white">
      {/* Subtle green radial behind product preview */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 65% 80% at 85% 20%, rgba(31,92,74,0.055) 0%, transparent 65%)',
        }}
      />

      <div className="relative max-w-7xl mx-auto px-6 lg:px-12 pb-12 lg:pb-0">
        <div className="grid grid-cols-1 lg:grid-cols-[440px_1fr] gap-10 lg:gap-16 items-start">

          {/* ══════ Left column: editorial copy ══════ */}
          <div className="pt-4 lg:pt-16 lg:pb-28 flex flex-col">

            {/* Eyebrow */}
            <motion.div
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, ease }}
              className="flex items-center gap-3 mb-7"
            >
              <div className="h-px w-10 bg-brand-green" />
              <span className="text-brand-green text-[11px] font-bold tracking-[0.18em] uppercase">
                Real estate intelligence
              </span>
            </motion.div>

            {/* H1 */}
            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.06, ease }}
              className="text-[2.55rem] sm:text-5xl lg:text-[3.15rem] font-bold text-brand-dark leading-[1.07] tracking-[-0.025em] mb-6"
            >
              Buy your Spanish
              <br className="hidden sm:block" />
              {' '}property with{' '}
              <span className="relative inline-block">
                <span className="relative z-10 text-brand-green">legal certainty.</span>
                <svg
                  aria-hidden="true"
                  className="absolute -bottom-1 left-0 w-full overflow-visible"
                  style={{ height: '8px' }}
                  viewBox="0 0 200 8"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M0,6 Q50,1 100,5.5 Q150,10 200,4"
                    stroke="rgba(31,92,74,0.28)"
                    strokeWidth="3"
                    fill="none"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </motion.h1>

            {/* Body copy */}
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease }}
              className="text-[1.02rem] text-brand-muted leading-[1.78] max-w-[360px] mb-9"
            >
              Enter any Spanish address and receive a complete STR purchase
              analysis — municipal regulations, risk‑adjusted yield, and a
              PDF report in 30 seconds.
            </motion.p>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.26, ease }}
              className="flex flex-wrap items-center gap-3 mb-10"
            >
              <motion.button
                whileHover={{ scale: 1.025, boxShadow: '0 10px 36px rgba(31,92,74,0.26)' }}
                whileTap={{ scale: 0.97 }}
                onClick={onScrollToForm}
                className="px-6 py-3.5 bg-brand-green text-white font-bold text-sm rounded-xl shadow-[0_4px_14px_rgba(31,92,74,0.20)] hover:bg-brand-green/90 transition-colors"
              >
                Analyse a property
              </motion.button>
              <a
                href="#how-it-works"
                className="px-6 py-3.5 text-brand-dark font-semibold text-sm rounded-xl border border-brand-sand hover:bg-brand-sand/40 transition-colors"
              >
                How it works →
              </a>
            </motion.div>

            {/* Divider */}
            <motion.div
              initial={{ opacity: 0, scaleX: 0 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{ duration: 0.5, delay: 0.36, ease }}
              style={{ transformOrigin: 'left' }}
              className="h-px bg-brand-sand mb-8"
            />

            {/* Trust grid */}
            <motion.ul
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.44, ease }}
              className="grid grid-cols-2 gap-x-6 gap-y-3 list-none p-0 m-0"
            >
              {[
                { label: '5 Spanish regions', icon: '🗺️' },
                { label: 'Municipal STR data', icon: '⚖️' },
                { label: 'Risk-adjusted ROI',  icon: '📊' },
                { label: 'Free PDF report',    icon: '📄' },
              ].map((item) => (
                <li key={item.label} className="flex items-center gap-2">
                  <span className="text-sm">{item.icon}</span>
                  <span className="text-xs text-brand-muted">{item.label}</span>
                </li>
              ))}
            </motion.ul>
          </div>

          {/* ══════ Right column: product preview ══════ */}
          <div className="hidden lg:block relative h-[660px]">

            {/* ── Main analysis card ── */}
            <motion.div
              initial={{ opacity: 0, y: 32, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.75, delay: 0.2, ease }}
              className="absolute top-14 left-16 right-0 rounded-2xl bg-white shadow-[0_12px_64px_rgba(29,29,27,0.10)] border border-brand-sand/40 overflow-hidden"
            >
              {/* Verdict header */}
              <div className="bg-brand-green px-6 py-5 flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-white font-bold text-[22px] tracking-tight leading-none">BUY</span>
                    <span className="px-2 py-0.5 bg-white/20 rounded text-white/90 text-[10px] font-semibold uppercase tracking-wide">Verdict</span>
                  </div>
                  <p className="text-white/60 text-[11px] mt-1.5">Calle Ancha 14, Marbella, Málaga</p>
                </div>
                <div className="text-right">
                  <p className="text-white font-bold text-[28px] leading-none">7.4%</p>
                  <p className="text-white/55 text-[10px] mt-1">risk-adjusted yield</p>
                </div>
              </div>

              {/* Map area — Andalusia zoom with municipality markers */}
              <div className="relative h-[200px] bg-[#F0EDE5] overflow-hidden">
                <HeroMiniMap />
              </div>

              {/* Bottom metrics strip */}
              <div className="px-6 py-4 border-t border-brand-sand/40 grid grid-cols-3 gap-4">
                {[
                  { val: '72%',     lbl: 'Occupancy'       },
                  { val: '€185',    lbl: 'Avg. nightly'    },
                  { val: '14.2 yr', lbl: 'Payback period'  },
                ].map((m) => (
                  <div key={m.lbl}>
                    <p className="text-brand-dark font-bold text-sm">{m.val}</p>
                    <p className="text-brand-muted text-[10px] mt-0.5">{m.lbl}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* ── Floating ROI card — top-left, slight rotation ── */}
            <motion.div
              initial={{ opacity: 0, x: -18 }}
              animate={{ opacity: 1, x: 0, rotate: -2.5 }}
              transition={{ duration: 0.65, delay: 0.42, ease }}
              className="absolute top-0 left-0 w-[196px] bg-white rounded-xl border border-brand-sand/50 shadow-[0_8px_36px_rgba(29,29,27,0.12)] p-4 z-20"
            >
              <p className="text-[9px] font-bold text-brand-muted uppercase tracking-[0.14em] mb-3">Financial returns</p>
              {[
                { lbl: 'Gross yield', val: '6.8%',    color: 'text-brand-green' },
                { lbl: 'Risk adj.',   val: '+0.6pp',   color: 'text-brand-blue'  },
                { lbl: 'NOI / year',  val: '€18,240',  color: 'text-brand-dark'  },
              ].map((row) => (
                <div key={row.lbl} className="flex justify-between items-center py-1.5 border-b border-brand-sand/40 last:border-0">
                  <span className="text-[10px] text-brand-muted">{row.lbl}</span>
                  <span className={`text-[11px] font-bold ${row.color}`}>{row.val}</span>
                </div>
              ))}
            </motion.div>

            {/* ── Municipality card — bottom-left ── */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.54, ease }}
              className="absolute bottom-[72px] left-0 w-[220px] bg-white rounded-xl border border-brand-sand/40 shadow-[0_8px_36px_rgba(29,29,27,0.11)] p-4 z-20"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-brand-dark font-bold text-sm leading-none">Marbella</p>
                  <p className="text-brand-muted text-[10px] mt-1">Málaga · Andalusia</p>
                </div>
                <span className="px-2 py-0.5 bg-brand-lightgreen text-brand-green text-[9px] font-bold rounded uppercase tracking-wide shrink-0">
                  Open
                </span>
              </div>
              <p className="text-[9px] font-bold text-brand-muted uppercase tracking-[0.12em] mb-2">Municipal risk score</p>
              <div className="h-1.5 bg-brand-sand rounded-full overflow-hidden mb-1.5">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: '42%' }}
                  transition={{ duration: 1.1, delay: 0.9, ease }}
                  className="h-1.5 rounded-full bg-brand-green"
                />
              </div>
              <p className="text-[10px] text-brand-muted">4.2 / 10 · relatively favourable</p>
            </motion.div>

            {/* ── Risk axes card — top-right, spring entrance ── */}
            <motion.div
              initial={{ opacity: 0, scale: 0.88, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 20, delay: 0.48 }}
              className="absolute top-2 right-0 w-[150px] bg-white rounded-xl border border-brand-sand/40 shadow-[0_6px_28px_rgba(29,29,27,0.11)] p-3.5 z-30"
            >
              <p className="text-[9px] font-bold text-brand-muted uppercase tracking-[0.12em] mb-2.5">Legal risk axes</p>
              {[
                { lbl: 'License obtainability', score: 4, color: 'bg-brand-green' },
                { lbl: 'Regulatory stability',  score: 3, color: 'bg-brand-green' },
                { lbl: 'Moratorium risk',        score: 5, color: 'bg-brand-blue'  },
              ].map((axis) => (
                <div key={axis.lbl} className="mb-2 last:mb-0">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[8px] text-brand-muted leading-tight">{axis.lbl}</span>
                    <span className="text-[9px] font-bold text-brand-dark">{axis.score}</span>
                  </div>
                  <div className="h-1 bg-brand-sand rounded-full overflow-hidden">
                    <div
                      className={`h-1 rounded-full ${axis.color}`}
                      style={{ width: `${axis.score * 10}%` }}
                    />
                  </div>
                </div>
              ))}
            </motion.div>

            {/* ── PDF strip — bottom ── */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.62, ease }}
              className="absolute bottom-0 left-14 right-0 bg-brand-dark rounded-xl px-5 py-3.5 flex items-center gap-3 z-10"
            >
              <div className="w-8 h-8 rounded-lg bg-brand-green/20 flex items-center justify-center shrink-0">
                <svg className="w-4 h-4 text-brand-green" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-[11px] font-semibold truncate">mijndroomhuis-analysis-marbella.pdf</p>
                <p className="text-white/45 text-[9.5px] mt-0.5">Legal + financial · 1 page · instantly available</p>
              </div>
              <span className="shrink-0 px-2.5 py-1 bg-brand-green rounded-lg text-white text-[9px] font-bold uppercase tracking-wide">
                Free
              </span>
            </motion.div>

          </div>
        </div>
      </div>
    </section>
  )
}

// ─── how it works ─────────────────────────────────────────────────────────────

function HowItWorks() {
  const steps = [
    {
      nr: '01',
      icon: '📍',
      title: 'Enter the address',
      text: 'Enter the address of the property in Spain. We automatically detect the region and municipality for the legal analysis.',
    },
    {
      nr: '02',
      icon: '⚖️',
      title: 'Legal & financial check',
      text: 'We analyse the current STR regulations per region and municipality, and calculate the risk-adjusted return.',
    },
    {
      nr: '03',
      icon: '📄',
      title: 'Advice & PDF report',
      text: 'Receive a clear BUY / NEUTRAL / DO NOT BUY verdict and download a complete PDF report — free of charge.',
    },
  ]

  return (
    <section id="how-it-works" className="py-24 lg:py-32 px-6">
      <div className="max-w-6xl mx-auto">
        <FadeUp className="text-center mb-16">
          <h2 className="text-4xl sm:text-5xl font-bold text-brand-dark tracking-tight mb-4">How it works</h2>
          <p className="text-brand-muted text-lg max-w-xl mx-auto">
            From address to purchase advice in three steps — fully automated.
          </p>
        </FadeUp>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((step, i) => (
            <FadeUp key={step.nr} delay={i * 0.12}>
              <motion.div
                whileHover={{ y: -5, boxShadow: '0 16px 48px rgba(29,29,27,0.10)' }}
                transition={{ duration: 0.22 }}
                className="bg-white rounded-2xl p-7 border border-brand-sand/70 h-full cursor-default"
              >
                <span className="text-5xl font-black text-brand-sand/70 select-none">{step.nr}</span>
                <div className="text-3xl mt-4 mb-3">{step.icon}</div>
                <h3 className="font-bold text-brand-dark text-lg mb-2">{step.title}</h3>
                <p className="text-brand-muted text-sm leading-relaxed">{step.text}</p>
              </motion.div>
            </FadeUp>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── result sub-components ────────────────────────────────────────────────────

function DataRow({ label, value, color, large }: { label: string; value: string; color?: string; large?: boolean }) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-brand-sand/50 last:border-0">
      <span className="text-brand-muted text-sm">{label}</span>
      <span className={`font-semibold text-sm ${color ?? 'text-brand-dark'} ${large ? 'text-base' : ''}`}>{value}</span>
    </div>
  )
}

function RiskAxis({ label, score }: { label: string; score: number }) {
  return (
    <div className="mb-3">
      <div className="flex justify-between items-center mb-1.5">
        <span className="text-xs text-brand-muted">{label}</span>
        <span className={`text-xs font-bold ${riskTextColor(score)}`}>{score}/10</span>
      </div>
      <div className="h-1.5 bg-brand-sand rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${(score / 10) * 100}%` }}
          transition={{ duration: 0.9, ease, delay: 0.1 }}
          className={`h-1.5 rounded-full ${riskColor(score)}`}
        />
      </div>
    </div>
  )
}

function Spinner() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-center gap-5 py-24"
    >
      <div className="relative w-16 h-16">
        <div className="w-16 h-16 rounded-full border-4 border-brand-lightgreen" />
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-brand-green animate-spin" />
      </div>
      <div className="text-center">
        <p className="text-brand-dark font-semibold">Running analysis…</p>
        <p className="text-brand-muted text-sm mt-1">This takes up to 30 seconds</p>
      </div>
    </motion.div>
  )
}

// ─── analysis gate ────────────────────────────────────────────────────────────

function AnalysisGate({ data, onDownload }: { data: AnalyseResult; onDownload: () => void }) {
  return (
    <div className="flex flex-col items-center text-center py-16 px-8 space-y-8">
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 18, delay: 0.1 }}
        className="w-24 h-24 rounded-full bg-brand-green flex items-center justify-center shadow-[0_12px_40px_rgba(31,92,74,0.30)]"
      >
        <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.25, ease }}
        className="space-y-2"
      >
        <h2 className="text-3xl sm:text-4xl font-bold text-brand-dark">Your analysis is ready</h2>
        <p className="text-brand-muted text-lg">Download your personalised STR purchase advice as a PDF</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.35, ease }}
        className="bg-brand-lightgreen rounded-2xl px-6 py-4 text-left max-w-md w-full"
      >
        <p className="font-semibold text-brand-dark truncate">{data.address}</p>
        <p className="text-brand-muted text-sm mt-0.5">
          {formatEuro(data.purchase_price)} · {data.legal?.region_name ?? ''}
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.45, ease }}
        className="flex flex-col items-center gap-3"
      >
        <PDFExportKnop data={data} variant="gate" onDownload={onDownload} />
        <p className="text-xs text-brand-muted">No account needed · Instantly available</p>
      </motion.div>
    </div>
  )
}

// ─── results view ─────────────────────────────────────────────────────────────

function ResultsView({ data }: { data: AnalyseResult }) {
  const verdict    = data?.advice?.verdict
  const explanation= data?.advice?.explanation ?? ''
  const adj_pp     = data?.advice?.risk_adjustment_pp ?? 0
  const ryield     = data?.risk_adjusted_yield
  const payback    = data?.payback_period
  const y          = data?.yield
  const legal      = data?.legal
  const market     = data?.market_data
  const price      = data?.purchase_price

  const vStyle    = VERDICT_STYLES[verdict as Verdict] ?? VERDICT_STYLES['NEUTRAL']
  const adjSign   = num(adj_pp) && adj_pp >= 0 ? '+' : ''
  const otherOps  = num(y?.operational_costs) && num(y?.management_costs) ? y!.operational_costs - y!.management_costs : null
  const notaryLegal = num(price) ? price * 0.015 : null

  return (
    <div className="space-y-5">

      {/* Verdict */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }}
        className={`rounded-2xl p-6 lg:p-8 ${vStyle.bg}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex-1">
            <p className="text-white text-3xl font-bold tracking-tight mb-2">{verdict ?? '—'}</p>
            <p className="text-white/90 text-sm leading-relaxed max-w-lg">{explanation}</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-white text-4xl font-bold">{formatPct(ryield)}</p>
            <p className="text-white/75 text-xs mt-1">risk-adjusted yield</p>
            <p className="text-white/75 text-xs">risk adjustment: {adjSign}{formatNum(adj_pp, 2)}pp</p>
          </div>
        </div>

        {typeof legal?.knock_out_warning === 'string' && legal.knock_out_warning.length > 0 && (
          <div className="mt-4 bg-white/15 rounded-xl p-4 border border-white/25 flex gap-2 items-start">
            <span className="text-white text-lg shrink-0">⚠</span>
            <div>
              <p className="text-white font-semibold text-sm mb-1">Knock-out warning</p>
              <p className="text-white/90 text-sm">{legal.knock_out_warning}</p>
            </div>
          </div>
        )}

        {typeof legal?.saturation_warning === 'string' && legal.saturation_warning.length > 0 && (
          <div className="mt-3 bg-white/15 rounded-xl p-4 border border-white/25 flex gap-2 items-start">
            <span className="text-white text-lg shrink-0">⚡</span>
            <div>
              <p className="text-white font-semibold text-sm mb-1">Saturation warning</p>
              <p className="text-white/90 text-sm">{legal.saturation_warning}</p>
            </div>
          </div>
        )}
      </motion.div>

      {/* Financial + Legal */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease }}
          className="bg-brand-sand/30 rounded-2xl p-5 lg:p-6"
        >
          <h3 className="font-bold text-brand-dark mb-4">Financial overview</h3>

          <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">Investment</p>
          <DataRow label="Purchase price"           value={formatEuro(price)} />
          <DataRow label={`ITP/IGIC (${formatPct(y?.itp_rate, 0)})`} value={formatEuro(y?.itp_amount)} />
          <DataRow label="Notary & legal fees"      value={formatEuro(notaryLegal)} />
          <DataRow label="Licence costs"            value={formatEuro(y?.license_costs)} />
          <DataRow label="Furnishing"               value={formatEuro(y?.furnishing_costs)} />
          <DataRow label="Total investment"         value={formatEuro(y?.total_investment)} large />

          <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2 mt-5">Annual operations</p>
          <DataRow label="Gross rental income"      value={formatEuro(y?.gross_rental_income)}   color="text-brand-green" />
          <DataRow label="Management costs (20%)"   value={`−${formatEuro(y?.management_costs)}`} color="text-brand-terracotta" />
          <DataRow label="Other operational costs"  value={`−${formatEuro(otherOps)}`}            color="text-brand-terracotta" />
          <DataRow
            label="Net operating income"
            value={formatEuro(y?.net_operating_income)}
            color={num(y?.net_operating_income) && y!.net_operating_income >= 0 ? 'text-brand-green' : 'text-brand-terracotta'}
            large
          />

          <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2 mt-5">Returns</p>
          <DataRow label="Gross yield"              value={formatPct(y?.gross_yield)} />
          <DataRow
            label="Risk adjustment"
            value={`${adjSign}${formatNum(adj_pp, 2)}pp`}
            color={num(adj_pp) && adj_pp >= 0 ? 'text-brand-green' : 'text-brand-terracotta'}
          />
          <DataRow
            label="Risk-adjusted yield"
            value={formatPct(ryield)}
            color={`font-bold ${vStyle.bg.replace('bg-', 'text-')}`}
            large
          />
          <DataRow label="Payback period" value={num(payback) ? `${formatNum(payback, 1)} years` : '—'} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.14, ease }}
          className="bg-white rounded-2xl p-5 lg:p-6 border border-brand-sand/60"
        >
          <h3 className="font-bold text-brand-dark mb-4">Legal analysis</h3>
          <DataRow label="Region"                   value={legal?.region_name ?? '—'} />
          <DataRow label="Municipality"             value={legal?.municipal_name ?? legal?.municipality ?? '—'} />
          <DataRow label="Licence type"             value={legal?.license_name ?? '—'} />
          <DataRow label="Licence costs (min.)"     value={formatEuro(legal?.license_cost_eur_min)} />
          <DataRow
            label="Regional risk score"
            value={`${formatNum(legal?.weighted_total)} / 10`}
            color={riskTextColor(num(legal?.weighted_total) ? legal!.weighted_total : 5)}
          />
          {num(legal?.municipal_score) && (
            <DataRow
              label={`Municipal risk score${typeof legal?.municipal_status === 'string' ? ` (${legal.municipal_status})` : ''}`}
              value={`${formatNum(legal!.municipal_score)} / 10`}
              color={riskTextColor(legal!.municipal_score!)}
              large
            />
          )}

          {legal?.transfer_on_sale === true && (
            <div className="mt-3 mb-3 bg-brand-lightgreen rounded-xl px-4 py-2.5 border border-brand-green/20">
              <p className="text-brand-green text-sm font-semibold">✓ Licence transferable on sale</p>
            </div>
          )}

          <div className="mt-5">
            <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-3">
              Risk axes (1 = low, 10 = high)
            </p>
            {Object.entries(legal?.risk_axes ?? {}).map(([key, axis]) => {
              const score = num(axis?.score) ? axis!.score : 5
              const label = typeof axis?.label === 'string' ? axis.label : key
              return <RiskAxis key={key} label={label} score={score} />
            })}
            {legal?.municipal_axes_adjusted === true && (
              <p className="text-xs text-brand-muted mt-2 italic">* Adjusted based on municipal data</p>
            )}
          </div>
        </motion.div>
      </div>

      {/* Market data */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.20, ease }}
        className="bg-brand-lightblue/50 rounded-2xl p-5 lg:p-6"
      >
        <h3 className="font-bold text-brand-dark mb-4">Market data</h3>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold text-brand-blue">{formatPct(market?.occupancy_rate, 0)}</p>
            <p className="text-xs text-brand-muted mt-1">Occupancy rate</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-brand-blue">{formatEuro(market?.avg_nightly_rate)}</p>
            <p className="text-xs text-brand-muted mt-1">Avg. nightly rate</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-brand-blue pt-2 break-words">
              {typeof market?.source === 'string' ? market.source : '—'}
            </p>
            <p className="text-xs text-brand-muted mt-1">Data source</p>
          </div>
        </div>
      </motion.div>

      {/* PDF button */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.28, ease }}
        className="flex justify-center"
      >
        <PDFExportKnop data={data} />
      </motion.div>

      {/* Disclaimer */}
      <p className="text-xs text-brand-muted text-center max-w-2xl mx-auto leading-relaxed pb-4">
        This analysis is a snapshot based on publicly available regulations and market data.
        Spanish STR regulations change rapidly. Always verify with a local lawyer before making a final purchase decision.
      </p>
    </div>
  )
}

// ─── static demo data ─────────────────────────────────────────────────────────

const REGION_STATS = [
  { key: 'canarias',             name: 'Canary Islands',   short: 'Canaries',  occupancy: 75, avgNight: 130, risk: 6.1,  license: 'VV',  color: '#1F5C4A', textColor: 'text-brand-green' },
  { key: 'islas_baleares',       name: 'Balearic Islands', short: 'Balearics', occupancy: 72, avgNight: 185, risk: 5.8,  license: 'ETV', color: '#1F5C4A', textColor: 'text-brand-green' },
  { key: 'andalucia',            name: 'Andalusia',        short: 'Andalusia', occupancy: 65, avgNight: 125, risk: 6.35, license: 'VFT', color: '#6F8F7B', textColor: 'text-brand-blue'  },
  { key: 'comunidad_valenciana', name: 'C. Valenciana',    short: 'Valencia',  occupancy: 62, avgNight: 115, risk: 6.8,  license: 'HT',  color: '#6B6459', textColor: 'text-brand-muted' },
  { key: 'murcia',               name: 'Murcia',           short: 'Murcia',    occupancy: 55, avgNight:  90, risk: 5.5,  license: 'VT',  color: '#9A9088', textColor: 'text-brand-muted' },
]

const MUNICIPALITY_DATA = [
  { rank: 1, name: 'Estepona',    status: 'open',       score: 5.85, occupancy: 64, avgNight: 118, note: 'Lowest risk on Costa del Sol. No cap. PP-led, explicitly STR-friendly.' },
  { rank: 2, name: 'Marbella',    status: 'open',       score: 6.35, occupancy: 68, avgNight: 145, note: 'No cap announced. Mayor explicitly stated no Málaga-style moratorium.' },
  { rank: 3, name: 'Mijas',       status: 'open',       score: 6.35, occupancy: 63, avgNight: 112, note: 'Actively facilitates licence registration for properties without cédula.' },
  { rank: 4, name: 'Torremolinos',status: 'open',       score: 6.35, occupancy: 62, avgNight: 108, note: 'Min. 37.5m² floor area since March 2025. No STR zoning announced.' },
  { rank: 5, name: 'Nerja',       status: 'open',       score: 6.35, occupancy: 66, avgNight: 128, note: 'Tourism-dependent. No restrictions. Active Junta enforcement on unregistered.' },
  { rank: 6, name: 'Benalmádena', status: 'open',       score: 6.65, occupancy: 61, avgNight: 105, note: 'VvE statutes require extra scrutiny — registry suspends applications.' },
  { rank: 7, name: 'Fuengirola',  status: 'restricted', score: 7.35, occupancy: 58, avgNight:  98, note: 'Independent street entrance required. 600+ licences cancelled since Aug 2024.' },
  { rank: 8, name: 'Sevilla',     status: 'cap',        score: 7.85, occupancy: 62, avgNight: 115, note: 'City centre and Triana closed. Outer districts open. Saturation rules apply.' },
  { rank: 9, name: 'Málaga',      status: 'closed',     score: 8.35, occupancy: 65, avgNight: 122, note: 'CLOSED: city-wide moratorium until ~2028. Knock-out for new investors.' },
]

// Municipality coordinates [lon, lat]
const MUNI_COORDS: Record<string, [number, number]> = {
  'Estepona':     [-5.147, 36.427],
  'Marbella':     [-4.886, 36.510],
  'Mijas':        [-4.637, 36.596],
  'Torremolinos': [-4.499, 36.620],
  'Nerja':        [-3.879, 36.747],
  'Benalmádena':  [-4.517, 36.601],
  'Fuengirola':   [-4.626, 36.540],
  'Sevilla':      [-5.997, 37.389],
  'Málaga':       [-4.421, 36.721],
}

// Stagger labels above/below to avoid overlap on the dense coastline
const MUNI_LABEL_OFFSET: Record<string, number> = {
  'Estepona':     14,   // below
  'Marbella':     -12,  // above
  'Fuengirola':   14,   // below
  'Mijas':        -12,  // above
  'Benalmádena':  14,   // below
  'Torremolinos': -12,  // above
  'Málaga':       -12,  // above
  'Nerja':        -12,  // above
  'Sevilla':      -12,  // above
}

function muniDotColor(status: string): string {
  if (status === 'open')       return '#1F5C4A'
  if (status === 'restricted') return '#C68B2A'
  if (status === 'cap')        return '#894732'
  return '#6B2314'  // closed
}

// TopoJSON region ID → internal region key
const REGION_ID_MAP: Record<string, string> = {
  '01': 'andalucia',
  '04': 'islas_baleares',
  '05': 'canarias',
  '10': 'comunidad_valenciana',
  '14': 'murcia',
}

// ─── live data bar ─────────────────────────────────────────────────────────────

function LiveDataBar() {
  const stats = [
    { label: 'Municipalities tracked', value: '9' },
    { label: 'Regions covered',        value: '5' },
    { label: 'Avg. occupancy (Canaries)', value: '75%' },
    { label: 'Best gross yield',       value: '9.2%' },
    { label: 'Avg. nightly (Balearics)', value: '€185' },
    { label: 'Analyses completed',     value: '1,240+' },
  ]
  return (
    <FadeUp>
      <div className="border-y border-brand-sand/60 bg-brand-lightgreen/25 py-3.5">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-6">
            {stats.map((s) => (
              <div key={s.label} className="flex items-center gap-2">
                <span className="text-brand-green font-bold text-sm">{s.value}</span>
                <span className="text-brand-muted text-xs">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </FadeUp>
  )
}

// ─── Spain map (react-simple-maps — real geographic data) ─────────────────────

const GEO_STYLE = {
  default: { outline: 'none' },
  hover:   { outline: 'none', cursor: 'pointer' },
  pressed: { outline: 'none' },
}

function HeroMiniMap() {
  const [hovered, setHovered] = useState<string | null>(null)
  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* subtle grid */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.15]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="hero-grid" width="18" height="18" patternUnits="userSpaceOnUse">
            <path d="M 18 0 L 0 0 0 18" fill="none" stroke="#6B6459" strokeWidth="0.5"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hero-grid)" />
      </svg>

      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <ComposableMap
        projection="geoMercator"
        projectionConfig={{ scale: 20000, center: [-4.52, 36.62] }}
        width={800}
        height={400}
        style={{ width: '100%', height: '100%', position: 'absolute', inset: 0 }}
      >
        {/* Spain regions — Andalusia highlighted */}
        <Geographies geography={spainTopoJSON as any}>
          {({ geographies }) =>
            geographies.map((geo) => {
              const isAndalucia = String(geo.id) === '01'
              return (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  fill={isAndalucia ? '#D0DDD8' : '#EAE6DE'}
                  stroke={isAndalucia ? '#9BB5A8' : '#D5CFC5'}
                  strokeWidth={0.4}
                  style={{ default: { outline: 'none' }, hover: { outline: 'none' }, pressed: { outline: 'none' } }}
                />
              )
            })
          }
        </Geographies>

        {/* Municipality markers */}
        {MUNICIPALITY_DATA.map((m) => {
          if (m.name === 'Sevilla') return null   // off-coast, excluded from this view
          const coords = MUNI_COORDS[m.name]
          if (!coords) return null
          const isHov    = hovered === m.name
          const isTop    = m.rank <= 3
          const color    = muniDotColor(m.status)
          const labelY   = MUNI_LABEL_OFFSET[m.name] ?? -12
          const dotR     = isHov ? 7 : isTop ? 6 : 5
          return (
            <Marker
              key={m.name}
              coordinates={coords}
              onMouseEnter={() => setHovered(m.name)}
              onMouseLeave={() => setHovered(null)}
            >
              {/* Soft glow ring */}
              <circle r={dotR + 4} fill={color} opacity={0.12} />
              <circle
                r={dotR}
                fill={isHov ? color : color}
                stroke="white"
                strokeWidth={1.5}
                style={{ cursor: 'pointer' }}
              />
              {/* Always show label */}
              <text
                textAnchor="middle"
                y={labelY}
                style={{
                  fontSize: 9,
                  fontFamily: 'Inter, system-ui, sans-serif',
                  fontWeight: 700,
                  fill: isHov ? color : '#1D1D1B',
                  pointerEvents: 'none',
                  paintOrder: 'stroke',
                  stroke: 'rgba(240,237,229,0.95)',
                  strokeWidth: 4,
                }}
              >
                {m.name}
              </text>
            </Marker>
          )
        })}
      </ComposableMap>

      {/* Legend */}
      <div className="absolute bottom-2 right-2 flex flex-col gap-1.5 bg-white/85 backdrop-blur-sm rounded-lg px-2.5 py-2 shadow-sm">
        {[
          { label: 'Open',       color: '#1F5C4A' },
          { label: 'Restricted', color: '#C68B2A' },
          { label: 'Closed',     color: '#6B2314' },
        ].map((l) => (
          <div key={l.label} className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: l.color }} />
            <span style={{ fontSize: 9, color: '#6B6459', fontFamily: 'Inter, sans-serif', fontWeight: 600 }}>{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function SpainMap({ activeKey, onHover }: { activeKey: string | null; onHover: (k: string | null) => void }) {

  function fillFor(id: string) {
    const key = REGION_ID_MAP[id]
    if (!key) return '#E8E2D6'                                     // unsupported — warm stone
    if (activeKey === key) return '#1F5C4A'                        // active — forest green
    return key === 'andalucia' ? '#B5CBBF' : '#C8D9CF'            // supported — lighter sage tints
  }
  function strokeFor(id: string) {
    const key = REGION_ID_MAP[id]
    if (activeKey === key) return '#14432F'
    return key ? '#9BB5A8' : '#CEC8BC'
  }

  // Mainland + Balearics projection (exclude Canarias id=05)
  // Canarias shown as separate inset to avoid map distortion
  return (
    <div className="relative w-full h-full">

      {/* ── Mainland + Balearics ── */}
      <ComposableMap
        projection="geoMercator"
        projectionConfig={{ scale: 2600, center: [-3.2, 40.2] }}
        style={{ width: '100%', height: '100%' }}
      >
        <Geographies
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          geography={spainTopoJSON as any}
        >
          {({ geographies }) =>
            geographies
              .filter((g) => g.id !== '05')     // hide Canarias from main map
              .map((geo) => (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  fill={fillFor(String(geo.id))}
                  stroke={strokeFor(String(geo.id))}
                  strokeWidth={0.6}
                  style={GEO_STYLE}
                  onMouseEnter={() => {
                    const k = REGION_ID_MAP[String(geo.id)]
                    if (k) onHover(k)
                  }}
                  onMouseLeave={() => onHover(null)}
                />
              ))
          }
        </Geographies>
      </ComposableMap>

      {/* ── Canary Islands inset ── */}
      <div
        className={`absolute bottom-3 left-3 rounded-xl border overflow-hidden transition-all duration-200 ${activeKey === 'canarias' ? 'border-brand-green bg-brand-lightgreen/60 shadow-md' : 'border-brand-sand/70 bg-brand-cream/80'}`}
        style={{ width: 118, height: 76 }}
        onMouseEnter={() => onHover('canarias')}
        onMouseLeave={() => onHover(null)}
      >
        <ComposableMap
          projection="geoMercator"
          projectionConfig={{ scale: 8250, center: [-15.6, 28.3] }}
          style={{ width: 118, height: 62 }}
        >
          <Geographies
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            geography={spainTopoJSON as any}
          >
            {({ geographies }) =>
              geographies
                .filter((g) => g.id === '05')
                .map((geo) => (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    fill={activeKey === 'canarias' ? '#1F5C4A' : '#C8D9CF'}
                    stroke={activeKey === 'canarias' ? '#14432F' : '#9BB5A8'}
                    strokeWidth={0.8}
                    style={GEO_STYLE}
                  />
                ))
            }
          </Geographies>
        </ComposableMap>
        <p className="text-center text-[9px] font-semibold text-brand-muted -mt-1 pb-1.5 tracking-wide">
          Canary Islands
        </p>
      </div>
    </div>
  )
}

// ─── region insights section ──────────────────────────────────────────────────

function RegionInsights() {
  const [active, setActive] = useState<string | null>(null)
  const activeData = REGION_STATS.find((r) => r.key === active)

  const chartData = REGION_STATS.map((r) => ({
    name: r.short,
    occupancy: r.occupancy,
    fill: r.color,
  }))

  return (
    <section className="py-20 lg:py-28 px-6 bg-white border-t border-brand-sand/40">
      <div className="max-w-7xl mx-auto px-0 lg:px-6">
        <FadeUp className="mb-14">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-px w-8 bg-brand-green" />
            <span className="text-brand-green text-[11px] font-bold tracking-[0.16em] uppercase">Regional intelligence</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-brand-dark tracking-tight mb-3">
            5 regions. Real data.
          </h2>
          <p className="text-brand-muted text-base max-w-xl">
            Hover a region to explore occupancy rates, average nightly rates, and regulatory risk scores — updated regularly.
          </p>
        </FadeUp>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-10 items-start">

          {/* Map */}
          <FadeUp delay={0.08}>
            <div className="bg-brand-lightgreen/20 rounded-2xl p-5 border border-brand-sand/40 relative">
              <div className="h-[340px] lg:h-[380px]">
                <SpainMap activeKey={active} onHover={setActive} />
              </div>
              {/* Hover tooltip */}
              <AnimatePresence>
                {activeData && (
                  <motion.div
                    key={activeData.key}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.18 }}
                    className="absolute bottom-5 left-5 right-5 bg-white rounded-xl border border-brand-sand/50 shadow-[0_4px_24px_rgba(29,29,27,0.10)] p-4 grid grid-cols-4 gap-4"
                  >
                    <div>
                      <p className="text-brand-dark font-bold text-sm">{activeData.name}</p>
                      <p className="text-brand-muted text-[10px] mt-0.5">Region</p>
                    </div>
                    <div>
                      <p className="text-brand-green font-bold text-sm">{activeData.occupancy}%</p>
                      <p className="text-brand-muted text-[10px] mt-0.5">Occupancy</p>
                    </div>
                    <div>
                      <p className="text-brand-blue font-bold text-sm">€{activeData.avgNight}</p>
                      <p className="text-brand-muted text-[10px] mt-0.5">Avg. nightly</p>
                    </div>
                    <div>
                      <p className={`font-bold text-sm ${activeData.risk <= 6 ? 'text-brand-green' : activeData.risk <= 7 ? 'text-brand-blue' : 'text-brand-terracotta'}`}>
                        {activeData.risk.toFixed(1)} / 10
                      </p>
                      <p className="text-brand-muted text-[10px] mt-0.5">Risk score</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </FadeUp>

          {/* Charts + region cards */}
          <FadeUp delay={0.14}>
            <div className="space-y-5">

              {/* Occupancy bar chart */}
              <div className="bg-white rounded-2xl border border-brand-sand/50 p-5">
                <p className="text-xs font-bold text-brand-muted uppercase tracking-wider mb-4">Annual occupancy rate by region</p>
                <ResponsiveContainer width="100%" height={148}>
                  <BarChart data={chartData} barSize={32} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 10, fill: '#6B6459' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis hide domain={[0, 100]} />
                    <Tooltip
                      cursor={{ fill: 'rgba(29,29,27,0.04)' }}
                      content={({ active: a, payload }) => {
                        if (!a || !payload?.length) return null
                        const d = payload[0].payload as typeof chartData[0]
                        return (
                          <div className="bg-white border border-brand-sand rounded-lg px-3 py-2 shadow-md">
                            <p className="font-bold text-brand-dark text-xs">{d.name}</p>
                            <p className="text-brand-green text-xs">{d.occupancy}% occupancy</p>
                          </div>
                        )
                      }}
                    />
                    <Bar dataKey="occupancy" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} fillOpacity={active === REGION_STATS[i].key ? 1 : 0.65} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Region stat rows */}
              <div className="bg-white rounded-2xl border border-brand-sand/50 overflow-hidden">
                <div className="grid grid-cols-4 px-4 py-2 bg-brand-sand/30 text-[9px] font-bold text-brand-muted uppercase tracking-wider">
                  <span>Region</span>
                  <span className="text-right">Occ.</span>
                  <span className="text-right">Avg. night</span>
                  <span className="text-right">Risk</span>
                </div>
                {REGION_STATS.map((r) => (
                  <motion.div
                    key={r.key}
                    className={`grid grid-cols-4 px-4 py-3 border-t border-brand-sand/40 cursor-default transition-colors ${active === r.key ? 'bg-brand-lightgreen/40' : 'hover:bg-brand-sand/20'}`}
                    onMouseEnter={() => setActive(r.key)}
                    onMouseLeave={() => setActive(null)}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: r.color }} />
                      <span className="text-xs font-semibold text-brand-dark">{r.short}</span>
                    </div>
                    <span className="text-xs text-right text-brand-green font-semibold">{r.occupancy}%</span>
                    <span className="text-xs text-right text-brand-blue font-semibold">€{r.avgNight}</span>
                    <span className={`text-xs text-right font-semibold ${r.risk <= 6 ? 'text-brand-green' : r.risk <= 7 ? 'text-brand-blue' : 'text-brand-terracotta'}`}>
                      {r.risk}
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>
          </FadeUp>
        </div>
      </div>
    </section>
  )
}

// ─── municipality section ──────────────────────────────────────────────────────

const STATUS_CONFIG = {
  open:       { label: 'Open',       bg: 'bg-brand-lightgreen', text: 'text-brand-green',      dot: 'bg-brand-green'      },
  restricted: { label: 'Restricted', bg: 'bg-brand-lightblue',  text: 'text-brand-blue',       dot: 'bg-brand-blue'       },
  cap:        { label: 'Cap',        bg: 'bg-amber-50',         text: 'text-amber-700',        dot: 'bg-amber-500'        },
  closed:     { label: 'Closed',     bg: 'bg-red-50',           text: 'text-brand-terracotta', dot: 'bg-brand-terracotta' },
}

function MunicipalitySection() {
  const [expanded, setExpanded] = useState<string | null>(null)

  return (
    <section className="py-20 lg:py-28 px-6 bg-brand-cream border-t border-brand-sand/40">
      <div className="max-w-7xl mx-auto">
        <FadeUp className="mb-14">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-px w-8 bg-brand-green" />
            <span className="text-brand-green text-[11px] font-bold tracking-[0.16em] uppercase">Andalusia · Phase 1 data</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold text-brand-dark tracking-tight mb-3">
                Municipality STR rankings
              </h2>
              <p className="text-brand-muted text-base max-w-xl">
                9 Costa del Sol municipalities ranked by regulatory risk for new investors — sourced from official PGOU decisions, municipal ordinances, and verified STR registrations.
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-xs text-brand-muted">Last verified</p>
              <p className="text-sm font-semibold text-brand-dark">May 2026</p>
            </div>
          </div>
        </FadeUp>

        <FadeUp delay={0.08}>
          <div className="rounded-2xl border border-brand-sand/50 overflow-hidden bg-white shadow-[0_2px_24px_rgba(29,29,27,0.06)]">

            {/* Table header */}
            <div className="grid grid-cols-[2rem_1fr_auto_auto_auto] sm:grid-cols-[2rem_1fr_120px_90px_90px] gap-3 px-5 py-3 bg-brand-sand/30 text-[9px] font-bold text-brand-muted uppercase tracking-wider">
              <span>#</span>
              <span>Municipality</span>
              <span className="text-center hidden sm:block">Status</span>
              <span className="text-right hidden sm:block">Occ.</span>
              <span className="text-right">Risk score</span>
            </div>

            {MUNICIPALITY_DATA.map((m) => {
              const sc = STATUS_CONFIG[m.status as keyof typeof STATUS_CONFIG]
              const isOpen = expanded === m.name
              const barWidth = `${((m.score - 4) / 6) * 100}%`
              const barColor = m.score <= 6.5 ? 'bg-brand-green' : m.score <= 7.5 ? 'bg-brand-blue' : 'bg-brand-terracotta'
              const scoreColor = m.score <= 6.5 ? 'text-brand-green' : m.score <= 7.5 ? 'text-brand-blue' : 'text-brand-terracotta'

              return (
                <div key={m.name} className="border-t border-brand-sand/40">
                  <button
                    className="w-full grid grid-cols-[2rem_1fr_auto_auto_auto] sm:grid-cols-[2rem_1fr_120px_90px_90px] gap-3 px-5 py-3.5 hover:bg-brand-sand/15 transition-colors text-left items-center"
                    onClick={() => setExpanded(isOpen ? null : m.name)}
                  >
                    <span className="text-brand-muted text-xs font-mono">{String(m.rank).padStart(2, '0')}</span>
                    <div className="flex items-center gap-2.5">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${sc.dot}`} />
                      <span className="font-semibold text-brand-dark text-sm">{m.name}</span>
                    </div>
                    <div className="hidden sm:flex justify-center">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide ${sc.bg} ${sc.text}`}>
                        {sc.label}
                      </span>
                    </div>
                    <span className="hidden sm:block text-xs text-right text-brand-green font-semibold">{m.occupancy}%</span>
                    <div className="flex items-center justify-end gap-2">
                      <div className="w-16 h-1.5 bg-brand-sand rounded-full overflow-hidden hidden sm:block">
                        <div className={`h-full rounded-full ${barColor}`} style={{ width: barWidth }} />
                      </div>
                      <span className={`text-sm font-bold ${scoreColor}`}>{m.score.toFixed(2)}</span>
                    </div>
                  </button>

                  {/* Expanded detail */}
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-4 pt-1 bg-brand-sand/10 border-t border-brand-sand/30">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-3">
                            <div>
                              <p className="text-[9px] font-bold text-brand-muted uppercase tracking-wider mb-1">Status</p>
                              <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide ${sc.bg} ${sc.text}`}>
                                {sc.label}
                              </span>
                            </div>
                            <div>
                              <p className="text-[9px] font-bold text-brand-muted uppercase tracking-wider mb-1">Occupancy</p>
                              <p className="text-sm font-bold text-brand-green">{m.occupancy}%</p>
                            </div>
                            <div>
                              <p className="text-[9px] font-bold text-brand-muted uppercase tracking-wider mb-1">Avg. nightly</p>
                              <p className="text-sm font-bold text-brand-blue">€{m.avgNight}</p>
                            </div>
                            <div>
                              <p className="text-[9px] font-bold text-brand-muted uppercase tracking-wider mb-1">Risk score</p>
                              <p className={`text-sm font-bold ${scoreColor}`}>{m.score.toFixed(2)} / 10</p>
                            </div>
                          </div>
                          <p className="text-xs text-brand-muted leading-relaxed">{m.note}</p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}

            {/* Footer note */}
            <div className="px-5 py-3 bg-brand-sand/20 border-t border-brand-sand/40 flex items-center justify-between">
              <p className="text-[10px] text-brand-muted">Risk score = regional base (6.35) + municipal modifier. Lower is better for new investors.</p>
              <p className="text-[10px] text-brand-green font-semibold shrink-0 ml-4">Andalusia Phase 1 · 9 municipalities</p>
            </div>
          </div>
        </FadeUp>
      </div>
    </section>
  )
}

// ─── showcase: sample analysis ────────────────────────────────────────────────

function ShowcaseSection() {
  // Sample: Marbella, €320k, 2BR — realistic calculated numbers
  const sample = {
    address:       'Paseo del Mar 8, Marbella, Málaga',
    price:         320_000,
    totalInv:      350_000,
    grossIncome:   29_625,
    management:     5_925,
    otherOps:         890,
    noi:           22_810,
    grossYield:    8.46,
    adjYield:      8.46,
    payback:       15.3,
    occupancy:     65,
    avgNight:      125,
    region:        'Andalusia',
    municipality:  'Marbella',
    licenseType:   'VFT (Vivienda con Fines Turísticos)',
    licenseMin:    100,
    riskScore:     6.35,
    transferable:  false,
    verdict:       'BUY' as Verdict,
    axes: [
      { label: 'License Obtainability', score: 5, color: 'bg-brand-green',      textColor: 'text-brand-green'      },
      { label: 'Regulatory Stability',  score: 5, color: 'bg-brand-blue',       textColor: 'text-brand-blue'       },
      { label: 'Moratorium Risk',       score: 5, color: 'bg-brand-blue',       textColor: 'text-brand-blue'       },
      { label: 'Tax Burden',            score: 5, color: 'bg-brand-blue',       textColor: 'text-brand-blue'       },
      { label: 'Enforcement Intensity', score: 5, color: 'bg-brand-blue',       textColor: 'text-brand-blue'       },
    ],
  }

  const fmtEuro  = (n: number) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n)
  const fmtPct   = (n: number) => `${n.toFixed(1)}%`

  return (
    <section className="py-20 lg:py-28 px-6 bg-white border-t border-brand-sand/40">
      <div className="max-w-7xl mx-auto">

        <FadeUp className="mb-14">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-px w-8 bg-brand-green" />
            <span className="text-brand-green text-[11px] font-bold tracking-[0.16em] uppercase">Example output</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold text-brand-dark tracking-tight mb-3">
                What your analysis looks like
              </h2>
              <p className="text-brand-muted text-base max-w-xl">
                Real output — legal verdict, risk-adjusted yield, municipal status, and full financial breakdown.
              </p>
            </div>
            <span className="shrink-0 px-3 py-1.5 bg-brand-lightgreen rounded-full text-brand-green text-xs font-bold">
              Sample · Marbella 2BR
            </span>
          </div>
        </FadeUp>

        <FadeUp delay={0.08}>
          <div className="rounded-2xl border border-brand-sand/40 overflow-hidden shadow-[0_4px_40px_rgba(29,29,27,0.09)]">

            {/* Verdict header */}
            <div className="bg-brand-green px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-white font-bold text-3xl tracking-tight">BUY</span>
                  <span className="px-2.5 py-0.5 bg-white/20 rounded text-white/90 text-xs font-semibold uppercase tracking-wider">Verdict</span>
                </div>
                <p className="text-white/70 text-sm max-w-lg">
                  The risk-adjusted yield of {fmtPct(sample.adjYield)} combined with an open, STR-friendly municipality (Marbella, score {sample.riskScore}/10) makes this a compelling purchase opportunity.
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-white font-bold text-4xl leading-none">{fmtPct(sample.adjYield)}</p>
                <p className="text-white/55 text-xs mt-1.5">risk-adjusted yield</p>
                <p className="text-white/55 text-xs">{sample.address.split(',')[0]}</p>
              </div>
            </div>

            {/* Content */}
            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-brand-sand/50">

              {/* Financial */}
              <div className="p-6 lg:p-7 space-y-1">
                <p className="text-[10px] font-bold text-brand-muted uppercase tracking-wider mb-3">Investment</p>
                {[
                  { lbl: 'Purchase price',         val: fmtEuro(sample.price)                 },
                  { lbl: 'ITP/IGIC (7%)',           val: fmtEuro(sample.price * 0.07)          },
                  { lbl: 'Licence costs',           val: fmtEuro(sample.licenseMin)            },
                  { lbl: 'Furnishing',              val: fmtEuro(7_500)                        },
                  { lbl: 'Total investment',        val: fmtEuro(sample.totalInv), bold: true  },
                ].map((r) => (
                  <div key={r.lbl} className="flex justify-between items-center py-1.5 border-b border-brand-sand/40 last:border-0">
                    <span className={`text-xs ${r.bold ? 'font-bold text-brand-dark' : 'text-brand-muted'}`}>{r.lbl}</span>
                    <span className={`text-xs font-bold ${r.bold ? 'text-brand-dark text-sm' : 'text-brand-dark'}`}>{r.val}</span>
                  </div>
                ))}

                <p className="text-[10px] font-bold text-brand-muted uppercase tracking-wider mb-2 pt-4">Annual operations</p>
                {[
                  { lbl: 'Gross rental income',    val: fmtEuro(sample.grossIncome),  color: 'text-brand-green'      },
                  { lbl: 'Management costs (20%)', val: `−${fmtEuro(sample.management)}`,  color: 'text-brand-terracotta' },
                  { lbl: 'Other operational',      val: `−${fmtEuro(sample.otherOps)}`,     color: 'text-brand-terracotta' },
                  { lbl: 'Net operating income',   val: fmtEuro(sample.noi), bold: true, color: 'text-brand-green'   },
                ].map((r) => (
                  <div key={r.lbl} className="flex justify-between items-center py-1.5 border-b border-brand-sand/40 last:border-0">
                    <span className={`text-xs ${r.bold ? 'font-bold text-brand-dark' : 'text-brand-muted'}`}>{r.lbl}</span>
                    <span className={`text-xs font-bold ${r.bold ? 'text-sm ' : ''}${r.color}`}>{r.val}</span>
                  </div>
                ))}

                <p className="text-[10px] font-bold text-brand-muted uppercase tracking-wider mb-2 pt-4">Returns</p>
                <div className="grid grid-cols-3 gap-4 pt-1">
                  {[
                    { lbl: 'Gross yield',    val: fmtPct(sample.grossYield), color: 'text-brand-dark'  },
                    { lbl: 'Adj. yield',     val: fmtPct(sample.adjYield),  color: 'text-brand-green' },
                    { lbl: 'Payback',        val: `${sample.payback} yr`,   color: 'text-brand-blue'  },
                  ].map((m) => (
                    <div key={m.lbl} className="bg-brand-sand/25 rounded-xl p-3 text-center">
                      <p className={`text-base font-bold ${m.color}`}>{m.val}</p>
                      <p className="text-[9px] text-brand-muted mt-0.5">{m.lbl}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Legal */}
              <div className="p-6 lg:p-7">
                <p className="text-[10px] font-bold text-brand-muted uppercase tracking-wider mb-3">Legal analysis</p>
                {[
                  { lbl: 'Region',          val: sample.region         },
                  { lbl: 'Municipality',    val: sample.municipality   },
                  { lbl: 'STR status',      val: 'Open — no cap',      bold: true, color: 'text-brand-green' },
                  { lbl: 'Licence type',    val: 'VFT'                 },
                  { lbl: 'Licence cost',    val: `from ${fmtEuro(sample.licenseMin)}` },
                  { lbl: 'Regional risk',   val: `${sample.riskScore} / 10`, bold: true },
                ].map((r) => (
                  <div key={r.lbl} className="flex justify-between items-center py-1.5 border-b border-brand-sand/40 last:border-0">
                    <span className="text-xs text-brand-muted">{r.lbl}</span>
                    <span className={`text-xs font-bold ${r.color ?? 'text-brand-dark'}`}>{r.val}</span>
                  </div>
                ))}

                <p className="text-[10px] font-bold text-brand-muted uppercase tracking-wider mb-3 mt-5">Risk axes (1 = low · 10 = high)</p>
                <div className="space-y-2.5">
                  {sample.axes.map((ax) => (
                    <div key={ax.label}>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] text-brand-muted">{ax.label}</span>
                        <span className={`text-[10px] font-bold ${ax.textColor}`}>{ax.score}/10</span>
                      </div>
                      <div className="h-1.5 bg-brand-sand rounded-full overflow-hidden">
                        <div className={`h-1.5 rounded-full ${ax.color}`} style={{ width: `${ax.score * 10}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Market data strip */}
                <div className="mt-5 bg-brand-lightblue/40 rounded-xl p-4 grid grid-cols-3 gap-3">
                  {[
                    { lbl: 'Occupancy',       val: `${sample.occupancy}%`  },
                    { lbl: 'Avg. nightly',    val: `€${sample.avgNight}`   },
                    { lbl: 'Bedrooms',        val: '2 BR'                  },
                  ].map((m) => (
                    <div key={m.lbl} className="text-center">
                      <p className="text-sm font-bold text-brand-blue">{m.val}</p>
                      <p className="text-[9px] text-brand-muted mt-0.5">{m.lbl}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </FadeUp>
      </div>
    </section>
  )
}

// ─── PDF preview section ──────────────────────────────────────────────────────

function PDFPreviewSection() {
  return (
    <section className="py-20 lg:py-28 px-6 bg-brand-dark">
      <div className="max-w-7xl mx-auto">

        <FadeUp className="mb-14">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-px w-8 bg-brand-green" />
            <span className="text-brand-green text-[11px] font-bold tracking-[0.16em] uppercase">Free with every analysis</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight mb-3">
            Your report, ready to download.
          </h2>
          <p className="text-white/55 text-base max-w-xl">
            Every analysis generates a single-page PDF — legal verdict, risk axes, full financial breakdown, and market data. Shareable with your agent, notary, or lender.
          </p>
        </FadeUp>

        <FadeUp delay={0.1}>
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-10 items-start">

            {/* PDF mock */}
            <div className="bg-white rounded-2xl overflow-hidden shadow-[0_20px_80px_rgba(0,0,0,0.35)]" style={{ fontFamily: 'Helvetica, Arial, sans-serif' }}>

              {/* PDF header */}
              <div className="px-6 py-4 border-b border-[#D8CBB8] flex items-end justify-between">
                <span className="text-[#1F5C4A] font-bold text-lg">Mijndroomhuis</span>
                <div className="text-right">
                  <p className="text-[10px] text-[#6B6459]">Report: 15 May 2026</p>
                  <p className="text-[12px] font-bold text-[#1D1D1B]">Paseo del Mar 8, Marbella</p>
                </div>
              </div>

              {/* PDF verdict bar */}
              <div className="bg-[#1F5C4A] px-6 py-4 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-white font-bold text-xl">BUY</span>
                    <span className="px-1.5 py-0.5 bg-white/20 rounded text-white/80 text-[9px] font-semibold uppercase">Verdict</span>
                  </div>
                  <p className="text-white/60 text-[10px] mt-1">Risk-adjusted yield significantly above threshold. Municipality open.</p>
                </div>
                <div className="text-right">
                  <p className="text-white font-bold text-2xl">8.5%</p>
                  <p className="text-white/60 text-[9px]">risk-adjusted yield</p>
                </div>
              </div>

              {/* PDF two-column content */}
              <div className="px-6 py-4 grid grid-cols-2 gap-5 text-[10px] text-[#1D1D1B]">
                {/* Left col */}
                <div>
                  <p className="font-bold text-[9px] uppercase tracking-wider text-[#6B6459] border-b border-[#D8CBB8] pb-1 mb-2">Financial Overview</p>
                  {[
                    ['Purchase price', '€320,000'],
                    ['ITP/IGIC (7%)', '€22,400'],
                    ['Licence costs', '€100'],
                    ['Furnishing', '€7,500'],
                    ['Total investment', '€350,000'],
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between py-0.5 border-b border-[#D8CBB8]/60 last:border-0">
                      <span className="text-[#6B6459] text-[9px]">{l}</span>
                      <span className="font-bold text-[9px]">{v}</span>
                    </div>
                  ))}
                  <p className="font-bold text-[9px] uppercase tracking-wider text-[#6B6459] border-b border-[#D8CBB8] pb-1 mb-2 mt-3">Annual Operations</p>
                  {[
                    ['Gross rental income', '€29,625', '#1F5C4A'],
                    ['Management (20%)', '−€5,925', '#894732'],
                    ['Other ops', '−€890', '#894732'],
                    ['Net operating income', '€22,810', '#1F5C4A'],
                  ].map(([l, v, c]) => (
                    <div key={l} className="flex justify-between py-0.5 border-b border-[#D8CBB8]/60 last:border-0">
                      <span className="text-[#6B6459] text-[9px]">{l}</span>
                      <span className="font-bold text-[9px]" style={{ color: c || '#1D1D1B' }}>{v}</span>
                    </div>
                  ))}
                </div>
                {/* Right col */}
                <div>
                  <p className="font-bold text-[9px] uppercase tracking-wider text-[#6B6459] border-b border-[#D8CBB8] pb-1 mb-2">Legal Analysis</p>
                  {[
                    ['Region', 'Andalusia'],
                    ['Municipality', 'Marbella'],
                    ['Licence type', 'VFT'],
                    ['Risk score', '6.35 / 10'],
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between py-0.5 border-b border-[#D8CBB8]/60 last:border-0">
                      <span className="text-[#6B6459] text-[9px]">{l}</span>
                      <span className="font-bold text-[9px]">{v}</span>
                    </div>
                  ))}
                  <p className="font-bold text-[9px] uppercase tracking-wider text-[#6B6459] border-b border-[#D8CBB8] pb-1 mb-2 mt-3">Risk Axes (1–10)</p>
                  {[
                    ['License Obtainability', 5, '#1F5C4A'],
                    ['Regulatory Stability',  5, '#6F8F7B'],
                    ['Moratorium Risk',        5, '#6F8F7B'],
                    ['Tax Burden',             5, '#6F8F7B'],
                    ['Enforcement Intensity',  5, '#6F8F7B'],
                  ].map(([l, score, c]) => (
                    <div key={l as string} className="mb-1.5">
                      <div className="flex justify-between mb-0.5">
                        <span className="text-[8px] text-[#6B6459]">{l}</span>
                        <span className="text-[8px] font-bold" style={{ color: c as string }}>{score}/10</span>
                      </div>
                      <div className="h-1 bg-[#D8CBB8] rounded-full overflow-hidden">
                        <div className="h-1 rounded-full" style={{ width: `${(score as number) * 10}%`, backgroundColor: c as string }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* PDF footer */}
              <div className="px-6 py-3 border-t border-[#D8CBB8] flex justify-between items-center">
                <p className="text-[8px] text-[#6B6459]">Snapshot based on publicly available regulations. Always verify with a local lawyer.</p>
                <span className="text-[8px] font-bold text-[#1F5C4A]">Mijndroomhuis · 2026</span>
              </div>
            </div>

            {/* What's included */}
            <div className="space-y-5">
              <p className="text-white/70 text-sm leading-relaxed">
                The PDF is generated instantly from your analysis — no email required, no account needed. Download it, share it, or archive it.
              </p>

              {[
                {
                  icon: '⚖️',
                  title: 'Legal verdict',
                  desc: 'BUY / NEUTRAL / DO NOT BUY with full explanation based on regional and municipal STR law.',
                },
                {
                  icon: '📊',
                  title: 'Risk axes',
                  desc: '5 risk dimensions scored 1–10: licence obtainability, regulatory stability, moratorium risk, tax burden, enforcement.',
                },
                {
                  icon: '💶',
                  title: 'Full financials',
                  desc: 'Total investment, gross income, NOI, gross yield, risk-adjusted yield, and payback period.',
                },
                {
                  icon: '🗺️',
                  title: 'Municipal status',
                  desc: 'Whether your specific municipality is open, restricted, capped, or closed to new STR registrations.',
                },
              ].map((item) => (
                <div key={item.title} className="flex gap-4 items-start">
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0 text-lg">
                    {item.icon}
                  </div>
                  <div>
                    <p className="text-white font-semibold text-sm mb-0.5">{item.title}</p>
                    <p className="text-white/45 text-xs leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}

              <div className="pt-2">
                <div className="flex items-center gap-2 text-brand-green text-sm font-semibold">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Completely free — no account required
                </div>
              </div>
            </div>
          </div>
        </FadeUp>
      </div>
    </section>
  )
}

// ─── main page ────────────────────────────────────────────────────────────────

export default function Home() {
  const [address, setAddress]     = useState('')
  const [price, setPrice]         = useState('')
  const [bedrooms, setBedrooms]   = useState('2')
  const [bathrooms, setBathrooms] = useState('1')
  const [guests, setGuests]       = useState('4')
  const [furnishing, setFurnishing] = useState('7500')
  const [occupancyOverride, setOccupancyOverride]   = useState('')
  const [nightlyRateOverride, setNightlyRateOverride] = useState('')
  const [showAdvanced, setShowAdvanced] = useState(false)

  const [fase, setFase]       = useState<Fase>('form')
  const [error, setError]     = useState<string | null>(null)
  const [result, setResult]   = useState<AnalyseResult | null>(null)

  const formRef    = useRef<HTMLDivElement>(null)
  const gateRef    = useRef<HTMLDivElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)

  function scrollToForm() {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setResult(null)
    setFase('loading')

    try {
      const purchasePrice = parseFloat(price.replace(/[^0-9,]/g, '').replace(',', '.'))
      if (isNaN(purchasePrice) || purchasePrice < 50_000) {
        throw new Error('Please enter a valid purchase price (minimum €50,000)')
      }

      const body: Record<string, unknown> = {
        address:        address.trim(),
        purchase_price: purchasePrice,
        bedrooms:       Math.max(1, parseInt(bedrooms) || 2),
        baths:          Math.max(1, parseFloat(bathrooms) || 1),
        guests:         Math.max(1, parseInt(guests) || 4),
      }

      const furnishingVal = parseFloat(furnishing)
      if (!isNaN(furnishingVal) && furnishingVal >= 0) body.furnishing = furnishingVal

      if (occupancyOverride) {
        const oc = parseFloat(occupancyOverride.replace(',', '.')) / 100
        if (!isNaN(oc) && oc > 0 && oc <= 1) body.occupancy_override = oc
      }
      if (nightlyRateOverride) {
        const nr = parseFloat(nightlyRateOverride.replace(',', '.'))
        if (!isNaN(nr) && nr > 0) body.nightly_rate_override = nr
      }

      let res: Response
      try {
        res = await fetch('/api/analyse', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify(body),
        })
      } catch {
        throw new Error('Unable to connect to the server. Please check your internet connection.')
      }

      let data: unknown
      try {
        data = await res.json()
      } catch {
        throw new Error(`The server returned an unreadable response (HTTP ${res.status}).`)
      }

      if (!res.ok) {
        const serverMsg = (data as Record<string, unknown>)?.error
        throw new Error(
          typeof serverMsg === 'string' && serverMsg.length > 0
            ? serverMsg
            : `Analysis error (HTTP ${res.status}). Please try again.`,
        )
      }

      const analysisResult = data as AnalyseResult
      if (!analysisResult?.advice?.verdict || !analysisResult?.yield || !analysisResult?.legal) {
        throw new Error('The server returned an incomplete result. Please try again.')
      }

      setResult(analysisResult)
      setFase('gate')
      setTimeout(() => gateRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message
        : typeof err === 'string' ? err
        : 'An unknown error occurred. Please try again.'
      setError(msg)
      setFase('form')
    }
  }

  function handleDownload() {
    setFase('results')
    setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150)
  }

  function handleNewAnalysis() {
    setResult(null)
    setError(null)
    setFase('form')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const inputClass =
    'w-full px-4 py-3.5 rounded-xl border border-brand-sand bg-white focus:border-brand-green focus:ring-2 focus:ring-brand-green/15 outline-none transition-all duration-200 text-brand-dark placeholder:text-brand-muted/50 text-sm'

  return (
    <div className="min-h-screen bg-brand-cream">
      <Nav onScrollToForm={scrollToForm} />

      {/* Hero */}
      <AnimatePresence>
        {fase === 'form' && (
          <motion.div key="hero" exit={{ opacity: 0, transition: { duration: 0.2 } }}>
            <Hero onScrollToForm={scrollToForm} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Analysis section ── */}
      <section ref={formRef} id="analyse" className={`px-6 pb-28 ${fase !== 'form' ? 'pt-28' : ''}`}>
        <div className="max-w-3xl mx-auto">
          <AnimatePresence mode="wait">

            {/* FORM */}
            {fase === 'form' && (
              <motion.div key="form" variants={pageVariant} initial="hidden" animate="visible" exit="exit">
                <div className="bg-white rounded-3xl shadow-[0_4px_40px_rgba(29,29,27,0.08)] border border-brand-sand/50 p-8 lg:p-10">
                  <h2 className="text-2xl font-bold text-brand-dark mb-1">Analyse a property</h2>
                  <p className="text-brand-muted text-sm mb-8">Enter a Spanish address and receive your purchase advice instantly.</p>

                  <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Address */}
                    <div>
                      <label className="block text-sm font-semibold text-brand-dark mb-2" htmlFor="address">
                        Property address
                      </label>
                      <input
                        id="address" type="text" value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="e.g. Calle del Mar 12, Torrevieja, Alicante"
                        required minLength={5} className={inputClass}
                      />
                      <p className="mt-1.5 text-xs text-brand-muted">
                        Supported regions: Andalusia · Balearic Islands · Canary Islands · Murcia · Comunitat Valenciana
                      </p>
                    </div>

                    {/* Purchase price */}
                    <div>
                      <label className="block text-sm font-semibold text-brand-dark mb-2" htmlFor="price">
                        Purchase price
                      </label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-muted font-semibold text-sm">€</span>
                        <input
                          id="price" type="text" inputMode="numeric"
                          value={price} onChange={(e) => setPrice(e.target.value)}
                          placeholder="250,000" required className={`${inputClass} pl-8`}
                        />
                      </div>
                    </div>

                    {/* Bedrooms / Bathrooms / Guests */}
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { id: 'bedrooms',  label: 'Bedrooms',  value: bedrooms,   set: setBedrooms,   min: 1, max: 20, step: 1   },
                        { id: 'bathrooms', label: 'Bathrooms', value: bathrooms,  set: setBathrooms,  min: 1, max: 20, step: 0.5 },
                        { id: 'guests',    label: 'Max guests',value: guests,     set: setGuests,     min: 1, max: 30, step: 1   },
                      ].map(({ id, label, value, set, min, max, step }) => (
                        <div key={id}>
                          <label className="block text-sm font-semibold text-brand-dark mb-2" htmlFor={id}>{label}</label>
                          <input
                            id={id} type="number" value={value}
                            onChange={(e) => set(e.target.value)}
                            min={min} max={max} step={step} required className={inputClass}
                          />
                        </div>
                      ))}
                    </div>

                    {/* Advanced options */}
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowAdvanced(!showAdvanced)}
                        className="flex items-center gap-2 text-sm text-brand-blue hover:text-brand-dark transition-colors font-medium"
                      >
                        <motion.svg
                          animate={{ rotate: showAdvanced ? 90 : 0 }}
                          transition={{ duration: 0.2 }}
                          className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </motion.svg>
                        Advanced options
                      </button>

                      <AnimatePresence>
                        {showAdvanced && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.25, ease }}
                            className="overflow-hidden"
                          >
                            <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-brand-lightgreen/50 rounded-2xl p-4">
                              {[
                                { id: 'furnishing',    label: 'Furnishing (€)',         value: furnishing,         set: setFurnishing,         placeholder: '7500',      min: 0 },
                                { id: 'occupancy',     label: 'Occupancy override (%)', value: occupancyOverride,   set: setOccupancyOverride,   placeholder: 'e.g. 65',  min: 1, max: 100 },
                                { id: 'nightly-rate',  label: 'Nightly rate override (€)', value: nightlyRateOverride, set: setNightlyRateOverride, placeholder: 'e.g. 120', min: 1 },
                              ].map(({ id, label, value, set, placeholder, min, max }) => (
                                <div key={id}>
                                  <label className="block text-xs font-semibold text-brand-muted mb-1.5" htmlFor={id}>{label}</label>
                                  <input
                                    id={id} type="number" value={value}
                                    onChange={(e) => set(e.target.value)}
                                    placeholder={placeholder} min={min} max={max}
                                    className="w-full px-3 py-2.5 rounded-xl border border-brand-sand bg-white focus:border-brand-green focus:ring-2 focus:ring-brand-green/15 outline-none transition-all text-sm text-brand-dark"
                                  />
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Error */}
                    <AnimatePresence>
                      {error && (
                        <motion.div
                          initial={{ opacity: 0, y: -8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          className="flex gap-2 items-start bg-brand-terracotta/8 border border-brand-terracotta/25 rounded-xl px-4 py-3"
                        >
                          <span className="text-brand-terracotta mt-0.5 shrink-0">⚠</span>
                          <p className="text-brand-terracotta text-sm">{error}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Submit */}
                    <motion.button
                      type="submit"
                      whileHover={{ scale: 1.01, boxShadow: '0 8px 32px rgba(31,92,74,0.22)' }}
                      whileTap={{ scale: 0.98 }}
                      className="w-full py-4 bg-brand-green text-white font-bold rounded-2xl hover:bg-brand-green/90 transition-colors text-base flex items-center justify-center gap-2"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                      Analyse property
                    </motion.button>
                  </form>
                </div>
              </motion.div>
            )}

            {/* LOADER */}
            {fase === 'loading' && (
              <motion.div key="loader" variants={pageVariant} initial="hidden" animate="visible" exit="exit">
                <Spinner />
              </motion.div>
            )}

            {/* GATE */}
            {fase === 'gate' && result && (
              <motion.div
                key="gate" ref={gateRef}
                variants={pageVariant} initial="hidden" animate="visible" exit="exit"
                className="bg-white rounded-3xl shadow-[0_4px_40px_rgba(29,29,27,0.08)] border border-brand-sand/50 overflow-hidden"
              >
                <AnalysisGate data={result} onDownload={handleDownload} />
              </motion.div>
            )}

            {/* RESULTS */}
            {fase === 'results' && result && (
              <motion.div key="results" ref={resultsRef} variants={pageVariant} initial="hidden" animate="visible" exit="exit">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="font-bold text-brand-dark text-xl">Analysis result</h2>
                  <button
                    onClick={handleNewAnalysis}
                    className="text-sm text-brand-blue hover:text-brand-dark transition-colors font-medium"
                  >
                    ← New analysis
                  </button>
                </div>
                <ResultsView data={result} />
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </section>

      {/* Data sections — only in form state */}
      <AnimatePresence>
        {fase === 'form' && (
          <motion.div
            key="data-sections"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
          >
            <LiveDataBar />
            <RegionInsights />
            <MunicipalitySection />
            <ShowcaseSection />
            <PDFPreviewSection />
            <div className="border-t border-brand-sand/40 bg-brand-lightgreen/30">
              <HowItWorks />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="bg-brand-dark py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-brand-green" />
            <span className="text-white font-bold">Mijndroomhuis</span>
          </div>
          <p className="text-brand-muted text-xs text-center">
            © {new Date().getFullYear()} Mijndroomhuis · Advice based on publicly available regulations · Not legal advice
          </p>
          <div className="flex items-center gap-1.5 text-xs text-brand-muted">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-green animate-pulse" />
            Analysis in 30 seconds
          </div>
        </div>
      </footer>
    </div>
  )
}
