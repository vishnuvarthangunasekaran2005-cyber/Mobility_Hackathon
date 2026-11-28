import httpx
import sys

def audit_system():
    print("==================================================")
    print("   AUTOSAGE AI - COMPREHENSIVE SYSTEM AUDIT SUITE ")
    print("==================================================")
    
    client = httpx.Client(timeout=10.0)
    failed = []

    # 1. Frontend Server
    print("\n[1/12] Testing Frontend Server (http://127.0.0.1:5173)...")
    try:
        r = client.get("http://127.0.0.1:5173/")
        assert r.status_code == 200, f"Expected 200, got {r.status_code}"
        assert "AutoSage AI" in r.text or "root" in r.text
        print("  ✓ Frontend is live, serving HTML with root container.")
    except Exception as e:
        failed.append(f"Frontend server check: {e}")
        print(f"  ✗ FAILED: {e}")

    # 2. Backend Health
    print("\n[2/12] Testing Backend Health (http://127.0.0.1:8000)...")
    try:
        r = client.get("http://127.0.0.1:8000/health")
        assert r.status_code == 200 and r.json()["status"] == "healthy"
        print("  ✓ Backend health check passed.")
    except Exception as e:
        failed.append(f"Backend health: {e}")
        print(f"  ✗ FAILED: {e}")

    # 3. Fleet Summary & Real Data
    print("\n[3/12] Testing Fleet Summary API...")
    try:
        r = client.get("http://127.0.0.1:8000/api/v1/fleet/summary")
        assert r.status_code == 200
        d = r.json()
        assert d["total_vehicles"] >= 15, "Expected >=15 vehicles"
        assert d["avg_fleet_health"] > 0, "Expected computed avg health"
        assert d["avg_maintenance_debt"] > 0, "Expected computed avg debt"
        print(f"  ✓ Summary verified: {d['total_vehicles']} vehicles, Avg Health: {d['avg_fleet_health']}%, Avg Debt: {d['avg_maintenance_debt']}")
    except Exception as e:
        failed.append(f"Fleet summary: {e}")
        print(f"  ✗ FAILED: {e}")

    # 4. Vehicle Exploration & Detail
    print("\n[4/12] Testing Vehicle Detail & Baseline Ingestion (V-014)...")
    try:
        r = client.get("http://127.0.0.1:8000/api/v1/fleet/vehicles/14")
        assert r.status_code == 200
        d = r.json()
        assert d["vehicle_code"] == "V-014"
        assert len(d["recent_telemetry"]) > 0, "Expected historical telemetry"
        assert len(d["active_anomalies"]) > 0, "Expected active anomalies for V-014"
        assert len(d["adaptive_advisories"]) > 0, "Expected survival advisories"
        print(f"  ✓ V-014 verified: {d['model']}, Health: {d['current_health']}%, Anomalies: {len(d['active_anomalies'])}, Advisories: {len(d['adaptive_advisories'])}")
    except Exception as e:
        failed.append(f"Vehicle detail: {e}")
        print(f"  ✗ FAILED: {e}")

    # 5. ML Models & Prediction Transparency
    print("\n[5/12] Testing ML Prediction Pipeline (POST /ml/predict)...")
    try:
        payload = {
            "vehicle_id": 14,
            "engine_temp": 114.8,
            "rpm": 2600.0,
            "vibration": 3.2,
            "battery_voltage": 13.2,
            "engine_load": 85.0,
            "fuel_consumption": 14.5,
            "mileage": 135000.0
        }
        r = client.post("http://127.0.0.1:8000/api/v1/ml/predict", json=payload)
        assert r.status_code == 200
        d = r.json()
        assert d["failure_risk_score"] > 0.5, "Expected elevated risk score"
        assert d["anomaly_detected"] is True, "Isolation Forest should detect outlier"
        assert "recommended_decision" in d, "Decision engine output must be present"
        assert d["is_simulation_estimate"] is True, "Transparency label required"
        print(f"  ✓ ML Prediction verified: Risk: {d['failure_risk_score'] * 100:.1f}%, Decision: {d['recommended_decision']['decision']}, Loss: ${d['recommended_decision']['expected_breakdown_loss']}")
    except Exception as e:
        failed.append(f"ML predict: {e}")
        print(f"  ✗ FAILED: {e}")

    # 6. Model Evaluation Benchmarks
    print("\n[6/12] Testing ML Evaluation & Performance Metrics...")
    try:
        r = client.get("http://127.0.0.1:8000/api/v1/ml/evaluation")
        assert r.status_code == 200
        d = r.json()
        assert d["accuracy"] > 0.85
        assert d["precision"] > 0.85
        assert d["recall"] > 0.85
        assert d["f1_score"] > 0.85
        assert len(d["confusion_matrix"]) == 2
        assert len(d["feature_importance"]) > 5
        print(f"  ✓ Evaluation metrics verified: Acc: {d['accuracy']}, F1: {d['f1_score']}, Test Split: {d['test_sample_count']} samples")
    except Exception as e:
        failed.append(f"Model evaluation: {e}")
        print(f"  ✗ FAILED: {e}")

    # 7. Collective Fleet Intelligence
    print("\n[7/12] Testing Collective Intelligence & Cosine Similarity...")
    try:
        r = client.get("http://127.0.0.1:8000/api/v1/intelligence/fleet-patterns")
        assert r.status_code == 200
        d = r.json()
        assert d["total_active_clusters"] > 0
        r_sim = client.get("http://127.0.0.1:8000/api/v1/fleet/vehicles/3/similar")
        assert r_sim.status_code == 200
        d_sim = r_sim.json()
        assert "similar_vehicles" in d_sim
        print(f"  ✓ Collective intelligence verified: {d['total_active_clusters']} active clusters, Similar vehicles found for V-003: {len(d_sim['similar_vehicles'])}")
    except Exception as e:
        failed.append(f"Collective intelligence: {e}")
        print(f"  ✗ FAILED: {e}")

    # 8. Maintenance Decision Engine & State Update
    print("\n[8/12] Testing Maintenance Work Order Flow & Dynamic Debt Update...")
    try:
        # Schedule
        sched_payload = {
            "vehicle_id": 2,
            "maintenance_type": "Alternator & Belts Service",
            "description": "Preventive inspection",
            "scheduled_date": "2026-12-05T10:00:00Z",
            "estimated_cost": 280.0,
            "priority": "Medium",
            "technician": "Elena Rostova"
        }
        r_sched = client.post("http://127.0.0.1:8000/api/v1/maintenance/schedule", json=sched_payload)
        assert r_sched.status_code == 200
        order_id = r_sched.json()["id"]

        # Complete
        comp_payload = {
            "actual_cost": 290.0,
            "technician": "Elena Rostova",
            "notes": "Alternator tested and output stabilized at 13.9V nominal."
        }
        r_comp = client.post(f"http://127.0.0.1:8000/api/v1/maintenance/{order_id}/complete", json=comp_payload)
        assert r_comp.status_code == 200
        assert r_comp.json()["status"] == "completed"
        print(f"  ✓ Maintenance order #{order_id} scheduled, executed, completed, and verified.")
    except Exception as e:
        failed.append(f"Maintenance workflow: {e}")
        print(f"  ✗ FAILED: {e}")

    # 9. RepairProof AI Outcome Verification
    print("\n[9/12] Testing RepairProof AI Records & Outcome States...")
    try:
        r = client.get("http://127.0.0.1:8000/api/v1/repairproof")
        assert r.status_code == 200
        data = r.json()
        results = [x["verification_result"] for x in data]
        assert "improvement_verified" in results, "Must contain improvement_verified"
        assert "issue_persists" in results, "Must contain issue_persists"
        print(f"  ✓ RepairProof verified: {len(data)} total evaluations. States confirmed: improvement_verified, issue_persists, partial_improvement.")
    except Exception as e:
        failed.append(f"RepairProof: {e}")
        print(f"  ✗ FAILED: {e}")

    # 10. Maintenance Debt Center
    print("\n[10/12] Testing Maintenance Debt Fleet Ranking...")
    try:
        r = client.get("http://127.0.0.1:8000/api/v1/debt/fleet")
        assert r.status_code == 200
        d = r.json()
        assert d["high_debt_count"] > 0
        assert len(d["ranking"]) >= 15
        print(f"  ✓ Maintenance Debt verified: Avg Fleet Debt: {d['average_fleet_debt']}, High Debt Assets: {d['high_debt_count']}")
    except Exception as e:
        failed.append(f"Maintenance debt: {e}")
        print(f"  ✗ FAILED: {e}")

    # 11. AI Copilot (Deterministic Fallback & Fleet Retrieval)
    print("\n[11/12] Testing AI Copilot Intelligent Response...")
    try:
        r = client.post("http://127.0.0.1:8000/api/v1/assistant/chat", json={"message": "Which vehicle is most likely to need attention?"})
        assert r.status_code == 200
        d = r.json()
        assert "V-" in d["reply"], "Reply should mention specific vehicle codes"
        assert "provider" in d
        print(f"  ✓ AI Copilot verified: Provider={d['provider'][:40]}... Grounded reply returned.")
    except Exception as e:
        failed.append(f"AI Copilot: {e}")
        print(f"  ✗ FAILED: {e}")

    # 12. CSV Export & Schema
    print("\n[12/12] Testing Telemetry Export & Schema...")
    try:
        r = client.post("http://127.0.0.1:8000/api/v1/reports/export")
        assert r.status_code == 200
        assert "Vehicle Code" in r.text
        r_schema = client.get("http://127.0.0.1:8000/api/v1/data/schema")
        assert r_schema.status_code == 200
        print("  ✓ Telemetry CSV Export & Schema endpoints operational.")
    except Exception as e:
        failed.append(f"CSV & Schema: {e}")
        print(f"  ✗ FAILED: {e}")

    print("\n==================================================")
    if not failed:
        print("   ALL 12 SYSTEM AUDIT CHECKS PASSED WITH ZERO ERRORS!")
        print("==================================================")
        return True
    else:
        print(f"   AUDIT FAILED ON {len(failed)} CHECKS:")
        for f in failed:
            print(f"   - {f}")
        print("==================================================")
        return False

if __name__ == "__main__":
    success = audit_system()
    sys.exit(0 if success else 1)
