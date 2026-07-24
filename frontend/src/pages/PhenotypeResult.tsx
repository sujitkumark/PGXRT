import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import UserMenu from '../components/UserMenu'

// ── Types ─────────────────────────────────────────────────────────────────────

interface MatcherMetadata {
  namedAlleleMatcherVersion: string
  genomeBuild: string
  inputFilename: string
  timestamp: string
  sampleId: string
}

interface AlleleInfo {
  name: string
  function: string
  reference: boolean
  activityValue: string | null
}

interface SourceDiplotype {
  label: string
  allele1: AlleleInfo | null
  allele2: AlleleInfo | null
  phenotypes: string[]
  activityScore: number | string | null
  inferred: boolean
  combination: boolean
  outsidePhenotype: boolean
}

interface GeneMessage {
  rule_name: string
  exception_type: string
  message: string
}

interface VariantCall {
  gene: string
  chromosome: string
  position: number
  dbSnpId: string | null
  call: string
  referenceAllele: string
  hasUndocumentedVariations: boolean
  warnings: string[]
}

interface GeneReport {
  geneSymbol: string
  chr: string
  phased: boolean
  callSource: string
  sourceDiplotypes: SourceDiplotype[]
  messages: GeneMessage[]
  relatedDrugs: string[]
  variants: VariantCall[]
  hasUndocumentedVariations: boolean
}

interface PhenotypeData {
  matcherMetadata: MatcherMetadata
  geneReports: Record<string, GeneReport>
  unannotatedGeneCalls: Record<string, unknown>
}

// ── Color helpers ─────────────────────────────────────────────────────────────

function phenoColor(ph: string | null | undefined): string {
  const f = (ph ?? '').toLowerCase()
  if (f.includes('no result') || f.includes('unknown') || f.includes('indeterminate')) return 'var(--muted)'
  if (f.includes('poor') || f.includes('no function'))            return 'var(--red)'
  if (f.includes('intermediate') || f.includes('decreased'))      return 'var(--amber)'
  if (f.includes('ultrarapid') || f.includes('rapid'))            return 'var(--indigo)'
  if (f.includes('normal') || f.includes('increased') || f.includes('function')) return 'var(--accent)'
  if (f === 'n/a')                                                 return 'var(--muted)'
  return 'var(--muted)'
}

function phenoBg(ph: string | null | undefined): string {
  const f = (ph ?? '').toLowerCase()
  if (f.includes('no result') || f.includes('unknown') || f.includes('indeterminate')) return 'rgba(90,112,133,0.1)'
  if (f.includes('poor') || f.includes('no function'))            return 'rgba(239,68,68,0.1)'
  if (f.includes('intermediate') || f.includes('decreased'))      return 'rgba(245,158,11,0.1)'
  if (f.includes('ultrarapid') || f.includes('rapid'))            return 'rgba(129,140,248,0.1)'
  if (f.includes('normal') || f.includes('increased') || f.includes('function')) return 'rgba(0,212,170,0.1)'
  return 'rgba(90,112,133,0.1)'
}

function phenoRowBg(ph: string): string {
  const f = ph.toLowerCase()
  if (f.includes('poor') || f.includes('no function')) return 'rgba(239,68,68,0.04)'
  if (f.includes('intermediate') || f.includes('decreased')) return 'rgba(245,158,11,0.04)'
  if (f.includes('ultrarapid') || f.includes('rapid'))       return 'rgba(129,140,248,0.04)'
  return 'transparent'
}

function msgColor(type: string): string {
  if (type === 'error') return 'var(--red)'
  if (type === 'warning') return 'var(--amber)'
  return 'var(--muted)'
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function PhenoBadge({ label }: { label: string | null | undefined }) {
  if (!label) return null
  return (
    <span style={{
      display: 'inline-block',
      fontFamily: 'var(--font-m)', fontSize: '0.72rem', fontWeight: 600,
      padding: '0.2rem 0.65rem', borderRadius: '4px',
      background: phenoBg(label), color: phenoColor(label),
      wordBreak: 'break-word',
    }}>
      {label}
    </span>
  )
}

function AlleleBadge({ allele, label }: { allele: AlleleInfo | null, label: string }) {
  if (!allele) return <span style={{ color: 'var(--muted)', fontFamily: 'var(--font-m)', fontSize: '0.72rem' }}>—</span>
  return (
    <div>
      <div style={{ fontFamily: 'var(--font-m)', fontWeight: 700, fontSize: '0.78rem', color: 'var(--text)', marginBottom: '0.15rem', wordBreak: 'break-word' }}>
        {allele.name}
      </div>
      <PhenoBadge label={allele.function} />
    </div>
  )
}

function ExpandedGeneRow({ gene, report }: { gene: string, report: GeneReport }) {
  const dip = report.sourceDiplotypes[0]

  return (
    <tr>
      <td colSpan={6} style={{ padding: 0, background: 'rgba(255,255,255,0.015)' }}>
        <div style={{ padding: '1.25rem 1.5rem', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'flex-start' }}>

            {/* Allele functions */}
            <div style={{ flex: '1 1 260px', minWidth: 0 }}>
              <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.6rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.75rem' }}>
                Allele Functions
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <div style={{ flex: '1 1 0', minWidth: 0, background: 'var(--surface2)', borderRadius: '6px', padding: '0.75rem 1rem' }}>
                  <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.58rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.4rem' }}>Allele 1</div>
                  <AlleleBadge allele={dip?.allele1 ?? null} label="Allele 1" />
                </div>
                <div style={{ flex: '1 1 0', minWidth: 0, background: 'var(--surface2)', borderRadius: '6px', padding: '0.75rem 1rem' }}>
                  <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.58rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.4rem' }}>Allele 2</div>
                  <AlleleBadge allele={dip?.allele2 ?? null} label="Allele 2" />
                </div>
              </div>
              {dip?.activityScore != null && (
                <div style={{ marginTop: '0.75rem', background: 'rgba(0,212,170,0.07)', borderRadius: '6px', padding: '0.6rem 1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span style={{ fontFamily: 'var(--font-m)', fontSize: '0.62rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Activity Score</span>
                  <span style={{ fontFamily: 'var(--font-m)', fontSize: '1rem', fontWeight: 800, color: 'var(--accent)' }}>{String(dip.activityScore)}</span>
                </div>
              )}
            </div>

            {/* Messages */}
            {report.messages.length > 0 && (
              <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.6rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.75rem' }}>
                  Notes & Warnings
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {report.messages.map((m, i) => (
                    <div key={i} style={{
                      background: 'var(--surface2)', borderRadius: '6px',
                      padding: '0.6rem 0.85rem',
                      borderLeft: `3px solid ${msgColor(m.exception_type)}`,
                    }}>
                      <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.72rem', color: 'var(--text)', lineHeight: 1.5, overflowWrap: 'break-word' }}>
                        {m.message}
                      </div>
                      <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.6rem', color: msgColor(m.exception_type), marginTop: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        {m.exception_type} · {m.rule_name}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Variant calls — always full row */}
            {report.variants.length > 0 && (
              <div style={{ flex: '1 0 100%', minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.6rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.75rem' }}>
                  Variant Calls ({report.variants.length} positions)
                </div>
                <div style={{ maxHeight: '240px', overflowY: 'auto' }}>
                  <table className="admin-table" style={{ fontSize: '0.71rem' }}>
                    <thead>
                      <tr>
                        <th>rsID</th>
                        <th>Position</th>
                        <th>Ref</th>
                        <th>Genotype Call</th>
                        <th>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.variants.map((v, i) => {
                        const call  = v.call ?? null
                        const isRef = call != null && call === `${v.referenceAllele}/${v.referenceAllele}`
                        const isHet = !isRef && call != null && call.includes('/')
                          && new Set(call.split('/')).size > 1
                        return (
                          <tr key={i}>
                            <td style={{ fontFamily: 'var(--font-m)', color: v.dbSnpId ? 'var(--indigo)' : 'var(--muted)', fontWeight: v.dbSnpId ? 600 : 400 }}>
                              {v.dbSnpId ?? '—'}
                            </td>
                            <td style={{ fontFamily: 'var(--font-m)', color: 'var(--muted)', fontSize: '0.68rem' }}>{v.position}</td>
                            <td style={{ fontFamily: 'var(--font-m)', color: 'var(--muted)' }}>{v.referenceAllele ?? '—'}</td>
                            <td>
                              <span style={{
                                fontFamily: 'var(--font-m)', fontWeight: 700, fontSize: '0.72rem',
                                color: call == null ? 'var(--muted)' : isRef ? 'var(--muted)' : isHet ? 'var(--amber)' : 'var(--red)',
                                background: isRef || call == null ? 'transparent' : isHet ? 'rgba(245,158,11,0.1)' : 'rgba(239,68,68,0.1)',
                                padding: isRef || call == null ? '0' : '0.1rem 0.35rem', borderRadius: '3px',
                              }}>
                                {call ?? '—'}
                              </span>
                            </td>
                            <td style={{ fontFamily: 'var(--font-m)', fontSize: '0.65rem', color: 'var(--muted)' }}>
                              {v.hasUndocumentedVariations ? 'Undocumented variation' : ''}
                              {v.warnings.length > 0 ? v.warnings.join(', ') : ''}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

          </div>
        </div>
      </td>
    </tr>
  )
}

// ── Data fetch ─────────────────────────────────────────────────────────────────

function getToken() { return localStorage.getItem('pharmcat_token') ?? '' }

async function fetchPhenotype(jobId: string): Promise<PhenotypeData> {
  const filename = `${jobId}.phenotype.json`
  const res = await fetch(
    `/api/jobs/${jobId}/preview/${encodeURIComponent(filename)}?token=${getToken()}`
  )
  if (!res.ok) throw new Error('Failed to load phenotype data.')
  return res.json()
}

// ── Main page ──────────────────────────────────────────────────────────────────

const PHENO_RANK: Record<string, number> = {
  poor: 0, 'no function': 0, 'no result': 1, unknown: 1, indeterminate: 1,
  intermediate: 2, decreased: 2, ultrarapid: 3, rapid: 3,
  normal: 4, increased: 4, uncertain: 1,
}

function phenoRank(ph: string): number {
  const f = ph.toLowerCase()
  for (const [key, rank] of Object.entries(PHENO_RANK)) {
    if (f.includes(key)) return rank
  }
  return 5
}

export default function PhenotypeResult() {
  const { jobId } = useParams<{ jobId: string }>()
  const [expanded, setExpanded] = useState<string | null>(null)
  const [filter, setFilter]     = useState<'all' | 'notable'>('all')

  const { data, isLoading, isError } = useQuery({
    queryKey: ['phenotype', jobId],
    queryFn: () => fetchPhenotype(jobId!),
    enabled: !!jobId,
    staleTime: Infinity,
  })

  const meta  = data?.matcherMetadata
  const genes = Object.entries(data?.geneReports ?? {})

  // Sort: abnormal phenotypes first, then by gene name
  const sorted = [...genes].sort(([, a], [, b]) => {
    const pa = a.sourceDiplotypes[0]?.phenotypes[0] ?? ''
    const pb = b.sourceDiplotypes[0]?.phenotypes[0] ?? ''
    const ra = phenoRank(pa), rb = phenoRank(pb)
    if (ra !== rb) return ra - rb
    return (a.geneSymbol ?? '').localeCompare(b.geneSymbol ?? '')
  })

  const notable = sorted.filter(([, g]) => {
    const ph = g.sourceDiplotypes[0]?.phenotypes[0] ?? ''
    return phenoRank(ph) < 4
  })

  const displayed = filter === 'notable' ? notable : sorted

  // Stats
  const totalGenes    = genes.length
  const noResult      = genes.filter(([, g]) => {
    const ph = g.sourceDiplotypes[0]?.phenotypes[0] ?? ''
    return ph === '' || ph.toLowerCase().includes('no result') || ph.toLowerCase().includes('unknown')
  }).length
  const withActivity  = genes.filter(([, g]) => g.sourceDiplotypes[0]?.activityScore != null).length
  const abnormal      = genes.filter(([, g]) => {
    const ph = g.sourceDiplotypes[0]?.phenotypes[0] ?? ''
    return phenoRank(ph) < 4 && phenoRank(ph) !== 1
  }).length

  const ts = meta?.timestamp ? new Date(meta.timestamp).toLocaleString() : ''

  return (
    <div style={{ minHeight: '100vh' }}>
      <nav className="topbar">
        <Link to="/" className="brand">
          <span className="pill">PGXRT</span>
          <span className="brand-name">Phenotype Results</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link to={`/result/${jobId}`} className="back-link" style={{ fontSize: '0.78rem' }}>← All Files</Link>
          <Link to={`/result/${jobId}/match`} className="back-link" style={{ fontSize: '0.78rem' }}>Allele Matching →</Link>
          <UserMenu />
        </div>
      </nav>

      <div className="page" style={{ maxWidth: '1300px' }}>

        {isLoading && <div className="loading-center">Loading phenotype data…</div>}
        {isError   && <div className="error-banner">Failed to load phenotype data. Has this job completed?</div>}

        {data && (
          <>
            {/* Metadata bar */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.85rem 1.25rem', marginBottom: '1.5rem', display: 'flex', gap: '2rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.58rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.2rem' }}>Sample</div>
                <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text)' }}>{meta?.sampleId ?? '—'}</div>
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.58rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.2rem' }}>Genome Build</div>
                <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.82rem', color: 'var(--text)' }}>{meta?.genomeBuild ?? '—'}</div>
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.58rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.2rem' }}>Input File</div>
                <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.82rem', color: 'var(--text)' }}>{meta?.inputFilename ?? '—'}</div>
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.58rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.2rem' }}>Analysed</div>
                <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.82rem', color: 'var(--text)' }}>{ts}</div>
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.58rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.2rem' }}>PharmCAT</div>
                <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.82rem', color: 'var(--text)' }}>v{meta?.namedAlleleMatcherVersion ?? '—'}</div>
              </div>
            </div>

            {/* Stats cards */}
            <div className="stats" style={{ marginBottom: '1.5rem' }}>
              <div className="stat-card">
                <div className="stat-value">{totalGenes}</div>
                <div className="stat-label">Genes Analysed</div>
              </div>
              <div className="stat-card" style={{ borderColor: abnormal > 0 ? 'rgba(239,68,68,0.25)' : undefined }}>
                <div className="stat-value" style={{ color: abnormal > 0 ? 'var(--red)' : 'var(--text)' }}>{abnormal}</div>
                <div className="stat-label">Notable Findings</div>
              </div>
              <div className="stat-card amber">
                <div className="stat-value">{noResult}</div>
                <div className="stat-label">No Result / Unknown</div>
              </div>
              <div className="stat-card teal">
                <div className="stat-value">{withActivity}</div>
                <div className="stat-label">Activity Scores</div>
              </div>
            </div>

            {/* Filter bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <span style={{ fontFamily: 'var(--font-m)', fontSize: '0.72rem', color: 'var(--muted)', marginRight: '0.25rem' }}>Show:</span>
              {(['all', 'notable'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  style={{
                    fontFamily: 'var(--font-m)', fontSize: '0.72rem',
                    padding: '0.25rem 0.75rem', borderRadius: '4px', cursor: 'pointer',
                    background: filter === f ? 'rgba(0,212,170,0.12)' : 'transparent',
                    border: `1px solid ${filter === f ? 'rgba(0,212,170,0.3)' : 'var(--border)'}`,
                    color: filter === f ? 'var(--accent)' : 'var(--muted)',
                  }}
                >
                  {f === 'all' ? `All genes (${totalGenes})` : `Notable only (${notable.length})`}
                </button>
              ))}
              {filter === 'notable' && notable.length === 0 && (
                <span style={{ fontFamily: 'var(--font-m)', fontSize: '0.72rem', color: 'var(--accent)', marginLeft: '0.5rem' }}>
                  All genes are Normal / No Result
                </span>
              )}
            </div>

            {/* Gene results table */}
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ width: '100px' }}>Gene</th>
                    <th>Diplotype</th>
                    <th>Phenotype</th>
                    <th style={{ width: '110px' }}>Activity Score</th>
                    <th style={{ width: '100px' }}>Call Source</th>
                    <th style={{ width: '80px' }}>Variants</th>
                  </tr>
                </thead>
                <tbody>
                  {displayed.map(([gene, report]) => {
                    const dip  = report.sourceDiplotypes[0]
                    const ph   = dip?.phenotypes[0] ?? ''
                    const isOpen = expanded === gene
                    return (
                      <>
                        <tr
                          key={gene}
                          onClick={() => setExpanded(prev => prev === gene ? null : gene)}
                          style={{ cursor: 'pointer', background: isOpen ? 'rgba(0,212,170,0.04)' : phenoRowBg(ph) }}
                        >
                          <td>
                            <span style={{ fontFamily: 'var(--font-m)', fontWeight: 700, fontSize: '0.85rem', color: isOpen ? 'var(--accent)' : 'var(--text)' }}>
                              {gene}
                            </span>
                          </td>
                          <td style={{ fontFamily: 'var(--font-m)', fontSize: '0.75rem', color: 'var(--text)', maxWidth: '220px' }}>
                            <span title={dip?.label}>{dip?.label || '—'}</span>
                            {dip?.inferred && <span style={{ marginLeft: '0.4rem', fontSize: '0.62rem', color: 'var(--indigo)', background: 'rgba(129,140,248,0.1)', padding: '0.05rem 0.35rem', borderRadius: '3px' }}>inferred</span>}
                          </td>
                          <td>
                            {ph ? <PhenoBadge label={ph} /> : <span style={{ color: 'var(--muted)', fontSize: '0.72rem', fontFamily: 'var(--font-m)' }}>—</span>}
                          </td>
                          <td style={{ fontFamily: 'var(--font-m)', fontSize: '0.82rem', color: 'var(--accent)', fontWeight: 700 }}>
                            {dip?.activityScore != null ? String(dip.activityScore) : '—'}
                          </td>
                          <td style={{ fontFamily: 'var(--font-m)', fontSize: '0.68rem', color: 'var(--muted)' }}>
                            {report.callSource}
                          </td>
                          <td style={{ fontFamily: 'var(--font-m)', fontSize: '0.72rem', color: 'var(--muted)' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              {report.variants.length}
                              {report.messages.length > 0 && (
                                <span title={`${report.messages.length} message(s)`} style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--amber)', display: 'inline-block' }} />
                              )}
                              <span style={{ marginLeft: 'auto', color: 'var(--muted)', fontSize: '0.8rem' }}>{isOpen ? '▲' : '▼'}</span>
                            </span>
                          </td>
                        </tr>
                        {isOpen && <ExpandedGeneRow key={`${gene}-exp`} gene={gene} report={report} />}
                      </>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
