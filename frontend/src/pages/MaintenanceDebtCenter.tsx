import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingDown, AlertTriangle, ShieldCheck, ArrowRight,
  RefreshCw, Info, DollarSign
} from 'lucide-react';
import { api } from '../services/api';
import { StatusBadge } from '../components/common/StatusBadge';

export const MaintenanceDebtCenter: React.FC = () => {
  const navigate = useNavigate();
  const [debtData, setDebtData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchDebt = async () => {
    try {
      setLoading(true);
      const data = await api.getFleetDebt();
      setDebtData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDebt();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <span>Maintenance Debt Intelligence Index</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-400">
              Custom Reliability Metric
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Quantifies accumulated operational risk stemming from unresolved sensor anomalies, deferred repairs, and overdue service intervals.
          </p>
        </div>

        <button
          onClick={fetchDebt}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-borderMuted text-xs text-slate-300 hover:text-white transition-all cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Recalculate Debt</span>
        </button>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface border border-borderMuted rounded-xl p-5">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Average Fleet Debt</span>
          <div className="text-2xl font-extrabold text-white mt-2 font-mono">
            {debtData?.average_fleet_debt || 0} <span className="text-xs text-slate-400 font-sans font-normal">/ 100</span>
          </div>
          <p className="text-xs text-slate-400 mt-1">Acceptable operational ceiling: 35.0</p>
        </div>

        <div className="bg-surface border border-borderMuted rounded-xl p-5">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">High Risk Units</span>
          <div className="text-2xl font-extrabold text-rose-400 mt-2 font-mono">
            {debtData?.high_debt_count || 0}
          </div>
          <p className="text-xs text-slate-400 mt-1">Vehicles with debt &gt; 45 points</p>
        </div>

        <div className="bg-surface border border-borderMuted rounded-xl p-5">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Compounded Risk Formula</span>
          <div className="text-xs font-mono font-semibold text-cyanPrimary mt-2 truncate">
            Debt = Anom_Sev + Deferrals*12 + Overdue*1.5
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Transparent deterministic penalty weighting</p>
        </div>
      </div>

      {/* Formula Explanation Banner */}
      <div className="bg-surfaceLight/30 border border-borderMuted rounded-xl p-4 text-xs text-slate-300 flex items-start gap-3">
        <Info className="w-5 h-5 text-cyanPrimary shrink-0 mt-0.5" />
        <div>
          <strong className="text-white">Why Maintenance Debt Matters:</strong>
          <span className="text-slate-400 ml-1">
            Conventional fleet software only records whether a vehicle is currently broken or running. Maintenance Debt reflects hidden accumulated fragility—showing which vehicles look healthy on the surface but carry heavy backlogs that will cause catastrophic breakdown if pushed on high-stress routes.
          </span>
        </div>
      </div>

      {/* Fleet Debt Ranking Table */}
      <div className="bg-surface border border-borderMuted rounded-xl overflow-hidden shadow-sm">
        <div className="p-5 border-b border-borderMuted flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Cumulative Fleet Debt Ranking</h3>
          <span className="text-xs font-mono text-slate-400">Ranked by Highest Accumulated Risk</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surfaceLight/60 text-slate-400 uppercase text-[10px] tracking-wider border-b border-borderMuted">
              <tr>
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Vehicle Code</th>
                <th className="py-3 px-4">Model & Type</th>
                <th className="py-3 px-4">Maintenance Debt Index</th>
                <th className="py-3 px-4">Health Score</th>
                <th className="py-3 px-4">Mileage</th>
                <th className="py-3 px-4">Risk Tier</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderMuted text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">Loading debt ranking...</td>
                </tr>
              ) : (
                debtData?.ranking.map((v: any, index: number) => (
                  <tr
                    key={v.vehicle_id}
                    onClick={() => navigate(`/fleet/${v.vehicle_id}`)}
                    className="hover:bg-surfaceLight/40 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-slate-400">#{index + 1}</td>
                    <td className="py-3 px-4 font-bold text-white font-mono">{v.vehicle_code}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-200">{v.model}</div>
                      <div className="text-[10px] text-slate-400">{v.type}</div>
                    </td>
                    <td className="py-3 px-4 font-mono">
                      <div className="flex items-center gap-2">
                        <span className={`font-bold ${v.maintenance_debt >= 70 ? 'text-rose-400' : v.maintenance_debt >= 40 ? 'text-amber-400' : 'text-cyanPrimary'}`}>
                          {v.maintenance_debt} / 100
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono">{v.health}%</td>
                    <td className="py-3 px-4 font-mono">{v.mileage.toLocaleString()} km</td>
                    <td className="py-3 px-4"><StatusBadge status={v.risk_status} /></td>
                    <td className="py-3 px-4 text-right">
                      <span className="text-cyanPrimary hover:underline font-semibold flex items-center justify-end">
                        Inspect <ArrowRight className="w-3.5 h-3.5 ml-1" />
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
