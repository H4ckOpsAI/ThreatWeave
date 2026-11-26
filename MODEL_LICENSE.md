# Model Artifact Licensing & Redistribution Status

## Status: **UNRESOLVED — Excluded from Public Git Release**

The trained machine-learning artifacts in `models/` (and experimental weights in `experiments/`) were trained or fitted on the **NF-UNSW-NB15-v2** dataset and are **not** included in the public GitHub repository at this time.

---

## 1. Affected Local Artifacts (Preserved Locally, Excluded from Public Release)

| Artifact | Purpose | Size | SHA-256 |
|---|---|---|---|
| `models/xgboost_detector.json` | Supervised XGBoost binary classifier | 0.31 MB | `BDCFC8484749E2040B0C0F7F5D053984FEA192A36796EC3AADBFB6EE122B997C` |
| `models/isolation_forest.joblib` | Unsupervised Isolation Forest anomaly detector | 1.99 MB | `AC4E91EA7EF67BFFA23094E95C56D22EC15E0AEE69505B696EF1AC76E93E4191` |
| `models/scaler.joblib` | `StandardScaler` fit on NF-UNSW-NB15-v2 training split | 2.6 KB | `F6AF07724535DB5B3808E5B226F229B272521829EECBE0457417FB75A7D5E010` |
| `models/random_forest_baseline.joblib` | Supervised Random Forest benchmark baseline | 6.08 MB | `9E4C9788061399DFDE4AF806D55236AF0043A4B0ECD631BC7064064B897031AD` |

*(Note: `models/feature_columns.json` contains only the 41 NetFlow v2 feature column names and no learned weights or dataset rows.)*

Experimental weights in `experiments/` (`experiments/detection_benchmark/lightgbm_model.txt`, `experiments/unseen_attack/models/xgb_holdout_Fuzzers.json`, `experiments/unseen_attack/models/xgb_holdout_Reconnaissance.json`) are likewise derived from `NF-UNSW-NB15-v2` and remain excluded until redistribution permission is confirmed.

---

## 2. Dataset Provenance & Terms Verified in Repository

- **Dataset:** `NF-UNSW-NB15-v2` (University of Queensland, School of Information Technology and Electrical Engineering)
- **Creator:** Mohanad Sarhan (`s4608505@student.uq.edu.au` / `s4608505@uq.edu.au`, ORCID `0000-0001-8597-6042`)
- **Repository Record:** `https://espace.library.uq.edu.au/view/UQ:ffbb0c1` (RAiD: `https://hdl.handle.net/102.100.100/388313`)
- **Documented Terms (`data/metadata/dataset_source.md`):**
  - *"Available for academic research purposes."*
  - *"Commercial use requires permission from authors."*

---

## 3. Why Redistribution Permission Is Unresolved

1. The dataset documentation specifies **academic research use only** and restricts **commercial use** without author permission.
2. Neither `data/metadata/dataset_source.md` nor the dataset archive's `FurtherInformation.txt` / `bag-info.txt` contains an explicit grant permitting public redistribution of trained model weights or scalers derived from `NF-UNSW-NB15-v2` (especially under a permissive license such as MIT that allows commercial use).
3. In accordance with responsible licensing practice, silence in the metadata cannot be interpreted as approval for public redistribution.

---

## 4. Recommended Next Steps

1. **Contact the dataset authors / UQ eSpace maintainers** (`s4608505@student.uq.edu.au`, referencing `UQ:ffbb0c1`) to request written clarification or permission regarding public distribution of trained model weights derived from `NF-UNSW-NB15-v2`.
2. **In the meantime:** Users cloning this repository should download `NF-UNSW-NB15-v2` directly from UQ eSpace under its academic-research terms and run `scripts/generate_sample.py`, `scripts/train_supervised.py`, and `scripts/train_anomaly.py` locally to reproduce the artifacts.
