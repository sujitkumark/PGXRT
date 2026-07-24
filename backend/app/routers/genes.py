import json
import zipfile
from functools import lru_cache

from fastapi import APIRouter, Depends, HTTPException

from ..auth import get_current_user
from ..config import settings
from ..models.user import User

router = APIRouter(prefix="/api/genes", tags=["genes"])

_ALLELE_PREFIX = "org/pharmgkb/pharmcat/definition/alleles/"


@lru_cache(maxsize=1)
def _load_genes() -> dict[str, dict]:
    result: dict[str, dict] = {}
    try:
        with zipfile.ZipFile(settings.pharmcat_jar, "r") as zf:
            for entry in zf.namelist():
                if entry.startswith(_ALLELE_PREFIX) and entry.endswith("_translation.json"):
                    data = json.loads(zf.read(entry))
                    result[data["gene"]] = data
    except Exception:
        pass
    return result


def _summary(d: dict) -> dict:
    alleles = d.get("namedAlleles", [])
    ref = next((a["name"] for a in alleles if a.get("reference")), None)
    return {
        "gene": d["gene"],
        "chromosome": d.get("chromosome"),
        "refSeq": d.get("refSeqChromosomeId"),
        "build": d.get("genomeBuild"),
        "orientation": d.get("orientation"),
        "source": d.get("source"),
        "version": d.get("version"),
        "variantCount": len(d.get("variants", [])),
        "alleleCount": len(alleles),
        "referenceAllele": ref,
        "alleles": [a["name"] for a in alleles],
    }


@router.get("")
def list_genes(_: User = Depends(get_current_user)):
    genes = _load_genes()
    return sorted(
        [_summary(d) for d in genes.values()],
        key=lambda g: g["gene"],
    )


@router.get("/{gene_name}")
def get_gene(gene_name: str, _: User = Depends(get_current_user)):
    genes = _load_genes()
    d = genes.get(gene_name.upper())
    if not d:
        raise HTTPException(status_code=404, detail=f"Gene '{gene_name}' not found.")
    return {
        **_summary(d),
        "variants": d.get("variants", []),
        "namedAlleles": d.get("namedAlleles", []),
    }
