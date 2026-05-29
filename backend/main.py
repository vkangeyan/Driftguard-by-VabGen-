"""
VabVigilance — FastAPI Backend
Exposes drift analysis, subgroup analysis, and Claude-powered report generation.
"""
import os
import sys
sys.path.insert(0, os.path.dirname(__file__))

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import pandas as pd

from data_generator import generate_synthetic_data
from drift_engine import (
    compute_psi_timeline,
    compute_subgroup_analysis,
    compute_summary_stats,
)
from agent import generate_pmsr_report, generate_alert_narrative, answer_question

app = FastAPI(
    title="VabVigilance API",
    description="Post-Market AI Drift Surveillance for FDA-Regulated SaMD — by VabGenRx",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── In-memory data cache ──────────────────────────────────────────────────────
_df: Optional[pd.DataFrame] = None

def get_df() -> pd.DataFrame:
    global _df
    if _df is None:
        _df = generate_synthetic_data()
    return _df


# ── Models ────────────────────────────────────────────────────────────────────
class QuestionRequest(BaseModel):
    question: str
    device_name: Optional[str] = "DiagnoAI v1.0"

class ReportRequest(BaseModel):
    device_name: Optional[str] = "DiagnoAI v1.0"


# ── Routes ────────────────────────────────────────────────────────────────────
@app.get("/")
def root():
    return {"service": "VabVigilance", "status": "operational", "version": "1.0.0"}


@app.get("/api/drift-timeline")
def drift_timeline():
    """PSI scores across all 18 months."""
    df = get_df()
    timeline = compute_psi_timeline(df)
    return {"data": timeline}


@app.get("/api/subgroup-analysis")
def subgroup_analysis():
    """Demographic accuracy breakdown vs baseline."""
    df = get_df()
    return {"data": compute_subgroup_analysis(df)}


@app.get("/api/summary")
def summary():
    """High-level dashboard metrics."""
    df = get_df()
    timeline = compute_psi_timeline(df)
    stats = compute_summary_stats(df, timeline)
    return {"data": stats}


@app.get("/api/full-analysis")
def full_analysis():
    """All data in one call — used by the dashboard on load."""
    df = get_df()
    timeline  = compute_psi_timeline(df)
    subgroups = compute_subgroup_analysis(df)
    stats     = compute_summary_stats(df, timeline)
    return {
        "summary":           stats,
        "psi_timeline":      timeline,
        "subgroup_analysis": subgroups,
    }


@app.post("/api/generate-report")
def gen_report(req: ReportRequest):
    """Use Claude to generate a PMSR-style regulatory report."""
    if not os.getenv("ANTHROPIC_API_KEY"):
        raise HTTPException(status_code=400, detail="ANTHROPIC_API_KEY not set")
    df = get_df()
    timeline  = compute_psi_timeline(df)
    subgroups = compute_subgroup_analysis(df)
    stats     = compute_summary_stats(df, timeline)
    report    = generate_pmsr_report(stats, timeline, subgroups, req.device_name)
    return {"report": report}


@app.post("/api/generate-alerts")
def gen_alerts():
    """Claude-generated plain-English alert summary."""
    if not os.getenv("ANTHROPIC_API_KEY"):
        raise HTTPException(status_code=400, detail="ANTHROPIC_API_KEY not set")
    df = get_df()
    timeline  = compute_psi_timeline(df)
    subgroups = compute_subgroup_analysis(df)
    stats     = compute_summary_stats(df, timeline)
    # Build top alerts list
    top_alerts = []
    for dim, groups in subgroups.items():
        for g in groups:
            if g["alert"]:
                top_alerts.append({**g, "dimension": dim})
    narrative = generate_alert_narrative(stats, top_alerts[:5])
    return {"narrative": narrative}


@app.post("/api/ask")
def ask(req: QuestionRequest):
    """Ask Claude a free-form question about the drift analysis."""
    if not os.getenv("ANTHROPIC_API_KEY"):
        raise HTTPException(status_code=400, detail="ANTHROPIC_API_KEY not set")
    df = get_df()
    timeline = compute_psi_timeline(df)
    stats    = compute_summary_stats(df, timeline)
    answer   = answer_question(req.question, {"summary": stats, "device": req.device_name})
    return {"answer": answer}


@app.post("/api/reset-data")
def reset_data():
    """Regenerate synthetic dataset (for demo resets)."""
    global _df
    _df = generate_synthetic_data()
    return {"message": "Dataset regenerated", "rows": len(_df)}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
