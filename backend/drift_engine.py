"""
VabVigilance — Drift Detection Engine
Implements:
  - Population Stability Index (PSI) with percentile-based binning
  - Kolmogorov-Smirnov test
  - Subgroup accuracy analysis (demographic bias detection)
  - PCCP threshold monitoring
"""
import numpy as np
import pandas as pd
from scipy import stats
from typing import Dict, List

PSI_STABLE   = 0.10
PSI_MONITOR  = 0.20
PSI_ALERT    = 0.20
BIAS_DELTA   = 0.15


def _calculate_psi(baseline: np.ndarray, current: np.ndarray, n_bins: int = 10) -> float:
    """
    PSI using percentile-based bins from baseline (industry standard).
    PSI < 0.10: no change  |  0.10-0.20: slight  |  > 0.20: significant drift
    """
    eps = 1e-4
    # Define bins using baseline percentiles so each bin has ~equal baseline mass
    quantiles = np.linspace(0, 100, n_bins + 1)
    bin_edges = np.percentile(baseline, quantiles)
    bin_edges[0]  -= eps
    bin_edges[-1] += eps
    # Remove duplicate edges (happens with discrete data)
    bin_edges = np.unique(bin_edges)
    if len(bin_edges) < 3:
        return 0.0

    b_counts, _ = np.histogram(baseline, bins=bin_edges)
    c_counts, _ = np.histogram(current,  bins=bin_edges)

    b_pct = b_counts / (b_counts.sum() + eps)
    c_pct = c_counts / (c_counts.sum() + eps)
    b_pct = np.where(b_pct < eps, eps, b_pct)
    c_pct = np.where(c_pct < eps, eps, c_pct)

    psi = float(np.sum((c_pct - b_pct) * np.log(c_pct / b_pct)))
    return round(max(0.0, psi), 4)


def drift_status(psi: float) -> str:
    if psi < PSI_STABLE:   return "stable"
    if psi < PSI_MONITOR:  return "monitoring"
    return "alert"


def compute_psi_timeline(df: pd.DataFrame, baseline_months: int = 3) -> List[Dict]:
    baseline_df   = df[df["month"] <= baseline_months]
    baseline_conf = baseline_df["confidence"].values

    results = []
    for month in sorted(df["month"].unique()):
        period_df    = df[df["month"] == month]
        psi_val      = _calculate_psi(baseline_conf, period_df["confidence"].values)
        accuracy     = float(period_df["correct"].mean())
        ks_stat, ks_p = stats.ks_2samp(baseline_conf, period_df["confidence"].values)

        results.append({
            "month":      int(month),
            "date":       period_df["date"].iloc[0],
            "psi":        psi_val,
            "status":     drift_status(psi_val),
            "accuracy":   round(accuracy, 4),
            "ks_stat":    round(float(ks_stat), 4),
            "ks_p_value": round(float(ks_p), 6),
            "n_patients": int(len(period_df)),
        })
    return results


def compute_subgroup_analysis(df: pd.DataFrame, baseline_months: int = 3) -> Dict:
    baseline = df[df["month"] <= baseline_months]
    latest   = df[df["month"] >= df["month"].max() - 2]

    result = {}
    for col in ["age_group", "sex", "race"]:
        groups = []
        for val in sorted(df[col].unique()):
            b_acc  = float(baseline[baseline[col] == val]["correct"].mean())
            c_acc  = float(latest[latest[col] == val]["correct"].mean())
            delta  = round(c_acc - b_acc, 4)
            groups.append({
                "group":        val,
                "baseline_acc": round(b_acc, 4),
                "current_acc":  round(c_acc, 4),
                "delta":        delta,
                "alert":        abs(delta) >= BIAS_DELTA,
                "n_current":    int(latest[latest[col] == val].shape[0]),
            })
        groups.sort(key=lambda x: x["delta"])
        result[col] = groups
    return result


def compute_summary_stats(df: pd.DataFrame, psi_timeline: List[Dict]) -> Dict:
    latest_psi   = psi_timeline[-1]["psi"] if psi_timeline else 0.0
    first_alert  = next((r for r in psi_timeline if r["status"] == "alert"), None)
    baseline_acc = float(df[df["month"] <= 3]["correct"].mean())
    current_acc  = float(df[df["month"] >= df["month"].max() - 2]["correct"].mean())
    n_alerts     = sum(1 for r in psi_timeline if r["status"] == "alert")

    return {
        "latest_psi":        round(latest_psi, 4),
        "drift_status":      drift_status(latest_psi),
        "baseline_accuracy": round(baseline_acc, 4),
        "current_accuracy":  round(current_acc, 4),
        "accuracy_delta":    round(current_acc - baseline_acc, 4),
        "months_monitored":  len(psi_timeline),
        "drift_onset_month": first_alert["month"] if first_alert else None,
        "n_alert_months":    n_alerts,
        "pccp_triggered":    latest_psi >= PSI_ALERT,
    }
