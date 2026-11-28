from typing import Dict, Any

class MaintenanceDecisionEngine:
    """
    Explainable Cost-Benefit Decision Engine.
    Evaluates:
    - Option 1: Repair Now
    - Option 2: Continue Monitoring
    - Option 3: Schedule Later
    """

    # Baseline cost standards (USD estimates)
    BASE_REPAIR_COSTS = {
        "cooling": 450.0,
        "vibration": 650.0,
        "battery": 220.0,
        "oil": 180.0,
        "general": 400.0
    }
    CATASTROPHIC_BREAKDOWN_MULTIPLIER = 4.5
    HOURLY_DOWNTIME_COST = 85.0 # Cost per hour vehicle is offline

    def evaluate(
        self,
        failure_risk: float,
        fault_type: str = "general",
        urgency: str = "Medium",
        workshop_utilization: float = 0.65
    ) -> Dict[str, Any]:
        """
        Decision criteria:
        E[Loss_monitor] = P(failure) * (Catastrophic_Cost + Extended_Downtime_Cost)
        Cost_repair_now = Base_Repair_Cost + (Downtime_Hours * Hourly_Downtime_Cost)
        Cost_schedule_later = (Base_Repair_Cost * 1.10) + (Optimized_Downtime * Hourly_Cost)
        """
        cat_key = "general"
        for k in self.BASE_REPAIR_COSTS:
            if k in fault_type.lower():
                cat_key = k
                break

        base_cost = self.BASE_REPAIR_COSTS[cat_key]
        breakdown_cost = base_cost * self.CATASTROPHIC_BREAKDOWN_MULTIPLIER
        catastrophic_downtime = 24.0 # hours
        planned_downtime = 4.0 # hours

        expected_breakdown_loss = failure_risk * (breakdown_cost + (catastrophic_downtime * self.HOURLY_DOWNTIME_COST))
        repair_now_total = base_cost + (planned_downtime * self.HOURLY_DOWNTIME_COST)
        
        # Schedule later adds small 10% wear risk, but allows workshop scheduling optimization
        schedule_later_risk = failure_risk * 1.25
        schedule_later_total = (base_cost * 1.08) + (planned_downtime * 0.8 * self.HOURLY_DOWNTIME_COST)

        # Decision threshold logic
        if failure_risk >= 0.65 or expected_breakdown_loss > (repair_now_total * 1.5):
            recommendation = "repair_now"
            urgency_level = "High" if failure_risk < 0.85 else "Emergency"
            reason = (
                f"High failure risk ({int(failure_risk * 100)}%). Expected breakdown loss of ${int(expected_breakdown_loss)} "
                f"greatly exceeds immediate repair cost of ${int(repair_now_total)}. Immediate workshop intervention required."
            )
        elif failure_risk >= 0.30:
            if workshop_utilization > 0.85:
                recommendation = "schedule_later"
                urgency_level = "Medium"
                reason = (
                    f"Moderate failure risk ({int(failure_risk * 100)}%). Workshop near capacity ({int(workshop_utilization * 100)}%). "
                    f"Slotting into scheduled maintenance window prevents depot congestion."
                )
            else:
                recommendation = "schedule_later"
                urgency_level = "Medium"
                reason = (
                    f"Moderate failure risk ({int(failure_risk * 100)}%). Vehicle can safely complete scheduled route before "
                    f"standard maintenance service window."
                )
        else:
            recommendation = "monitor"
            urgency_level = "Low"
            reason = (
                f"Low failure risk ({int(failure_risk * 100)}%). Anomaly deviation is within non-critical margin. "
                f"Continue active sensor monitoring to avoid unnecessary downtime cost of ${int(repair_now_total)}."
            )

        return {
            "decision": recommendation, # repair_now, monitor, schedule_later
            "urgency": urgency_level,
            "estimated_repair_cost": base_cost,
            "expected_breakdown_loss": round(expected_breakdown_loss, 2),
            "repair_now_total_impact": round(repair_now_total, 2),
            "schedule_later_total_impact": round(schedule_later_total, 2),
            "reasoning": reason,
            "decision_math": {
                "P_failure": round(failure_risk, 3),
                "formula": "E[Loss] = P(fail) * (C_breakdown + Downtime_Loss)",
                "workshop_capacity_considered": True
            }
        }

decision_engine = MaintenanceDecisionEngine()
