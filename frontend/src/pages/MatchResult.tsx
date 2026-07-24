import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import UserMenu from '../components/UserMenu'

// ── Types ─────────────────────────────────────────────────────────────────────

interface MatchMetadata {
  namedAlleleMatcherVersion: string
  genomeBuild: string
  inputFilename: string
  timestamp: string
  sampleId: string
  topCandidatesOnly: boolean
  findCombinations: boolean
  callCyp2d: boolean
}

interface HaplotypeCore {
  name: string
  reference: boolean
  score: number
  structuralVariant: boolean
}

interface HaplotypeEntry {
  name: string
  haplotype: HaplotypeCore
  sequences: string[]
}

interface DiplotypeMatch {
  name: string
  haplotype1: HaplotypeEntry
  haplotype2: HaplotypeEntry
  score: number
}

interface VariantPosition {
  position: number
  rsid: string | null
  vcfCall: string
  phased: boolean
}

interface GeneMatchResult {
  gene: string
  chromosome: string
  phased: boolean
  diplotypes: DiplotypeMatch[]
  haplotypes: HaplotypeEntry[]
  haplotypeMatches: Array<{ name: string, haplotype: HaplotypeCore, sequences: string[] }>
  variants: VariantPosition[]
  warnings: string[]
}

interface MatchData {
  metadata: MatchMetadata
  results: GeneMatchResult[]
  vcfWarnings: string[]
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getToken() { return localStorage.getItem('pharmcat_token') ?? '' }

async function fetchMatch(jobId: string): Promise<MatchData> {
  const filename = `${jobId}.match.json`
  const res = await fetch(
    `/api/jobs/${jobId}/preview/${encodeURIComponent(filename)}?token=${getToken()}`
  )
  if (!res.ok) throw new Error('Failed to load match data.')
  return res.json()
}

function genotypeType(call: string, ref: string): 'ref' | 'het' | 'hom-alt' {
  if (!call || call === './.') return 'ref'
  const alleles = call.split(/[|/]/)
  const all_ref = alleles.every(a => a === ref || a === '.')
  if (all_ref) return 'ref'
  const all_alt = alleles.every(a => a !== ref && a !== '.')
  return all_alt ? 'hom-alt' : 'het'
}

// Infer reference from VCF call and rsid pattern — for match.json variants,
// the call format is e.g. "G/G", "C/T", "del/G"
function callType(vcfCall: string): 'ref' | 'het' | 'hom-alt' {
  if (!vcfCall) return 'ref'
  const parts = vcfCall.split(/[|/]/)
  if (parts.length < 2) return 'ref'
  const [a1, a2] = parts
  if (a1 === a2) return 'ref'           // homozygous (may be ref or hom-alt)
  return 'het'
}

// Color the VCF call based on whether it's likely ref/ref, het, or hom-alt
// We detect hom-alt by checking if both alleles differ from what reference typically is
function callColor(vcfCall: string): { color: string, bg: string } {
  const t = callType(vcfCall)
  if (t === 'het') return { color: 'var(--amber)', bg: 'rgba(245,158,11,0.1)' }
  // For hom calls we can't easily distinguish ref vs alt without the ref allele
  // but show them plainly
  return { color: 'var(--muted)', bg: 'transparent' }
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function HaplotypePill({ name, isRef, score }: { name: string, isRef: boolean, score?: number }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
      fontFamily: 'var(--font-m)', fontSize: '0.72rem', fontWeight: 600,
      padding: '0.2rem 0.6rem', borderRadius: '4px',
      background: isRef ? 'rgba(0,212,170,0.1)' : 'rgba(129,140,248,0.1)',
      color: isRef ? 'var(--accent)' : 'var(--indigo)',
      border: `1px solid ${isRef ? 'rgba(0,212,170,0.2)' : 'rgba(129,140,248,0.2)'}`,
      maxWidth: '100%', wordBreak: 'break-word', whiteSpace: 'normal',
    }}>
      {name}
      {score !== undefined && (
        <span style={{ fontSize: '0.6rem', opacity: 0.7, flexShrink: 0 }}>({score})</span>
      )}
    </span>
  )
}

function ExpandedMatchRow({ result }: { result: GeneMatchResult }) {
  const totalVariants = result.variants.length
  const hetCount = result.variants.filter(v => callType(v.vcfCall) === 'het').length
  const nonRefCount = result.variants.filter(v => {
    const parts = v.vcfCall.split(/[|/]/)
    return parts.length === 2 && parts[0] !== parts[1]
  }).length

  return (
    <tr>
      <td colSpan={6} style={{ padding: 0, background: 'rgba(255,255,255,0.015)' }}>
        <div style={{ padding: '1.25rem 1.5rem', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>

            {/* Haplotype matches */}
            <div>
              <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.6rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.75rem' }}>
                Matched Haplotypes
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {result.haplotypes.length > 0 ? result.haplotypes.map((h, i) => (
                  <div key={i} style={{ background: 'var(--surface2)', borderRadius: '6px', padding: '0.65rem 0.85rem', overflow: 'hidden' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                      <HaplotypePill
                        name={h.name}
                        isRef={h.haplotype.reference}
                        score={h.haplotype.score}
                      />
                      {h.haplotype.structuralVariant && (
                        <span style={{ fontFamily: 'var(--font-m)', fontSize: '0.62rem', color: 'var(--amber)', background: 'rgba(245,158,11,0.1)', padding: '0.1rem 0.4rem', borderRadius: '3px' }}>
                          SV
                        </span>
                      )}
                    </div>
                    {h.sequences.length > 0 && (
                      <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.64rem', color: 'var(--muted)', marginTop: '0.2rem', wordBreak: 'break-all', overflowWrap: 'anywhere' }}>
                        {h.sequences.slice(0, 3).join(' · ')}
                        {h.sequences.length > 3 && ` +${h.sequences.length - 3} more`}
                      </div>
                    )}
                  </div>
                )) : (
                  <span style={{ fontFamily: 'var(--font-m)', fontSize: '0.75rem', color: 'var(--muted)' }}>No haplotype matches</span>
                )}
              </div>

              {/* Variant summary mini stats */}
              {totalVariants > 0 && (
                <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.85rem', flexWrap: 'wrap' }}>
                  {[
                    { label: 'Total positions', value: totalVariants, color: 'var(--text)' },
                    { label: 'Heterozygous', value: hetCount, color: 'var(--amber)' },
                  ].map(({ label, value, color }) => (
                    <div key={label} style={{ background: 'var(--surface2)', borderRadius: '6px', padding: '0.45rem 0.75rem', minWidth: '90px' }}>
                      <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.58rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.15rem' }}>{label}</div>
                      <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.9rem', fontWeight: 700, color }}>{value}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Variant positions table */}
            {totalVariants > 0 && (
              <div>
                <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.6rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.75rem' }}>
                  Variant Positions ({totalVariants})
                </div>
                <div style={{ maxHeight: '260px', overflowY: 'auto' }}>
                  <table className="admin-table" style={{ fontSize: '0.71rem' }}>
                    <thead>
                      <tr>
                        <th>rsID</th>
                        <th>Position</th>
                        <th>VCF Call</th>
                        <th>Phased</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.variants.map((v, i) => {
                        const { color, bg } = callColor(v.vcfCall)
                        const isHet = callType(v.vcfCall) === 'het'
                        return (
                          <tr key={i}>
                            <td style={{ fontFamily: 'var(--font-m)', color: v.rsid ? 'var(--indigo)' : 'var(--muted)', fontWeight: v.rsid ? 600 : 400 }}>
                              {v.rsid ?? '—'}
                            </td>
                            <td style={{ fontFamily: 'var(--font-m)', color: 'var(--muted)', fontSize: '0.67rem' }}>{v.position}</td>
                            <td>
                              <span style={{
                                fontFamily: 'var(--font-m)', fontWeight: isHet ? 700 : 400,
                                color, background: bg,
                                padding: bg !== 'transparent' ? '0.1rem 0.35rem' : '0',
                                borderRadius: '3px',
                              }}>
                                {v.vcfCall}
                              </span>
                            </td>
                            <td style={{ fontFamily: 'var(--font-m)', fontSize: '0.65rem', color: v.phased ? 'var(--accent)' : 'var(--muted)' }}>
                              {v.phased ? 'phased' : 'unphased'}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Warnings */}
            {result.warnings.length > 0 && (
              <div>
                <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.6rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.75rem' }}>
                  Warnings
                </div>
                {result.warnings.map((w, i) => (
                  <div key={i} style={{ fontFamily: 'var(--font-m)', fontSize: '0.72rem', color: 'var(--amber)', background: 'rgba(245,158,11,0.08)', borderRadius: '6px', padding: '0.5rem 0.75rem', marginBottom: '0.4rem', borderLeft: '3px solid var(--amber)' }}>
                    {String(w)}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </td>
    </tr>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function MatchResult() {
  const { jobId } = useParams<{ jobId: string }>()
  const [expanded, setExpanded] = useState<string | null>(null)
  const [search, setSearch]     = useState('')

  const { data, isLoading, isError } = useQuery({
    queryKey: ['match', jobId],
    queryFn: () => fetchMatch(jobId!),
    enabled: !!jobId,
    staleTime: Infinity,
  })

  const meta    = data?.metadata
  const results = data?.results ?? []

  const filtered = results.filter(r =>
    !search || (r.gene ?? '').toLowerCase().includes(search.toLowerCase())
  )

  // Stats
  const totalVariants = results.reduce((s, r) => s + r.variants.length, 0)
  const phasedGenes   = results.filter(r => r.phased).length
  const withWarnings  = results.filter(r => r.warnings.length > 0).length

  const ts = meta?.timestamp ? new Date(meta.timestamp).toLocaleString() : ''

  return (
    <div style={{ minHeight: '100vh' }}>
      <nav className="topbar">
        <Link to="/" className="brand">
          <span className="pill">PGXRT</span>
          <span className="brand-name">Allele Matching</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link to={`/result/${jobId}/phenotype`} className="back-link" style={{ fontSize: '0.78rem' }}>← Phenotype Results</Link>
          <Link to={`/result/${jobId}`} className="back-link" style={{ fontSize: '0.78rem' }}>All Files</Link>
          <UserMenu />
        </div>
      </nav>

      <div className="page" style={{ maxWidth: '1300px' }}>

        {isLoading && <div className="loading-center">Loading allele match data…</div>}
        {isError   && <div className="error-banner">Failed to load match data. Has this job completed?</div>}

        {data && (
          <>
            {/* Metadata bar */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.85rem 1.25rem', marginBottom: '1.5rem', display: 'flex', gap: '2rem', flexWrap: 'wrap', alignItems: 'center' }}>
              {[
                ['Sample', meta?.sampleId],
                ['Genome Build', meta?.genomeBuild],
                ['Input File', meta?.inputFilename],
                ['Analysed', ts],
                ['PharmCAT', `v${meta?.namedAlleleMatcherVersion}`],
                ['Mode', meta?.findCombinations ? 'Combinations' : meta?.topCandidatesOnly ? 'Top Candidates' : 'All'],
              ].map(([label, value]) => (
                <div key={label as string}>
                  <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.58rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.2rem' }}>{label}</div>
                  <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.82rem', fontWeight: label === 'Sample' ? 700 : 400, color: 'var(--text)' }}>{value ?? '—'}</div>
                </div>
              ))}
            </div>

            {/* VCF-level warnings */}
            {data.vcfWarnings && data.vcfWarnings.length > 0 && (
              <div className="error-banner" style={{ marginBottom: '1rem' }}>
                <strong>VCF Warnings:</strong> {data.vcfWarnings.join(' · ')}
              </div>
            )}

            {/* Stats */}
            <div className="stats" style={{ marginBottom: '1.5rem' }}>
              <div className="stat-card">
                <div className="stat-value">{results.length}</div>
                <div className="stat-label">Genes Processed</div>
              </div>
              <div className="stat-card teal">
                <div className="stat-value">{totalVariants.toLocaleString()}</div>
                <div className="stat-label">Variant Positions</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{phasedGenes}</div>
                <div className="stat-label">Phased Genes</div>
              </div>
              <div className="stat-card amber">
                <div className="stat-value">{withWarnings}</div>
                <div className="stat-label">Genes with Warnings</div>
              </div>
            </div>

            {/* Search + table */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <input
                type="text"
                placeholder="Search gene…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ width: '200px' }}
              />
              <span style={{ fontFamily: 'var(--font-m)', fontSize: '0.72rem', color: 'var(--muted)' }}>
                {filtered.length} gene{filtered.length !== 1 ? 's' : ''}
              </span>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ width: '100px' }}>Gene</th>
                    <th style={{ width: '110px' }}>Chromosome</th>
                    <th>Matched Diplotype</th>
                    <th style={{ width: '100px' }}>Haplotypes</th>
                    <th style={{ width: '90px' }}>Phased</th>
                    <th style={{ width: '90px' }}>Variants</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(result => {
                    const gene    = result.gene ?? '—'
                    const dip     = result.diplotypes[0]
                    const isOpen  = expanded === gene
                    const h1ref   = dip?.haplotype1?.haplotype?.reference
                    const h2ref   = dip?.haplotype2?.haplotype?.reference
                    const bothRef = h1ref && h2ref
                    const hasWarn = result.warnings.length > 0

                    return (
                      <>
                        <tr
                          key={gene}
                          onClick={() => setExpanded(prev => prev === gene ? null : gene)}
                          style={{ cursor: 'pointer', background: isOpen ? 'rgba(0,212,170,0.04)' : 'transparent' }}
                        >
                          <td>
                            <span style={{ fontFamily: 'var(--font-m)', fontWeight: 700, fontSize: '0.85rem', color: isOpen ? 'var(--accent)' : 'var(--text)' }}>
                              {gene}
                            </span>
                          </td>
                          <td style={{ fontFamily: 'var(--font-m)', fontSize: '0.72rem', color: 'var(--muted)' }}>{result.chromosome}</td>
                          <td style={{ maxWidth: '300px' }}>
                            {dip ? (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                                <HaplotypePill name={dip.haplotype1?.name ?? '—'} isRef={h1ref ?? false} />
                                <span style={{ color: 'var(--muted)', fontFamily: 'var(--font-m)' }}>/</span>
                                <HaplotypePill name={dip.haplotype2?.name ?? '—'} isRef={h2ref ?? false} />
                                {bothRef && (
                                  <span style={{ fontFamily: 'var(--font-m)', fontSize: '0.62rem', color: 'var(--accent)', marginLeft: '0.25rem' }}>reference</span>
                                )}
                              </div>
                            ) : (
                              <span style={{ fontFamily: 'var(--font-m)', fontSize: '0.72rem', color: 'var(--muted)' }}>No match</span>
                            )}
                          </td>
                          <td style={{ fontFamily: 'var(--font-m)', fontSize: '0.72rem', color: 'var(--muted)' }}>
                            {result.haplotypes.length}
                          </td>
                          <td>
                            <span style={{
                              fontFamily: 'var(--font-m)', fontSize: '0.68rem',
                              color: result.phased ? 'var(--accent)' : 'var(--muted)',
                              background: result.phased ? 'rgba(0,212,170,0.08)' : 'transparent',
                              padding: result.phased ? '0.1rem 0.4rem' : '0',
                              borderRadius: '3px',
                            }}>
                              {result.phased ? 'phased' : 'unphased'}
                            </span>
                          </td>
                          <td>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontFamily: 'var(--font-m)', fontSize: '0.72rem', color: 'var(--muted)' }}>
                              {result.variants.length}
                              {hasWarn && (
                                <span title={`${result.warnings.length} warning(s)`} style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--amber)', display: 'inline-block' }} />
                              )}
                              <span style={{ marginLeft: 'auto', fontSize: '0.8rem' }}>{isOpen ? '▲' : '▼'}</span>
                            </span>
                          </td>
                        </tr>
                        {isOpen && <ExpandedMatchRow key={`${gene}-exp`} result={result} />}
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
