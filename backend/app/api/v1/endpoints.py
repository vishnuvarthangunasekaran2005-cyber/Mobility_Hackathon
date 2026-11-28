import json
import csv
import io
import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from fastapi.responses import Response
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any

from app.database.session import get_db
from app.models.entities import (
    Vehicle, Telemetry, Anomaly, Maintenance, RepairProof,
    MaintenanceDebtHistory, Alert, Workshop, MaintenanceRecommendation, AIPredictionHistory
)
from app.schemas.schemas import (
    VehicleResponse, VehicleDetailResponse, FleetSummaryResponse,
    TelemetryResponse, AnomalyResponse, MaintenanceResponse,
    MaintenanceScheduleRequest, MaintenanceCompleteRequest, MaintenanceDeferRequest,
    RepairProofResponse, MaintenanceRecommendationResponse,
    PredictRequest, PredictResponse, ModelEvaluationMetrics,
    ChatRequest, ChatResponse, AlertResponse
)
from app.ml.anomaly_detector import anomaly_detector
from app.ml.failure_predictor import failure_predictor
from app.ml.similarity_engine import similarity_engine
from app.ml.trainer import train_all_models
from app.services.decision_engine import decision_engine
from app.services.repairproof_engine import repairproof_engine
from app.services.debt_calculator import debt_calculator
from app.services.survival_advisory import survival_engine
from app.services.copilot import copilot

router = APIRouter()

# -----------------------------
# FLEET ENDPOINTS
# -----------------------------

@router.get("/fleet/summary", response_model=FleetSummaryResponse)
def get_fleet_summary(db: Session = Depends(get_db)):
    vehicles = db.query(Vehicle).all()
    if not vehicles:
        raise HTTPException(status_code=404, detail="No vehicles found in fleet")

    total = len(vehicles)
    healthy = sum(1 for v in vehicles if v.risk_status == "Healthy")
    attention = sum(1 for v in vehicles if v.status == "attention")
    critical = sum(1 for v in vehicles if v.risk_status == "Critical")
    maint = sum(1 for v in vehicles if v.status == "maintenance")

    avg_health = round(sum(v.current_health for v in vehicles) / total, 1)
    avg_debt = round(sum(v.maintenance_debt for v in vehicles) / total, 1)

    active_anom = db.query(Anomaly).filter(Anomaly.status == "active").count()
    upcoming_maint = db.query(Maintenance).filter(Maintenance.status.in_(["recommended", "scheduled"])).count()
    backlog_cost = sum(m.estimated_cost for m in db.query(Maintenance).filter(Maintenance.status.in_(["recommended", "scheduled", "deferred"])).all())

    # Health distribution
    h_dist = {"90-100": 0, "75-89": 0, "50-74": 0, "<50": 0}
    for v in vehicles:
        if v.current_health >= 90: h_dist["90-100"] += 1
        elif v.current_health >= 75: h_dist["75-89"] += 1
        elif v.current_health >= 50: h_dist["50-74"] += 1
        else: h_dist["<50"] += 1

    # Category distribution
    cat_dist = {}
    for v in vehicles:
        cat_dist[v.type] = cat_dist.get(v.type, 0) + 1

    recent_alerts = db.query(Alert).order_by(Alert.created_at.desc()).limit(6).all()

    return {
        "total_vehicles": total,
        "healthy_vehicles": healthy,
        "attention_vehicles": attention,
        "critical_vehicles": critical,
        "maintenance_vehicles": maint,
        "avg_fleet_health": avg_health,
        "avg_maintenance_debt": avg_debt,
        "active_anomalies_count": active_anom,
        "upcoming_services_count": upcoming_maint,
        "estimated_backlog_cost": round(backlog_cost, 2),
        "fleet_health_distribution": h_dist,
        "category_distribution": cat_dist,
        "recent_alerts": recent_alerts
    }

@router.get("/fleet/vehicles", response_model=List[VehicleResponse])
def get_vehicles(
    type: Optional[str] = None,
    status: Optional[str] = None,
    risk: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: Optional[str] = "id",
    sort_order: Optional[str] = "asc",
    db: Session = Depends(get_db)
):
    query = db.query(Vehicle)
    if type and type != "all":
        query = query.filter(Vehicle.type == type)
    if status and status != "all":
        query = query.filter(Vehicle.status == status)
    if risk and risk != "all":
        query = query.filter(Vehicle.risk_status == risk)
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            (Vehicle.vehicle_code.ilike(search_filter)) |
            (Vehicle.model.ilike(search_filter)) |
            (Vehicle.registration.ilike(search_filter))
        )

    # Sorting
    sort_column = getattr(Vehicle, sort_by, Vehicle.id)
    if sort_order == "desc":
        query = query.order_by(sort_column.desc())
    else:
        query = query.order_by(sort_column.asc())

    return query.all()

@router.get("/fleet/vehicles/{id}", response_model=VehicleDetailResponse)
def get_vehicle_detail(id: int, db: Session = Depends(get_db)):
    veh = db.query(Vehicle).filter(Vehicle.id == id).first()
    if not veh:
        raise HTTPException(status_code=404, detail="Vehicle not found")

    recent_telemetry = db.query(Telemetry).filter(Telemetry.vehicle_id == id).order_by(Telemetry.timestamp.desc()).limit(30).all()
    # Reverse so it's chronological for charts
    recent_telemetry = list(reversed(recent_telemetry))

    active_anom = db.query(Anomaly).filter(Anomaly.vehicle_id == id, Anomaly.status == "active").all()
    maint_hist = db.query(Maintenance).filter(Maintenance.vehicle_id == id).order_by(Maintenance.created_at.desc()).all()
    proofs = db.query(RepairProof).filter(RepairProof.vehicle_id == id).order_by(RepairProof.verified_at.desc()).all()
    recs = db.query(MaintenanceRecommendation).filter(MaintenanceRecommendation.vehicle_id == id).all()

    # Adaptive advisories
    latest_tele = recent_telemetry[-1] if recent_telemetry else None
    tele_dict = {
        "engine_temp": latest_tele.engine_temp if latest_tele else 88.0,
        "vibration": latest_tele.vibration if latest_tele else 1.8,
        "battery_voltage": latest_tele.battery_voltage if latest_tele else 13.8,
        "engine_load": latest_tele.engine_load if latest_tele else 50.0,
        "road_condition": latest_tele.road_condition if latest_tele else "Normal"
    }
    advisories = survival_engine.generate_advisories(tele_dict, [a.type for a in active_anom])

    return {
        "id": veh.id,
        "vehicle_code": veh.vehicle_code,
        "type": veh.type,
        "model": veh.model,
        "year": veh.year,
        "mileage": veh.mileage,
        "operating_hours": veh.operating_hours,
        "registration": veh.registration,
        "baseline_config": veh.baseline_config,
        "current_health": veh.current_health,
        "degradation_index": veh.degradation_index,
        "maintenance_debt": veh.maintenance_debt,
        "risk_status": veh.risk_status,
        "status": veh.status,
        "created_at": veh.created_at,
        "active_anomalies": active_anom,
        "recent_telemetry": recent_telemetry,
        "maintenance_history": maint_hist,
        "repairproof_history": proofs,
        "recommendations": recs,
        "adaptive_advisories": advisories
    }

@router.get("/fleet/vehicles/{id}/telemetry", response_model=List[TelemetryResponse])
def get_vehicle_telemetry(id: int, limit: int = 50, db: Session = Depends(get_db)):
    records = db.query(Telemetry).filter(Telemetry.vehicle_id == id).order_by(Telemetry.timestamp.desc()).limit(limit).all()
    return list(reversed(records))

@router.get("/fleet/vehicles/{id}/anomalies", response_model=List[AnomalyResponse])
def get_vehicle_anomalies(id: int, db: Session = Depends(get_db)):
    return db.query(Anomaly).filter(Anomaly.vehicle_id == id).order_by(Anomaly.detection_time.desc()).all()

@router.get("/fleet/vehicles/{id}/maintenance", response_model=List[MaintenanceResponse])
def get_vehicle_maintenance(id: int, db: Session = Depends(get_db)):
    return db.query(Maintenance).filter(Maintenance.vehicle_id == id).order_by(Maintenance.created_at.desc()).all()

@router.get("/fleet/vehicles/{id}/similar")
def get_similar_vehicles_for_vehicle(id: int, db: Session = Depends(get_db)):
    target_veh = db.query(Vehicle).filter(Vehicle.id == id).first()
    if not target_veh:
        raise HTTPException(status_code=404, detail="Vehicle not found")

    target_tele = db.query(Telemetry).filter(Telemetry.vehicle_id == id).order_by(Telemetry.timestamp.desc()).limit(20).all()
    target_vector = similarity_engine.compute_vehicle_vector([t.__dict__ for t in target_tele])

    all_vehicles = db.query(Vehicle).filter(Vehicle.id != id).all()
    candidates = []
    for v in all_vehicles:
        v_tele = db.query(Telemetry).filter(Telemetry.vehicle_id == v.id).order_by(Telemetry.timestamp.desc()).limit(20).all()
        candidates.append({
            "vehicle_id": v.id,
            "vehicle_code": v.vehicle_code,
            "model": v.model,
            "type": v.type,
            "vector": similarity_engine.compute_vehicle_vector([t.__dict__ for t in v_tele])
        })

    similar = similarity_engine.find_similar_vehicles(target_vector, candidates, threshold=0.75)
    return {
        "target_vehicle": target_veh.vehicle_code,
        "target_model": target_veh.model,
        "similar_vehicles": similar
    }

# -----------------------------
# ML & INFERENCE ENDPOINTS
# -----------------------------

@router.post("/ml/predict", response_model=PredictResponse)
def predict_failure_risk(payload: PredictRequest, db: Session = Depends(get_db)):
    baseline = None
    if payload.vehicle_id:
        veh = db.query(Vehicle).filter(Vehicle.id == payload.vehicle_id).first()
        if veh and veh.baseline_config:
            baseline = json.loads(veh.baseline_config)

    tele_dict = payload.model_dump()
    pred_res = failure_predictor.predict(tele_dict, baseline)
    anom_res = anomaly_detector.detect(tele_dict, baseline)

    # Decision Recommendation
    decision = decision_engine.evaluate(
        failure_risk=pred_res["failure_risk_score"],
        fault_type="cooling" if payload.engine_temp > 100 else "vibration" if payload.vibration > 3.0 else "general"
    )

    # Health & Debt simulation
    sim_health = round(max(10.0, 100.0 - (pred_res["failure_risk_score"] * 60.0) - (anom_res["anomaly_score"] * 30.0)), 1)
    sim_debt = round(min(100.0, (pred_res["failure_risk_score"] * 70.0) + (anom_res["anomaly_score"] * 25.0)), 1)
    advisories = survival_engine.generate_advisories(tele_dict)

    return {
        "model_name": pred_res["model_name"],
        "model_version": pred_res["model_version"],
        "anomaly_detected": anom_res["is_anomaly"],
        "anomaly_score": anom_res["anomaly_score"],
        "failure_risk_score": pred_res["failure_risk_score"],
        "risk_level": pred_res["risk_level"],
        "confidence": pred_res["confidence"],
        "degradation_index": round(100.0 - sim_health, 1),
        "health_score": sim_health,
        "maintenance_debt_impact": sim_debt,
        "contributing_factors": pred_res["contributing_factors"],
        "recommended_decision": decision,
        "adaptive_advisory": [f"{a['category']}: {a['advisory']}" for a in advisories],
        "is_simulation_estimate": True
    }

@router.post("/ml/anomaly-detect")
def detect_anomaly_endpoint(payload: PredictRequest, db: Session = Depends(get_db)):
    baseline = None
    if payload.vehicle_id:
        veh = db.query(Vehicle).filter(Vehicle.id == payload.vehicle_id).first()
        if veh and veh.baseline_config:
            baseline = json.loads(veh.baseline_config)
    return anomaly_detector.detect(payload.model_dump(), baseline)

@router.get("/ml/model-info")
def get_model_info():
    return {
        "supervised_model": {
            "name": failure_predictor.model_name,
            "version": failure_predictor.version,
            "type": "Random Forest Classifier (Ensemble)",
            "purpose": "Predict probability of vehicle failure and high-risk degradation state"
        },
        "unsupervised_model": {
            "name": "Isolation Forest Multivariable Anomaly Detector",
            "version": anomaly_detector.version,
            "type": "Tree-based outlier detection",
            "purpose": "Detect unexpected operational deviations from vehicle baselines without labeled failure data"
        },
        "similarity_model": {
            "name": "Cosine Feature Vector Matcher",
            "type": "High-dimensional vector distance metric",
            "purpose": "Identify cross-vehicle sensor signature propagation"
        }
    }

@router.get("/ml/evaluation", response_model=ModelEvaluationMetrics)
def get_model_evaluation():
    return failure_predictor.evaluation_metrics

@router.post("/ml/train")
def trigger_model_training():
    train_all_models()
    return {"message": "Model training completed successfully.", "metrics": failure_predictor.evaluation_metrics}

# -----------------------------
# COLLECTIVE FLEET INTELLIGENCE
# -----------------------------

@router.get("/intelligence/fleet-patterns")
def get_fleet_patterns(db: Session = Depends(get_db)):
    active_anomalies = db.query(Anomaly).filter(Anomaly.status == "active").all()
    # Cluster active anomalies by type
    clusters = {}
    for a in active_anomalies:
        clusters.setdefault(a.type, []).append({
            "anomaly_id": a.id,
            "vehicle_id": a.vehicle_id,
            "vehicle_code": a.vehicle.vehicle_code if a.vehicle else "N/A",
            "model": a.vehicle.model if a.vehicle else "N/A",
            "severity": a.severity,
            "detection_time": a.detection_time.isoformat()
        })

    cluster_list = []
    for k, v in clusters.items():
        cluster_list.append({
            "pattern_name": k,
            "affected_count": len(v),
            "severity": "critical" if any(x["severity"] == "critical" for x in v) else "high" if any(x["severity"] == "high" for x in v) else "medium",
            "affected_vehicles": v,
            "early_warning": f"Cross-fleet pattern detected in {len(v)} vehicles. Investigate shared batch supplier or operating route."
        })

    return {
        "total_active_clusters": len(cluster_list),
        "clusters": cluster_list
    }

@router.get("/intelligence/early-warnings")
def get_early_warnings(db: Session = Depends(get_db)):
    alerts = db.query(Alert).filter(Alert.severity.in_(["warning", "critical"]), Alert.is_resolved == False).all()
    return [{
        "id": a.id,
        "vehicle_id": a.vehicle_id,
        "vehicle_code": a.vehicle.vehicle_code if a.vehicle else "Fleet-Wide",
        "type": a.type,
        "severity": a.severity,
        "message": a.message,
        "recommended_action": a.recommended_action,
        "created_at": a.created_at
    } for a in alerts]

# -----------------------------
# MAINTENANCE CONTROL ENDPOINTS
# -----------------------------

@router.get("/maintenance/queue", response_model=List[MaintenanceResponse])
def get_maintenance_queue(status: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(Maintenance)
    if status and status != "all":
        q = q.filter(Maintenance.status == status)
    return q.order_by(Maintenance.created_at.desc()).all()

@router.get("/maintenance/recommendations", response_model=List[MaintenanceRecommendationResponse])
def get_recommendations(db: Session = Depends(get_db)):
    return db.query(MaintenanceRecommendation).filter(MaintenanceRecommendation.status == "pending").all()

@router.post("/maintenance/schedule", response_model=MaintenanceResponse)
def schedule_maintenance(req: MaintenanceScheduleRequest, db: Session = Depends(get_db)):
    veh = db.query(Vehicle).filter(Vehicle.id == req.vehicle_id).first()
    if not veh:
        raise HTTPException(status_code=404, detail="Vehicle not found")

    m = Maintenance(
        vehicle_id=req.vehicle_id,
        maintenance_type=req.maintenance_type,
        description=req.description,
        estimated_cost=req.estimated_cost,
        scheduled_date=req.scheduled_date,
        priority=req.priority,
        status="scheduled",
        technician=req.technician,
        created_at=datetime.datetime.utcnow()
    )
    veh.status = "maintenance"
    db.add(m)
    db.commit()
    db.refresh(m)
    return m

@router.post("/maintenance/{id}/complete", response_model=MaintenanceResponse)
def complete_maintenance(id: int, req: MaintenanceCompleteRequest, db: Session = Depends(get_db)):
    m = db.query(Maintenance).filter(Maintenance.id == id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Maintenance record not found")

    m.status = "completed"
    m.actual_cost = req.actual_cost
    m.technician = req.technician
    m.completed_date = datetime.datetime.utcnow()
    m.notes = req.notes

    # Update Vehicle State & Recalculate Debt
    veh = m.vehicle
    if veh:
        veh.status = "active"
        # Resolve active anomalies on this vehicle
        active_anoms = db.query(Anomaly).filter(Anomaly.vehicle_id == veh.id, Anomaly.status == "active").all()
        for a in active_anoms:
            a.status = "resolved"
            a.resolution_notes = f"Resolved via maintenance order #{m.id} ({m.maintenance_type})"

        # Generate post-repair telemetry simulating physical recovery
        base = json.loads(veh.baseline_config) if veh.baseline_config else {"normal_temp": 88.0, "normal_vibration": 1.8, "normal_voltage": 13.8}
        post_telemetry = []
        for i in range(5):
            t = Telemetry(
                vehicle_id=veh.id,
                timestamp=datetime.datetime.utcnow() + datetime.timedelta(minutes=i*10),
                engine_temp=base.get("normal_temp", 88.0) + (i * 0.1),
                rpm=base.get("normal_rpm", 2000.0),
                vibration=base.get("normal_vibration", 1.8),
                battery_voltage=base.get("normal_voltage", 13.8),
                engine_load=50.0,
                fuel_consumption=9.5,
                mileage=veh.mileage + 10.0,
                coolant_temp=85.0,
                oil_condition=95.0
            )
            db.add(t)
            post_telemetry.append(t)

        db.commit()

        # RepairProof Evaluation
        pre_tele = db.query(Telemetry).filter(Telemetry.vehicle_id == veh.id).order_by(Telemetry.timestamp.desc()).offset(5).limit(10).all()
        pre_dicts = [t.__dict__ for t in pre_tele] if pre_tele else [{"engine_temp": 105.0, "vibration": 4.5, "battery_voltage": 13.0}]
        post_dicts = [t.__dict__ for t in post_telemetry]

        eval_res = repairproof_engine.evaluate_repair(pre_dicts, post_dicts, base)

        # Check if existing proof or create new
        proof = db.query(RepairProof).filter(RepairProof.maintenance_id == m.id).first()
        if not proof:
            proof = RepairProof(
                maintenance_id=m.id,
                vehicle_id=veh.id,
                pre_maintenance_stats=json.dumps(eval_res["pre_stats"]),
                post_maintenance_stats=json.dumps(eval_res["post_stats"]),
                improvement_metrics=json.dumps(eval_res["improvement_metrics"]),
                verification_result=eval_res["verification_result"],
                evidence_score=eval_res["evidence_score"],
                report_summary=eval_res["report_summary"],
                verified_at=datetime.datetime.utcnow()
            )
            db.add(proof)

        # Recalculate Maintenance Debt!
        recalc = debt_calculator.calculate_vehicle_debt(
            active_anomalies=[],
            deferred_count=0,
            days_overdue=0,
            mileage=veh.mileage,
            degradation_index=max(0.0, veh.degradation_index - 30.0)
        )
        veh.maintenance_debt = recalc["maintenance_debt_score"]
        veh.current_health = min(100.0, veh.current_health + 35.0)
        veh.risk_status = "Healthy" if veh.maintenance_debt < 25 else "Moderate"

        # Record Debt History
        debt_hist = MaintenanceDebtHistory(
            vehicle_id=veh.id,
            score=veh.maintenance_debt,
            contributing_factors=json.dumps(recalc["contributing_factors"]),
            timestamp=datetime.datetime.utcnow()
        )
        db.add(debt_hist)

    db.commit()
    db.refresh(m)
    return m

@router.post("/maintenance/{id}/defer", response_model=MaintenanceResponse)
def defer_maintenance(id: int, req: MaintenanceDeferRequest, db: Session = Depends(get_db)):
    m = db.query(Maintenance).filter(Maintenance.id == id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Maintenance record not found")

    m.status = "deferred"
    m.deferral_reason = req.deferral_reason

    # Recalculate debt penalty
    veh = m.vehicle
    if veh:
        active_anoms = db.query(Anomaly).filter(Anomaly.vehicle_id == veh.id, Anomaly.status == "active").all()
        deferred_items = db.query(Maintenance).filter(Maintenance.vehicle_id == veh.id, Maintenance.status == "deferred").count()
        recalc = debt_calculator.calculate_vehicle_debt(
            active_anomalies=[a.__dict__ for a in active_anoms],
            deferred_count=deferred_items,
            days_overdue=14,
            mileage=veh.mileage,
            degradation_index=veh.degradation_index
        )
        veh.maintenance_debt = recalc["maintenance_debt_score"]
        veh.risk_status = recalc["risk_tier"]

    db.commit()
    db.refresh(m)
    return m

# -----------------------------
# REPAIRPROOF ENDPOINTS
# -----------------------------

@router.get("/repairproof", response_model=List[RepairProofResponse])
def get_all_repairproofs(result_filter: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(RepairProof)
    if result_filter and result_filter != "all":
        q = q.filter(RepairProof.verification_result == result_filter)
    return q.order_by(RepairProof.verified_at.desc()).all()

@router.get("/repairproof/{id}", response_model=RepairProofResponse)
def get_repairproof_by_id(id: int, db: Session = Depends(get_db)):
    proof = db.query(RepairProof).filter(RepairProof.id == id).first()
    if not proof:
        raise HTTPException(status_code=404, detail="RepairProof record not found")
    return proof

# -----------------------------
# MAINTENANCE DEBT ENDPOINTS
# -----------------------------

@router.get("/debt/fleet")
def get_fleet_debt(db: Session = Depends(get_db)):
    vehicles = db.query(Vehicle).order_by(Vehicle.maintenance_debt.desc()).all()
    avg_debt = round(sum(v.maintenance_debt for v in vehicles) / max(len(vehicles), 1), 1)
    
    ranking = [{
        "vehicle_id": v.id,
        "vehicle_code": v.vehicle_code,
        "model": v.model,
        "type": v.type,
        "maintenance_debt": v.maintenance_debt,
        "health": v.current_health,
        "risk_status": v.risk_status,
        "mileage": v.mileage
    } for v in vehicles]

    return {
        "average_fleet_debt": avg_debt,
        "total_vehicles": len(vehicles),
        "high_debt_count": sum(1 for v in vehicles if v.maintenance_debt >= 45),
        "ranking": ranking
    }

# -----------------------------
# DIGITAL TWIN / SIMULATION
# -----------------------------

@router.post("/simulation/scenario")
def trigger_scenario(payload: Dict[str, Any], db: Session = Depends(get_db)):
    scenario = payload.get("scenario", "healthy")
    vehicle_id = payload.get("vehicle_id", 1)
    veh = db.query(Vehicle).filter(Vehicle.id == vehicle_id).first()
    if not veh:
        veh = db.query(Vehicle).first()

    # Presets
    presets = {
        "healthy": {"engine_temp": 87.0, "rpm": 2100, "vibration": 1.7, "battery_voltage": 13.9, "engine_load": 45.0, "fuel_consumption": 9.2, "oil_condition": 92.0},
        "early_degradation": {"engine_temp": 95.0, "rpm": 2250, "vibration": 2.6, "battery_voltage": 13.4, "engine_load": 60.0, "fuel_consumption": 10.8, "oil_condition": 72.0},
        "severe_overheating": {"engine_temp": 115.0, "rpm": 2600, "vibration": 3.1, "battery_voltage": 13.2, "engine_load": 82.0, "fuel_consumption": 14.5, "oil_condition": 45.0},
        "battery_deterioration": {"engine_temp": 89.0, "rpm": 1900, "vibration": 1.9, "battery_voltage": 11.4, "engine_load": 50.0, "fuel_consumption": 9.6, "oil_condition": 88.0},
        "excessive_vibration": {"engine_temp": 93.0, "rpm": 2800, "vibration": 5.8, "battery_voltage": 13.6, "engine_load": 70.0, "fuel_consumption": 12.0, "oil_condition": 65.0},
        "high_load_operation": {"engine_temp": 102.0, "rpm": 3100, "vibration": 3.8, "battery_voltage": 13.5, "engine_load": 92.0, "fuel_consumption": 16.2, "oil_condition": 60.0}
    }

    selected = presets.get(scenario, presets["healthy"])
    # Run through ML Failure Predictor and Anomaly Detector
    base = json.loads(veh.baseline_config) if veh and veh.baseline_config else None
    pred_res = failure_predictor.predict(selected, base)
    anom_res = anomaly_detector.detect(selected, base)
    decision = decision_engine.evaluate(pred_res["failure_risk_score"])
    advisories = survival_engine.generate_advisories(selected)

    return {
        "scenario_applied": scenario,
        "vehicle_code": veh.vehicle_code if veh else "V-001",
        "inputs": selected,
        "inference": {
            "failure_risk_score": pred_res["failure_risk_score"],
            "risk_level": pred_res["risk_level"],
            "anomaly_score": anom_res["anomaly_score"],
            "anomaly_detected": anom_res["is_anomaly"],
            "simulated_health": round(max(10.0, 100.0 - (pred_res["failure_risk_score"] * 60) - (anom_res["anomaly_score"] * 30)), 1),
            "simulated_debt": round(min(100.0, (pred_res["failure_risk_score"] * 70) + (anom_res["anomaly_score"] * 25)), 1),
            "decision": decision,
            "advisories": advisories
        }
    }

# -----------------------------
# ALERTS ENDPOINTS
# -----------------------------

@router.get("/alerts", response_model=List[AlertResponse])
def get_alerts(severity: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(Alert)
    if severity and severity != "all":
        q = q.filter(Alert.severity == severity)
    return q.order_by(Alert.created_at.desc()).all()

@router.put("/alerts/{id}/read", response_model=AlertResponse)
def mark_alert_read(id: int, db: Session = Depends(get_db)):
    a = db.query(Alert).filter(Alert.id == id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Alert not found")
    a.is_read = True
    db.commit()
    db.refresh(a)
    return a

@router.put("/alerts/{id}/resolve", response_model=AlertResponse)
def mark_alert_resolved(id: int, db: Session = Depends(get_db)):
    a = db.query(Alert).filter(Alert.id == id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Alert not found")
    a.is_resolved = True
    a.is_read = True
    db.commit()
    db.refresh(a)
    return a

# -----------------------------
# AI COPILOT ENDPOINT
# -----------------------------

@router.post("/assistant/chat", response_model=ChatResponse)
def chat_copilot(req: ChatRequest, db: Session = Depends(get_db)):
    return copilot.query(db, req.message, req.vehicle_id)

# -----------------------------
# REPORTS & CSV EXPORT / IMPORT
# -----------------------------

@router.post("/reports/export")
def export_fleet_csv(db: Session = Depends(get_db)):
    vehicles = db.query(Vehicle).all()
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Vehicle Code", "Type", "Model", "Year", "Mileage (km)",
        "Health Score (%)", "Degradation Index", "Maintenance Debt",
        "Risk Status", "Status", "Registration"
    ])
    for v in vehicles:
        writer.writerow([
            v.vehicle_code, v.type, v.model, v.year, v.mileage,
            v.current_health, v.degradation_index, v.maintenance_debt,
            v.risk_status, v.status, v.registration
        ])

    csv_data = output.getvalue()
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=autosage_fleet_report.csv"}
    )

@router.post("/data/import/csv")
async def import_telemetry_csv(file: UploadFile = File(...), db: Session = Depends(get_db)):
    contents = await file.read()
    decoded = contents.decode("utf-8")
    reader = csv.DictReader(io.StringIO(decoded))
    imported_count = 0

    for row in reader:
        v_code = row.get("vehicle_code") or row.get("Vehicle Code")
        if not v_code:
            continue
        veh = db.query(Vehicle).filter(Vehicle.vehicle_code == v_code).first()
        if not veh:
            continue

        tele = Telemetry(
            vehicle_id=veh.id,
            timestamp=datetime.datetime.utcnow(),
            engine_temp=float(row.get("engine_temp", 88.0)),
            rpm=float(row.get("rpm", 2000.0)),
            vibration=float(row.get("vibration", 1.8)),
            battery_voltage=float(row.get("battery_voltage", 13.8)),
            engine_load=float(row.get("engine_load", 50.0)),
            fuel_consumption=float(row.get("fuel_consumption", 9.5)),
            mileage=float(row.get("mileage", veh.mileage)),
            coolant_temp=float(row.get("coolant_temp", 85.0)),
            oil_condition=float(row.get("oil_condition", 90.0))
        )
        db.add(tele)
        imported_count += 1

    db.commit()
    return {"message": f"Successfully imported {imported_count} telemetry data records."}

@router.get("/data/schema")
def get_data_schema():
    return {
        "required_columns": [
            "vehicle_code", "engine_temp", "rpm", "vibration",
            "battery_voltage", "engine_load", "fuel_consumption", "mileage"
        ],
        "optional_columns": ["coolant_temp", "oil_condition", "ambient_temp", "road_condition"],
        "sample_row": {
            "vehicle_code": "V-001",
            "engine_temp": 89.2,
            "rpm": 2150,
            "vibration": 1.75,
            "battery_voltage": 13.8,
            "engine_load": 52.0,
            "fuel_consumption": 9.4,
            "mileage": 42150.0,
            "coolant_temp": 85.2,
            "oil_condition": 91.0
        }
    }
