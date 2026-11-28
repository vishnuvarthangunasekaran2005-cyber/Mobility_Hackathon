export interface Vehicle {
  id: number;
  vehicle_code: string;
  type: string;
  model: string;
  year: number;
  mileage: number;
  operating_hours: number;
  registration: string;
  baseline_config?: string;
  current_health: number;
  degradation_index: number;
  maintenance_debt: number;
  risk_status: 'Healthy' | 'Moderate' | 'High' | 'Critical';
  status: 'active' | 'attention' | 'maintenance' | 'critical';
  created_at: string;
}

export interface Telemetry {
  id: number;
  vehicle_id: number;
  timestamp: string;
  engine_temp: number;
  rpm: number;
  vibration: number;
  battery_voltage: number;
  engine_load: number;
  fuel_consumption: number;
  ambient_temp: number;
  road_condition: string;
  mileage: number;
  coolant_temp: number;
  oil_condition: number;
}

export interface Anomaly {
  id: number;
  vehicle_id: number;
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  detection_time: string;
  sensor_evidence?: string;
  status: 'active' | 'investigating' | 'resolved';
  resolution_notes?: string;
}

export interface Maintenance {
  id: number;
  vehicle_id: number;
  maintenance_type: string;
  description?: string;
  estimated_cost: number;
  actual_cost?: number;
  scheduled_date?: string;
  completed_date?: string;
  status: 'recommended' | 'scheduled' | 'in_progress' | 'completed' | 'deferred';
  technician?: string;
  notes?: string;
  priority: 'Low' | 'Medium' | 'High' | 'Emergency';
  deferral_reason?: string;
  created_at: string;
}

export interface RepairProof {
  id: number;
  maintenance_id: number;
  vehicle_id: number;
  pre_maintenance_stats: string;
  post_maintenance_stats: string;
  improvement_metrics: string;
  verification_result: 'improvement_verified' | 'partial_improvement' | 'issue_persists' | 'possible_recurrence' | 'insufficient_evidence';
  evidence_score: number;
  report_summary?: string;
  verified_at: string;
}

export interface MaintenanceRecommendation {
  id: number;
  vehicle_id: number;
  recommendation: string;
  priority: string;
  estimated_cost: number;
  estimated_downtime_hours: number;
  decision_option: 'repair_now' | 'monitor' | 'schedule_later';
  reasoning?: string;
  status: string;
  created_at: string;
}

export interface Alert {
  id: number;
  vehicle_id?: number;
  severity: 'info' | 'warning' | 'critical';
  type: string;
  message: string;
  recommended_action?: string;
  is_read: boolean;
  is_resolved: boolean;
  created_at: string;
}

export interface FleetSummary {
  total_vehicles: number;
  healthy_vehicles: number;
  attention_vehicles: number;
  critical_vehicles: number;
  maintenance_vehicles: number;
  avg_fleet_health: number;
  avg_maintenance_debt: number;
  active_anomalies_count: number;
  upcoming_services_count: number;
  estimated_backlog_cost: number;
  fleet_health_distribution: Record<string, number>;
  category_distribution: Record<string, number>;
  recent_alerts: Alert[];
}

export interface VehicleDetail extends Vehicle {
  active_anomalies: Anomaly[];
  recent_telemetry: Telemetry[];
  maintenance_history: Maintenance[];
  repairproof_history: RepairProof[];
  recommendations: MaintenanceRecommendation[];
  adaptive_advisories: { category: string; severity: string; advisory: string; action: string }[];
}

export interface MLPrediction {
  model_name: string;
  model_version: string;
  anomaly_detected: boolean;
  anomaly_score: number;
  failure_risk_score: number;
  risk_level: string;
  confidence: number;
  degradation_index: number;
  health_score: number;
  maintenance_debt_impact: number;
  contributing_factors: { sensor: string; value: number; impact: string }[];
  recommended_decision: {
    decision: 'repair_now' | 'monitor' | 'schedule_later';
    urgency: string;
    estimated_repair_cost: number;
    expected_breakdown_loss: number;
    repair_now_total_impact: number;
    schedule_later_total_impact: number;
    reasoning: string;
  };
  adaptive_advisory: string[];
  is_simulation_estimate: boolean;
}

export interface ModelEvaluation {
  model_name: string;
  model_version: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  roc_auc: number;
  training_sample_count: number;
  test_sample_count: number;
  confusion_matrix: number[][];
  feature_importance: Record<string, number>;
  trained_at: string;
  note?: string;
}

export interface ChatResponse {
  reply: string;
  provider: string;
  structured_data?: Record<string, any>;
  suggested_questions: string[];
}
