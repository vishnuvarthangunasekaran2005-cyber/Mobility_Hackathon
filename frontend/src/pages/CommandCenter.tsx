import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Truck, AlertTriangle, ShieldCheck, Wrench, Activity,
  TrendingDown, ArrowUpRight, DollarSign, Clock, RefreshCw
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid
} from 'recharts';
import { api } from '../services/api';
import { FleetSummary } from '../types';
import { MetricCard } from '../components/common/MetricCard';
import { StatusBadge } from '../components/common/StatusBadge';

export const CommandCenter: React.FC = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<FleetSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSummary = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getFleetSummary();
      setSummary(data);
    } catch (err: any) {
      console.error(err);
      setError('Unable to connect to backend service. Please ensure FastAPI server is running on port 8000.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] gap-3">
        <RefreshCw className="w-8 h-8 text-cyanPrimary animate-spin" />
        <p className="text-xs text-slate-400 font-medium">Aggregating live fleet telemetry & ML intelligence...</p>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="p-8 max-w-2xl mx-auto mt-12 bg-surface border border-rose-500/30 rounded-xl text-center">
        <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <h3 className="text-base font-bold text-white mb-2">Backend Connection Required</h3>
        <p className="text-xs text-slate-400 mb-4">{error}</p>
        <button
          onClick={fetchSummary}
          className="px-4 py-2 rounded-lg bg-cyanPrimary text-slate-950 font-bold text-xs hover:bg-cyanHover transition-all cursor-pointer"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  // Format Recharts data
  const healthDistData = Object.entries(summary.fleet_health_distribution).map(([range, count]) => ({
    range,
    count
  }));

  const categoryData = Object.entries(summary.category_distribution).map(([cat, count]) => ({
    name: cat,
    value: count
  }));

  const PIE_COLORS = ['#06B6D4', '#3B82F6', '#10B981', '#F59E0B'];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <span>Fleet Command Center</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-cyanPrimary/10 border border-cyanPrimary/30 text-cyanPrimary">
              Live Fleet Telemetry
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time health learning, multivariate degradation monitoring, and maintenance debt tracking.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchSummary}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-borderMuted text-xs font-medium text-slate-300 hover:text-white hover:border-slate-600 transition-all cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync Telemetry</span>
          </button>
          <button
            onClick={() => navigate('/fleet')}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyanPrimary text-slate-950 text-xs font-bold hover:bg-cyanHover transition-all cursor-pointer"
          >
            <span>Explore Vehicles</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Primary KPI Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Fleet Health Index"
          value={`${summary.avg_fleet_health}%`}
          subtitle={`${summary.healthy_vehicles} of ${summary.total_vehicles} operating in normal baseline`}
          icon={<ShieldCheck className="w-5 h-5" />}
          trend="+1.2%"
          trendPositive={true}
          color="green"
        />
        <MetricCard
          title="Maintenance Debt Index"
          value={`${summary.avg_maintenance_debt} / 100`}
          subtitle="Cumulative unresolved risk and deferrals"
          icon={<TrendingDown className="w-5 h-5" />}
          trend="+3.4 pts"
          trendPositive={false}
          color="amber"
        />
        <MetricCard
          title="Critical Anomalies"
          value={summary.active_anomalies_count}
          subtitle={`${summary.critical_vehicles} vehicles require urgent attention`}
          icon={<AlertTriangle className="w-5 h-5" />}
          color="red"
        />
        <MetricCard
          title="Estimated Backlog Cost"
          value={`$${summary.estimated_backlog_cost.toLocaleString()}`}
          subtitle={`${summary.upcoming_services_count} pending / deferred service orders`}
          icon={<DollarSign className="w-5 h-5" />}
          color="cyan"
        />
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Fleet Health Distribution */}
        <div className="lg:col-span-2 bg-surface border border-borderMuted rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Vehicle Health Distribution</h3>
              <p className="text-xs text-slate-400">Degradation score bands computed from multivariate sensor telemetry</p>
            </div>
            <span className="text-[11px] font-mono font-semibold text-cyanPrimary bg-cyanPrimary/10 px-2 py-0.5 rounded border border-cyanPrimary/20">
              N = {summary.total_vehicles}
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={healthDistData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222E42" vertical={false} />
                <XAxis dataKey="range" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#111722', borderColor: '#222E42', borderRadius: '8px', fontSize: '12px' }}
                  labelStyle={{ color: '#F8FAFC' }}
                />
                <Bar dataKey="count" fill="#06B6D4" radius={[4, 4, 0, 0]} barSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fleet Composition by Vehicle Type */}
        <div className="bg-surface border border-borderMuted rounded-xl p-5">
          <h3 className="text-sm font-bold text-white mb-1">Fleet Category Composition</h3>
          <p className="text-xs text-slate-400 mb-4">Multi-class commercial & passenger split</p>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {categoryData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#111722', borderColor: '#222E42', borderRadius: '8px', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {categoryData.map((cat, idx) => (
              <div key={cat.name} className="flex items-center gap-2 text-xs">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                <span className="text-slate-300 truncate">{cat.name}:</span>
                <span className="font-bold text-white">{cat.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Operational Priority & Recent Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Operational Priority Attention List */}
        <div className="bg-surface border border-borderMuted rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Critical Priority Vehicles</h3>
              <p className="text-xs text-slate-400">Ranked by failure probability and accumulated maintenance debt</p>
            </div>
            <button
              onClick={() => navigate('/fleet?status=critical')}
              className="text-xs text-cyanPrimary hover:underline font-semibold"
            >
              View All
            </button>
          </div>

          <div className="space-y-3">
            <div
              onClick={() => navigate('/fleet/14')}
              className="p-3.5 rounded-lg bg-surfaceLight/40 border border-borderMuted hover:border-cyanPrimary/40 transition-all cursor-pointer flex items-center justify-between"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">V-014 (Mercedes Sprinter Cargo)</span>
                  <StatusBadge status="critical" />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">Severe thermal deterioration (114.8°C). Imminent coolant boiling risk.</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-mono font-bold text-rose-400">Debt: 88.0</p>
                <p className="text-[10px] text-slate-400">Health: 52%</p>
              </div>
            </div>

            <div
              onClick={() => navigate('/fleet/9')}
              className="p-3.5 rounded-lg bg-surfaceLight/40 border border-borderMuted hover:border-cyanPrimary/40 transition-all cursor-pointer flex items-center justify-between"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">V-009 (MAN Lion's City Bus)</span>
                  <StatusBadge status="critical" />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">High fuel injection latency. 3 deferred work orders.</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-mono font-bold text-rose-400">Debt: 84.0</p>
                <p className="text-[10px] text-slate-400">Health: 58%</p>
              </div>
            </div>

            <div
              onClick={() => navigate('/fleet/3')}
              className="p-3.5 rounded-lg bg-surfaceLight/40 border border-borderMuted hover:border-cyanPrimary/40 transition-all cursor-pointer flex items-center justify-between"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">V-003 (Volvo FH16 750)</span>
                  <StatusBadge status="attention" />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">Driveline vibration harmonic (5.4 mm/s). Shared cluster with V-011.</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-mono font-bold text-amber-400">Debt: 48.0</p>
                <p className="text-[10px] text-slate-400">Health: 74%</p>
              </div>
            </div>
          </div>
        </div>

        {/* Live Alerts Stream */}
        <div className="bg-surface border border-borderMuted rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Active Telemetry Alerts</h3>
              <p className="text-xs text-slate-400">Real-time alerts triggered by ML anomaly detection</p>
            </div>
            <button
              onClick={() => navigate('/alerts')}
              className="text-xs text-cyanPrimary hover:underline font-semibold"
            >
              Alerts Center
            </button>
          </div>

          <div className="space-y-3">
            {summary.recent_alerts.slice(0, 3).map((a) => (
              <div key={a.id} className="p-3.5 rounded-lg bg-surfaceLight/40 border border-borderMuted flex items-start gap-3">
                <div className={`mt-0.5 p-1.5 rounded-md ${a.severity === 'critical' ? 'bg-rose-500/10 text-rose-400' : 'bg-amber-500/10 text-amber-400'}`}>
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{a.type}</span>
                    <span className="text-[10px] text-slate-400">{new Date(a.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">{a.message}</p>
                  {a.recommended_action && (
                    <p className="text-[10px] text-cyanPrimary mt-1.5 font-medium">
                      Action: {a.recommended_action}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
