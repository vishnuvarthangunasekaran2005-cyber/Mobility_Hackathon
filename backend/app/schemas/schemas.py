from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

# Telemetry Schemas
class TelemetryBase(BaseModel):
    engine_temp: float
    rpm: float
    vibration: float
    battery_voltage: float
    engine_load: float
    fuel_consumption: float
    ambient_temp: float = 28.0
    road_condition: str = "Normal"
    mileage: float
    coolant_temp: float = 85.0
    oil_condition: float = 95.0

class TelemetryCreate(TelemetryBase):
    vehicle_id: int
    timestamp: Optional[datetime] = None

class TelemetryResponse(TelemetryBase):
    id: int
    vehicle_id: int
    timestamp: datetime

    class Config:
        from_attributes = True

# Anomaly Schemas
class AnomalyBase(BaseModel):
    type: str
    severity: str
    sensor_evidence: Optional[str] = None
    status: str = "active"
    resolution_notes: Optional[str] = None

class AnomalyResponse(AnomalyBase):
    id: int
    vehicle_id: int
    detection_time: datetime

    class Config:
        from_attributes = True

# Maintenance Schemas
class MaintenanceBase(BaseModel):
    maintenance_type: str
    description: Optional[str] = None
    estimated_cost: float = 0.0
    priority: str = "Medium"

class MaintenanceCreate(MaintenanceBase):
    vehicle_id: int
    scheduled_date: Optional[datetime] = None
    notes: Optional[str] = None

class MaintenanceScheduleRequest(BaseModel):
    vehicle_id: int
    maintenance_type: str
    description: Optional[str] = None
    scheduled_date: datetime
    estimated_cost: float
    priority: str = "Medium"
    technician: Optional[str] = "Lead Fleet Tech"

class MaintenanceCompleteRequest(BaseModel):
    actual_cost: float
    technician: str
    notes: Optional[str] = None

class MaintenanceDeferRequest(BaseModel):
    deferral_reason: str

class MaintenanceResponse(MaintenanceBase):
    id: int
    vehicle_id: int
    actual_cost: Optional[float] = None
    scheduled_date: Optional[datetime] = None
    completed_date: Optional[datetime] = None
    status: str
    technician: Optional[str] = None
    notes: Optional[str] = None
    deferral_reason: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# RepairProof Schemas
class RepairProofResponse(BaseModel):
    id: int
    maintenance_id: int
    vehicle_id: int
    pre_maintenance_stats: str
    post_maintenance_stats: str
    improvement_metrics: str
    verification_result: str
    evidence_score: float
    report_summary: Optional[str] = None
    verified_at: datetime

    class Config:
        from_attributes = True

# Recommendation Schemas
class MaintenanceRecommendationResponse(BaseModel):
    id: int
    vehicle_id: int
    recommendation: str
    priority: str
    estimated_cost: float
    estimated_downtime_hours: float
    decision_option: str
    reasoning: Optional[str] = None
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

# Vehicle Schemas
class VehicleBase(BaseModel):
    vehicle_code: str
    type: str
    model: str
    year: int
    mileage: float = 0.0
    operating_hours: float = 0.0
    registration: str = "TN-01-AB-1234"

class VehicleResponse(VehicleBase):
    id: int
    baseline_config: Optional[str] = None
    current_health: float
    degradation_index: float
    maintenance_debt: float
    risk_status: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

class VehicleDetailResponse(VehicleResponse):
    active_anomalies: List[AnomalyResponse] = []
    recent_telemetry: List[TelemetryResponse] = []
    maintenance_history: List[MaintenanceResponse] = []
    repairproof_history: List[RepairProofResponse] = []
    recommendations: List[MaintenanceRecommendationResponse] = []
    adaptive_advisories: List[Dict[str, Any]] = []

# Alert Schemas
class AlertResponse(BaseModel):
    id: int
    vehicle_id: Optional[int] = None
    severity: str
    type: str
    message: str
    recommended_action: Optional[str] = None
    is_read: bool
    is_resolved: bool
    created_at: datetime

    class Config:
        from_attributes = True

# Fleet Summary
class FleetSummaryResponse(BaseModel):
    total_vehicles: int
    healthy_vehicles: int
    attention_vehicles: int
    critical_vehicles: int
    maintenance_vehicles: int
    avg_fleet_health: float
    avg_maintenance_debt: float
    active_anomalies_count: int
    upcoming_services_count: int
    estimated_backlog_cost: float
    fleet_health_distribution: Dict[str, int]
    category_distribution: Dict[str, int]
    recent_alerts: List[AlertResponse]

# ML & Digital Twin Schemas
class PredictRequest(BaseModel):
    vehicle_id: Optional[int] = None
    engine_temp: float
    rpm: float
    vibration: float
    battery_voltage: float
    engine_load: float
    fuel_consumption: float
    mileage: float
    coolant_temp: Optional[float] = 85.0
    oil_condition: Optional[float] = 90.0

class PredictResponse(BaseModel):
    model_name: str
    model_version: str
    anomaly_detected: bool
    anomaly_score: float
    failure_risk_score: float # 0.0 to 1.0
    risk_level: str # Low, Moderate, High, Critical
    confidence: float
    degradation_index: float
    health_score: float
    maintenance_debt_impact: float
    contributing_factors: List[Dict[str, Any]]
    recommended_decision: Dict[str, Any]
    adaptive_advisory: List[str]
    is_simulation_estimate: bool = True

class ModelEvaluationMetrics(BaseModel):
    model_name: str
    model_version: str
    accuracy: float
    precision: float
    recall: float
    f1_score: float
    roc_auc: float
    training_sample_count: int
    test_sample_count: int
    confusion_matrix: List[List[int]]
    feature_importance: Dict[str, float]
    trained_at: str

# Copilot / Assistant Schemas
class ChatMessage(BaseModel):
    role: str # user, assistant, system
    content: str

class ChatRequest(BaseModel):
    message: str
    vehicle_id: Optional[int] = None
    context_filters: Optional[Dict[str, Any]] = None

class ChatResponse(BaseModel):
    reply: str
    provider: str # "groq" or "deterministic-local-fallback"
    structured_data: Optional[Dict[str, Any]] = None
    suggested_questions: List[str] = []
