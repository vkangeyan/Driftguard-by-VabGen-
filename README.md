# VabVigilance 🛡️
### AI-Native Post-Market Drift Surveillance for FDA-Regulated SaMD
**by VabGenRx** · Built at Agents Unleashed Hack #BOSTechWeek 2025

---

## What it does

VabVigilance is the **smoke detector for AI medical devices**. When an FDA-cleared AI stops performing the way it was validated to perform — due to scanner hardware changes, new patient populations, or demographic shifts — VabVigilance catches it before patients are harmed, and automatically generates the regulatory paperwork the FDA requires.

### The problem it solves
- 1,000+ FDA-cleared AI devices are deployed in hospitals with **no post-market monitoring**
- FDA's Jan 2025 draft guidance now **requires** post-market performance monitoring plans in all submissions
- No existing tool generates **FDA-language PMSR reports** — they only give data science dashboards

### How it works
1. **Detect** — Population Stability Index (PSI) and KS-test monitor model confidence distributions daily
2. **Diagnose** — Subgroup analysis flags demographic bias when accuracy drops >15% for any cohort
3. **Document** — Claude generates PMSR-style regulatory reports aligned with FDA TPLC framework

---

## Architecture

```
┌─────────────────────────────────────────────┐
│           React Dashboard (Vite)             │
│  PSI Chart · Subgroup Heatmap · PMSR Report  │
└─────────────────┬───────────────────────────┘
                  │ HTTP / REST
┌─────────────────▼───────────────────────────┐
│           FastAPI Backend (Python)           │
├─────────────┬───────────────┬───────────────┤
│ Drift Engine│ Data Generator│ Claude Agent  │
│ PSI · KS    │ Synthetic CSV │ PMSR Reports  │
│ Subgroups   │ 18 mo · 5400  │ Alerts · Q&A  │
└─────────────┴───────────────┴───────────────┘
```

---

## Quickstart

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/vabvigilance.git
cd vabvigilance
```

### 2. Backend setup
```bash
cd backend
pip install -r requirements.txt
cp ../.env.example .env
# Edit .env and add your ANTHROPIC_API_KEY
uvicorn main:app --reload --port 8000
```

### 3. Frontend setup
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/full-analysis` | All drift data in one call |
| GET | `/api/drift-timeline` | PSI scores by month |
| GET | `/api/subgroup-analysis` | Accuracy by demographic group |
| GET | `/api/summary` | High-level dashboard metrics |
| POST | `/api/generate-report` | Claude generates PMSR report |
| POST | `/api/generate-alerts` | Claude plain-English alerts |
| POST | `/api/ask` | Ask Claude about the drift data |
| POST | `/api/reset-data` | Regenerate synthetic dataset |

---

## Demo story

1. **Load the dashboard** — 18 months of AI medical device predictions appear
2. **PSI chart** — stable for months 1-13, then spikes above 0.20 at month 14 (scanner upgrade)
3. **Subgroup heatmap** — Female 60+ accuracy drops 22% — FDA bias threshold exceeded
4. **Alerts panel** — PCCP triggered, corrective action recommended
5. **Generate FDA Report** — Claude writes a complete PMSR in FDA-expected regulatory language

---

## Regulatory alignment

| Framework | How VabVigilance addresses it |
|-----------|-------------------------------|
| FDA Jan 2025 Draft Guidance | Post-market monitoring plan generated per submission template |
| PCCP (Predetermined Change Control Plan) | Algorithm change control log with PSI triggers |
| ISO 14971 | Risk assessment language in PMSR output |
| IMDRF GMLP 2025 | Subgroup validation and representativeness monitoring |
| FDA AI/ML Action Plan (2021) | Real-world performance monitoring for algorithm drift and demographic bias |

---

## Tech stack

- **Backend:** Python 3.11 · FastAPI · pandas · scipy · numpy · anthropic SDK
- **Frontend:** React 18 · Vite · Recharts · Axios
- **AI Layer:** Claude Sonnet (claude-sonnet-4-20250514) for regulatory narrative generation
- **Drift Math:** PSI (Population Stability Index) · Kolmogorov-Smirnov test · Subgroup stratification

---

## Team

| Name | Role |
|------|------|
| Vignesh Kangeyan | Regulatory Affairs Lead · Pharm.D. · MS Regulatory Affairs (MCPHS) |
| Gokul Ravi | Lead Developer |
| Aadarsh Selvaraj | Product & Data Engineer |

**Advisor (in discussion):** Joyeeta Mitra Mukherjee, CTO — UNAR Labs

**Prior work:** VabGenRx — Harvard HSIL Hackathon Runner-Up (InterSystems Bonus Challenge)

---

*VabVigilance by VabGenRx · FDA mandates the monitoring. VabVigilance writes the report.*
