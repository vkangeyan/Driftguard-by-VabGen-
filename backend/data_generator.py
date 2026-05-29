"""
VabVigilance — Synthetic Data Generator
Realistic drift scenario: AI confidence stays HIGH even as accuracy DROPS.
This is the actual clinical danger — the model doesn't know it's failing.
"""
import numpy as np
import pandas as pd
from datetime import date
import os

np.random.seed(42)

AGE_GROUPS = ["18-40", "41-60", "61-80", "80+"]
SEXES      = ["M", "F"]
RACES      = ["White", "Black", "Hispanic", "Asian", "Other"]


def _get_month_params(month: int, age_group: str, sex: str):
    """Return (accuracy, mean_confidence) for a given cohort and month.
    Key insight: confidence stays high even when accuracy drops (overconfidence drift)."""
    base_acc  = 0.942
    base_conf = 0.931  # baseline mean confidence

    if month >= 14:
        # Accuracy degrades — scanner hardware change
        base_acc  -= 0.16
        # Confidence drops slightly but stays high — model overconfident
        base_conf -= 0.04

        if sex == "F" and age_group in ("61-80", "80+"):
            base_acc  -= 0.10
            base_conf -= 0.02  # barely drops for high-risk group

        if age_group == "80+":
            base_acc  -= 0.04

    return (
        float(np.clip(base_acc  + np.random.normal(0, 0.01), 0.60, 0.99)),
        float(np.clip(base_conf + np.random.normal(0, 0.015), 0.60, 0.99)),
    )


def generate_synthetic_data(n_patients: int = 300, n_months: int = 18) -> pd.DataFrame:
    rows = []
    start_year, start_month = 2023, 1

    for mo in range(n_months):
        y = start_year + (start_month - 1 + mo) // 12
        m = (start_month - 1 + mo) % 12 + 1
        month_date = date(y, m, 1).isoformat()
        month_num  = mo + 1

        for _ in range(n_patients):
            age_group    = np.random.choice(AGE_GROUPS, p=[0.20, 0.35, 0.30, 0.15])
            sex          = np.random.choice(SEXES,      p=[0.48, 0.52])
            race         = np.random.choice(RACES,      p=[0.60, 0.13, 0.18, 0.06, 0.03])
            ground_truth = int(np.random.random() < 0.30)

            acc, mean_conf = _get_month_params(month_num, age_group, sex)

            prediction   = ground_truth if np.random.random() < acc else 1 - ground_truth
            # Confidence: slightly noisy around mean, capped between 0.50-0.99
            conf_std     = 0.045 if month_num >= 14 else 0.025
            confidence   = round(float(np.clip(np.random.normal(mean_conf, conf_std), 0.50, 0.99)), 3)

            rows.append({
                "date":         month_date,
                "month":        month_num,
                "patient_id":   f"P{len(rows):06d}",
                "age_group":    age_group,
                "sex":          sex,
                "race":         race,
                "ground_truth": ground_truth,
                "prediction":   prediction,
                "confidence":   confidence,
                "correct":      int(prediction == ground_truth),
            })

    return pd.DataFrame(rows)


def get_or_generate(path: str = "data/predictions.csv") -> pd.DataFrame:
    if os.path.exists(path):
        return pd.read_csv(path)
    df = generate_synthetic_data()
    os.makedirs(os.path.dirname(path), exist_ok=True)
    df.to_csv(path, index=False)
    return df


if __name__ == "__main__":
    df = generate_synthetic_data()
    os.makedirs("data", exist_ok=True)
    df.to_csv("data/predictions.csv", index=False)
    print(f"Generated {len(df):,} rows · {df['month'].nunique()} months")
    print(df.groupby("month")[["correct", "confidence"]].mean().round(3).to_string())
