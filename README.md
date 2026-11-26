# ThreatWeave

**Hybrid Cybersecurity Detection, Bounded Attack-Graph Reconstruction & Evidence-Grounded Incident Investigation**

Developed for the **Zéphyr 2026 AI Hackathon** (Problem Statement **PS-9**: *Mitigating Advanced Digital Threats and Securing Distributed Infrastructure*) by **Team FANTASTIC 404** (Team ID: `MS-2026-0187`).

---

## 1. Project Overview

ThreatWeave is a layered network-intrusion detection and incident investigation platform. It combines supervised known-attack classification (**XGBoost**), unsupervised behavioral anomaly detection (**Isolation Forest**), detection fusion, bounded entity/temporal correlation (**NetworkX**), deterministic **MITRE ATT&CK** mapping, and **AI-assisted incident explanations** via the Groq API with an automatic deterministic fallback.

---

## 2. Problem Statement & Motivation

Modern Security Operations Centers (SOCs) face severe alert fatigue from isolated, high-volume point alerts that lack campaign context. ThreatWeave addresses this by:
- Combining complementary supervised and unsupervised detectors to surface both known attack signatures and behavioral outliers.
- Correlating suspicious flows into bounded NetworkX incident graphs while isolating uncorrelated benign noise.
- Grounding post-detection narrative explanations strictly in structured graph and flow evidence so analysts can inspect what was observed versus what is an analyst correlation hypothesis.

---

## 3. Main Features

- **Dual-Model Detection & Fusion (`/api/detect`):** Evaluates 41 numeric NetFlow v2 features with XGBoost and Isolation Forest, categorizing each flow as `BOTH`, `SUPERVISED`, `ANOMALY`, or `NONE`.
- **Bounded Graph Correlation (`CorrelationEngine`):** Links suspicious events using IP/port relationships, detection agreement, and a `30.0s` sliding temporal window (for `DEMO_REPLAY` events), filtering out degree-0 noise nodes.
- **Deterministic MITRE ATT&CK Mapping (`MitreMapper` & `DatasetService`):** Maps correlated events to candidate ATT&CK techniques with explicit evidence links and confidence levels.
- **Evidence-Grounded AI Explanation (`LLMExplainer`):** Uses Groq (`openai/gpt-oss-120b` default, `temperature=0.1`) constrained to structured incident evidence, with an automatic deterministic rule-based fallback when `GROQ_API_KEY` is unavailable.
- **Interactive SOC Console (`frontend-react/`):** 9-page React + TypeScript + Vite dashboard featuring Cytoscape.js attack-graph visualization, Scenario Lab (`TC-10` controlled replay and `scenarios.json` catalogue included on a fresh clone; dataset-derived scenarios `TC-01`–`TC-04`, `TC-06`–`TC-09`, and `DEMO-02` require local dataset regeneration), model benchmarks, cross-dataset evaluation, and methodology/claims documentation.

---

## 4. Architecture

```text
Raw NetFlow v2 Data (41 numeric features, IPs/labels excluded from ML vector)
        │
        ▼
StandardScaler (models/scaler.joblib)
        │
        ├──► XGBoost Classifier (models/xgboost_detector.json) ──────┐
        │                                                            ├──► Detection Fusion (BOTH / SUPERVISED / ANOMALY / NONE)
        └──► Isolation Forest (models/isolation_forest.joblib) ──────┘
                                                                             │
                                                                             ▼
                                                            Bounded Graph Correlation (NetworkX)
                                                                             │
                                                                             ▼
                                                            MITRE ATT&CK Mapping & Evidence Items
                                                                             │
                                                                             ▼
                                                 Groq LLM Explainer (or Deterministic Fallback)
                                                                             │
                                                                             ▼
                                                 FastAPI Backend (:8000) ──► React SOC UI (:5174)
```

### Repository Layout

- `backend/` — FastAPI application (`app/main.py`), Pydantic schemas (`app/schemas/`), ML/correlation/MITRE/LLM services (`app/services/`), and scenario fixtures (`app/cache/TC-10.json` and `app/cache/scenarios.json` included; dataset-derived caches `DEMO-02.json` and `TC-01`–`TC-09` excluded and regenerated locally).
- `frontend-react/` — **Primary active frontend** (React 18, TypeScript, Vite, Cytoscape.js, Lucide icons) on port `5174`.
- `frontend/` — **Legacy frontend** (Vanilla TypeScript + Vite) preserved from earlier phases on port `5173`.
- `models/` — Includes `feature_columns.json` (41-feature schema). Trained model artifacts (`xgboost_detector.json`, `isolation_forest.joblib`, and `scaler.joblib`) are excluded from the public repository and must be generated locally for live inference. The Random Forest baseline (`random_forest_baseline.joblib`) is an experimental benchmark artifact and is not required by the live inference pipeline. See `MODEL_LICENSE.md`.
- `scripts/` — Dataset acquisition, sampling, profiling, model training, ablation, and evaluation scripts.
- `tests/` — Pytest unit and integration test suite (56 tests).
- `experiments/` — Recorded benchmark metrics, confusion matrices, cross-dataset evaluations, and ablation reports.
- `data/` — Dataset metadata (`data/metadata/`) and local raw/processed data directories (excluded from Git).
- `docs/` — Architecture, claims audit, final results, and phase handover reports.

---

## 5. Detection and Fusion Workflow

1. **Preprocessing (`DataPipeline`):** Drops identifier columns (`IPV4_SRC_ADDR`, `IPV4_DST_ADDR`) and target columns (`Label`, `Attack`), enforces numeric types across the 41 NetFlow v2 features in `models/feature_columns.json`, and normalizes with `StandardScaler` fit only on the training split.
2. **Supervised Detection:** `XGBoost` outputs attack probability (`threshold = 0.5` → `attack` / `benign`).
3. **Anomaly Detection:** `IsolationForest` (fit on benign training flows) outputs negated decision scores (`threshold = 0.009427489682346572` → `anomaly` / `normal`).
4. **Fusion:** Combines both predictions into `detection_source`:
   - `BOTH`: Flagged by both XGBoost and Isolation Forest.
   - `SUPERVISED`: Flagged by XGBoost only.
   - `ANOMALY`: Flagged by Isolation Forest only.
   - `NONE`: Normal/benign by both.

---

## 6. Active React Frontend vs. Legacy Frontend

- **Primary UI (`frontend-react/`):** Phase 12 enterprise SOC console built with React 18, TypeScript, Vite, and Cytoscape.js, serving on `http://localhost:5174` with 9 hash-routed views (`#overview`, `#scenarios`, `#models`, `#cross-dataset`, `#unseen-attack`, `#graph`, `#mitre`, `#ai-explanation`, `#methodology`).
- **Legacy UI (`frontend/`):** Earlier Vanilla TypeScript + Vite dashboard on `http://localhost:5173`. Kept intact for reference; new development targets `frontend-react/`.

---

## 7. Backend Startup

Ensure Python 3.12.x is installed. On a fresh clone, the `TC-10` controlled demo endpoints work immediately; live inference and dataset-derived scenarios require local dataset acquisition and model generation (see Sections 11 & 12 and `MODEL_LICENSE.md`).

```powershell
# From the repository root
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt

# Start FastAPI with Uvicorn
$env:PYTHONPATH="backend"
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

On Linux/macOS:
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
PYTHONPATH=backend uvicorn app.main:app --host 127.0.0.1 --port 8000
```

> **CORS & Deployment Note:** `backend/app/main.py` currently configures `CORSMiddleware` with `allow_origins=["*"]` and `allow_credentials=True` for local development and hackathon demonstration. This is **not** production-ready; for any non-local deployment, replace `"*"` with an explicit `ALLOWED_ORIGINS` environment-configured allowlist.

---

## 8. Frontend Startup

In a second terminal, start the **active React frontend** (`frontend-react/`):

```powershell
cd frontend-react
npm install
npm run dev
```

Open `http://localhost:5174` in your browser.

To build for production:
```powershell
cd frontend-react
npm run build
```

*(Legacy Vanilla TS UI: `cd frontend && npm install && npm run dev` on `http://localhost:5173`.)*

---

## 9. Environment Configuration

### Backend (`.env` in repository root)

Copy `.env.example` to `.env`:
```env
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-120b
```
- `GROQ_API_KEY`: Optional. If omitted or empty, `LLMExplainer` automatically uses its deterministic fallback (`provider="deterministic"`, `fallback_used=True`).
- `GROQ_MODEL`: Optional. Defaults to `openai/gpt-oss-120b`.

### Frontend (`frontend-react/.env`)

Copy `frontend-react/.env.example` to `frontend-react/.env`:
```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```
Never place `GROQ_API_KEY` or other secrets in frontend environment files.

---

## 10. API Endpoint Overview

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Service health check (`{"status": "ok", "service": "ThreatWeave"}`). |
| `GET` | `/api/demo/incident` | Returns the Phase 4 synthetic incident (`experiments/phase4/synthetic_incident.json`; available on fresh clone). |
| `GET` | `/api/demo/scenarios` | Lists the 10 Scenario Lab entries (`TC-01`–`TC-10`) from `backend/app/cache/scenarios.json` (catalogue available on fresh clone). |
| `GET` | `/api/demo/scenario/{scenario_id}` | Returns a cached `StructuredIncident`. `TC-10` works on a fresh clone; `TC-05` is disabled (HTTP 404); `TC-01`–`TC-04`, `TC-06`–`TC-09`, and `DEMO-02` require local regeneration. |
| `GET` | `/api/demo/explanation?scenario_id=TC-10` | Generates an evidence-grounded `LLMExplanation` via Groq or deterministic fallback (`TC-10` available on fresh clone). |
| `POST` | `/api/detect` | Runs live dual-model inference on a 41-feature NetFlow v2 JSON payload (requires locally generated model artifacts). |
| `GET` | `/api/dataset/records` | Returns 9 curated held-out test-split records from `NF-UNSW-NB15-v2` (requires local dataset). |
| `POST` | `/api/dataset/investigate` | Runs live inference on 6 test-split flows and builds `DEMO-02` (requires local dataset and model artifacts). |

---

## 11. Dataset Requirements & Acquisition

Third-party datasets and dataset-derived scenario caches are **not** included in this repository due to size (>1.7 GB total) and academic licensing restrictions (`NF-UNSW-NB15-v2` is available for academic research purposes; commercial use requires author permission).

**Fresh-Clone Capabilities & Limitations:**
- **Included Controlled Demo (`TC-10`):** On a fresh clone without external datasets or model weights, `TC-10` (Controlled Multi-Stage APT Replay) works out of the box via `/api/demo/scenario/TC-10`, `/api/demo/explanation`, `/api/demo/incident`, and the React UI (`#overview`, `#scenarios`, `#graph`, `#mitre`, `#ai-explanation`).
- **Excluded Dataset-Derived Scenarios (`TC-01`–`TC-04`, `TC-06`–`TC-09`, `DEMO-02`):** Excluded from the public repository because they contain event summaries derived from `NF-UNSW-NB15-v2`. On a fresh clone, these endpoints return HTTP 404 until regenerated locally.
- **Live Inference (`/api/detect`, `/api/dataset/records`, `/api/dataset/investigate`):** Require local acquisition of `NF-UNSW-NB15-v2` and local generation of model artifacts.

To acquire `NF-UNSW-NB15-v2` and regenerate local artifacts:
1. Download the dataset from the UQ eSpace repository documented in `data/metadata/dataset_source.md` (or run `python scripts/download_dataset.py`).
2. Extract the archive so `NF-UNSW-NB15-v2.csv` is located under `data/raw/NF-UNSW-NB15-v2/extracted/fe6cb615d161452c_MOHANAD_A4706/data/NF-UNSW-NB15-v2.csv`.
3. Generate the stratified 150k sample:
   ```powershell
   python scripts/generate_sample.py
   ```
   *(Requires `pyarrow` for `.parquet` output, or falls back to `.csv` at `data/processed/nf_unsw_nb15_v2_sample_150k.csv`.)*
4. Regenerate local scenario cache files (`TC-01`–`TC-09`):
   ```powershell
   python scripts/generate_verified_scenarios.py
   ```

---

## 12. Model Artifact Requirements

Live inference (`/api/detect` and `/api/dataset/investigate`) requires the following files in `models/`:
- `models/feature_columns.json` *(included in repository)*
- `models/xgboost_detector.json` *(excluded per `MODEL_LICENSE.md`)*
- `models/isolation_forest.joblib` *(excluded per `MODEL_LICENSE.md`)*
- `models/scaler.joblib` *(excluded per `MODEL_LICENSE.md`)*

Because trained model artifacts derived from `NF-UNSW-NB15-v2` are excluded from the public repository, on a fresh clone you must generate them locally after acquiring the dataset:
```powershell
pip install -r requirements-dev.txt
python scripts/train_supervised.py
python scripts/train_anomaly.py
```

---

## 13. Test Instructions

Install development/test dependencies and run `pytest` from the repository root (configured via `pytest.ini`):

```powershell
pip install -r requirements-dev.txt
python -m pytest -v
```

- **On a fresh clone (without local dataset/models):** Core unit, schema, correlation, MITRE, fallback, and `TC-10` tests run normally; tests that genuinely require `NF-UNSW-NB15-v2`, trained model weights, or dataset-derived scenario caches are automatically skipped with an explicit reason.
- **With local dataset, models, and generated scenario caches:** All 56 tests execute without skips.

Frontend typecheck and build:
```powershell
cd frontend-react
npx tsc --noEmit
npm run build
```

---

## 14. Evaluation Results

Recorded in `docs/FINAL_RESULTS.md` and `experiments/`:

- **Production XGBoost (`NF-UNSW-NB15-v2` held-out test split):** Precision ≈ `0.9160`, Recall ≈ `0.9989`, F1 ≈ `0.9556`, FPR ≈ `0.0038`.
- **LightGBM Benchmark:** Accuracy ≈ `0.9984`, Precision ≈ `0.9634`, Recall ≈ `0.9926`, F1 ≈ `0.9778`, FPR ≈ `0.0009`.
- **Anomaly Detection (`NF-UNSW-NB15-v2`):**
  - Isolation Forest: Precision ≈ `24.96%`, Recall ≈ `55.08%`, F1 ≈ `34.36%`, FPR ≈ `6.86%`.
  - Autoencoder (offline benchmark only): Precision ≈ `39.01%`, Recall ≈ `53.74%`, F1 ≈ `45.20%`, FPR ≈ `3.48%`.
- **Unseen Attack-Family Holdout (`NF-UNSW-NB15-v2`):**
  - Held-out `Fuzzers`: Recall `68.64%`, Precision `93.12%`, F1 `79.02%`, FPR `0.246%`.
  - Held-out `Reconnaissance`: Recall `100%`, Precision `87.45%`, F1 `93.31%`, FPR `0.399%`.
  *(Family-level holdout experiments, not zero-day detection in the wild.)*
- **Real Cross-Dataset (`NF-UNSW-NB15-v2` → `NF-CSE-CIC-IDS2018-v2`):** Accuracy ≈ `52.05%`, Precision ≈ `1.29%`, Recall ≈ `4.05%`, F1 ≈ `1.96%`, FPR ≈ `41.50%` (severe cross-dataset distribution shift).

---

## 15. Known Limitations

- **Cross-Dataset Generalization:** Models trained on `NF-UNSW-NB15-v2` experience severe distribution shift on `NF-CSE-CIC-IDS2018-v2` (F1 ≈ `1.96%`, FPR ≈ `41.50%`). `NF-ToN-IoT` was found incompatible with the 41-feature schema due to 31 missing features.
- **Temporal Reconstruction:** `NF-UNSW-NB15-v2` provides flow duration in milliseconds (`FLOW_DURATION_MILLISECONDS`) but omits absolute wall-clock epoch timestamps. Temporal ordering in `DEMO-02` is an analyst-curated kill-chain hypothesis, not packet-level causal proof.
- **NetFlow Visibility:** NetFlow v2 aggregates IP/L4 headers and volume statistics; application-layer payloads are unavailable for deep inspection.
- **Autoencoder (`TC-05`):** Evaluated offline in `experiments/anomaly_benchmark/`, but model weights are not stored on disk for live inference; `TC-05` is explicitly disabled in the API.
- **Deferred Components:** GNN, GRU temporal modeling, and PostgreSQL persistence were deferred during the hackathon (`docs/CLAIMS_AUDIT.md`).

---

## 16. Future Work

- Calibrate cross-dataset domain adaptation / feature normalization across heterogeneous NetFlow collectors.
- Ingest full packet/host telemetry with true synchronized epoch timestamps for causal temporal graph reconstruction.
- Persist Autoencoder weights and expose optional deep anomaly scoring in `InferenceService`.
- Replace wildcard CORS with environment-configured origins and add authentication/rate-limiting for multi-user deployments.

---

## 17. Research References

- Mohanad Sarhan, Siamak Layeghy, and Marius Portmann, *"Towards a Standard Feature Set for Network Intrusion Detection System Datasets,"* Mobile Networks and Applications, 2022 (`NF-UNSW-NB15-v2`, `NF-CSE-CIC-IDS2018-v2`).
- MITRE ATT&CK® Enterprise Matrix (`T1046`, `T1190`, `T1210`, `T1095`, `T1071`, `T1041`, `T1498`).

---

## 18. License & Legal Boundaries

- **Original Source Code:** Licensed under the **MIT License** — see [LICENSE](LICENSE). The copyright holder (`Team FANTASTIC 404 (ThreatWeave Contributors)`) covers original project code, schemas, services, scripts, and React/TypeScript UI authored by the team.
- **Third-Party Datasets:** `NF-UNSW-NB15-v2`, `NF-CSE-CIC-IDS2018-v2`, and `NF-ToN-IoT` are **excluded** from this repository and remain subject to their respective academic-research licenses and terms. The MIT License does **not** grant any rights to third-party datasets.
- **Trained Model Artifacts:** Redistribution permission for model weights/scalers derived from `NF-UNSW-NB15-v2` is currently **unresolved** and therefore excluded from the public release — see [MODEL_LICENSE.md](MODEL_LICENSE.md).
- **Third-Party Assets & Trademarks:** Starter template icons (`vite.svg`, `typescript.svg`), npm/PyPI dependencies, and MITRE ATT&CK® identifiers remain subject to their respective upstream licenses and terms of use.
