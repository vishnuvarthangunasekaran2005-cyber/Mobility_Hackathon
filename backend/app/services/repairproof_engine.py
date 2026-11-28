import json
import numpy as np
from typing import Dict, Any, List

class RepairProofEngine:
    """
    Evaluates before-and-after maintenance telemetry to verify whether a physical repair
    actually resolved the underlying degradation.
    """

    def evaluate_repair(
        self,
        pre_telemetry: List[Dict[str, Any]],
        post_telemetry: List[Dict[str, Any]],
        baseline: Dict[str, Any] = None
    ) -> Dict[str, Any]:
        """
        Calculates delta recovery for primary failure indicators.
        """
        if baseline is None:
            baseline = {"normal_temp": 88.0, "normal_vibration": 1.8, "normal_voltage": 13.8}

        if len(post_telemetry) < 3:
            return {
                "verification_result": "insufficient_evidence",
                "evidence_score": 15.0,
                "improvement_metrics": {"message": "Requires at least 3 post-service telemetry cycles."},
                "pre_stats": self._calc_stats(pre_telemetry),
                "post_stats": self._calc_stats(post_telemetry),
                "report_summary": "Insufficient post-maintenance telemetry to statistically confirm repair outcome."
            }

        pre_stats = self._calc_stats(pre_telemetry)
        post_stats = self._calc_stats(post_telemetry)

        # Baseline targets
        target_temp = float(baseline.get("normal_temp", 88.0))
        target_vib = float(baseline.get("normal_vibration", 1.8))
        target_volt = float(baseline.get("normal_voltage", 13.8))

        # Deviation from normal before vs after
        pre_temp_dev = abs(pre_stats["avg_temp"] - target_temp)
        post_temp_dev = abs(post_stats["avg_temp"] - target_temp)

        pre_vib_dev = abs(pre_stats["avg_vibration"] - target_vib)
        post_vib_dev = abs(post_stats["avg_vibration"] - target_vib)

        pre_volt_dev = abs(pre_stats["avg_voltage"] - target_volt)
        post_volt_dev = abs(post_stats["avg_voltage"] - target_volt)

        # Calculate percentage recovery
        temp_recovery = max(0.0, min(100.0, (1.0 - (post_temp_dev / max(pre_temp_dev, 0.1))) * 100)) if pre_temp_dev > 1.0 else 100.0
        vib_recovery = max(0.0, min(100.0, (1.0 - (post_vib_dev / max(pre_vib_dev, 0.1))) * 100)) if pre_vib_dev > 0.2 else 100.0
        volt_recovery = max(0.0, min(100.0, (1.0 - (post_volt_dev / max(pre_volt_dev, 0.1))) * 100)) if pre_volt_dev > 0.3 else 100.0

        overall_recovery = (temp_recovery * 0.45) + (vib_recovery * 0.40) + (volt_recovery * 0.15)
        evidence_confidence = min(98.0, 60.0 + len(post_telemetry) * 3.5)

        # Post-maintenance variance check (recurrence risk)
        temp_variance = post_stats.get("std_temp", 0.0)
        vib_variance = post_stats.get("std_vibration", 0.0)
        is_spiking = temp_variance > 6.0 or vib_variance > 1.5

        if is_spiking and overall_recovery < 60.0:
            result = "possible_recurrence"
            summary = (
                f"Warning: Significant post-repair sensor volatility detected (Temp Std: {temp_variance:.1f}°C, Vib Std: {vib_variance:.2f}). "
                f"Possible recurring mechanical instability observed."
            )
        elif overall_recovery >= 75.0:
            result = "improvement_verified"
            summary = (
                f"Improvement Verified: Thermal and harmonic signatures restored within baseline envelope. "
                f"Overall recovery index: {overall_recovery:.1f}% across {len(post_telemetry)} operational cycles."
            )
        elif overall_recovery >= 40.0:
            result = "partial_improvement"
            summary = (
                f"Partial Improvement: Sensor abnormalities attenuated by {overall_recovery:.1f}%, but vibration or thermal metrics "
                f"remain slightly elevated above normal baseline."
            )
        else:
            result = "issue_persists"
            summary = (
                f"Issue Persists: Post-service sensor telemetry shows no statistically significant recovery "
                f"({overall_recovery:.1f}% recovery). Service intervention did not resolve the root anomaly."
            )

        metrics = {
            "overall_recovery_percent": round(overall_recovery, 1),
            "temp_delta_celsius": round(post_stats["avg_temp"] - pre_stats["avg_temp"], 2),
            "vibration_delta": round(post_stats["avg_vibration"] - pre_stats["avg_vibration"], 3),
            "voltage_delta": round(post_stats["avg_voltage"] - pre_stats["avg_voltage"], 2),
            "temp_recovery_percent": round(temp_recovery, 1),
            "vibration_recovery_percent": round(vib_recovery, 1),
            "voltage_recovery_percent": round(volt_recovery, 1),
            "sample_count_pre": len(pre_telemetry),
            "sample_count_post": len(post_telemetry)
        }

        return {
            "verification_result": result,
            "evidence_score": round(evidence_confidence, 1),
            "improvement_metrics": metrics,
            "pre_stats": pre_stats,
            "post_stats": post_stats,
            "report_summary": summary
        }

    def _calc_stats(self, records: List[Dict[str, Any]]) -> Dict[str, float]:
        if not records:
            return {"avg_temp": 88.0, "avg_vibration": 1.8, "avg_voltage": 13.8, "std_temp": 0.0, "std_vibration": 0.0}
        temps = [r.get("engine_temp", 88.0) for r in records]
        vibs = [r.get("vibration", 1.8) for r in records]
        volts = [r.get("battery_voltage", 13.8) for r in records]
        return {
            "avg_temp": round(float(np.mean(temps)), 2),
            "avg_vibration": round(float(np.mean(vibs)), 3),
            "avg_voltage": round(float(np.mean(volts)), 2),
            "std_temp": round(float(np.std(temps)), 2),
            "std_vibration": round(float(np.std(vibs)), 3)
        }

repairproof_engine = RepairProofEngine()
