import axios from 'axios';
import {
  FleetSummary, Vehicle, VehicleDetail, Telemetry, Anomaly,
  Maintenance, RepairProof, MLPrediction, ModelEvaluation,
  ChatResponse, Alert, MaintenanceRecommendation
} from '../types';

const API_BASE_URL = 'http://127.0.0.1:8000/api/v1';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export const api = {
  // Fleet
  getFleetSummary: () => apiClient.get<FleetSummary>('/fleet/summary').then(res => res.data),
  getVehicles: (params?: { type?: string; status?: string; risk?: string; search?: string; sort_by?: string; sort_order?: string }) =>
    apiClient.get<Vehicle[]>('/fleet/vehicles', { params }).then(res => res.data),
  getVehicleDetail: (id: number) => apiClient.get<VehicleDetail>(`/fleet/vehicles/${id}`).then(res => res.data),
  getVehicleTelemetry: (id: number, limit = 50) => apiClient.get<Telemetry[]>(`/fleet/vehicles/${id}/telemetry?limit=${limit}`).then(res => res.data),
  getVehicleAnomalies: (id: number) => apiClient.get<Anomaly[]>(`/fleet/vehicles/${id}/anomalies`).then(res => res.data),
  getVehicleMaintenance: (id: number) => apiClient.get<Maintenance[]>(`/fleet/vehicles/${id}/maintenance`).then(res => res.data),
  getVehicleSimilar: (id: number) => apiClient.get<{ target_vehicle: string; target_model: string; similar_vehicles: any[] }>(`/fleet/vehicles/${id}/similar`).then(res => res.data),

  // ML & Inference
  predictFailureRisk: (data: any) => apiClient.post<MLPrediction>('/ml/predict', data).then(res => res.data),
  detectAnomaly: (data: any) => apiClient.post('/ml/anomaly-detect', data).then(res => res.data),
  getModelInfo: () => apiClient.get('/ml/model-info').then(res => res.data),
  getModelEvaluation: () => apiClient.get<ModelEvaluation>('/ml/evaluation').then(res => res.data),
  trainModel: () => apiClient.post('/ml/train').then(res => res.data),

  // Collective Intelligence
  getFleetPatterns: () => apiClient.get('/intelligence/fleet-patterns').then(res => res.data),
  getEarlyWarnings: () => apiClient.get('/intelligence/early-warnings').then(res => res.data),

  // Maintenance Control
  getMaintenanceQueue: (status?: string) => apiClient.get<Maintenance[]>('/maintenance/queue', { params: { status } }).then(res => res.data),
  getMaintenanceRecommendations: () => apiClient.get<MaintenanceRecommendation[]>('/maintenance/recommendations').then(res => res.data),
  scheduleMaintenance: (data: any) => apiClient.post<Maintenance>('/maintenance/schedule', data).then(res => res.data),
  completeMaintenance: (id: number, data: { actual_cost: number; technician: string; notes?: string }) =>
    apiClient.post<Maintenance>(`/maintenance/${id}/complete`, data).then(res => res.data),
  deferMaintenance: (id: number, data: { deferral_reason: string }) =>
    apiClient.post<Maintenance>(`/maintenance/${id}/defer`, data).then(res => res.data),

  // RepairProof
  getRepairProofs: (result_filter?: string) => apiClient.get<RepairProof[]>('/repairproof', { params: { result_filter } }).then(res => res.data),
  getRepairProofById: (id: number) => apiClient.get<RepairProof>(`/repairproof/${id}`).then(res => res.data),

  // Debt
  getFleetDebt: () => apiClient.get<{ average_fleet_debt: number; total_vehicles: number; high_debt_count: number; ranking: any[] }>('/debt/fleet').then(res => res.data),

  // Simulation & What-If Digital Twin
  runSimulationScenario: (scenario: string, vehicle_id = 1) =>
    apiClient.post('/simulation/scenario', { scenario, vehicle_id }).then(res => res.data),

  // Alerts
  getAlerts: (severity?: string) => apiClient.get<Alert[]>('/alerts', { params: { severity } }).then(res => res.data),
  markAlertRead: (id: number) => apiClient.put<Alert>(`/alerts/${id}/read`).then(res => res.data),
  resolveAlert: (id: number) => apiClient.put<Alert>(`/alerts/${id}/resolve`).then(res => res.data),

  // AI Copilot
  chatCopilot: (message: string, vehicle_id?: number) =>
    apiClient.post<ChatResponse>('/assistant/chat', { message, vehicle_id }).then(res => res.data),

  // CSV
  exportFleetCSV: () => `${API_BASE_URL}/reports/export`,
  importTelemetryCSV: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post('/data/import/csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then(res => res.data);
  },
  getDataSchema: () => apiClient.get('/data/schema').then(res => res.data)
};
