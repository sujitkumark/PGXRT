import json
import zipfile
from functools import lru_cache

from fastapi import APIRouter, Depends, HTTPException, Query

from ..auth import get_current_user
from ..config import settings
from ..models.user import User

router = APIRouter(prefix="/api/phenotypes", tags=["phenotypes"])

_PHENO_PREFIX = "org/pharmgkb/pharmcat/phenotype/"


@lru_cache(maxsize=1)
def _load_phenotypes() -> dict[str, dict]:
    result: dict[str, dict] = {}
    try:
        with zipfile.ZipFile(settings.pharmcat_jar, "r") as zf:
            for entry in zf.namelist():
                if entry.startswith(_PHENO_PREFIX) and entry.endswith(".json"):
                    raw = zf.read(entry)
                    if not raw.strip():
                        continue
                    data = json.loads(raw)
                    gene = data.get("gene")
                    if gene:
                        result[gene] = data
    except Exception:
        pass
    return result


def _phenotype_counts(diplotypes: list) -> dict[str, int]:
    counts: dict[str, int] = {}
    for dp in diplotypes:
        p = dp.get("phenotype") or "Unclassified"
        counts[p] = counts.get(p, 0) + 1
    return dict(sorted(counts.items()))


def _summary(gene: str, d: dict) -> dict:
    diplotypes = d.get("diplotypes", [])
    return {
        "gene": gene,
        "haplotypeCount": len(d.get("haplotypes", {})),
        "diplotypeCount": len(diplotypes),
        "hasActivityScore": any(dp.get("activityScore") is not None for dp in diplotypes),
        "phenotypes": sorted(set(dp.get("phenotype") for dp in diplotypes if dp.get("phenotype"))),
        "phenotypeCounts": _phenotype_counts(diplotypes),
    }


@router.get("")
def list_phenotypes(_: User = Depends(get_current_user)):
    data = _load_phenotypes()
    return sorted(
        [_summary(gene, d) for gene, d in data.items()],
        key=lambda g: g["gene"],
    )


@router.get("/{gene_name}")
def get_phenotype(gene_name: str, _: User = Depends(get_current_user)):
    data = _load_phenotypes()
    d = data.get(gene_name.upper()) or data.get(gene_name)
    if not d:
        raise HTTPException(status_code=404, detail=f"Phenotype data for '{gene_name}' not found.")
    summary = _summary(d["gene"], d)
    return {
        **summary,
        "haplotypes": d.get("haplotypes", {}),
        "activityValues": d.get("activityValues", {}),
    }


@router.get("/{gene_name}/diplotypes")
def get_diplotypes(
    gene_name: str,
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=50, ge=1, le=200),
    search: str = Query(default=""),
    phenotype: str = Query(default=""),
    _: User = Depends(get_current_user),
):
    data = _load_phenotypes()
    d = data.get(gene_name.upper()) or data.get(gene_name)
    if not d:
        raise HTTPException(status_code=404, detail=f"Phenotype data for '{gene_name}' not found.")

    rows = d.get("diplotypes", [])

    if search:
        s = search.lower()
        rows = [r for r in rows if s in r.get("diplotype", "").lower()]
    if phenotype:
        rows = [r for r in rows if r.get("phenotype") == phenotype]

    total = len(rows)
    start = (page - 1) * per_page
    return {
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": max(1, -(-total // per_page)),
        "items": rows[start : start + per_page],
    }
