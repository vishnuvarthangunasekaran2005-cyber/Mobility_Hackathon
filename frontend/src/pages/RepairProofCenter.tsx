import React, { useEffect, useState } from 'react';
import {
  CheckCircle2, AlertTriangle, RefreshCw, Filter,
  ArrowRight, ShieldCheck, Activity, Thermometer, Zap, FileText
} from 'lucide-react';
import { api } from '../services/api';
import { RepairProof } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';

export const RepairProofCenter: React.FC = () => {
  const [proofs, setProofs] = useState<RepairProof[]>([]);
  const [selectedProof, setSelectedProof] = useState<RepairProof | null>(null);
  const [filterResult, setFilterResult] = useState('all');
  const [loading, setLoading] = useState(true);

  const fetchProofs = async () => {
    try {
      setLoading(true);
      const data = await api.getRepairProofs(filterResult);
      setProofs(data);
      if (data.length > 0) {
        setSelectedProof(data[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProofs();
  }, [filterResult]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <span>RepairProof AI — Outcome Verification Center</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              Closed-Loop Feedback
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Statistically compares pre- and post-maintenance telemetry to verify whether physical repairs actually resolved the anomaly.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterResult}
            onChange={(e) => setFilterResult(e.target.value)}
            className="bg-surface border border-borderMuted text-xs rounded-lg px-3 py-1.5 text-slate-300 focus:outline-none focus:border-cyanPrimary cursor-pointer"
          >
            <option value="all">All Verification States</option>
            <option value="improvement_verified">Improvement Verified</option>
            <option value="partial_improvement">Partial Improvement</option>
            <option value="issue_persists">Issue Persists</option>
            <option value="possible_recurrence">Possible Recurrence</option>
          </select>
          <button
            onClick={fetchProofs}
            className="p-2 rounded-lg bg-surface border border-borderMuted text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Grid: Left List + Right Verification Report */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Verification Records List */}
        <div className="bg-surface border border-borderMuted rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-white mb-2">Evaluated Repair Orders</h3>

          {loading ? (
            <p className="text-xs text-slate-400 py-6 text-center">Loading verification outcomes...</p>
          ) : proofs.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No evaluations match filter.</p>
          ) : (
            proofs.map((p) => (
              <div
                key={p.id}
                onClick={() => setSelectedProof(p)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  selectedProof?.id === p.id
                    ? 'bg-cyanPrimary/10 border-cyanPrimary text-white'
                    : 'bg-surfaceLight/40 border-borderMuted text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-white">Order #{p.maintenance_id} • Vehicle #{p.vehicle_id}</span>
                  <StatusBadge status={p.verification_result} />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
                  <span>Confidence: <strong className="text-cyanPrimary font-mono">{p.evidence_score}%</strong></span>
                  <span className="text-[10px] text-slate-400">{new Date(p.verified_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Right: Detailed Before-and-After Evidence Breakdown */}
        <div className="lg:col-span-2 bg-surface border border-borderMuted rounded-xl p-6 space-y-5">
          {selectedProof ? (
            <>
              {(() => {
                const pre = JSON.parse(selectedProof.pre_maintenance_stats);
                const post = JSON.parse(selectedProof.post_maintenance_stats);
                const metrics = JSON.parse(selectedProof.improvement_metrics);

                return (
                  <div className="space-y-5">
                    {/* Report Header */}
                    <div className="flex items-center justify-between border-b border-borderMuted pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-extrabold text-white">
                            RepairProof Evaluation Report #{selectedProof.id}
                          </h3>
                          <StatusBadge status={selectedProof.verification_result} />
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          Work Order #{selectedProof.maintenance_id} • Vehicle #{selectedProof.vehicle_id} • Evaluated {new Date(selectedProof.verified_at).toLocaleString()}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Statistical Confidence</span>
                        <span className="text-lg font-mono font-extrabold text-cyanPrimary">{selectedProof.evidence_score}%</span>
                      </div>
                    </div>

                    {/* Official Diagnostic Summary */}
                    <div className="bg-background/80 border border-borderMuted rounded-xl p-4">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-cyanPrimary block mb-1">
                        Algorithmic Verification Verdict
                      </span>
                      <p className="text-xs text-slate-200 leading-relaxed font-medium">
                        {selectedProof.report_summary}
                      </p>
                    </div>

                    {/* Before vs After Comparative Metrics Grid */}
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                        Pre-Maintenance vs Post-Maintenance Physical Telemetry
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* Thermal Recovery */}
                        <div className="p-3.5 bg-surfaceLight/50 border border-borderMuted rounded-xl space-y-2">
                          <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                            <span className="flex items-center gap-1.5">
                              <Thermometer className="w-4 h-4 text-cyanPrimary" /> Thermal Delta
                            </span>
                          </div>
                          <div className="flex items-baseline justify-between text-xs pt-1 border-t border-borderMuted">
                            <span className="text-slate-400">Pre-Repair:</span>
                            <span className="font-mono font-bold text-rose-400">{pre.avg_temp}°C</span>
                          </div>
                          <div className="flex items-baseline justify-between text-xs">
                            <span className="text-slate-400">Post-Repair:</span>
                            <span className="font-mono font-bold text-emerald-400">{post.avg_temp}°C</span>
                          </div>
                          <div className="flex items-baseline justify-between text-xs text-cyanPrimary font-bold pt-1 border-t border-borderMuted">
                            <span>Recovery:</span>
                            <span>{metrics.temp_recovery_percent || 0}%</span>
                          </div>
                        </div>

                        {/* Harmonic Vibration */}
                        <div className="p-3.5 bg-surfaceLight/50 border border-borderMuted rounded-xl space-y-2">
                          <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                            <span className="flex items-center gap-1.5">
                              <Activity className="w-4 h-4 text-amber-400" /> Vibration Delta
                            </span>
                          </div>
                          <div className="flex items-baseline justify-between text-xs pt-1 border-t border-borderMuted">
                            <span className="text-slate-400">Pre-Repair:</span>
                            <span className="font-mono font-bold text-rose-400">{pre.avg_vibration} mm/s</span>
                          </div>
                          <div className="flex items-baseline justify-between text-xs">
                            <span className="text-slate-400">Post-Repair:</span>
                            <span className="font-mono font-bold text-emerald-400">{post.avg_vibration} mm/s</span>
                          </div>
                          <div className="flex items-baseline justify-between text-xs text-cyanPrimary font-bold pt-1 border-t border-borderMuted">
                            <span>Recovery:</span>
                            <span>{metrics.vibration_recovery_percent || 0}%</span>
                          </div>
                        </div>

                        {/* Electrical Output */}
                        <div className="p-3.5 bg-surfaceLight/50 border border-borderMuted rounded-xl space-y-2">
                          <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                            <span className="flex items-center gap-1.5">
                              <Zap className="w-4 h-4 text-emerald-400" /> Electrical Delta
                            </span>
                          </div>
                          <div className="flex items-baseline justify-between text-xs pt-1 border-t border-borderMuted">
                            <span className="text-slate-400">Pre-Repair:</span>
                            <span className="font-mono font-bold text-slate-300">{pre.avg_voltage}V</span>
                          </div>
                          <div className="flex items-baseline justify-between text-xs">
                            <span className="text-slate-400">Post-Repair:</span>
                            <span className="font-mono font-bold text-emerald-400">{post.avg_voltage}V</span>
                          </div>
                          <div className="flex items-baseline justify-between text-xs text-cyanPrimary font-bold pt-1 border-t border-borderMuted">
                            <span>Recovery:</span>
                            <span>{metrics.voltage_recovery_percent || 0}%</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Quality Assurance Note */}
                    <div className="p-3.5 rounded-lg bg-surfaceLight/30 border border-borderMuted text-xs text-slate-400">
                      💡 <strong>Hackathon Innovation Note:</strong> Standard fleet management systems assume any completed work order means the vehicle is fixed. RepairProof AI eliminates subjective mechanic sign-offs by mathematically analyzing post-repair telemetry under comparable load conditions.
                    </div>
                  </div>
                );
              })()}
            </>
          ) : (
            <p className="text-xs text-slate-400 text-center py-12">Select an evaluated repair from the left to inspect proof.</p>
          )}
        </div>
      </div>
    </div>
  );
};
