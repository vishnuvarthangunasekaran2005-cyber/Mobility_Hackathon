import os
import joblib
import numpy as np
from sklearn.ensemble import IsolationForest
from app.ml.feature_engineering import extract_features_from_dict

MODEL_PATH = os.path.join(os.path.dirname(__file__), "saved_models", "isolation_forest.joblib")

class AnomalyDetector:
    def __init__(self):
        self.model = None
        self.version = "1.2.0-unsupervised"
        self._load_or_init()

    def _load_or_init(self):
        if os.path.exists(MODEL_PATH):
            try:
                self.model = joblib.load(MODEL_PATH)
            except Exception:
                self.model = IsolationForest(n_estimators=100, contamination=0.1, random_state=42)
        else:
            self.model = IsolationForest(n_estimators=100, contamination=0.1, random_state=42)

    def detect(self, telemetry_dict: dict, baseline_dict: dict = None) -> dict:
        features = extract_features_from_dict(telemetry_dict, baseline_dict)
        
        # Scikit-learn IsolationForest: 1 is inlier (normal), -1 is outlier (anomaly)
        try:
            pred = self.model.predict(features)[0]
            score_raw = self.model.decision_function(features)[0]
        except Exception:
            # Fallback if un-fitted
            score_raw = 0.1
            pred = 1

        is_anomaly = bool(pred == -1)
        # Normalize score_raw: typically ranges from -0.5 to +0.5, map to 0.0-1.0 anomaly severity
        anomaly_score = float(np.clip(0.5 - (score_raw * 1.5), 0.0, 1.0))

        return {
            "is_anomaly": is_anomaly,
            "anomaly_score": round(anomaly_score, 3),
            "raw_decision_score": round(float(score_raw), 4),
            "model_version": self.version
        }

    def train_and_save(self, X: np.ndarray):
        self.model.fit(X)
        os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
        joblib.dump(self.model, MODEL_PATH)

anomaly_detector = AnomalyDetector()
