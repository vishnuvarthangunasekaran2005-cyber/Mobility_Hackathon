import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.database.session import Base

class Vehicle(Base):
    __tablename__ = "vehicles"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_code = Column(String(50), unique=True, index=True, nullable=False)
    type = Column(String(50), nullable=False) # 'Delivery Van', 'Heavy Truck', 'Bus', 'Passenger Car'
    model = Column(String(100), nullable=False)
    year = Column(Integer, nullable=False)
    mileage = Column(Float, default=0.0)
    operating_hours = Column(Float, default=0.0)
    registration = Column(String(50), default="TN-01-AB-1234")
    
    # Baseline configuration in JSON string (e.g. normal temp, normal rpm, normal vibration)
    baseline_config = Column(Text, nullable=True)
    
    # Dynamic health & scoring indices
    current_health = Column(Float, default=100.0) # 0-100
    degradation_index = Column(Float, default=0.0) # 0-100 (higher means more degraded)
    maintenance_debt = Column(Float, default=0.0) # 0-100
    risk_status = Column(String(20), default="Healthy") # 'Healthy', 'Moderate', 'High', 'Critical'
    status = Column(String(20), default="active") # 'active', 'attention', 'maintenance', 'critical'
    
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    telemetry_records = relationship("Telemetry", back_populates="vehicle", cascade="all, delete-orphan")
    anomalies = relationship("Anomaly", back_populates="vehicle", cascade="all, delete-orphan")
    maintenance_records = relationship("Maintenance", back_populates="vehicle", cascade="all, delete-orphan")
    repairproof_records = relationship("RepairProof", back_populates="vehicle", cascade="all, delete-orphan")
    debt_history = relationship("MaintenanceDebtHistory", back_populates="vehicle", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="vehicle", cascade="all, delete-orphan")
    recommendations = relationship("MaintenanceRecommendation", back_populates="vehicle", cascade="all, delete-orphan")


class Telemetry(Base):
    __tablename__ = "telemetry"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=False, index=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow, index=True)
    
    engine_temp = Column(Float, nullable=False) # Celsius
    rpm = Column(Float, nullable=False)
    vibration = Column(Float, nullable=False) # mm/s RMS or g
    battery_voltage = Column(Float, nullable=False) # Volts (12.0 - 14.5)
    engine_load = Column(Float, nullable=False) # % (0 - 100)
    fuel_consumption = Column(Float, nullable=False) # L/100km or L/h
    ambient_temp = Column(Float, default=28.0) # Celsius
    road_condition = Column(String(50), default="Normal") # 'Smooth', 'Normal', 'Rough', 'Hilly'
    mileage = Column(Float, nullable=False)
    coolant_temp = Column(Float, default=85.0)
    oil_condition = Column(Float, default=95.0) # 0-100%

    vehicle = relationship("Vehicle", back_populates="telemetry_records")


class Anomaly(Base):
    __tablename__ = "anomalies"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=False, index=True)
    type = Column(String(100), nullable=False) # 'Cooling Degradation', 'High Vibration', 'Battery Depletion', etc.
    severity = Column(String(20), default="medium") # 'low', 'medium', 'high', 'critical'
    detection_time = Column(DateTime, default=datetime.datetime.utcnow)
    sensor_evidence = Column(Text, nullable=True) # JSON with offending features
    status = Column(String(20), default="active") # 'active', 'investigating', 'resolved'
    resolution_notes = Column(Text, nullable=True)

    vehicle = relationship("Vehicle", back_populates="anomalies")


class Maintenance(Base):
    __tablename__ = "maintenance"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=False, index=True)
    maintenance_type = Column(String(100), nullable=False) # 'Cooling System Overhaul', 'Vibration Damping', 'Battery Replacement', etc.
    description = Column(Text, nullable=True)
    estimated_cost = Column(Float, default=0.0)
    actual_cost = Column(Float, nullable=True)
    scheduled_date = Column(DateTime, nullable=True)
    completed_date = Column(DateTime, nullable=True)
    status = Column(String(30), default="recommended") # 'recommended', 'scheduled', 'in_progress', 'completed', 'deferred'
    technician = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)
    priority = Column(String(20), default="Medium") # 'Low', 'Medium', 'High', 'Emergency'
    deferral_reason = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    vehicle = relationship("Vehicle", back_populates="maintenance_records")
    repairproof = relationship("RepairProof", back_populates="maintenance", uselist=False)


class RepairProof(Base):
    __tablename__ = "repairproof"

    id = Column(Integer, primary_key=True, index=True)
    maintenance_id = Column(Integer, ForeignKey("maintenance.id"), nullable=False, unique=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=False, index=True)
    
    pre_maintenance_stats = Column(Text, nullable=False) # JSON
    post_maintenance_stats = Column(Text, nullable=False) # JSON
    improvement_metrics = Column(Text, nullable=False) # JSON of deltas
    verification_result = Column(String(50), nullable=False) # 'improvement_verified', 'partial_improvement', 'issue_persists', 'possible_recurrence', 'insufficient_evidence'
    evidence_score = Column(Float, default=0.0) # 0-100%
    report_summary = Column(Text, nullable=True)
    verified_at = Column(DateTime, default=datetime.datetime.utcnow)

    maintenance = relationship("Maintenance", back_populates="repairproof")
    vehicle = relationship("Vehicle", back_populates="repairproof_records")


class MaintenanceDebtHistory(Base):
    __tablename__ = "maintenance_debt_history"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=False, index=True)
    score = Column(Float, nullable=False) # 0-100
    contributing_factors = Column(Text, nullable=True) # JSON
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    vehicle = relationship("Vehicle", back_populates="debt_history")


class AIPredictionHistory(Base):
    __tablename__ = "ai_prediction_history"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=False, index=True)
    model_name = Column(String(100), nullable=False)
    model_version = Column(String(50), default="v1.0")
    input_features = Column(Text, nullable=False) # JSON
    prediction = Column(Text, nullable=False) # JSON
    explanation = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=True, index=True)
    severity = Column(String(20), default="warning") # 'info', 'warning', 'critical'
    type = Column(String(100), nullable=False)
    message = Column(Text, nullable=False)
    recommended_action = Column(Text, nullable=True)
    is_read = Column(Boolean, default=False)
    is_resolved = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    vehicle = relationship("Vehicle", back_populates="alerts")


class Workshop(Base):
    __tablename__ = "workshops"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    capacity = Column(Integer, default=5)
    active_jobs = Column(Integer, default=0)
    location = Column(String(100), default="Central Depot")
    available_technicians = Column(Integer, default=4)


class MaintenanceRecommendation(Base):
    __tablename__ = "maintenance_recommendations"

    id = Column(Integer, primary_key=True, index=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=False, index=True)
    recommendation = Column(String(200), nullable=False)
    priority = Column(String(20), default="Medium")
    estimated_cost = Column(Float, default=0.0)
    estimated_downtime_hours = Column(Float, default=4.0)
    decision_option = Column(String(30), default="repair_now") # 'repair_now', 'monitor', 'schedule_later'
    reasoning = Column(Text, nullable=True)
    status = Column(String(30), default="pending") # 'pending', 'approved', 'dismissed', 'deferred'
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    vehicle = relationship("Vehicle", back_populates="recommendations")
