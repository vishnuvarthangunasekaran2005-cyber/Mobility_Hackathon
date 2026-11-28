import React, { useEffect, useState } from 'react';
import {
  Bell, AlertTriangle, ShieldCheck, CheckCircle2,
  RefreshCw, Filter, Check
} from 'lucide-react';
import { api } from '../services/api';
import { Alert } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';

export const AlertsCenter: React.FC = () => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [severityFilter, setSeverityFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const data = await api.getAlerts(severityFilter);
      setAlerts(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [severityFilter]);

  const handleMarkRead = async (id: number) => {
    try {
      await api.markAlertRead(id);
      setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, is_read: true } : a)));
    } catch (err) {
      console.error(err);
    }
  };

  const handleResolve = async (id: number) => {
    try {
      await api.resolveAlert(id);
      setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, is_resolved: true, is_read: true } : a)));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <span>Fleet Alerts & Incident Management</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-400">
              Real-Time Safety Dispatch
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Centralized stream of multivariate anomaly detections, recurring fault warnings, and verification alarms.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="bg-surface border border-borderMuted text-xs rounded-lg px-3 py-1.5 text-slate-300 focus:outline-none focus:border-cyanPrimary cursor-pointer"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="warning">Warning</option>
            <option value="info">Info</option>
          </select>
          <button
            onClick={fetchAlerts}
            className="p-2 rounded-lg bg-surface border border-borderMuted text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Alerts Stream List */}
      <div className="bg-surface border border-borderMuted rounded-xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
            <RefreshCw className="w-6 h-6 animate-spin text-cyanPrimary" />
            <span>Retrieving fleet safety events...</span>
          </div>
        ) : alerts.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-xs">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-200">No active alerts</p>
            <p className="text-slate-400 mt-1">All telemetry systems operating within nominal envelopes.</p>
          </div>
        ) : (
          <div className="divide-y divide-borderMuted">
            {alerts.map((a) => (
              <div
                key={a.id}
                className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                  !a.is_read ? 'bg-cyanPrimary/5' : 'hover:bg-surfaceLight/30'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className={`p-2 rounded-lg mt-0.5 ${
                    a.severity === 'critical'
                      ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      : a.severity === 'warning'
                      ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      : 'bg-cyanPrimary/10 text-cyanPrimary border border-cyanPrimary/20'
                  }`}>
                    <AlertTriangle className="w-4 h-4" />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{a.type}</span>
                      {a.vehicle_id && (
                        <span className="text-[11px] font-mono font-semibold px-2 py-0.2 rounded bg-surfaceLight border border-borderMuted text-slate-300">
                          Vehicle #{a.vehicle_id}
                        </span>
                      )}
                      <StatusBadge status={a.severity} />
                      {a.is_resolved && <StatusBadge status="resolved" />}
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">{a.message}</p>
                    {a.recommended_action && (
                      <p className="text-[11px] text-cyanPrimary font-semibold">
                        Recommended Action: {a.recommended_action}
                      </p>
                    )}
                    <p className="text-[10px] text-slate-400">
                      Logged: {new Date(a.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {!a.is_read && (
                    <button
                      onClick={() => handleMarkRead(a.id)}
                      className="px-2.5 py-1 rounded bg-surfaceLight border border-borderMuted text-xs text-slate-300 hover:text-white cursor-pointer"
                    >
                      Mark Read
                    </button>
                  )}
                  {!a.is_resolved && (
                    <button
                      onClick={() => handleResolve(a.id)}
                      className="flex items-center gap-1 px-3 py-1 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25 text-xs font-semibold cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Resolve Alert</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
