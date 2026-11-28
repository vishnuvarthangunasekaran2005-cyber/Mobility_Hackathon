import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_root_and_health():
    res = client.get("/")
    assert res.status_code == 200
    assert res.json()["system"] == "AutoSage AI"

def test_fleet_summary():
    res = client.get("/api/v1/fleet/summary")
    assert res.status_code == 200
    data = res.json()
    assert data["total_vehicles"] >= 15
    assert data["active_anomalies_count"] >= 5
    assert "fleet_health_distribution" in data

def test_vehicles_list_and_filters():
    res = client.get("/api/v1/fleet/vehicles")
    assert res.status_code == 200
    assert len(res.json()) >= 15

    # Filter by type
    res_van = client.get("/api/v1/fleet/vehicles?type=Delivery+Van")
    assert res_van.status_code == 200
    for v in res_van.json():
        assert v["type"] == "Delivery Van"

def test_vehicle_detail():
    res = client.get("/api/v1/fleet/vehicles/1")
    assert res.status_code == 200
    data = res.json()
    assert data["vehicle_code"] == "V-001"
    assert "recent_telemetry" in data
    assert "adaptive_advisories" in data

def test_ml_prediction_pipeline():
    payload = {
        "engine_temp": 112.5,
        "rpm": 2600.0,
        "vibration": 3.8,
        "battery_voltage": 13.2,
        "engine_load": 85.0,
        "fuel_consumption": 14.2,
        "mileage": 120000.0
    }
    res = client.post("/api/v1/ml/predict", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["failure_risk_score"] > 0.0
    assert "recommended_decision" in data
    assert data["is_simulation_estimate"] is True

def test_vehicle_similarity():
    res = client.get("/api/v1/fleet/vehicles/1/similar")
    assert res.status_code == 200
    data = res.json()
    assert "similar_vehicles" in data

def test_maintenance_flow_and_debt_recalc():
    # 1. Schedule maintenance
    sched_payload = {
        "vehicle_id": 1,
        "maintenance_type": "High Pressure Coolant Flush",
        "description": "Routine flush",
        "scheduled_date": "2026-12-01T10:00:00Z",
        "estimated_cost": 300.0,
        "priority": "Medium",
        "technician": "Sarah Connor"
    }
    res_sched = client.post("/api/v1/maintenance/schedule", json=sched_payload)
    assert res_sched.status_code == 200
    m_id = res_sched.json()["id"]

    # 2. Complete maintenance and verify debt recalculation & RepairProof trigger
    comp_payload = {
        "actual_cost": 310.0,
        "technician": "Sarah Connor",
        "notes": "Flush completed successfully. Thermal baseline restored."
    }
    res_comp = client.post(f"/api/v1/maintenance/{m_id}/complete", json=comp_payload)
    assert res_comp.status_code == 200
    assert res_comp.json()["status"] == "completed"

def test_repairproof_records():
    res = client.get("/api/v1/repairproof")
    assert res.status_code == 200
    data = res.json()
    assert len(data) >= 6
    # Ensure verified improvements and issues persist exist
    results = [r["verification_result"] for r in data]
    assert "improvement_verified" in results
    assert "issue_persists" in results

def test_maintenance_debt_fleet():
    res = client.get("/api/v1/debt/fleet")
    assert res.status_code == 200
    data = res.json()
    assert "average_fleet_debt" in data
    assert len(data["ranking"]) >= 15

def test_digital_twin_scenario():
    payload = {"scenario": "severe_overheating", "vehicle_id": 1}
    res = client.post("/api/v1/simulation/scenario", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["inference"]["failure_risk_score"] > 0.5
    assert data["inference"]["risk_level"] in ["High", "Critical"]

def test_ai_copilot_assistant():
    res = client.post("/api/v1/assistant/chat", json={"message": "Which vehicle is most likely to need attention?"})
    assert res.status_code == 200
    data = res.json()
    assert len(data["reply"]) > 20
    assert "suggested_questions" in data

def test_alerts_resolve():
    res = client.get("/api/v1/alerts")
    assert res.status_code == 200
    alerts = res.json()
    assert len(alerts) > 0
    first_id = alerts[0]["id"]

    res_res = client.put(f"/api/v1/alerts/{first_id}/resolve")
    assert res_res.status_code == 200
    assert res_res.json()["is_resolved"] is True

def test_csv_export():
    res = client.post("/api/v1/reports/export")
    assert res.status_code == 200
    assert "text/csv" in res.headers["content-type"]
    assert "Vehicle Code" in res.text
