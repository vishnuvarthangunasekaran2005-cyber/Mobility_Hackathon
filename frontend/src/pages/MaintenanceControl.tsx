import React, { useEffect, useState } from 'react';
import {
  Wrench, Calendar, CheckCircle2, AlertTriangle, Clock,
  DollarSign, Plus, RefreshCw, X, ChevronRight, UserCheck
} from 'lucide-react';
import { api } from '../services/api';
import { Maintenance, MaintenanceRecommendation } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';

export const MaintenanceControl: React.FC = () => {
  const [queue, setQueue] = useState<Maintenance[]>([]);
  const [recs, setRecs] = useState<MaintenanceRecommendation[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [deferModalOpen, setDeferModalOpen] = useState(false);
  const [selectedMaint, setSelectedMaint] = useState<Maintenance | null>(null);

  // Forms state
  const [schedForm, setSchedForm] = useState({
    vehicle_id: 1,
    maintenance_type: 'Preventive Thermal Flush & Pump Check',
    description: 'Scheduled cooling inspection',
    scheduled_date: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 16),
    estimated_cost: 450,
    priority: 'High',
    technician: 'Elena Rostova (Master Tech)'
  });

  const [compForm, setCompForm] = useState({
    actual_cost: 460,
    technician: 'Elena Rostova',
    notes: 'Components replaced and sensor baseline verified.'
  });

  const [deferForm, setDeferForm] = useState({
    deferral_reason: 'Workshop capacity bottleneck; rescheduled for next low-demand shift.'
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [qData, rData] = await Promise.all([
        api.getMaintenanceQueue(),
        api.getMaintenanceRecommendations()
      ]);
      setQueue(qData);
      setRecs(rData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.scheduleMaintenance({
        ...schedForm,
        vehicle_id: Number(schedForm.vehicle_id),
        estimated_cost: Number(schedForm.estimated_cost),
        scheduled_date: new Date(schedForm.scheduled_date).toISOString()
      });
      setScheduleModalOpen(false);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCompleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMaint) return;
    try {
      await api.completeMaintenance(selectedMaint.id, {
        actual_cost: Number(compForm.actual_cost),
        technician: compForm.technician,
        notes: compForm.notes
      });
      setCompleteModalOpen(false);
      setSelectedMaint(null);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMaint) return;
    try {
      await api.deferMaintenance(selectedMaint.id, {
        deferral_reason: deferForm.deferral_reason
      });
      setDeferModalOpen(false);
      setSelectedMaint(null);
      fetchData();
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
            <span>Maintenance Decision & Control Center</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-cyanPrimary/10 border border-cyanPrimary/30 text-cyanPrimary">
              Actionable Optimization
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Cost-benefit optimization comparing immediate repair vs continued monitoring vs scheduling.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setScheduleModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyanPrimary text-slate-950 text-xs font-bold hover:bg-cyanHover transition-all cursor-pointer shadow-sm shadow-cyan-500/10"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Work Order</span>
          </button>
          <button
            onClick={fetchData}
            className="p-2 rounded-lg bg-surface border border-borderMuted text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* AI Decision Recommendations Grid */}
      <div className="bg-surface border border-borderMuted rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Algorithmic Maintenance Recommendations</h3>
            <p className="text-xs text-slate-400">
              Evaluated mathematically using: <code className="text-cyanPrimary font-mono">E[Loss] = P(fail) * (C_breakdown + Downtime)</code>
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-cyanPrimary">{recs.length} Pending</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {recs.map((r) => (
            <div key={r.id} className="p-4 bg-surfaceLight/50 border border-borderMuted rounded-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-cyanPrimary">Vehicle #{r.vehicle_id}</span>
                  <StatusBadge status={r.priority} />
                </div>
                <h4 className="text-xs font-bold text-white">{r.recommendation}</h4>
                <p className="text-[11px] text-slate-400 mt-2 italic bg-background/60 p-2.5 rounded-lg border border-borderMuted">
                  "{r.reasoning}"
                </p>
                <div className="flex items-center justify-between text-xs text-slate-300 mt-3 border-t border-borderMuted pt-2">
                  <span>Est. Cost: <strong className="text-white">${r.estimated_cost}</strong></span>
                  <span>Downtime: <strong className="text-white">{r.estimated_downtime_hours}h</strong></span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-borderMuted flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold text-slate-400">
                  Decision: <span className="text-cyanPrimary">{r.decision_option.replace('_', ' ')}</span>
                </span>
                <button
                  onClick={() => {
                    setSchedForm({
                      ...schedForm,
                      vehicle_id: r.vehicle_id,
                      maintenance_type: r.recommendation,
                      estimated_cost: r.estimated_cost,
                      priority: r.priority
                    });
                    setScheduleModalOpen(true);
                  }}
                  className="px-2.5 py-1 rounded bg-cyanPrimary text-slate-950 font-bold text-[11px] hover:bg-cyanHover cursor-pointer"
                >
                  Approve & Slot
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Work Order Queue Table */}
      <div className="bg-surface border border-borderMuted rounded-xl overflow-hidden shadow-sm">
        <div className="p-5 border-b border-borderMuted flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Active Maintenance Queue</h3>
            <p className="text-xs text-slate-400">Track scheduled interventions, completed repairs, and deferred tasks</p>
          </div>
          <span className="text-xs font-mono text-slate-400">{queue.length} Total Records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surfaceLight/60 text-slate-400 uppercase text-[10px] tracking-wider border-b border-borderMuted">
              <tr>
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Vehicle</th>
                <th className="py-3 px-4">Maintenance Task</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Est / Actual Cost</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Technician</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderMuted text-slate-300">
              {queue.map((m) => (
                <tr key={m.id} className="hover:bg-surfaceLight/40 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-slate-400">#{m.id}</td>
                  <td className="py-3 px-4 font-bold text-white font-mono">Vehicle #{m.vehicle_id}</td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-200">{m.maintenance_type}</div>
                    {m.deferral_reason && (
                      <div className="text-[10px] text-amber-400 mt-0.5">Deferred: {m.deferral_reason}</div>
                    )}
                  </td>
                  <td className="py-3 px-4"><StatusBadge status={m.priority} /></td>
                  <td className="py-3 px-4 font-mono">
                    ${m.estimated_cost} {m.actual_cost && <span className="text-emerald-400 font-bold">(${m.actual_cost})</span>}
                  </td>
                  <td className="py-3 px-4"><StatusBadge status={m.status} /></td>
                  <td className="py-3 px-4 text-slate-400">{m.technician || 'Unassigned'}</td>
                  <td className="py-3 px-4 text-right">
                    {m.status !== 'completed' && (
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => {
                            setSelectedMaint(m);
                            setCompForm({ ...compForm, actual_cost: m.estimated_cost });
                            setCompleteModalOpen(true);
                          }}
                          className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 font-semibold text-[11px] cursor-pointer"
                        >
                          Complete & Verify
                        </button>
                        {m.status !== 'deferred' && (
                          <button
                            onClick={() => {
                              setSelectedMaint(m);
                              setDeferModalOpen(true);
                            }}
                            className="px-2.5 py-1 rounded bg-surfaceLight border border-borderMuted text-slate-400 hover:text-white text-[11px] cursor-pointer"
                          >
                            Defer
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: Create / Schedule Maintenance */}
      {scheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-surface border border-borderMuted rounded-xl p-6 w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between mb-4 border-b border-borderMuted pb-3">
              <h3 className="text-sm font-bold text-white">Schedule Work Order</h3>
              <button onClick={() => setScheduleModalOpen(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleScheduleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Target Vehicle ID</label>
                <input
                  type="number"
                  value={schedForm.vehicle_id}
                  onChange={(e) => setSchedForm({ ...schedForm, vehicle_id: Number(e.target.value) })}
                  className="w-full bg-background border border-borderMuted rounded-lg px-3 py-2 text-white"
                  required
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Maintenance Type</label>
                <input
                  type="text"
                  value={schedForm.maintenance_type}
                  onChange={(e) => setSchedForm({ ...schedForm, maintenance_type: e.target.value })}
                  className="w-full bg-background border border-borderMuted rounded-lg px-3 py-2 text-white"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Estimated Cost ($)</label>
                  <input
                    type="number"
                    value={schedForm.estimated_cost}
                    onChange={(e) => setSchedForm({ ...schedForm, estimated_cost: Number(e.target.value) })}
                    className="w-full bg-background border border-borderMuted rounded-lg px-3 py-2 text-white"
                    required
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Priority</label>
                  <select
                    value={schedForm.priority}
                    onChange={(e) => setSchedForm({ ...schedForm, priority: e.target.value })}
                    className="w-full bg-background border border-borderMuted rounded-lg px-3 py-2 text-white"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Emergency">Emergency</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Assigned Master Technician</label>
                <input
                  type="text"
                  value={schedForm.technician}
                  onChange={(e) => setSchedForm({ ...schedForm, technician: e.target.value })}
                  className="w-full bg-background border border-borderMuted rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-borderMuted">
                <button type="button" onClick={() => setScheduleModalOpen(false)} className="px-3.5 py-1.5 text-slate-400 hover:text-white">Cancel</button>
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-cyanPrimary text-slate-950 font-bold hover:bg-cyanHover">Schedule Order</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Complete Maintenance & Trigger RepairProof */}
      {completeModalOpen && selectedMaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-surface border border-borderMuted rounded-xl p-6 w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between mb-4 border-b border-borderMuted pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">Record Maintenance Completion</h3>
                <p className="text-xs text-slate-400">Order #{selectedMaint.id}: {selectedMaint.maintenance_type}</p>
              </div>
              <button onClick={() => setCompleteModalOpen(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCompleteSubmit} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Actual Incurred Cost ($)</label>
                <input
                  type="number"
                  value={compForm.actual_cost}
                  onChange={(e) => setCompForm({ ...compForm, actual_cost: Number(e.target.value) })}
                  className="w-full bg-background border border-borderMuted rounded-lg px-3 py-2 text-white"
                  required
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Lead Technician Signature</label>
                <input
                  type="text"
                  value={compForm.technician}
                  onChange={(e) => setCompForm({ ...compForm, technician: e.target.value })}
                  className="w-full bg-background border border-borderMuted rounded-lg px-3 py-2 text-white"
                  required
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Technician Work Notes</label>
                <textarea
                  value={compForm.notes}
                  onChange={(e) => setCompForm({ ...compForm, notes: e.target.value })}
                  className="w-full bg-background border border-borderMuted rounded-lg px-3 py-2 text-white h-20"
                />
              </div>
              <div className="p-3 bg-cyanPrimary/10 border border-cyanPrimary/30 rounded-lg text-[11px] text-cyanPrimary">
                ⚡ Note: Completing this order will resolve active vehicle anomalies, recalculate Maintenance Debt downwards, and automatically trigger a RepairProof AI verification evaluation.
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-borderMuted">
                <button type="button" onClick={() => setCompleteModalOpen(false)} className="px-3.5 py-1.5 text-slate-400 hover:text-white">Cancel</button>
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400">Confirm & Verify</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Defer Maintenance */}
      {deferModalOpen && selectedMaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-surface border border-borderMuted rounded-xl p-6 w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between mb-4 border-b border-borderMuted pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">Defer Maintenance Order</h3>
                <p className="text-xs text-slate-400">Order #{selectedMaint.id}</p>
              </div>
              <button onClick={() => setDeferModalOpen(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleDeferSubmit} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Official Reason for Deferral</label>
                <textarea
                  value={deferForm.deferral_reason}
                  onChange={(e) => setDeferForm({ ...deferForm, deferral_reason: e.target.value })}
                  className="w-full bg-background border border-borderMuted rounded-lg px-3 py-2 text-white h-24"
                  required
                />
              </div>
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg text-[11px] text-rose-400">
                ⚠️ Warning: Deferring maintenance adds a +12.0 point penalty to the vehicle's Maintenance Debt Index to reflect accumulated operational risk.
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-borderMuted">
                <button type="button" onClick={() => setDeferModalOpen(false)} className="px-3.5 py-1.5 text-slate-400 hover:text-white">Cancel</button>
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-rose-500 text-white font-bold hover:bg-rose-600">Defer Work Order</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
