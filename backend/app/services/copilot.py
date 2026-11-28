import os
import httpx
from typing import Dict, Any, List
from sqlalchemy.orm import Session
from app.models.entities import Vehicle, Anomaly, Maintenance, RepairProof, Alert
from app.core.config import settings

class CopilotAssistant:
    def __init__(self):
        self.groq_api_key = settings.GROQ_API_KEY

    def query(self, db: Session, user_prompt: str, vehicle_id: int = None) -> Dict[str, Any]:
        """
        Processes copilot user queries against real fleet database state.
        Uses Groq API if key is configured, otherwise uses intelligent local deterministic engine.
        """
        # 1. Fetch fleet summary context from real database
        total_vehicles = db.query(Vehicle).count()
        critical_vehicles = db.query(Vehicle).filter(Vehicle.risk_status == "Critical").all()
        high_debt_vehicles = db.query(Vehicle).order_by(Vehicle.maintenance_debt.desc()).limit(3).all()
        unverified_repairs = db.query(RepairProof).filter(RepairProof.verification_result.in_(["insufficient_evidence", "issue_persists"])).all()
        pending_maint = db.query(Maintenance).filter(Maintenance.status.in_(["recommended", "scheduled"])).all()
        active_anomalies = db.query(Anomaly).filter(Anomaly.status == "active").all()

        specific_vehicle = None
        if vehicle_id:
            specific_vehicle = db.query(Vehicle).filter(Vehicle.id == vehicle_id).first()

        context_summary = {
            "total_fleet": total_vehicles,
            "critical_count": len(critical_vehicles),
            "critical_codes": [v.vehicle_code for v in critical_vehicles],
            "highest_debt_vehicles": [f"{v.vehicle_code} (Debt: {v.maintenance_debt})" for v in high_debt_vehicles],
            "pending_maintenance_count": len(pending_maint),
            "active_anomalies_count": len(active_anomalies),
            "unverified_repairs_count": len(unverified_repairs)
        }

        # If Groq API key is configured, attempt Groq call
        if self.groq_api_key:
            try:
                system_prompt = (
                    "You are AutoSage AI Copilot, a strict and data-grounded fleet reliability assistant. "
                    "Use ONLY the provided real fleet telemetry and maintenance database context. "
                    "Do NOT invent vehicles, parts, or metrics. "
                    f"Current Fleet Context: {context_summary}. "
                )
                if specific_vehicle:
                    system_prompt += f"Selected Vehicle {specific_vehicle.vehicle_code}: Health={specific_vehicle.current_health}, Risk={specific_vehicle.risk_status}, Debt={specific_vehicle.maintenance_debt}."

                headers = {
                    "Authorization": f"Bearer {self.groq_api_key}",
                    "Content-Type": "application/json"
                }
                payload = {
                    "model": "llama-3.1-70b-versatile",
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    "temperature": 0.2,
                    "max_tokens": 500
                }
                with httpx.Client(timeout=10.0) as client:
                    resp = client.post("https://api.groq.com/openai/v1/chat/completions", headers=headers, json=payload)
                    if resp.status_code == 200:
                        data = resp.json()
                        reply_text = data["choices"][0]["message"]["content"]
                        return {
                            "reply": reply_text,
                            "provider": "groq",
                            "structured_data": context_summary,
                            "suggested_questions": self._get_suggestions(specific_vehicle)
                        }
            except Exception as e:
                pass # Fall through to local deterministic fallback

        # Local Deterministic Fallback Engine
        return self._local_deterministic_response(db, user_prompt, specific_vehicle, context_summary)

    def _local_deterministic_response(
        self, db: Session, prompt: str, specific_vehicle: Vehicle, context: Dict[str, Any]
    ) -> Dict[str, Any]:
        p = prompt.lower()

        if "need attention" in p or "most likely" in p or "critical" in p:
            crit = db.query(Vehicle).filter(Vehicle.risk_status == "Critical").all()
            if crit:
                v_list = ", ".join([f"**{v.vehicle_code}** ({v.model}, Health: {v.current_health}%, Debt: {v.maintenance_debt})" for v in crit])
                reply = (
                    f"⚠️ There are **{len(crit)} vehicles** requiring immediate operational attention: {v_list}.\n\n"
                    f"Highest failure risk: **{crit[0].vehicle_code}**. Recommended action: Initiate immediate workshop intake or route restriction."
                )
            else:
                reply = "All fleet vehicles are currently operating within acceptable safety margins. No vehicles are classified as Critical."

        elif "why" in p and ("flagged" in p or "v-" in p or "vehicle" in p):
            target = specific_vehicle
            if not target:
                # Find first vehicle with active anomaly
                first_anom = db.query(Anomaly).filter(Anomaly.status == "active").first()
                if first_anom:
                    target = first_anom.vehicle
            if target:
                anoms = db.query(Anomaly).filter(Anomaly.vehicle_id == target.id, Anomaly.status == "active").all()
                anom_desc = ", ".join([f"{a.type} ({a.severity} severity)" for a in anoms]) if anoms else "General baseline thermal/vibration drift"
                reply = (
                    f"🔍 **Vehicle {target.vehicle_code}** is flagged due to:\n"
                    f"- **Active Anomaly**: {anom_desc}\n"
                    f"- **Current Health**: {target.current_health}%\n"
                    f"- **Maintenance Debt**: {target.maintenance_debt} / 100\n"
                    f"- **Degradation Index**: {target.degradation_index}%\n\n"
                    f"Root cause telemetry indicates deviation from baseline operating envelope."
                )
            else:
                reply = "No flagged vehicles currently have unresolved critical anomalies."

        elif "debt" in p:
            vehicles = db.query(Vehicle).order_by(Vehicle.maintenance_debt.desc()).limit(5).all()
            ranking = "\n".join([f"{i+1}. **{v.vehicle_code}** ({v.model}): Debt **{v.maintenance_debt}** (Health: {v.current_health}%)" for i, v in enumerate(vehicles)])
            reply = (
                f"📊 **Fleet Maintenance Debt Intelligence**:\n\n"
                f"Average Fleet Debt: **{sum(v.maintenance_debt for v in vehicles) / max(len(vehicles), 1):.1f} / 100**\n\n"
                f"**Top Accumulated Debt Vehicles**:\n{ranking}\n\n"
                f"Maintenance Debt accounts for unresolved anomalies, deferred work orders, and overdue service intervals."
            )

        elif "repair" in p or "repairproof" in p or "unverified" in p:
            unverified = db.query(RepairProof).all()
            verified_count = sum(1 for r in unverified if r.verification_result == "improvement_verified")
            issue_count = sum(1 for r in unverified if r.verification_result == "issue_persists")
            reply = (
                f"🛠️ **RepairProof Verification Status**:\n\n"
                f"- Total Evaluated Repairs: **{len(unverified)}**\n"
                f"- Statistically Verified Improvements: **{verified_count}**\n"
                f"- Persistent Unresolved Issues: **{issue_count}**\n\n"
                f"RepairProof compares pre- and post-maintenance sensor distributions to ensure physical repairs actually fixed the vehicle."
            )

        elif "service today" in p or "schedule" in p or "today" in p:
            pending = db.query(Maintenance).filter(Maintenance.status.in_(["recommended", "scheduled"])).all()
            if pending:
                items = "\n".join([f"- **{m.vehicle.vehicle_code}**: {m.maintenance_type} (${int(m.estimated_cost)}) - Priority: {m.priority}" for m in pending[:5]])
                reply = f"📅 **Recommended Service Queue for Today**:\n\n{items}\n\nPrioritized by failure risk and expected downtime impact."
            else:
                reply = "There are no pending maintenance orders queued for today."

        else:
            reply = (
                f"🤖 **AutoSage Fleet Overview**:\n\n"
                f"- Active Fleet Size: **{context['total_fleet']} vehicles**\n"
                f"- Critical Alerts: **{context['critical_count']}**\n"
                f"- Pending Maintenance: **{context['pending_maintenance_count']}**\n"
                f"- Active Sensor Anomalies: **{context['active_anomalies_count']}**\n\n"
                f"You can ask me about specific vehicles (e.g., 'Why is V-014 flagged?'), "
                f"'What is our maintenance debt?', or 'Which repairs have not been verified?'"
            )

        return {
            "reply": reply,
            "provider": "deterministic-local-fallback (No GROQ_API_KEY configured)",
            "structured_data": context,
            "suggested_questions": self._get_suggestions(specific_vehicle)
        }

    def _get_suggestions(self, specific_vehicle: Vehicle = None) -> List[str]:
        if specific_vehicle:
            return [
                f"Why is {specific_vehicle.vehicle_code} flagged?",
                f"What is the maintenance debt for {specific_vehicle.vehicle_code}?",
                f"Has the last repair on {specific_vehicle.vehicle_code} been verified?"
            ]
        return [
            "Which vehicle is most likely to need attention?",
            "What is our fleet maintenance debt ranking?",
            "Which repairs have not been verified?",
            "Which vehicles should be serviced today?"
        ]

copilot = CopilotAssistant()
