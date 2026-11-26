import json
from pathlib import Path
import pytest
import pandas as pd
from fastapi.testclient import TestClient

from app.main import app
from app.schemas.detector import IntegratedDetectorOutput
from app.services.inference_service import InferenceService

client = TestClient(app)

_HAS_MODELS = (
    Path("models/xgboost_detector.json").exists()
    and Path("models/isolation_forest.joblib").exists()
    and Path("models/scaler.joblib").exists()
)
_HAS_DATASET = Path("data/processed/nf_unsw_nb15_v2_sample_150k.csv").exists()

@pytest.fixture
def valid_flow_features():
    if not _HAS_DATASET:
        pytest.skip("Requires local NF-UNSW-NB15-v2 sample CSV (excluded from public repo)")
    features = json.load(open("models/feature_columns.json"))
    # Extract 1 actual row from dataset
    df = pd.read_csv("data/processed/nf_unsw_nb15_v2_sample_150k.csv", nrows=1)
    return {col: float(df[col].iloc[0]) for col in features}

@pytest.mark.skipif(not _HAS_MODELS, reason="Requires locally trained model artifacts (excluded per MODEL_LICENSE.md)")
def test_detect_valid_flow_features_dict(valid_flow_features):
    """Test POST /api/detect with a nested features dictionary."""
    payload = {
        "event_id": "test_evt_101",
        "features": valid_flow_features
    }
    response = client.post("/api/detect", json=payload)
    assert response.status_code == 200
    data = response.json()
    output = IntegratedDetectorOutput(**data)
    assert output.event_id == "test_evt_101"
    assert output.supervised_prediction in ["attack", "benign"]
    assert 0.0 <= output.supervised_score <= 1.0
    assert output.anomaly_prediction in ["anomaly", "normal"]
    assert isinstance(output.anomaly_score, float)
    assert output.detection_source in ["SUPERVISED", "ANOMALY", "BOTH", "NONE"]

@pytest.mark.skipif(not _HAS_MODELS, reason="Requires locally trained model artifacts (excluded per MODEL_LICENSE.md)")
def test_detect_valid_flow_flat_dict(valid_flow_features):
    """Test POST /api/detect with flat feature dictionary."""
    valid_flow_features["event_id"] = "flat_evt_202"
    response = client.post("/api/detect", json=valid_flow_features)
    assert response.status_code == 200
    data = response.json()
    assert data["event_id"] == "flat_evt_202"
    assert "supervised_score" in data
    assert "anomaly_score" in data

@pytest.mark.skipif(not _HAS_MODELS, reason="Requires locally trained model artifacts (excluded per MODEL_LICENSE.md)")
def test_detect_missing_required_features():
    """Test POST /api/detect with incomplete feature set returns 422."""
    payload = {
        "features": {
            "L4_SRC_PORT": 80,
            "L4_DST_PORT": 443
        }
    }
    response = client.post("/api/detect", json=payload)
    assert response.status_code == 422
    assert "Missing required feature columns" in response.json()["detail"]

@pytest.mark.skipif(not _HAS_MODELS, reason="Requires locally trained model artifacts (excluded per MODEL_LICENSE.md)")
def test_detect_non_numeric_feature_value(valid_flow_features):
    """Test POST /api/detect with non-numeric value returns 422."""
    valid_flow_features["L4_SRC_PORT"] = "not_a_valid_port_number"
    payload = {"features": valid_flow_features}
    response = client.post("/api/detect", json=payload)
    assert response.status_code == 422
    assert "Invalid non-numeric value" in response.json()["detail"]

def test_detect_missing_models_raises_503(tmp_path):
    """Test that missing model files raise HTTP 503."""
    empty_service = InferenceService(models_dir=str(tmp_path))
    with pytest.raises(Exception) as exc_info:
        empty_service.detect_flow({"L4_SRC_PORT": 80})
    assert exc_info.value.status_code == 503
