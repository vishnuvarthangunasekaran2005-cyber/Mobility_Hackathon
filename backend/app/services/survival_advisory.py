from typing import Dict, Any, List

class SurvivalAdvisoryEngine:
    """
    Adaptive Vehicle Survival Intelligence: Generates non-autonomous operating advisories
    to mitigate stress on compromised or degrading vehicles.
    """

    def generate_advisories(self, telemetry: Dict[str, Any], active_anomalies: List[str] = None) -> List[Dict[str, str]]:
        advisories = []
        if active_anomalies is None:
            active_anomalies = []

        temp = float(telemetry.get("engine_temp", 88.0))
        vib = float(telemetry.get("vibration", 1.8))
        load = float(telemetry.get("engine_load", 50.0))
        volt = float(telemetry.get("battery_voltage", 13.8))
        road = str(telemetry.get("road_condition", "Normal"))

        if temp > 102.0 or any("cooling" in a.lower() for a in active_anomalies):
            advisories.append({
                "category": "Thermal Protection",
                "severity": "Warning" if temp < 108 else "Critical",
                "advisory": "Restrict high-RPM hill climbing and reduce auxiliary HVAC payload to minimize thermal dissipation stress.",
                "action": "Throttle engine load below 65% until coolant stabilizes below 92°C."
            })

        if vib > 3.2 or any("vibration" in a.lower() for a in active_anomalies):
            advisories.append({
                "category": "Harmonic Dampening",
                "severity": "Warning",
                "advisory": "Abnormal chassis/driveline vibration detected. Avoid rough terrain routes and aggressive highway cruising speeds.",
                "action": "Cap highway speed at 75 km/h to prevent harmonic resonance fatigue on mount bushings."
            })

        if volt < 12.4 or any("battery" in a.lower() for a in active_anomalies):
            advisories.append({
                "category": "Electrical Preservation",
                "severity": "Warning",
                "advisory": "Alternator or battery charging deficiency. Disable non-critical cabin electronics.",
                "action": "Avoid extended stop-and-go engine restarts; preserve starter motor capacitor charge."
            })

        if road in ["Rough", "Hilly"] and load > 75.0:
            advisories.append({
                "category": "Payload Optimization",
                "severity": "Advisory",
                "advisory": "High engine load combined with adverse road surface. Accelerates suspension and transmission wear.",
                "action": "Re-route via arterial highways where grade does not exceed 4%."
            })

        if not advisories:
            advisories.append({
                "category": "Normal Operating Envelope",
                "severity": "Normal",
                "advisory": "All powertrain and electrical systems within standard baseline tolerance.",
                "action": "Proceed with regular duty cycles and scheduled maintenance cadence."
            })

        return advisories

survival_engine = SurvivalAdvisoryEngine()
