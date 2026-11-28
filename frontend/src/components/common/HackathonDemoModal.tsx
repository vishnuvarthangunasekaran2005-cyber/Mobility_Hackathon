import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Play,
  CheckCircle,
  ArrowRight,
  TrendingDown,
  AlertTriangle,
  Layers,
  Wrench,
  Cpu
} from 'lucide-react';
import { api } from '../../services/api';

interface HackathonDemoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HackathonDemoModal: React.FC<HackathonDemoModalProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [simLoading, setSimLoading] = useState(false);
  const [scenarioOutput, setScenarioOutput] = useState<any>(null);

  if (!isOpen) return null;

  const scenarios = [
    {
      title: "1. The Silent Degradation Intelligence",
      vehicle: "V-014 (Mercedes Sprinter Cargo)",
      concept: "Detects gradual thermal creep without tripping crude binary threshold sensors.",
      scenarioKey: "early_degradation",
      targetPath: "/fleet/14",
      explanation: "Vehicle V-014 experiences progressive thermal baseline deviation (+14°C over 12 cycles). Isolation Forest anomaly detector isolates subtle harmonic drift and projects failure trajectory before the driver gets a dashboard warning light."
    },
    {
      title: "2. Collective Fleet Intelligence & Shared Fault Propagation",
      vehicle: "V-003 & V-011 (Volvo FH Driveline Cluster)",
      concept: "When one heavy truck exhibits harmonic vibration, the cosine similarity engine identifies shared batch risk.",
      scenarioKey: "excessive_vibration",
      targetPath: "/intelligence",
      explanation: "AutoSage extracted high-dimensional feature vectors and discovered 94% similarity in vibration-rpm signatures between V-003 and V-011, triggering proactive fleet inspection of motor mounts before a highway driveshaft shear."
    },
    {
      title: "3. RepairProof AI — Maintenance Outcome Verification",
      vehicle: "V-015 (BYD Transit Bus) vs V-001",
      concept: "A service receipt doesn't prove the problem is fixed. RepairProof compares pre- & post-maintenance sensor distributions.",
      scenarioKey: "severe_overheating",
      targetPath: "/repairproof",
      explanation: "While V-001 shows 91.5% verified thermal recovery, RepairProof flagged V-015 with 'Issue Persists' because temperatures remained at 103.8°C post-repair. It automatically re-opened the work order with zero human bias."
    },
    {
      title: "4. Maintenance Debt Index & Cost-Benefit Decision Engine",
      vehicle: "V-009 (MAN Lion's City) & Fleet Optimization",
      concept: "Prioritizes maintenance based on expected breakdown loss vs immediate downtime cost.",
      scenarioKey: "high_load_operation",
      targetPath: "/debt",
      explanation: "Repeated deferrals caused V-009's Maintenance Debt to surge to 84/100. Our explainable decision engine calculates E[Loss] = $3,450 vs repair cost of $520, automatically elevating it to Emergency workshop priority."
    }
  ];

  const active = scenarios[currentStep];

  const handleRunActiveScenario = async () => {
    setSimLoading(true);
    try {
      const res = await api.runSimulationScenario(active.scenarioKey, 14);
      setScenarioOutput(res);
    } catch (err) {
      console.error(err);
    } finally {
      setSimLoading(false);
    }
  };

  const handleNavigateToView = () => {
    onClose();
    navigate(active.targetPath);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="bg-surface border border-borderMuted rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-borderMuted flex items-center justify-between bg-surfaceLight/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyanPrimary/10 border border-cyanPrimary/30 text-cyanPrimary">
              <Play className="w-5 h-5 fill-current" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">AutoSage AI — 3-Minute Hackathon Demo Tour</h3>
              <p className="text-xs text-slate-400">Step {currentStep + 1} of {scenarios.length}: Guided Walkthrough for Evaluators</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-surfaceLight transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="grid grid-cols-4 border-b border-borderMuted text-xs font-semibold">
          {scenarios.map((s, idx) => (
            <button
              key={idx}
              onClick={() => { setCurrentStep(idx); setScenarioOutput(null); }}
              className={`py-2.5 px-3 text-center border-r last:border-r-0 border-borderMuted transition-all cursor-pointer ${
                idx === currentStep
                  ? 'bg-cyanPrimary/10 text-cyanPrimary border-b-2 border-b-cyanPrimary'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-surfaceLight/30'
              }`}
            >
              Step {idx + 1}
            </button>
          ))}
        </div>

        {/* Step Content */}
        <div className="p-6 space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-cyanPrimary px-2 py-0.5 rounded bg-cyanPrimary/10 border border-cyanPrimary/20">
                {active.vehicle}
              </span>
            </div>
            <h4 className="text-lg font-bold text-white">{active.title}</h4>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed bg-surfaceLight/40 p-3.5 rounded-xl border border-borderMuted">
              {active.explanation}
            </p>
          </div>

          {/* Interactive Simulation Trigger */}
          <div className="bg-background/80 border border-borderMuted rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-xs font-semibold text-white">Live Backend Simulation Call</p>
                <p className="text-[11px] text-slate-400">Triggers real ML inference and decision formulas on the server.</p>
              </div>
              <button
                onClick={handleRunActiveScenario}
                disabled={simLoading}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-cyanPrimary text-slate-950 font-bold text-xs hover:bg-cyanHover transition-all cursor-pointer disabled:opacity-50"
              >
                {simLoading ? 'Evaluating ML...' : 'Execute Live Scenario'}
              </button>
            </div>

            {scenarioOutput && (
              <div className="mt-3 p-3 bg-surface border border-cyanPrimary/20 rounded-lg text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">ML Failure Risk:</span>
                  <span className="font-mono font-bold text-rose-400">
                    {(scenarioOutput.inference.failure_risk_score * 100).toFixed(1)}% ({scenarioOutput.inference.risk_level})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Anomaly Severity Index:</span>
                  <span className="font-mono font-bold text-amber-400">
                    {(scenarioOutput.inference.anomaly_score * 100).toFixed(1)} / 100
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Decision Engine:</span>
                  <span className="font-semibold text-cyanPrimary capitalize">
                    {scenarioOutput.inference.decision.decision.replace('_', ' ')} (Cost: ${scenarioOutput.inference.decision.estimated_repair_cost})
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 italic mt-1 border-t border-borderMuted pt-1.5">
                  "{scenarioOutput.inference.decision.reasoning}"
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer Navigation */}
        <div className="px-6 py-4 border-t border-borderMuted flex items-center justify-between bg-surfaceLight/30">
          <button
            onClick={() => {
              if (currentStep > 0) {
                setCurrentStep(currentStep - 1);
                setScenarioOutput(null);
              }
            }}
            disabled={currentStep === 0}
            className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
          >
            Previous Step
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={handleNavigateToView}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-surface border border-borderMuted text-xs font-semibold text-slate-200 hover:border-slate-500 transition-all cursor-pointer"
            >
              <span>Inspect Full Module</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {currentStep < scenarios.length - 1 ? (
              <button
                onClick={() => {
                  setCurrentStep(currentStep + 1);
                  setScenarioOutput(null);
                }}
                className="px-4 py-1.5 rounded-lg bg-cyanPrimary text-slate-950 text-xs font-bold hover:bg-cyanHover transition-all cursor-pointer"
              >
                Next Demo Step
              </button>
            ) : (
              <button
                onClick={onClose}
                className="px-4 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold hover:bg-emerald-400 transition-all cursor-pointer"
              >
                Finish Tour
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
