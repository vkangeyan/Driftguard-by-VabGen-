"""
VabVigilance — Claude Agent
Uses Anthropic API to generate:
  - PMSR-style regulatory narrative from drift analysis results
  - Natural language alerts and recommendations
  - Structured PCCP change control entries
"""
import os
import json
from anthropic import Anthropic
from typing import Dict, List

client = Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY", ""))

SYSTEM_PROMPT = """You are VabVigilance, an expert AI regulatory affairs specialist embedded in a post-market 
surveillance platform for FDA-regulated Software as a Medical Device (SaMD).

Your role is to analyze AI model drift data and generate regulatory-grade documentation aligned with:
- FDA AI/ML Action Plan (2021)
- FDA Draft Guidance: AI-Enabled Device Software Functions Lifecycle Management (January 2025)
- Predetermined Change Control Plan (PCCP) requirements
- ISO 14971 risk management principles
- IMDRF Good Machine Learning Practices (GMLP) 2025

When generating reports:
- Use precise, FDA-expected regulatory language
- Reference specific thresholds (PSI > 0.20 = significant drift)
- Flag demographic bias when subgroup accuracy delta exceeds 15%
- Recommend concrete corrective actions
- Be direct and clinically precise — lives depend on accuracy

Always structure output as clean markdown."""


def generate_pmsr_report(
    summary: Dict,
    psi_timeline: List[Dict],
    subgroup_analysis: Dict,
    device_name: str = "DiagnoAI v1.0",
) -> str:
    """Generate a PMSR-style post-market surveillance report."""
    payload = {
        "device_name":       device_name,
        "summary":           summary,
        "psi_timeline":      psi_timeline[-6:],   # last 6 months for brevity
        "subgroup_analysis": subgroup_analysis,
        "psi_threshold":     0.20,
        "bias_threshold":    0.15,
    }

    prompt = f"""Generate a Post-Market Surveillance Report (PMSR) for the following AI medical device 
drift analysis results. Use formal FDA regulatory language.

Analysis data:
{json.dumps(payload, indent=2)}

Structure your report as:
1. Executive Summary
2. Device Information & Monitoring Period
3. Drift Detection Findings (PSI analysis)
4. Demographic Bias Assessment
5. PCCP Status & Regulatory Implications
6. Risk Assessment (ISO 14971 framework)
7. Recommended Corrective Actions
8. Conclusion & Next Steps

Be specific with numbers. Flag any finding that exceeds regulatory thresholds."""

    message = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=2000,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": prompt}],
    )
    return message.content[0].text


def generate_alert_narrative(summary: Dict, top_alerts: List[Dict]) -> str:
    """Generate a brief plain-English alert summary for the dashboard."""
    prompt = f"""In 3-4 concise bullet points, summarize the following AI model drift alerts for a 
clinical team. Use clear language — no jargon. Start each bullet with the risk level (CRITICAL / WARNING / INFO).

Summary: {json.dumps(summary)}
Top alerts: {json.dumps(top_alerts)}"""

    message = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=400,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": prompt}],
    )
    return message.content[0].text


def answer_question(question: str, context: Dict) -> str:
    """Answer a free-form question about the drift analysis."""
    prompt = f"""A user is asking about the VabVigilance drift monitoring results. 
Context: {json.dumps(context, indent=2)}
Question: {question}
Answer concisely and precisely, citing specific numbers from the context."""

    message = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=600,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": prompt}],
    )
    return message.content[0].text
