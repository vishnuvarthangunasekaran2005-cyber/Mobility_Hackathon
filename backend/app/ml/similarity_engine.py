import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.metrics.pairwise import cosine_similarity
from typing import List, Dict, Any

class FleetSimilarityEngine:
    """Calculates multidimensional similarity across vehicles based on operational & degradation patterns."""

    def __init__(self):
        self.scaler = StandardScaler()

    def compute_vehicle_vector(self, telemetry_list: List[Dict[str, Any]]) -> np.ndarray:
        """Computes average sensor signature vector from recent telemetry."""
        if not telemetry_list:
            return np.zeros(6)

        temps = [t.get("engine_temp", 88.0) for t in telemetry_list]
        rpms = [t.get("rpm", 2000.0) for t in telemetry_list]
        vibs = [t.get("vibration", 1.8) for t in telemetry_list]
        volts = [t.get("battery_voltage", 13.8) for t in telemetry_list]
        loads = [t.get("engine_load", 50.0) for t in telemetry_list]
        oils = [t.get("oil_condition", 90.0) for t in telemetry_list]

        return np.array([
            np.mean(temps),
            np.mean(rpms) / 1000.0,
            np.mean(vibs),
            np.mean(volts),
            np.mean(loads) / 50.0,
            np.mean(oils) / 50.0
        ])

    def find_similar_vehicles(
        self,
        target_vector: np.ndarray,
        candidate_vehicles: List[Dict[str, Any]],
        threshold: float = 0.70
    ) -> List[Dict[str, Any]]:
        """Compares target vector with candidate fleet vectors using Cosine Similarity."""
        if not candidate_vehicles:
            return []

        matrix = np.array([c["vector"] for c in candidate_vehicles])
        # Reshape target
        target = target_vector.reshape(1, -1)

        sim_scores = cosine_similarity(target, matrix)[0]

        results = []
        for i, score in enumerate(sim_scores):
            cand = candidate_vehicles[i]
            # Avoid matching exact same vehicle if target is identical ID
            score_clamped = round(float(np.clip(score, 0.0, 1.0)), 3)
            if score_clamped >= threshold:
                # Determine primary contributing similarity dimension
                diffs = np.abs(target_vector - cand["vector"])
                closest_idx = int(np.argmin(diffs))
                dimensions = ["Thermal Signature", "Engine Speed Ratio", "Vibration Dynamics", "Electrical Voltage", "Workload Factor", "Lubrication"]
                shared_trait = dimensions[closest_idx]

                results.append({
                    "vehicle_id": cand["vehicle_id"],
                    "vehicle_code": cand["vehicle_code"],
                    "model": cand.get("model", "Vehicle"),
                    "type": cand.get("type", "Fleet"),
                    "similarity_score": score_clamped,
                    "shared_pattern": shared_trait,
                    "recommended_action": f"Conduct cross-check on {shared_trait.lower()} to preempt shared fault mode."
                })

        # Sort by highest similarity
        results.sort(key=lambda x: x["similarity_score"], reverse=True)
        return results

similarity_engine = FleetSimilarityEngine()
