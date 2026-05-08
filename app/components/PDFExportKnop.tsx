'use client'

/* eslint-disable @typescript-eslint/no-explicit-any */
import { PDFDownloadLink } from '@react-pdf/renderer'
import { AnalysePDF } from '@/lib/pdf-generator'
import type { AnalyseResult } from '@/types'

// De @react-pdf/renderer types staan geen render-prop als children toe in TS,
// maar het werkt correct op runtime. We casten naar any om de build niet te blokkeren.
const DownloadLink = PDFDownloadLink as any

interface Props {
  data: AnalyseResult
  /** Wordt aangeroepen zodra de gebruiker op de knop klikt (download gestart) */
  onDownload?: () => void
  /** 'gate' = grote prominente knop voor de tussenpagina */
  variant?: 'default' | 'gate'
}

export default function PDFExportKnop({ data, onDownload, variant = 'default' }: Props) {
  const fileName = `mijndroomhuis-analyse-${new Date().toISOString().slice(0, 10)}.pdf`

  if (variant === 'gate') {
    return (
      // div vangt de klik af zodat onDownload vóór de navigatie van de <a> wordt aangeroepen
      <div onClick={onDownload}>
        <DownloadLink document={<AnalysePDF data={data} />} fileName={fileName}>
          {({ loading }: { loading: boolean }) => (
            <button
              disabled={loading}
              className="flex items-center gap-3 px-8 py-4 bg-brand-green text-white rounded-2xl font-bold text-lg hover:bg-brand-green/90 disabled:opacity-60 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5"
            >
              {loading ? (
                <>
                  <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  PDF wordt aangemaakt…
                </>
              ) : (
                <>
                  <svg className="w-6 h-6 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293V19a2 2 0 01-2 2z" />
                  </svg>
                  Download gratis rapport
                </>
              )}
            </button>
          )}
        </DownloadLink>
      </div>
    )
  }

  // variant === 'default': kleine knop in de resultatenpagina
  return (
    <DownloadLink document={<AnalysePDF data={data} />} fileName={fileName}>
      {({ loading }: { loading: boolean }) => (
        <button
          disabled={loading}
          className="flex items-center gap-2 px-6 py-3 bg-brand-green text-white rounded-xl font-semibold hover:bg-brand-green/90 disabled:opacity-60 transition-colors"
        >
          {loading ? (
            <>
              <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              PDF wordt aangemaakt…
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download PDF-rapport
            </>
          )}
        </button>
      )}
    </DownloadLink>
  )
}
