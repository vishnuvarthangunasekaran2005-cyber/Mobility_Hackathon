import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Share2, AlertTriangle, ShieldCheck, Cpu, ArrowRight,
  TrendingDown, RefreshCw, Users, Layers
} from 'lucide-react';
import { api } from '../services/api';
import { StatusBadge } from '../components/common/StatusBadge';

export const CollectiveIntelligence: React.FC = () => {
  const navigate = useNavigate();
  const [patterns, setPatterns] = useState<any>(null);
  const [warnings, setWarnings] = useState<any[]>([]);
  const [selectedCluster, setSelectedCluster] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [patData, warnData] = await Promise.all([
        api.getFleetPatterns(),
        api.getEarlyWarnings()
      ]);
      setPatterns(patData);
      setWarnings(warnData);
      if (patData.clusters && patData.clusters.length > 0) {
        setSelectedCluster(patData.clusters[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <span>Collective Fleet Intelligence</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-cyanPrimary/10 border border-cyanPrimary/30 text-cyanPrimary">
              Cross-Vehicle Learning
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Aggregates sensor signatures across the fleet to detect emerging fault patterns before catastrophic failure.
          </p>
        </div>
        <button
          onClick={fetchData}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-borderMuted text-xs text-slate-300 hover:text-white transition-all cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Analysis</span>
        </button>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface border border-borderMuted rounded-xl p-5">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Pattern Clusters</span>
          <div className="text-2xl font-extrabold text-white mt-2 font-mono">
            {patterns?.total_active_clusters || 0}
          </div>
          <p className="text-xs text-slate-400 mt-1">Unsupervised multi-vehicle anomaly clusters</p>
        </div>

        <div className="bg-surface border border-borderMuted rounded-xl p-5">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Early Warnings Triggered</span>
          <div className="text-2xl font-extrabold text-amber-400 mt-2 font-mono">
            {warnings.length}
          </div>
          <p className="text-xs text-slate-400 mt-1">Cross-vehicle risk propagation flags</p>
        </div>

        <div className="bg-surface border border-borderMuted rounded-xl p-5">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Similarity Metric</span>
          <div className="text-base font-extrabold text-cyanPrimary mt-2">
            Normalized Cosine Distance
          </div>
          <p className="text-xs text-slate-400 mt-1">Scaled multi-sensor feature space vectors</p>
        </div>
      </div>

      {/* Cluster Analysis & Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Clusters List */}
        <div className="bg-surface border border-borderMuted rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-white mb-2">Detected Fleet Anomaly Clusters</h3>
          {loading ? (
            <p className="text-xs text-slate-400 py-6 text-center">Clustering fleet signatures...</p>
          ) : patterns?.clusters.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No cross-fleet clusters active.</p>
          ) : (
            patterns.clusters.map((c: any) => (
              <div
                key={c.pattern_name}
                onClick={() => setSelectedCluster(c)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  selectedCluster?.pattern_name === c.pattern_name
                    ? 'bg-cyanPrimary/10 border-cyanPrimary text-white'
                    : 'bg-surfaceLight/40 border-borderMuted text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">{c.pattern_name}</span>
                  <StatusBadge status={c.severity} />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-400 mt-2">
                  <span>Affected Units: <strong className="text-cyanPrimary">{c.affected_count}</strong></span>
                  <span className="text-[10px] font-semibold text-slate-400">View Cohort →</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Right: Cohort Inspection & Shared Characteristics */}
        <div className="lg:col-span-2 bg-surface border border-borderMuted rounded-xl p-5 space-y-4">
          {selectedCluster ? (
            <>
              <div className="flex items-center justify-between border-b border-borderMuted pb-3">
                <div>
                  <h3 className="text-base font-bold text-white">{selectedCluster.pattern_name}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{selectedCluster.early_warning}</p>
                </div>
                <StatusBadge status={selectedCluster.severity} />
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Affected Cohort Vehicles ({selectedCluster.affected_count})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedCluster.affected_vehicles.map((v: any) => (
                    <div
                      key={v.anomaly_id}
                      onClick={() => navigate(`/fleet/${v.vehicle_id}`)}
                      className="p-3 bg-surfaceLight/50 border border-borderMuted rounded-lg hover:border-cyanPrimary/40 transition-all cursor-pointer flex items-center justify-between"
                    >
                      <div>
                        <span className="text-xs font-bold text-white font-mono">{v.vehicle_code}</span>
                        <p className="text-[11px] text-slate-400">{v.model}</p>
                      </div>
                      <span className="text-cyanPrimary text-xs font-semibold flex items-center">
                        Inspect <ArrowRight className="w-3.5 h-3.5 ml-1" />
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Collective Knowledge Transfer Directive */}
              <div className="bg-background/80 border border-cyanPrimary/30 rounded-xl p-4 mt-4">
                <div className="flex items-center gap-2 text-cyanPrimary font-bold text-xs mb-1">
                  <Cpu className="w-4 h-4" />
                  <span>Knowledge Transfer Recommendation</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  When one vehicle exhibits this pattern, the collective intelligence model adjusts preventive inspection thresholds across matching models in the same duty cycle. Recommendation: Schedule preventive inspection of shared supplier batch components.
                </p>
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-400 text-center py-12">Select a cluster from the left panel to inspect.</p>
          )}
        </div>
      </div>
    </div>
  );
};
