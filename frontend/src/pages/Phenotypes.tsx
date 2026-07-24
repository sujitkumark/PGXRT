import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import UserMenu from '../components/UserMenu'

// ── Types ────────────────────────────────────────────────────────────────────

interface GeneSummary {
  gene: string
  haplotypeCount: number
  diplotypeCount: number
  hasActivityScore: boolean
  phenotypes: string[]
  phenotypeCounts: Record<string, number>
}

interface GeneDetail extends GeneSummary {
  haplotypes: Record<string, string>
  activityValues: Record<string, string>
}

interface DiplotypeRow {
  diplotype: string
  phenotype: string
  generesult: string
  activityScore: string | null
}

interface DiplotypePage {
  total: number
  page: number
  per_page: number
  pages: number
  items: DiplotypeRow[]
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function tok() { return localStorage.getItem('pharmcat_token') ?? '' }
function auth() { return { Authorization: `Bearer ${tok()}` } }

async function fetchList(): Promise<GeneSummary[]> {
  const r = await fetch('/api/phenotypes', { headers: auth() })
  if (!r.ok) throw new Error('Failed to load phenotype list.')
  return r.json()
}

async function fetchDetail(gene: string): Promise<GeneDetail> {
  const r = await fetch(`/api/phenotypes/${gene}`, { headers: auth() })
  if (!r.ok) throw new Error('Failed to load phenotype detail.')
  return r.json()
}

async function fetchDiplotypes(
  gene: string, page: number, search: string, phenotype: string
): Promise<DiplotypePage> {
  const params = new URLSearchParams({
    page: String(page), per_page: '50',
    ...(search    ? { search }    : {}),
    ...(phenotype ? { phenotype } : {}),
  })
  const r = await fetch(`/api/phenotypes/${gene}/diplotypes?${params}`, { headers: auth() })
  if (!r.ok) throw new Error('Failed to load diplotypes.')
  return r.json()
}

// ── Color coding ─────────────────────────────────────────────────────────────

function fnColor(fn: string): string {
  const f = fn.toLowerCase()
  if (f.includes('normal') || f.includes('increased'))   return 'var(--accent)'
  if (f.includes('no function') || f.includes('poor'))   return 'var(--red)'
  if (f.includes('decreased') || f.includes('intermediate')) return 'var(--amber)'
  if (f.includes('ultrarapid') || f.includes('rapid'))   return 'var(--indigo)'
  return 'var(--muted)'
}

function fnBg(fn: string): string {
  const f = fn.toLowerCase()
  if (f.includes('normal') || f.includes('increased'))   return 'rgba(0,212,170,0.1)'
  if (f.includes('no function') || f.includes('poor'))   return 'rgba(239,68,68,0.1)'
  if (f.includes('decreased') || f.includes('intermediate')) return 'rgba(245,158,11,0.1)'
  if (f.includes('ultrarapid') || f.includes('rapid'))   return 'rgba(129,140,248,0.1)'
  return 'rgba(90,112,133,0.1)'
}

// ── Sub-components ────────────────────────────────────────────────────────────

function PhenotypeBadge({ label }: { label: string }) {
  return (
    <span style={{
      fontFamily: 'var(--font-m)', fontSize: '0.68rem',
      padding: '0.15rem 0.5rem', borderRadius: '3px',
      background: fnBg(label), color: fnColor(label),
    }}>
      {label}
    </span>
  )
}

function HaplotypeTable({ haplotypes, activityValues }: {
  haplotypes: Record<string, string>
  activityValues: Record<string, string>
}) {
  const hasActivity = Object.keys(activityValues).length > 0
  const entries = Object.entries(haplotypes)

  return (
    <div className="admin-table-wrap" style={{ marginBottom: '1.5rem' }}>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Allele</th>
            <th>Function</th>
            {hasActivity && <th>Activity Value</th>}
          </tr>
        </thead>
        <tbody>
          {entries.map(([allele, fn]) => (
            <tr key={allele}>
              <td style={{ fontFamily: 'var(--font-m)', fontWeight: 600, color: 'var(--text)', fontSize: '0.78rem' }}>
                {allele}
              </td>
              <td><PhenotypeBadge label={fn} /></td>
              {hasActivity && (
                <td style={{ fontFamily: 'var(--font-m)', fontSize: '0.75rem', color: 'var(--text)' }}>
                  {activityValues[allele] ?? '—'}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function PhenotypeBreakdown({ counts }: { counts: Record<string, number> }) {
  const total = Object.values(counts).reduce((s, n) => s + n, 0)
  if (!total) return null
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '1.5rem' }}>
      {Object.entries(counts).map(([ph, n]) => (
        <div key={ph} style={{
          background: fnBg(ph), borderRadius: '6px',
          padding: '0.5rem 0.85rem', minWidth: '140px',
        }}>
          <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.62rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.25rem' }}>
            {ph}
          </div>
          <div style={{ fontFamily: 'var(--font-m)', fontSize: '1.15rem', fontWeight: 700, color: fnColor(ph) }}>
            {n}
          </div>
          <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.65rem', color: 'var(--muted)', marginTop: '0.1rem' }}>
            {total ? `${((n / total) * 100).toFixed(1)}%` : ''}
          </div>
        </div>
      ))}
    </div>
  )
}

function DiplotypeTable({ gene, phenotypes }: { gene: string; phenotypes: string[] }) {
  const [page, setPage]         = useState(1)
  const [search, setSearch]     = useState('')
  const [phFilter, setPhFilter] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['diplotypes', gene, page, search, phFilter],
    queryFn: () => fetchDiplotypes(gene, page, search, phFilter),
  })

  const handleSearch = (v: string) => { setSearch(v); setPage(1) }
  const handleFilter = (v: string) => { setPhFilter(v); setPage(1) }

  return (
    <div>
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
        <input
          type="text" placeholder="Search diplotype…"
          value={search} onChange={e => handleSearch(e.target.value)}
          style={{ width: '200px' }}
        />
        <select value={phFilter} onChange={e => handleFilter(e.target.value)} style={{ width: '220px' }}>
          <option value="">All phenotypes</option>
          {phenotypes.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        {data && (
          <span style={{ fontFamily: 'var(--font-m)', fontSize: '0.7rem', color: 'var(--muted)', marginLeft: 'auto', alignSelf: 'center' }}>
            {data.total.toLocaleString()} results
          </span>
        )}
      </div>

      {isLoading && <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.78rem', color: 'var(--muted)', padding: '1rem 0' }}>Loading…</div>}

      {data && (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Diplotype</th>
                  <th>Phenotype</th>
                  {data.items.some(r => r.activityScore !== null) && <th>Activity Score</th>}
                </tr>
              </thead>
              <tbody>
                {data.items.map((row, i) => (
                  <tr key={i}>
                    <td style={{ fontFamily: 'var(--font-m)', fontSize: '0.78rem', color: 'var(--text)', fontWeight: 600 }}>
                      {row.diplotype}
                    </td>
                    <td><PhenotypeBadge label={row.phenotype ?? '—'} /></td>
                    {data.items.some(r => r.activityScore !== null) && (
                      <td style={{ fontFamily: 'var(--font-m)', fontSize: '0.75rem', color: 'var(--text)' }}>
                        {row.activityScore ?? '—'}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.pages > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.75rem', fontFamily: 'var(--font-m)', fontSize: '0.72rem' }}>
              <button
                className="toggle-btn toggle-enable"
                disabled={page <= 1}
                onClick={() => setPage(p => p - 1)}
              >← Prev</button>
              <span style={{ color: 'var(--muted)' }}>Page {data.page} of {data.pages}</span>
              <button
                className="toggle-btn toggle-enable"
                disabled={page >= data.pages}
                onClick={() => setPage(p => p + 1)}
              >Next →</button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

// ── Main page ────────────────────────────────────────────────────────────────

type Tab = 'haplotypes' | 'diplotypes'

export default function Phenotypes() {
  const [selectedGene, setSelectedGene] = useState<string | null>(null)
  const [geneSearch, setGeneSearch]     = useState('')
  const [tab, setTab]                   = useState<Tab>('haplotypes')

  const { data: geneList = [], isLoading: listLoading } = useQuery({
    queryKey: ['phenotype-list'],
    queryFn: fetchList,
    staleTime: Infinity,
  })

  const { data: detail, isLoading: detailLoading } = useQuery({
    queryKey: ['phenotype-detail', selectedGene],
    queryFn: () => fetchDetail(selectedGene!),
    enabled: !!selectedGene,
    staleTime: Infinity,
  })

  const filtered = geneList.filter(g =>
    g.gene.toLowerCase().includes(geneSearch.toLowerCase())
  )

  const selectGene = (gene: string) => {
    setSelectedGene(gene)
    setTab('haplotypes')
  }

  return (
    <div style={{ minHeight: '100vh', position: 'relative' }}>
      <nav className="topbar">
        <Link to="/" className="brand">
          <span className="pill">PGXRT</span>
          <span className="brand-name">Phenotypes</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link to="/" className="back-link">← Dashboard</Link>
          <UserMenu />
        </div>
      </nav>

      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', height: 'calc(100vh - 56px)' }}>

        {/* ── Gene sidebar ── */}
        <aside style={{ borderRight: '1px solid var(--border)', padding: '1.25rem 1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          <input
            type="text" placeholder="Filter genes…"
            value={geneSearch} onChange={e => setGeneSearch(e.target.value)}
            style={{ marginBottom: '0.4rem' }}
          />
          {listLoading && <span style={{ fontFamily: 'var(--font-m)', fontSize: '0.72rem', color: 'var(--muted)' }}>Loading…</span>}
          {filtered.map(g => (
            <button
              key={g.gene}
              onClick={() => selectGene(g.gene)}
              style={{
                background: selectedGene === g.gene ? 'rgba(0,212,170,0.08)' : 'none',
                border: `1px solid ${selectedGene === g.gene ? 'rgba(0,212,170,0.25)' : 'transparent'}`,
                borderRadius: '6px', padding: '0.55rem 0.75rem',
                cursor: 'pointer', textAlign: 'left', width: '100%',
                transition: 'all 0.15s',
              }}
            >
              <div style={{ fontFamily: 'var(--font-m)', fontWeight: 600, fontSize: '0.82rem', color: selectedGene === g.gene ? 'var(--accent)' : 'var(--text)' }}>
                {g.gene}
              </div>
              <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.64rem', color: 'var(--muted)', marginTop: '0.15rem' }}>
                {g.haplotypeCount} alleles · {g.diplotypeCount.toLocaleString()} diplotypes
              </div>
            </button>
          ))}
        </aside>

        {/* ── Detail pane ── */}
        <main style={{ overflowY: 'auto', padding: '1.75rem 2rem' }}>
          {!selectedGene && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60%', flexDirection: 'column', gap: '0.5rem' }}>
              <span style={{ fontFamily: 'var(--font-m)', fontSize: '0.85rem', color: 'var(--muted)' }}>Select a gene to view phenotype data</span>
            </div>
          )}

          {selectedGene && detailLoading && (
            <div className="loading-center">Loading…</div>
          )}

          {selectedGene && detail && (
            <>
              {/* Header */}
              <div style={{ marginBottom: '1.5rem' }}>
                <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text)', marginBottom: '0.4rem' }}>
                  {detail.gene}
                </h1>
                <div style={{ display: 'flex', gap: '1.5rem', fontFamily: 'var(--font-m)', fontSize: '0.72rem', color: 'var(--muted)' }}>
                  <span>{detail.haplotypeCount} alleles</span>
                  <span>{detail.diplotypeCount.toLocaleString()} diplotype combinations</span>
                  {detail.hasActivityScore && <span style={{ color: 'var(--accent)' }}>Activity scores available</span>}
                </div>
              </div>

              {/* Phenotype breakdown always visible */}
              <div style={{ fontFamily: 'var(--font-m)', fontSize: '0.62rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.65rem' }}>
                Phenotype Distribution
              </div>
              <PhenotypeBreakdown counts={detail.phenotypeCounts} />

              {/* Tabs */}
              <div style={{ display: 'flex', gap: '0.25rem', borderBottom: '1px solid var(--border)', marginBottom: '1.25rem' }}>
                {(['haplotypes', 'diplotypes'] as Tab[]).map(t => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      fontFamily: 'var(--font-m)', fontSize: '0.75rem',
                      padding: '0.5rem 1rem',
                      color: tab === t ? 'var(--accent)' : 'var(--muted)',
                      borderBottom: `2px solid ${tab === t ? 'var(--accent)' : 'transparent'}`,
                      marginBottom: '-1px', transition: 'all 0.15s',
                      textTransform: 'capitalize',
                    }}
                  >
                    {t === 'haplotypes' ? `Allele Functions (${detail.haplotypeCount})` : `Diplotype Lookup (${detail.diplotypeCount.toLocaleString()})`}
                  </button>
                ))}
              </div>

              {tab === 'haplotypes' && (
                <HaplotypeTable
                  haplotypes={detail.haplotypes}
                  activityValues={detail.activityValues}
                />
              )}

              {tab === 'diplotypes' && (
                <DiplotypeTable
                  gene={detail.gene}
                  phenotypes={detail.phenotypes}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  )
}
