import json
import os
from pathlib import Path
from typing import Dict, Any, Optional, List
import joblib
import numpy as np
import pandas as pd
from fastapi import HTTPException
import xgboost as xgb

from app.schemas.detector import IntegratedDetectorOutput

class InferenceService:
    def __init__(self, models_dir: str = "models"):
        self.models_dir = Path(models_dir)
        self.feature_columns_path = self.models_dir / "feature_columns.json"
        self.xgb_path = self.models_dir / "xgboost_detector.json"
        self.iso_path = self.models_dir / "isolation_forest.joblib"
        self.scaler_path = self.models_dir / "scaler.joblib"
        
        self.feature_columns: Optional[List[str]] = None
        self.xgb_model: Optional[xgb.XGBClassifier] = None
        self.iso_model: Optional[Any] = None
        self.scaler: Optional[Any] = None
        
        self.if_threshold = 0.009427489682346572
        self.xgb_threshold = 0.5
        
        self._load_artifacts()

    def _load_artifacts(self):
        """Loads feature columns, scaler, and model weights if present."""
        if not self.feature_columns_path.exists():
            return
        with open(self.feature_columns_path, "r", encoding="utf-8") as f:
            self.feature_columns = json.load(f)
            
        if self.xgb_path.exists():
            self.xgb_model = xgb.XGBClassifier()
            self.xgb_model.load_model(str(self.xgb_path))
            
        if self.iso_path.exists():
            self.iso_model = joblib.load(str(self.iso_path))
            
        if self.scaler_path.exists():
            self.scaler = joblib.load(str(self.scaler_path))

    def detect_flow(self, raw_input: Dict[str, Any], event_id: Optional[str] = None) -> IntegratedDetectorOutput:
        """
        Validates, normalizes, and executes live dual-model inference on a single network flow.
        """
        # Ensure models are loaded
        if self.xgb_model is None or self.iso_model is None or self.feature_columns is None:
            self._load_artifacts()
            if self.xgb_model is None or self.iso_model is None or self.feature_columns is None:
                raise HTTPException(
                    status_code=503,
                    detail="Detection models or feature schemas are unavailable on disk."
                )

        # Handle nested or flat features
        features_dict = raw_input.get("features", raw_input)
        if not isinstance(features_dict, dict):
            raise HTTPException(
                status_code=422,
                detail="Input data must be a JSON object containing network flow features."
            )

        resolved_event_id = event_id or raw_input.get("event_id") or "evt_live_adhoc"

        # Check for missing required features
        missing_features = [col for col in self.feature_columns if col not in features_dict]
        if missing_features:
            raise HTTPException(
                status_code=422,
                detail=f"Missing required feature columns: {missing_features[:10]}{'...' if len(missing_features) > 10 else ''}"
            )

        # Validate and convert values to numeric
        row_values = {}
        for col in self.feature_columns:
            val = features_dict[col]
            try:
                row_values[col] = float(val)
            except (ValueError, TypeError):
                raise HTTPException(
                    status_code=422,
                    detail=f"Invalid non-numeric value for feature '{col}': {val}"
                )

        # Convert to DataFrame with exact column ordering
        df = pd.DataFrame([row_values])[self.feature_columns]

        # Apply standard scaling if scaler exists
        if self.scaler is not None:
            try:
                scaled_values = self.scaler.transform(df)
                df_scaled = pd.DataFrame(scaled_values, columns=self.feature_columns)
            except Exception as e:
                raise HTTPException(
                    status_code=500,
                    detail=f"Feature preprocessing normalization failed: {str(e)}"
                )
        else:
            df_scaled = df

        # 1. Supervised XGBoost Inference
        try:
            xgb_prob = float(self.xgb_model.predict_proba(df_scaled)[:, 1][0])
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"XGBoost detector execution failed: {str(e)}")

        supervised_pred = "attack" if xgb_prob >= self.xgb_threshold else "benign"
        supervised_score = round(xgb_prob, 4)

        # 2. Unsupervised Isolation Forest Inference
        try:
            # Negate decision_function so higher = more anomalous
            iso_score = float(-self.iso_model.decision_function(df_scaled)[0])
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Isolation Forest execution failed: {str(e)}")

        anomaly_pred = "anomaly" if iso_score > self.if_threshold else "normal"
        anomaly_score = round(iso_score, 4)

        # 3. Decision Fusion
        if supervised_pred == "attack" and anomaly_pred == "anomaly":
            detection_source = "BOTH"
        elif supervised_pred == "attack":
            detection_source = "SUPERVISED"
        elif anomaly_pred == "anomaly":
            detection_source = "ANOMALY"
        else:
            detection_source = "NONE"

        return IntegratedDetectorOutput(
            event_id=str(resolved_event_id),
            supervised_prediction=supervised_pred,
            supervised_score=supervised_score,
            anomaly_prediction=anomaly_pred,
            anomaly_score=anomaly_score,
            detection_source=detection_source
        )
