from typing import Dict, Any, List

class MaintenanceDebtCalculator:
    """
    Computes custom Maintenance Debt Index (0-100).
    Represents accumulated operational maintenance risk from unresolved faults, deferrals,
    and overdue service intervals.
    """

    SEVERITY_WEIGHTS = {
        "critical": 25.0,
        "high": 15.0,
        "medium": 8.0,
        "low": 3.0
    }

    def calculate_vehicle_debt(
        self,
        active_anomalies: List[Dict[str, Any]],
        deferred_count: int = 0,
        days_overdue: int = 0,
        mileage: float = 0.0,
        degradation_index: float = 0.0
    ) -> Dict[str, Any]:
        """Calculates debt and breaks down contributing components."""
        # 1. Anomaly risk penalty
        anomaly_penalty = 0.0
        for a in active_anomalies:
            sev = a.get("severity", "medium").lower()
            anomaly_penalty += self.SEVERITY_WEIGHTS.get(sev, 8.0)

        # 2. Deferral penalty (12 pts per deferred service)
        deferral_penalty = float(deferred_count * 12.0)

        # 3. Overdue schedule penalty (1.5 pts per day, max 25)
        overdue_penalty = min(25.0, float(days_overdue * 1.5))

        # 4. Mileage / physical stress factor
        mileage_penalty = max(0.0, min(15.0, (mileage - 80000.0) / 10000.0 * 1.2)) if mileage > 80000.0 else 0.0

        # 5. Base degradation coupling
        degradation_penalty = float(degradation_index * 0.20)

        # Total raw debt clamped to 0-100
        total_debt = min(100.0, max(0.0, anomaly_penalty + deferral_penalty + overdue_penalty + mileage_penalty + degradation_penalty))

        contributing_factors = []
        if anomaly_penalty > 0:
            contributing_factors.append({
                "factor": "Active Unresolved Anomalies",
                "points": round(anomaly_penalty, 1),
                "description": f"{len(active_anomalies)} active anomaly alerts pending repair."
            })
        if deferral_penalty > 0:
            contributing_factors.append({
                "factor": "Postponed / Deferred Maintenance",
                "points": round(deferral_penalty, 1),
                "description": f"{deferred_count} recommended service items explicitly deferred."
            })
        if overdue_penalty > 0:
            contributing_factors.append({
                "factor": "Overdue Service Window",
                "points": round(overdue_penalty, 1),
                "description": f"Scheduled maintenance interval exceeded by {days_overdue} days."
            })
        if mileage_penalty > 0:
            contributing_factors.append({
                "factor": "High Mileage Wear Factor",
                "points": round(mileage_penalty, 1),
                "description": f"Cumulative odometer ({int(mileage):,} km) increases component fatigue risk."
            })

        return {
            "maintenance_debt_score": round(total_debt, 1),
            "risk_tier": "Critical" if total_debt >= 70 else "High" if total_debt >= 45 else "Moderate" if total_debt >= 20 else "Low",
            "contributing_factors": contributing_factors,
            "formula_documentation": "Debt = Anomaly_Severity + Deferrals * 12 + Overdue_Days * 1.5 + Mileage_Stress + Degradation * 0.2"
        }

debt_calculator = MaintenanceDebtCalculator()
