import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import UserMenu from '../components/UserMenu'

interface GeneSummary {
  gene: string
  chromosome: string
  refSeq: string
  build: string
  orientation: string | null
  source: string
  version: string
  variantCount: number
  alleleCount: number
  referenceAllele: string | null
  alleles: string[]
}

interface Variant {
  position: number
  rsid: string | null
  chromosomeHgvsName: string | null
  ref: string
  alts: string[]
}

interface NamedAllele {
  name: string
  reference: boolean
  alleles: (string | null)[]
}

interface GeneDetail extends GeneSummary {
  variants: Variant[]
  namedAlleles: NamedAllele[]
}

function getToken() { return localStorage.getItem('pharmcat_token') ?? '' }

async function fetchGenes(): Promise<GeneSummary[]> {
  const res = await fetch('/api/genes', {
    headers: { Authorization: `Bearer ${getToken()}` },
  })
  if (!res.ok) throw new Error('Failed to load gene definitions.')
  return res.json()
}

async function fetchGeneDetail(gene: string): Promise<GeneDetail> {
  const res = await fetch(`/api/genes/${encodeURIComponent(gene)}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  })
  if (!res.ok) throw new Error('Failed to load gene detail.')
  return res.json()
}

export default function Genes() {
  const { data: genes = [], isLoading, isError } = useQuery({
    queryKey: ['genes'],
    queryFn: fetchGenes,
    staleTime: Infinity,
  })

  const [selected, setSelected]           = useState<GeneSummary | null>(null)
  const [selectedAllele, setSelectedAllele] = useState<string | null>(null)
  const [search, setSearch]               = useState('')

  const { data: geneDetail, isLoading: detailLoading } = useQuery({
    queryKey: ['gene-detail', selected?.gene],
    queryFn: () => fetchGeneDetail(selected!.gene),
    enabled: !!selected,
    staleTime: Infinity,
  })

  const definingVariants = useMemo(() => {
    if (!geneDetail || !selectedAllele) return null
    const allele = geneDetail.namedAlleles.find(a => a.name === selectedAllele)
    if (!allele) return null
    if (allele.reference) return 'reference'
    return geneDetail.variants
      .map((v, i) => ({ ...v, alleleValue: allele.alleles[i] }))
      .filter(({ alleleValue }) => alleleValue !== null) as (Variant & { alleleValue: string })[]
  }, [geneDetail, selectedAllele])

  const filtered = genes.filter(g =>
    g.gene.toLowerCase().includes(search.toLowerCase())
  )

  function selectGene(g: GeneSummary) {
    if (selected?.gene === g.gene) {
      setSelected(null)
      setSelectedAllele(null)
    } else {
      setSelected(g)
      setSelectedAllele(null)
    }
  }

  return (
    <div style={{ minHeight: '100vh', position: 'relative' }}>
      <nav className="topbar">
        <Link to="/" className="brand">
          <span className="pill">PGXRT</span>
          <span className="brand-name">Gene Definitions</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link to="/" className="back-link">← Dashboard</Link>
          <UserMenu />
        </div>
      </nav>

      <div className="page" style={{ maxWidth: '1400px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text)' }}>Gene Definitions</h1>
            <p style={{ color: 'var(--muted)', fontFamily: 'var(--font-m)', fontSize: '0.75rem', marginTop: '0.3rem' }}>
              {genes.length} genes · GRCh38.p14 · Source: CLINPGX
            </p>
          </div>
          <input
            type="text"
            placeholder="Search gene…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ marginLeft: 'auto', width: '200px' }}
          />
        </div>

        {isLoading && <div className="loading-center">Loading gene definitions…</div>}
        {isError   && <div className="error-banner">Failed to load gene definitions.</div>}

        <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 500px' : '1fr', gap: '1.5rem', alignItems: 'start' }}>
          {/* Gene table */}
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Gene</th>
                  <th>Chromosome</th>
                  <th>RefSeq</th>
                  <th>Variants</th>
                  <th>Alleles</th>
                  <th>Reference Allele</th>
                  <th>Definition Version</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(g => (
                  <tr
                    key={g.gene}
                    onClick={() => selectGene(g)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>
                      <span style={{
                        fontFamily: 'var(--font-m)', fontWeight: 700,
                        color: selected?.gene === g.gene ? 'var(--accent)' : 'var(--text)',
                      }}>
                        {g.gene}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'var(--font-m)', color: 'var(--muted)', fontSize: '0.75rem' }}>{g.chromosome}</td>
                    <td style={{ fontFamily: 'var(--font-m)', color: 'var(--muted)', fontSize: '0.72rem' }}>{g.refSeq}</td>
                    <td style={{ fontFamily: 'var(--font-m)', color: 'var(--text)', fontSize: '0.78rem' }}>{g.variantCount}</td>
                    <td>
                      <span style={{
                        fontFamily: 'var(--font-m)', fontSize: '0.72rem',
                        background: 'rgba(0,212,170,0.1)', color: 'var(--accent)',
                        padding: '0.1rem 0.45rem', borderRadius: '3px',
                      }}>
                        {g.alleleCount}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'var(--font-m)', color: 'var(--muted)', fontSize: '0.72rem' }}>{g.referenceAllele ?? '—'}</td>
                    <td style={{ fontFamily: 'var(--font-m)', color: 'var(--muted)', fontSize: '0.68rem' }}>
                      {g.version ? g.version.slice(0, 10) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Detail panel */}
          {selected && (
            <div className="card" style={{ position: 'sticky', top: '72px', maxHeight: 'calc(100vh - 90px)', overflowY: 'auto' }}>
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <span style={{ fontFamily: 'var(--font-m)', fontWeight: 700, fontSize: '1.05rem', color: 'var(--text)' }}>
                  {selected.gene}
                </span>
                <button
                  onClick={() => { setSelected(null); setSelectedAllele(null) }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', fontSize: '1rem' }}
                >✕</button>
              </div>

              {/* Metadata grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1.25rem' }}>
                {[
                  ['Chromosome', selected.chromosome],
                  ['RefSeq', selected.refSeq],
                  ['Genome Build', selected.build],
                  ['Orientation', selected.orientation ?? 'N/A'],
                  ['Source', selected.source],
                  ['Version', selected.version?.slice(0, 10)],
                  ['Variants', String(selected.variantCount)],
                  ['Alleles', String(selected.alleleCount)],
                ].map(([label, value]) => (
                  <div key={label} style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '5px', padding: '0.55rem 0.7rem' }}>
                    <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.6rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.2rem' }}>{label}</div>
                    <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.75rem', color: 'var(--text)' }}>{value}</div>
                  </div>
                ))}
              </div>

              {/* Allele list */}
              <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.62rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>
                Alleles ({selected.alleleCount}) — click to view variants
              </div>

              {detailLoading && (
                <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.75rem', color: 'var(--muted)', padding: '0.5rem 0' }}>
                  Loading allele data…
                </div>
              )}

              {!detailLoading && (
                <div style={{ maxHeight: '180px', overflowY: 'auto', display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginBottom: selectedAllele ? '1rem' : 0 }}>
                  {(geneDetail?.namedAlleles ?? selected.alleles.map(name => ({ name, reference: name === selected.referenceAllele, alleles: [] as (string | null)[] }))).map(a => {
                    const name = a.name
                    const isRef = a.reference
                    const isActive = selectedAllele === name
                    return (
                      <span
                        key={name}
                        onClick={() => setSelectedAllele(prev => prev === name ? null : name)}
                        style={{
                          fontFamily: 'var(--font-m)', fontSize: '0.68rem',
                          padding: '0.2rem 0.55rem', borderRadius: '3px',
                          cursor: 'pointer',
                          background: isActive
                            ? (isRef ? 'rgba(0,212,170,0.25)' : 'rgba(129,140,248,0.2)')
                            : (isRef ? 'rgba(0,212,170,0.1)' : 'rgba(255,255,255,0.05)'),
                          color: isActive
                            ? (isRef ? 'var(--accent)' : 'var(--indigo)')
                            : (isRef ? 'var(--accent)' : 'var(--text)'),
                          border: `1px solid ${isActive
                            ? (isRef ? 'rgba(0,212,170,0.5)' : 'rgba(129,140,248,0.45)')
                            : (isRef ? 'rgba(0,212,170,0.25)' : 'var(--border)')}`,
                          transition: 'all 0.12s',
                        }}
                      >
                        {name}
                      </span>
                    )
                  })}
                </div>
              )}

              {/* Variant table for selected allele */}
              {selectedAllele && (
                <div>
                  <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.62rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
                    Defining Variants — {selectedAllele}
                  </div>

                  {definingVariants === null && (
                    <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.75rem', color: 'var(--muted)', padding: '0.25rem 0' }}>
                      Loading…
                    </div>
                  )}

                  {definingVariants === 'reference' && (
                    <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.75rem', color: 'var(--accent)', padding: '0.35rem 0.6rem', background: 'rgba(0,212,170,0.07)', borderRadius: '5px' }}>
                      Reference allele — defines the baseline at all {selected.variantCount} variant positions.
                    </div>
                  )}

                  {Array.isArray(definingVariants) && definingVariants.length === 0 && (
                    <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.75rem', color: 'var(--muted)', padding: '0.25rem 0' }}>
                      No variant positions defined for this allele.
                    </div>
                  )}

                  {Array.isArray(definingVariants) && definingVariants.length > 0 && (
                    <div className="admin-table-wrap" style={{ overflowX: 'auto' }}>
                      <table className="admin-table" style={{ fontSize: '0.72rem' }}>
                        <thead>
                          <tr>
                            <th>rsID</th>
                            <th>HGVS</th>
                            <th>Ref</th>
                            <th>Allele</th>
                          </tr>
                        </thead>
                        <tbody>
                          {definingVariants.map((v, i) => (
                            <tr key={i}>
                              <td style={{ fontFamily: 'var(--font-m)', color: v.rsid ? 'var(--indigo)' : 'var(--muted)', fontWeight: v.rsid ? 600 : 400 }}>
                                {v.rsid ?? '—'}
                              </td>
                              <td style={{ fontFamily: 'var(--font-m)', color: 'var(--muted)', fontSize: '0.68rem' }}>
                                {v.chromosomeHgvsName ?? `pos ${v.position}`}
                              </td>
                              <td style={{ fontFamily: 'var(--font-m)', color: 'var(--muted)' }}>
                                {v.ref}
                              </td>
                              <td>
                                <span style={{
                                  fontFamily: 'var(--font-m)', fontWeight: 700,
                                  color: 'var(--amber)',
                                  background: 'rgba(245,158,11,0.1)',
                                  padding: '0.1rem 0.4rem', borderRadius: '3px',
                                }}>
                                  {v.alleleValue}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
