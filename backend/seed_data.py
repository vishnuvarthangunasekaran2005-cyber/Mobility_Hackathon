import json
import random
import datetime
from sqlalchemy.orm import Session
from app.models.entities import (
    Vehicle, Telemetry, Anomaly, Maintenance, RepairProof,
    MaintenanceDebtHistory, Alert, Workshop, MaintenanceRecommendation
)
from app.services.debt_calculator import debt_calculator
from app.services.decision_engine import decision_engine

VEHICLE_DEFINITIONS = [
    {"code": "V-001", "type": "Delivery Van", "model": "Ford Transit EV/Eco", "year": 2022, "mileage": 42000, "status": "active", "risk": "Healthy", "health": 96.0, "debt": 8.0, "deg": 4.0},
    {"code": "V-002", "type": "Delivery Van", "model": "Mercedes Sprinter 314", "year": 2021, "mileage": 68000, "status": "active", "risk": "Healthy", "health": 92.0, "debt": 14.0, "deg": 8.0},
    {"code": "V-003", "type": "Heavy Truck", "model": "Volvo FH16 750", "year": 2019, "mileage": 185000, "status": "attention", "risk": "Moderate", "health": 74.0, "debt": 48.0, "deg": 26.0, "fault": "vibration"},
    {"code": "V-004", "type": "Heavy Truck", "model": "Scania R500 V8", "year": 2020, "mileage": 142000, "status": "active", "risk": "Healthy", "health": 89.0, "debt": 18.0, "deg": 11.0},
    {"code": "V-005", "type": "Transit Bus", "model": "BYD K9 Electric Bus", "year": 2020, "mileage": 115000, "status": "attention", "risk": "Moderate", "health": 78.0, "debt": 42.0, "deg": 22.0, "fault": "oil"},
    {"code": "V-006", "type": "Passenger Car", "model": "Toyota Camry Hybrid", "year": 2023, "mileage": 28000, "status": "active", "risk": "Healthy", "health": 98.0, "debt": 5.0, "deg": 2.0},
    {"code": "V-007", "type": "Delivery Van", "model": "Renault Master E-Tech", "year": 2021, "mileage": 75000, "status": "attention", "risk": "Moderate", "health": 79.0, "debt": 36.0, "deg": 21.0, "fault": "electrical"},
    {"code": "V-008", "type": "Passenger Car", "model": "Hyundai Ioniq 5 Fleet", "year": 2023, "mileage": 31000, "status": "active", "risk": "Healthy", "health": 97.0, "debt": 6.0, "deg": 3.0},
    {"code": "V-009", "type": "Transit Bus", "model": "MAN Lion's City", "year": 2018, "mileage": 240000, "status": "critical", "risk": "Critical", "health": 58.0, "debt": 84.0, "deg": 42.0, "fault": "fuel_engine"},
    {"code": "V-010", "type": "Heavy Truck", "model": "Mercedes Actros 1845", "year": 2021, "mileage": 98000, "status": "active", "risk": "Healthy", "health": 91.0, "debt": 15.0, "deg": 9.0},
    {"code": "V-011", "type": "Heavy Truck", "model": "Volvo FH 500", "year": 2020, "mileage": 160000, "status": "attention", "risk": "Moderate", "health": 76.0, "debt": 45.0, "deg": 24.0, "fault": "vibration_cluster"},
    {"code": "V-012", "type": "Delivery Van", "model": "Ford Transit Custom", "year": 2022, "mileage": 52000, "status": "active", "risk": "Healthy", "health": 93.0, "debt": 12.0, "deg": 7.0},
    {"code": "V-013", "type": "Passenger Car", "model": "Skoda Octavia Combi", "year": 2022, "mileage": 62000, "status": "active", "risk": "Healthy", "health": 90.0, "debt": 16.0, "deg": 10.0},
    {"code": "V-014", "type": "Delivery Van", "model": "Mercedes Sprinter Cargo", "year": 2019, "mileage": 135000, "status": "critical", "risk": "Critical", "health": 52.0, "debt": 88.0, "deg": 48.0, "fault": "cooling_severe"},
    {"code": "V-015", "type": "Transit Bus", "model": "Volvo 7900 Hybrid", "year": 2020, "mileage": 175000, "status": "maintenance", "risk": "High", "health": 65.0, "debt": 62.0, "deg": 35.0, "fault": "unverified_repair"},
    {"code": "V-016", "type": "Delivery Van", "model": "Iveco Daily 35S", "year": 2021, "mileage": 89000, "status": "active", "risk": "Healthy", "health": 88.0, "debt": 22.0, "deg": 12.0}
]

def seed_database(db: Session):
    """Deterministically seeds database with complete realistic fleet data."""
    # Check if vehicles exist
    if db.query(Vehicle).count() > 0:
        print("Database already has vehicles seeded.")
        return

    random.seed(42)
    now = datetime.datetime.utcnow()

    # 1. Seed Workshops
    workshops = [
        Workshop(name="Metro Central Maintenance Hub", capacity=8, active_jobs=3, location="North Sector Industrial", available_technicians=5),
        Workshop(name="East Side Depot & Quick Service", capacity=4, active_jobs=2, location="Logistics Park East", available_technicians=3),
        Workshop(name="Highway Fleet Service Center", capacity=6, active_jobs=4, location="Terminal 4 Logistics Corridor", available_technicians=4)
    ]
    db.add_all(workshops)
    db.commit()

    created_vehicles = []
    for v_def in VEHICLE_DEFINITIONS:
        baseline = {
            "normal_temp": 86.0 if "Van" in v_def["type"] else 90.0 if "Truck" in v_def["type"] else 84.0,
            "normal_rpm": 2100.0 if "Van" in v_def["type"] else 1600.0 if "Truck" in v_def["type"] else 1800.0,
            "normal_vibration": 1.6 if "Car" in v_def["type"] else 2.2 if "Truck" in v_def["type"] else 1.8,
            "normal_voltage": 13.9,
            "normal_oil": 95.0
        }
        veh = Vehicle(
            vehicle_code=v_def["code"],
            type=v_def["type"],
            model=v_def["model"],
            year=v_def["year"],
            mileage=float(v_def["mileage"]),
            operating_hours=float(v_def["mileage"] / 45.0),
            registration=f"MH-02-{random.randint(1000, 9999)}",
            baseline_config=json.dumps(baseline),
            current_health=v_def["health"],
            degradation_index=v_def["deg"],
            maintenance_debt=v_def["debt"],
            risk_status=v_def["risk"],
            status=v_def["status"],
            created_at=now - datetime.timedelta(days=180)
        )
        db.add(veh)
        db.commit()
        db.refresh(veh)
        created_vehicles.append(veh)

    print(f"Seeded {len(created_vehicles)} vehicles.")

    # 2. Seed Telemetry (25 historical points for each vehicle)
    all_telemetry = []
    for veh in created_vehicles:
        v_def = next(d for d in VEHICLE_DEFINITIONS if d["code"] == veh.vehicle_code)
        base = json.loads(veh.baseline_config)
        fault = v_def.get("fault", None)

        for step in range(25):
            t_time = now - datetime.timedelta(hours=(24 - step) * 2)
            
            # Base sensor simulation
            temp = base["normal_temp"] + random.uniform(-2.0, 2.0)
            rpm = base["normal_rpm"] + random.uniform(-150.0, 150.0)
            vib = base["normal_vibration"] + random.uniform(-0.2, 0.2)
            volt = base["normal_voltage"] + random.uniform(-0.2, 0.2)
            load = random.uniform(35.0, 75.0)
            fuel = 9.5 + (load / 10.0) + random.uniform(-0.5, 0.5)
            oil = max(20.0, 95.0 - (veh.mileage / 3000.0) - (step * 0.1))

            # Apply fault dynamics if vehicle is degraded
            if fault == "cooling_severe" and step > 12:
                # Progressive cooling deterioration (Scenario 1)
                temp += (step - 12) * 2.5 # reaches 110C+
                fuel += 2.5
            elif fault == "vibration" and step > 15:
                vib += (step - 15) * 0.35 # reaches 5.5+
            elif fault == "vibration_cluster" and step > 14:
                vib += (step - 14) * 0.30
            elif fault == "electrical" and step > 10:
                volt -= (step - 10) * 0.18 # drops to 11.5V
            elif fault == "oil" and step > 16:
                oil = 32.0 - (step - 16) * 1.5
                temp += 6.0

            tele = Telemetry(
                vehicle_id=veh.id,
                timestamp=t_time,
                engine_temp=round(temp, 1),
                rpm=round(rpm, 1),
                vibration=round(vib, 2),
                battery_voltage=round(volt, 2),
                engine_load=round(load, 1),
                fuel_consumption=round(fuel, 1),
                ambient_temp=28.0 + random.uniform(-3, 3),
                road_condition="Hilly" if "Bus" in veh.type else "Normal",
                mileage=veh.mileage - (25 - step) * 40.0,
                coolant_temp=round(temp - 4.0, 1),
                oil_condition=round(oil, 1)
            )
            all_telemetry.append(tele)

    db.add_all(all_telemetry)
    db.commit()
    print(f"Seeded {len(all_telemetry)} telemetry records.")

    # 3. Seed Anomalies (over 50 anomalies)
    anomalies = []
    for veh in created_vehicles:
        v_def = next(d for d in VEHICLE_DEFINITIONS if d["code"] == veh.vehicle_code)
        fault = v_def.get("fault", None)
        
        # Every vehicle has at least 1-2 historical anomalies
        anomalies.append(Anomaly(
            vehicle_id=veh.id,
            type="Minor Ambient Thermal Drift",
            severity="low",
            detection_time=now - datetime.timedelta(days=random.randint(15, 60)),
            sensor_evidence=json.dumps({"engine_temp": 92.5, "delta": "+4.5C"}),
            status="resolved",
            resolution_notes="Filter cleaned during scheduled check."
        ))

        if fault == "cooling_severe":
            anomalies.append(Anomaly(
                vehicle_id=veh.id,
                type="Severe Cooling System Deterioration",
                severity="critical",
                detection_time=now - datetime.timedelta(hours=4),
                sensor_evidence=json.dumps({"engine_temp": 112.4, "coolant_temp": 108.0, "threshold": 95.0}),
                status="active",
                resolution_notes="Pending urgent radiator / thermostat inspection."
            ))
            anomalies.append(Anomaly(
                vehicle_id=veh.id,
                type="Thermal Runaway Threat",
                severity="critical",
                detection_time=now - datetime.timedelta(hours=2),
                sensor_evidence=json.dumps({"engine_temp": 114.8, "load": 82.0}),
                status="active"
            ))
        elif "vibration" in str(fault):
            anomalies.append(Anomaly(
                vehicle_id=veh.id,
                type="Excessive Harmonic Vibration (Driveline)",
                severity="high",
                detection_time=now - datetime.timedelta(hours=6),
                sensor_evidence=json.dumps({"vibration": 5.4, "baseline": 2.2, "unit": "mm/s"}),
                status="active"
            ))
        elif fault == "electrical":
            anomalies.append(Anomaly(
                vehicle_id=veh.id,
                type="Alternator Charging Deficiency",
                severity="high",
                detection_time=now - datetime.timedelta(hours=8),
                sensor_evidence=json.dumps({"battery_voltage": 11.6, "normal": 13.9}),
                status="active"
            ))
        elif fault == "fuel_engine":
            anomalies.append(Anomaly(
                vehicle_id=veh.id,
                type="Fuel Injection Inefficiency & High Load",
                severity="critical",
                detection_time=now - datetime.timedelta(hours=12),
                sensor_evidence=json.dumps({"fuel_consumption": 18.2, "normal": 11.0}),
                status="active"
            ))
        elif fault == "oil":
            anomalies.append(Anomaly(
                vehicle_id=veh.id,
                type="Severe Lubricant Breakdown",
                severity="high",
                detection_time=now - datetime.timedelta(hours=10),
                sensor_evidence=json.dumps({"oil_condition": 28.0, "normal": 95.0}),
                status="active"
            ))

        # Add additional random historical resolved anomalies to reach >50
        for i in range(2):
            anomalies.append(Anomaly(
                vehicle_id=veh.id,
                type="Transient Voltage Fluctuation" if i == 0 else "High Exhaust Backpressure",
                severity="medium" if i == 0 else "low",
                detection_time=now - datetime.timedelta(days=random.randint(5, 45)),
                sensor_evidence=json.dumps({"sample": "nominal recovered"}),
                status="resolved",
                resolution_notes="Checked and cleared by technician."
            ))

    db.add_all(anomalies)
    db.commit()
    print(f"Seeded {len(anomalies)} anomalies.")

    # 4. Seed Maintenance Records (over 30 records, with repairproof links)
    maint_records = []
    for idx, veh in enumerate(created_vehicles):
        # 1 historical completed maintenance
        m1 = Maintenance(
            vehicle_id=veh.id,
            maintenance_type="Routine 40,000 km Service & Inspection",
            description="Replaced synthetic engine oil, oil filter, cabin air filter, and brake pads.",
            estimated_cost=380.0,
            actual_cost=410.0,
            scheduled_date=now - datetime.timedelta(days=60),
            completed_date=now - datetime.timedelta(days=59),
            status="completed",
            technician="David Vance (Master Tech)",
            notes="Vehicle cleared all diagnostic scans post-service.",
            priority="Low",
            created_at=now - datetime.timedelta(days=65)
        )
        maint_records.append(m1)

        # 2nd maintenance record (some scheduled, some deferred, some in-progress)
        if veh.vehicle_code == "V-014":
            m2 = Maintenance(
                vehicle_id=veh.id,
                maintenance_type="Emergency Radiator & Coolant Pump Replacement",
                description="Urgent replacement of leaking water pump and thermal sensor overhaul.",
                estimated_cost=650.0,
                scheduled_date=now + datetime.timedelta(days=1),
                status="recommended",
                priority="Emergency",
                notes="Recommended immediately by Decision Engine.",
                created_at=now - datetime.timedelta(hours=3)
            )
            maint_records.append(m2)
        elif veh.vehicle_code == "V-009":
            m2 = Maintenance(
                vehicle_id=veh.id,
                maintenance_type="Fuel Rail & Injector Cleanout",
                description="Fuel efficiency degradation remediation.",
                estimated_cost=520.0,
                scheduled_date=now - datetime.timedelta(days=10),
                status="deferred",
                priority="High",
                deferral_reason="Vehicle required for critical transit route coverage.",
                created_at=now - datetime.timedelta(days=14)
            )
            maint_records.append(m2)
        elif veh.vehicle_code in ["V-003", "V-011"]:
            m2 = Maintenance(
                vehicle_id=veh.id,
                maintenance_type="Driveline Mount & Harmonic Dampener Service",
                description="Replace cracked motor mounts and balance propshaft.",
                estimated_cost=740.0,
                scheduled_date=now + datetime.timedelta(days=2),
                status="scheduled",
                technician="Elena Rostova",
                priority="High",
                created_at=now - datetime.timedelta(days=2)
            )
            maint_records.append(m2)
        else:
            m2 = Maintenance(
                vehicle_id=veh.id,
                maintenance_type="Chassis Lubrication & Electrical Audit",
                description="Preventive inspection of chassis linkages and alternator output.",
                estimated_cost=240.0,
                actual_cost=240.0,
                scheduled_date=now - datetime.timedelta(days=20),
                completed_date=now - datetime.timedelta(days=19),
                status="completed",
                technician="Marcus Brody",
                priority="Medium",
                created_at=now - datetime.timedelta(days=22)
            )
            maint_records.append(m2)

    db.add_all(maint_records)
    db.commit()
    print(f"Seeded {len(maint_records)} maintenance records.")

    # 5. Seed RepairProof Records (at least 3 verified, at least 3 failed/partial/recurrence)
    # Target vehicles:
    # Verified 1: V-001 (Routine Service)
    # Verified 2: V-006 (Hybrid Inverter Calibration)
    # Verified 3: V-012 (Thermostat Replacement)
    # Issue persists 1: V-015 (Bus Coolant Leak repair failed)
    # Partial improvement 2: V-007 (Battery terminal clean, alternator still weak)
    # Possible recurrence 3: V-003 (Dampener service had recurring vibrations)

    proofs = [
        RepairProof(
            maintenance_id=1, # V-001
            vehicle_id=created_vehicles[0].id,
            pre_maintenance_stats=json.dumps({"avg_temp": 94.2, "avg_vibration": 2.4, "avg_voltage": 13.5}),
            post_maintenance_stats=json.dumps({"avg_temp": 86.8, "avg_vibration": 1.7, "avg_voltage": 13.9}),
            improvement_metrics=json.dumps({"overall_recovery_percent": 91.5, "temp_recovery_percent": 93.0, "vibration_recovery_percent": 88.0}),
            verification_result="improvement_verified",
            evidence_score=94.0,
            report_summary="Improvement Verified: Thermal and harmonic signatures restored cleanly within baseline tolerances.",
            verified_at=now - datetime.timedelta(days=58)
        ),
        RepairProof(
            maintenance_id=11, # V-006
            vehicle_id=created_vehicles[5].id,
            pre_maintenance_stats=json.dumps({"avg_temp": 91.0, "avg_vibration": 2.2, "avg_voltage": 13.1}),
            post_maintenance_stats=json.dumps({"avg_temp": 84.5, "avg_vibration": 1.6, "avg_voltage": 13.9}),
            improvement_metrics=json.dumps({"overall_recovery_percent": 89.0, "voltage_recovery_percent": 96.0}),
            verification_result="improvement_verified",
            evidence_score=92.0,
            report_summary="Improvement Verified: Electrical voltage stability stabilized at 13.9V nominal.",
            verified_at=now - datetime.timedelta(days=18)
        ),
        RepairProof(
            maintenance_id=23, # V-012
            vehicle_id=created_vehicles[11].id,
            pre_maintenance_stats=json.dumps({"avg_temp": 98.4, "avg_vibration": 1.9, "avg_voltage": 13.8}),
            post_maintenance_stats=json.dumps({"avg_temp": 87.1, "avg_vibration": 1.7, "avg_voltage": 13.9}),
            improvement_metrics=json.dumps({"overall_recovery_percent": 86.4, "temp_recovery_percent": 92.0}),
            verification_result="improvement_verified",
            evidence_score=88.5,
            report_summary="Improvement Verified: Engine temperature dropped by 11.3°C post thermostat swap.",
            verified_at=now - datetime.timedelta(days=17)
        ),
        RepairProof(
            maintenance_id=29, # V-015 (Bus)
            vehicle_id=created_vehicles[14].id,
            pre_maintenance_stats=json.dumps({"avg_temp": 104.2, "avg_vibration": 2.8, "avg_voltage": 13.5}),
            post_maintenance_stats=json.dumps({"avg_temp": 103.8, "avg_vibration": 2.7, "avg_voltage": 13.4}),
            improvement_metrics=json.dumps({"overall_recovery_percent": 14.2, "temp_recovery_percent": 8.0}),
            verification_result="issue_persists",
            evidence_score=85.0,
            report_summary="Issue Persists: Temperature remains elevated at 103.8°C despite service record. Mechanical leak unresolved.",
            verified_at=now - datetime.timedelta(days=16)
        ),
        RepairProof(
            maintenance_id=13, # V-007 (Battery)
            vehicle_id=created_vehicles[6].id,
            pre_maintenance_stats=json.dumps({"avg_temp": 88.0, "avg_vibration": 2.0, "avg_voltage": 11.5}),
            post_maintenance_stats=json.dumps({"avg_temp": 87.5, "avg_vibration": 1.9, "avg_voltage": 12.6}),
            improvement_metrics=json.dumps({"overall_recovery_percent": 52.0, "voltage_recovery_percent": 48.0}),
            verification_result="partial_improvement",
            evidence_score=82.0,
            report_summary="Partial Improvement: Terminal cleaned, voltage rose to 12.6V, but remains below healthy 13.8V threshold.",
            verified_at=now - datetime.timedelta(days=12)
        ),
        RepairProof(
            maintenance_id=5, # V-003 (Vibration)
            vehicle_id=created_vehicles[2].id,
            pre_maintenance_stats=json.dumps({"avg_temp": 92.0, "avg_vibration": 4.8, "avg_voltage": 13.7}),
            post_maintenance_stats=json.dumps({"avg_temp": 91.5, "avg_vibration": 4.5, "std_vibration": 1.8}),
            improvement_metrics=json.dumps({"overall_recovery_percent": 35.0, "vibration_recovery_percent": 28.0}),
            verification_result="possible_recurrence",
            evidence_score=86.0,
            report_summary="Possible Recurrence: High vibration variance re-emerged within 72 operating hours of mount tightening.",
            verified_at=now - datetime.timedelta(days=10)
        )
    ]
    db.add_all(proofs)
    db.commit()
    print(f"Seeded {len(proofs)} RepairProof verification records.")

    # 6. Seed Alerts
    alerts = [
        Alert(vehicle_id=created_vehicles[13].id, severity="critical", type="Thermal Runaway", message="Vehicle V-014 engine temp exceeded 114°C under normal load.", recommended_action="Halt vehicle route; dispatch mobile mechanic.", is_read=False, is_resolved=False),
        Alert(vehicle_id=created_vehicles[8].id, severity="critical", type="High Maintenance Debt", message="Vehicle V-009 maintenance debt reached 84/100 due to repeated deferrals.", recommended_action="Schedule workshop overhaul immediately.", is_read=False, is_resolved=False),
        Alert(vehicle_id=created_vehicles[2].id, severity="warning", type="Fleet Vibration Cluster", message="V-003 and V-011 exhibiting matching 5.2mm/s harmonic signature.", recommended_action="Inspect driveline mounts across Volvo FH fleet.", is_read=True, is_resolved=False),
        Alert(vehicle_id=created_vehicles[6].id, severity="warning", type="Electrical Degradation", message="V-007 battery voltage dropped to 11.6V during ignition cycle.", recommended_action="Test alternator diode pack.", is_read=False, is_resolved=False),
        Alert(vehicle_id=created_vehicles[14].id, severity="critical", type="Repair Verification Failed", message="RepairProof detected persistent thermal abnormality on V-015 post-service.", recommended_action="Re-open work order; escalate to workshop supervisor.", is_read=False, is_resolved=False),
        Alert(vehicle_id=None, severity="info", type="Fleet Collective Insight", message="Similarity engine identified 3 Delivery Vans with identical early thermostat drift.", recommended_action="Review preventive batch maintenance.", is_read=True, is_resolved=True)
    ]
    db.add_all(alerts)
    db.commit()
    print(f"Seeded {len(alerts)} alerts.")

    # 7. Seed Recommendations
    recs = [
        MaintenanceRecommendation(
            vehicle_id=created_vehicles[13].id,
            recommendation="Emergency Radiator & Coolant Pump Replacement",
            priority="Emergency",
            estimated_cost=650.0,
            estimated_downtime_hours=5.5,
            decision_option="repair_now",
            reasoning="High failure risk (88%). Catastrophic breakdown loss ($3,200) exceeds repair cost.",
            status="pending"
        ),
        MaintenanceRecommendation(
            vehicle_id=created_vehicles[2].id,
            recommendation="Driveline Harmonic Dampener Replacement",
            priority="High",
            estimated_cost=740.0,
            estimated_downtime_hours=4.0,
            decision_option="schedule_later",
            reasoning="Moderate vibration fault. Workshop capacity available on Thursday.",
            status="pending"
        ),
        MaintenanceRecommendation(
            vehicle_id=created_vehicles[6].id,
            recommendation="Alternator Output & Battery Test",
            priority="Medium",
            estimated_cost=220.0,
            estimated_downtime_hours=2.0,
            decision_option="repair_now",
            reasoning="Charging voltage drop. Low repair cost prevents costly roadside tow.",
            status="pending"
        )
    ]
    db.add_all(recs)
    db.commit()
    print(f"Seeded {len(recs)} maintenance recommendations.")
    print("Full database seeding complete!")
