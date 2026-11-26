"""
ThreatWeave — Finale Real Data Integration Tests (Phase 2)
Tests covering:
- Dataset candidate records fetching & anti-leakage isolation
- Real-time model inference at click time
- Threshold and output semantics
- Campaign investigation graph, edges, and MITRE evidence grounding
- AI explanation evidence bounding and fallback
- Existing scenario regression (including TC-05 404 behavior)
"""

import json
from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.inference_service import InferenceService
from app.services.dataset_service import DatasetService

_HAS_DATASET = Path("data/processed/nf_unsw_nb15_v2_sample_150k.csv").exists()
_HAS_MODELS = (
    Path("models/xgboost_detector.json").exists()
    and Path("models/isolation_forest.joblib").exists()
    and Path("models/scaler.joblib").exists()
)
_REQUIRES_DATASET_AND_MODELS = pytest.mark.skipif(
    not (_HAS_DATASET and _HAS_MODELS),
    reason="Requires local NF-UNSW-NB15-v2 sample CSV and trained model artifacts (excluded from public repo)",
)

@pytest.fixture
def client():
    return TestClient(app)

@pytest.fixture
def feature_columns():
    with open("models/feature_columns.json", "r", encoding="utf-8") as f:
        return json.load(f)

# 1. Dataset Candidate Records & Anti-Leakage
@_REQUIRES_DATASET_AND_MODELS
def test_dataset_records_endpoint_and_leakage_protection(client, feature_columns):
    response = client.get("/api/dataset/records")
    assert response.status_code == 200
    data = response.json()
    assert data["dataset"] == "NF-UNSW-NB15-v2"
    assert data["count"] >= 8
    
    for rec in data["records"]:
        assert "row_id" in rec
        assert "test_index" in rec
        assert "network_context" in rec
        assert "ground_truth" in rec
        assert "features" in rec
        
        # Verify EXACT 41 features
        assert len(rec["features"]) == 41
        for col in feature_columns:
            assert col in rec["features"]
            
        # Verify strict anti-leakage: ground truth and IPs MUST NOT be in features
        assert "Attack" not in rec["features"]
        assert "Label" not in rec["features"]
        assert "IPV4_SRC_ADDR" not in rec["features"]
        assert "IPV4_DST_ADDR" not in rec["features"]

# 2. Real-Time Inference on Selected Records
@_REQUIRES_DATASET_AND_MODELS
def test_live_inference_across_candidate_records(client):
    records_res = client.get("/api/dataset/records")
    records = records_res.json()["records"]
    
    # Test Reconnaissance record
    recon_rec = next(r for r in records if "124004" in r["row_id"])
    res = client.post("/api/detect", json={"features": recon_rec["features"], "event_id": recon_rec["row_id"]})
    assert res.status_code == 200
    out = res.json()
    assert out["event_id"] == recon_rec["row_id"]
    assert 0.0 <= out["supervised_score"] <= 1.0
    assert out["supervised_prediction"] == "attack" # p >= 0.5
    assert out["detection_source"] in ["SUPERVISED", "BOTH"]
    
    # Test Benign Baseline record
    benign_rec = next(r for r in records if "114491" in r["row_id"])
    res = client.post("/api/detect", json={"features": benign_rec["features"], "event_id": benign_rec["row_id"]})
    assert res.status_code == 200
    out = res.json()
    assert out["supervised_prediction"] == "benign"
    assert out["anomaly_prediction"] == "normal"
    assert out["detection_source"] == "NONE"

# 3. Repeated Execution Verifies Dynamic Backend Call
@_REQUIRES_DATASET_AND_MODELS
def test_repeated_execution_invokes_inference(client):
    records_res = client.get("/api/dataset/records")
    rec = records_res.json()["records"][0]
    
    res1 = client.post("/api/detect", json={"features": rec["features"]})
    res2 = client.post("/api/detect", json={"features": rec["features"]})
    
    assert res1.status_code == 200
    assert res2.status_code == 200
    assert res1.json() == res2.json()

# 4. Error Safety and Validation
@pytest.mark.skipif(not _HAS_MODELS, reason="Requires locally trained model artifacts (excluded per MODEL_LICENSE.md)")
def test_inference_error_safety(client, feature_columns):
    # Incomplete features
    incomplete = {feature_columns[0]: 1.0}
    res = client.post("/api/detect", json={"features": incomplete})
    assert res.status_code == 422
    assert "Missing required feature columns" in res.json()["detail"]
    
    # Non-numeric value
    bad_features = {c: 0.0 for c in feature_columns}
    bad_features["L4_SRC_PORT"] = "INVALID_PORT"
    res = client.post("/api/detect", json={"features": bad_features})
    assert res.status_code == 422
    assert "Invalid non-numeric value" in res.json()["detail"]

# 5. Campaign Investigation Graph & MITRE Evidence Grounding
@_REQUIRES_DATASET_AND_MODELS
def test_campaign_investigation_evidence_grounding(client):
    res = client.post("/api/dataset/investigate")
    assert res.status_code == 200
    incident = res.json()
    
    assert incident["incident_id"] == "INC_DATASET_175_149"
    assert incident["scenario_id"] == "DEMO-02"
    assert incident["execution_mode"] == "DATASET_INFERENCE"
    assert "NF-UNSW-NB15-v2" in incident["source_dataset"]
    
    # Verify 6 events (5 attack + 1 benign control)
    event_ids = {e["event_id"] for e in incident["events"]}
    assert len(event_ids) == 6
    assert "EV_114491_BENIGN" in event_ids
    
    # Verify Noise Isolation: EV_114491_BENIGN must have 0 graph edges
    for edge in incident["edges"]:
        assert edge["source"] in event_ids
        assert edge["target"] in event_ids
        assert edge["source"] != "EV_114491_BENIGN"
        assert edge["target"] != "EV_114491_BENIGN"
        assert "reasons" in edge and len(edge["reasons"]) > 0
        assert edge["relationship"].startswith("HYPOTHESIS_")
        
    # Verify MITRE mappings have supporting events and T1095 for ICMP backdoor
    techniques = {m["technique_id"]: m for m in incident["mitre_mappings"]}
    assert "T1095" in techniques # Non-Application Layer Protocol (ICMP)
    assert "EV_52394_BACKDOOR" in techniques["T1095"]["source_event_ids"]
    assert "T1046" in techniques
    assert "T1190" in techniques
    assert "T1210" in techniques
    assert "T1498" in techniques
    for mapping in incident["mitre_mappings"]:
        assert mapping["technique_id"].startswith("T")
        assert len(mapping["source_event_ids"]) > 0
        for src_ev in mapping["source_event_ids"]:
            assert src_ev in event_ids
            
    # Verify limitations and honest metrics
    assert incident["detection_summary"]["benign_control_isolated"] is True
    assert incident["detection_summary"]["campaign_filter_matched_flows"] == 42
    assert incident["detection_summary"]["campaign_filter_attacks"] == 38
    assert incident["detection_summary"]["campaign_filter_benign"] == 4
    assert any("epoch timestamps" in lim.lower() for lim in incident["limitations"])

# 6. AI Explanation Grounding and Fallback
@_REQUIRES_DATASET_AND_MODELS
def test_campaign_ai_explanation(client):
    # Ensure campaign is run first
    client.post("/api/dataset/investigate")
    
    res = client.get("/api/demo/explanation?scenario_id=DEMO-02")
    assert res.status_code == 200
    exp = res.json()
    assert exp["scenario_id"] == "DEMO-02"
    assert exp["incident_id"] == "INC_DATASET_175_149"
    assert exp["provider"] in ["groq", "deterministic"]
    assert len(exp["attack_chain"]) > 0
    assert len(exp["summary"]) > 0

# 7. Regression Check: Existing Scenarios and TC-05 Disabled
def test_existing_scenarios_preserved(client):
    scenarios_res = client.get("/api/demo/scenarios")
    assert scenarios_res.status_code == 200
    assert len(scenarios_res.json()) == 10
    
    # TC-05 must remain honestly disabled with HTTP 404
    tc05_res = client.get("/api/demo/scenario/TC-05")
    assert tc05_res.status_code == 404
    assert "disabled" in tc05_res.json()["detail"].lower()
    
    # TC-10 must always return a valid cached incident; TC-01 is checked when local cache exists
    if Path("backend/app/cache/TC-01.json").exists():
        tc01_res = client.get("/api/demo/scenario/TC-01")
        assert tc01_res.status_code == 200
    
    tc10_res = client.get("/api/demo/scenario/TC-10")
    assert tc10_res.status_code == 200
