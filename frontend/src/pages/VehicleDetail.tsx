import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ShieldCheck, AlertTriangle, TrendingDown, Wrench,
  Activity, Thermometer, Zap, Gauge, HeartPulse, CheckCircle2,
  Calendar, FileText, Bot, Clock, RefreshCw
} from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip,
  CartesianGrid, ReferenceLine, AreaChart, Area
} from 'recharts';
import { api } from '../services/api';
import { VehicleDetail as IVehicleDetail } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { MetricCard } from '../components/common/MetricCard';

export const VehicleDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [vehicle, setVehicle] = useState<IVehicleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'sensors' | 'degradation' | 'maintenance' | 'repairproof'>('sensors');

  const fetchDetail = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await api.getVehicleDetail(Number(id));
      setVehicle(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [id]);

  if (loading || !vehicle) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <RefreshCw className="w-8 h-8 text-cyanPrimary animate-spin" />
        <p className="text-xs text-slate-400">Loading deep vehicle reliability profile...</p>
      </div>
    );
  }

  // Parse baseline configuration
  const baseline = vehicle.baseline_config ? JSON.parse(vehicle.baseline_config) : { normal_temp: 88, normal_vibration: 1.8, normal_voltage: 13.8 };

  // Sensor telemetry chart data
  const telemetryData = vehicle.recent_telemetry.map((t, index) => ({
    time: `T-${vehicle.recent_telemetry.length - index}`,
    temp: t.engine_temp,
    normalTemp: baseline.normal_temp,
    vibration: t.vibration,
    normalVib: baseline.normal_vibration,
    voltage: t.battery_voltage,
    normalVolt: baseline.normal_voltage,
    oil: t.oil_condition
  }));

  return (
    <div className="space-y-6">
      {/* Back button and Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/fleet')}
            className="p-2 rounded-lg bg-surface border border-borderMuted text-slate-400 hover:text-white hover:border-slate-600 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-white tracking-tight font-mono">{vehicle.vehicle_code}</h1>
              <span className="text-sm text-slate-300 font-semibold">• {vehicle.model}</span>
              <StatusBadge status={vehicle.risk_status} />
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {vehicle.type} • Year {vehicle.year} • Reg: {vehicle.registration} • {vehicle.mileage.toLocaleString()} km
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(`/simulator?vehicle_id=${vehicle.id}`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-cyanPrimary/40 text-cyanPrimary text-xs font-semibold hover:bg-cyanPrimary/10 transition-all cursor-pointer"
          >
            <Gauge className="w-3.5 h-3.5" />
            <span>Open Digital Twin</span>
          </button>
          <button
            onClick={() => navigate(`/assistant?vehicle_id=${vehicle.id}`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyanPrimary text-slate-950 text-xs font-bold hover:bg-cyanHover transition-all cursor-pointer"
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Consult Copilot</span>
          </button>
        </div>
      </div>

      {/* Top Intelligence Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <MetricCard
          title="Vehicle Health Index"
          value={`${vehicle.current_health}%`}
          subtitle="Physics & sensor baseline concordance"
          icon={<HeartPulse className="w-5 h-5" />}
          color={vehicle.current_health >= 85 ? 'green' : vehicle.current_health >= 65 ? 'amber' : 'red'}
        />
        <MetricCard
          title="Degradation Index"
          value={`${vehicle.degradation_index}%`}
          subtitle="Cumulative drift from baseline envelope"
          icon={<Activity className="w-5 h-5" />}
          color="cyan"
        />
        <MetricCard
          title="Maintenance Debt Index"
          value={`${vehicle.maintenance_debt} / 100`}
          subtitle="Unresolved anomalies & deferred orders"
          icon={<TrendingDown className="w-5 h-5" />}
          color={vehicle.maintenance_debt >= 70 ? 'red' : vehicle.maintenance_debt >= 40 ? 'amber' : 'green'}
        />
        <MetricCard
          title="Active Anomalies"
          value={vehicle.active_anomalies.length}
          subtitle="Detected by Isolation Forest engine"
          icon={<AlertTriangle className="w-5 h-5" />}
          color={vehicle.active_anomalies.length > 0 ? 'red' : 'green'}
        />
      </div>

      {/* Adaptive Vehicle Survival Advisory Banner */}
      {vehicle.adaptive_advisories.length > 0 && (
        <div className="bg-surface border border-cyanPrimary/30 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <ShieldCheck className="w-4 h-4 text-cyanPrimary" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Adaptive Vehicle Survival Intelligence — Operational Advisories
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
            {vehicle.adaptive_advisories.map((adv, idx) => (
              <div key={idx} className="p-3 bg-surfaceLight/50 border border-borderMuted rounded-lg text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200">{adv.category}</span>
                  <StatusBadge status={adv.severity} />
                </div>
                <p className="text-[11px] text-slate-300">{adv.advisory}</p>
                <p className="text-[10px] text-cyanPrimary font-medium">Directive: {adv.action}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="border-b border-borderMuted flex gap-4 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('sensors')}
          className={`pb-3 border-b-2 transition-all cursor-pointer ${
            activeTab === 'sensors' ? 'border-cyanPrimary text-cyanPrimary' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Live Telemetry & Baselines
        </button>
        <button
          onClick={() => setActiveTab('degradation')}
          className={`pb-3 border-b-2 transition-all cursor-pointer ${
            activeTab === 'degradation' ? 'border-cyanPrimary text-cyanPrimary' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Degradation & Anomalies ({vehicle.active_anomalies.length})
        </button>
        <button
          onClick={() => setActiveTab('maintenance')}
          className={`pb-3 border-b-2 transition-all cursor-pointer ${
            activeTab === 'maintenance' ? 'border-cyanPrimary text-cyanPrimary' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Maintenance History ({vehicle.maintenance_history.length})
        </button>
        <button
          onClick={() => setActiveTab('repairproof')}
          className={`pb-3 border-b-2 transition-all cursor-pointer ${
            activeTab === 'repairproof' ? 'border-cyanPrimary text-cyanPrimary' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          RepairProof AI Verifications ({vehicle.repairproof_history.length})
        </button>
      </div>

      {/* Tab 1: Sensor Telemetry vs Baseline */}
      {activeTab === 'sensors' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Engine Temp Chart */}
            <div className="bg-surface border border-borderMuted rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Thermometer className="w-4 h-4 text-cyanPrimary" />
                    <span>Engine Temperature (°C)</span>
                  </h3>
                  <p className="text-xs text-slate-400">Baseline Target: {baseline.normal_temp}°C</p>
                </div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={telemetryData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#222E42" vertical={false} />
                    <XAxis dataKey="time" stroke="#64748B" fontSize={11} tickLine={false} />
                    <YAxis stroke="#64748B" fontSize={11} tickLine={false} domain={['dataMin - 5', 'dataMax + 5']} />
                    <Tooltip contentStyle={{ backgroundColor: '#111722', borderColor: '#222E42', borderRadius: '8px', fontSize: '12px' }} />
                    <ReferenceLine y={baseline.normal_temp} stroke="#10B981" strokeDasharray="4 4" label={{ value: 'Learned Baseline', fill: '#10B981', fontSize: 10 }} />
                    <ReferenceLine y={105} stroke="#EF4444" strokeDasharray="3 3" label={{ value: 'Critical Threshold', fill: '#EF4444', fontSize: 10 }} />
                    <Line type="monotone" dataKey="temp" stroke="#06B6D4" strokeWidth={2.5} dot={false} name="Measured Temp" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Driveline Vibration Chart */}
            <div className="bg-surface border border-borderMuted rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Activity className="w-4 h-4 text-amber-400" />
                    <span>Chassis & Driveline Vibration (mm/s)</span>
                  </h3>
                  <p className="text-xs text-slate-400">Baseline Target: {baseline.normal_vibration} mm/s</p>
                </div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={telemetryData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#222E42" vertical={false} />
                    <XAxis dataKey="time" stroke="#64748B" fontSize={11} tickLine={false} />
                    <YAxis stroke="#64748B" fontSize={11} tickLine={false} domain={['dataMin - 0.5', 'dataMax + 0.5']} />
                    <Tooltip contentStyle={{ backgroundColor: '#111722', borderColor: '#222E42', borderRadius: '8px', fontSize: '12px' }} />
                    <ReferenceLine y={baseline.normal_vibration} stroke="#10B981" strokeDasharray="4 4" label={{ value: 'Normal Harmonic', fill: '#10B981', fontSize: 10 }} />
                    <Line type="monotone" dataKey="vibration" stroke="#F59E0B" strokeWidth={2.5} dot={false} name="Measured Vibration" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Degradation & Anomalies */}
      {activeTab === 'degradation' && (
        <div className="space-y-4">
          <div className="bg-surface border border-borderMuted rounded-xl p-5">
            <h3 className="text-sm font-bold text-white mb-1">Active Anomaly Detections</h3>
            <p className="text-xs text-slate-400 mb-4">Unsupervised Isolation Forest detections flagged for immediate diagnosis</p>

            {vehicle.active_anomalies.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No active anomalies detected for this vehicle.</p>
            ) : (
              <div className="space-y-3">
                {vehicle.active_anomalies.map((a) => (
                  <div key={a.id} className="p-4 rounded-lg bg-surfaceLight/40 border border-borderMuted flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{a.type}</span>
                        <StatusBadge status={a.severity} />
                      </div>
                      <p className="text-xs text-slate-400 mt-1 font-mono">
                        Sensor Evidence: {a.sensor_evidence || 'Thermal / harmonic deviation exceeding baseline'}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        Detected: {new Date(a.detection_time).toLocaleString()}
                      </p>
                    </div>
                    <button
                      onClick={() => navigate('/maintenance')}
                      className="px-3 py-1.5 rounded-lg bg-cyanPrimary/10 border border-cyanPrimary/30 text-cyanPrimary text-xs font-semibold hover:bg-cyanPrimary/20 transition-all cursor-pointer"
                    >
                      Schedule Maintenance
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Maintenance History */}
      {activeTab === 'maintenance' && (
        <div className="bg-surface border border-borderMuted rounded-xl p-5">
          <h3 className="text-sm font-bold text-white mb-1">Service & Work Order Records</h3>
          <p className="text-xs text-slate-400 mb-4">Historical repairs, preventive services, and deferred tasks</p>

          <div className="space-y-3">
            {vehicle.maintenance_history.map((m) => (
              <div key={m.id} className="p-4 rounded-lg bg-surfaceLight/40 border border-borderMuted flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">{m.maintenance_type}</span>
                    <StatusBadge status={m.status} />
                  </div>
                  <p className="text-xs text-slate-300 mt-1">{m.description}</p>
                  <div className="flex items-center gap-4 mt-2 text-[11px] text-slate-400">
                    <span>Est. Cost: ${m.estimated_cost}</span>
                    {m.actual_cost && <span className="font-semibold text-emerald-400">Actual: ${m.actual_cost}</span>}
                    {m.technician && <span>Tech: {m.technician}</span>}
                  </div>
                  {m.deferral_reason && (
                    <p className="text-[11px] text-amber-400 mt-1 bg-amber-500/10 p-2 rounded border border-amber-500/20">
                      Deferral Note: {m.deferral_reason}
                    </p>
                  )}
                </div>
                <div className="text-right text-[10px] text-slate-400">
                  {new Date(m.created_at).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: RepairProof Verifications */}
      {activeTab === 'repairproof' && (
        <div className="bg-surface border border-borderMuted rounded-xl p-5">
          <h3 className="text-sm font-bold text-white mb-1">RepairProof Outcome Verifications</h3>
          <p className="text-xs text-slate-400 mb-4">
            Statistical comparison between pre-maintenance and post-maintenance telemetry to verify if interventions actually solved the issue.
          </p>

          {vehicle.repairproof_history.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No repair outcome evaluations recorded yet.</p>
          ) : (
            <div className="space-y-4">
              {vehicle.repairproof_history.map((p) => {
                const pre = JSON.parse(p.pre_maintenance_stats);
                const post = JSON.parse(p.post_maintenance_stats);
                const metrics = JSON.parse(p.improvement_metrics);

                return (
                  <div key={p.id} className="p-4 rounded-xl bg-surfaceLight/50 border border-borderMuted space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">Repair Verification Order #{p.maintenance_id}</span>
                        <StatusBadge status={p.verification_result} />
                      </div>
                      <span className="text-xs font-mono font-bold text-cyanPrimary">
                        Evidence Confidence: {p.evidence_score}%
                      </span>
                    </div>

                    <p className="text-xs text-slate-200 bg-background/60 p-3 rounded-lg border border-borderMuted">
                      {p.report_summary}
                    </p>

                    <div className="grid grid-cols-3 gap-3 text-xs border-t border-borderMuted pt-2">
                      <div className="bg-background/40 p-2 rounded">
                        <span className="text-slate-400 block text-[10px]">Pre-Repair Avg Temp</span>
                        <span className="font-mono font-bold text-rose-400">{pre.avg_temp}°C</span>
                      </div>
                      <div className="bg-background/40 p-2 rounded">
                        <span className="text-slate-400 block text-[10px]">Post-Repair Avg Temp</span>
                        <span className="font-mono font-bold text-emerald-400">{post.avg_temp}°C</span>
                      </div>
                      <div className="bg-background/40 p-2 rounded">
                        <span className="text-slate-400 block text-[10px]">Overall Recovery Delta</span>
                        <span className="font-mono font-bold text-cyanPrimary">{metrics.overall_recovery_percent || 0}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
