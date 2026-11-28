import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Sliders, Gauge, Play, RotateCcw, AlertTriangle, ShieldCheck,
  Zap, Activity, Thermometer, Cpu, HeartPulse, RefreshCw
} from 'lucide-react';
import { api } from '../services/api';
import { MLPrediction } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';

export const DigitalTwinLab: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialVehicleId = Number(searchParams.get('vehicle_id')) || 1;

  const [vehicleId, setVehicleId] = useState(initialVehicleId);
  const [loading, setLoading] = useState(false);
  const [prediction, setPrediction] = useState<MLPrediction | null>(null);

  // Sliders input state
  const [telemetry, setTelemetry] = useState({
    engine_temp: 88.0,
    rpm: 2100,
    vibration: 1.8,
    battery_voltage: 13.8,
    engine_load: 50.0,
    fuel_consumption: 9.5,
    mileage: 65000.0,
    coolant_temp: 85.0,
    oil_condition: 90.0
  });

  const PRESETS: Record<string, typeof telemetry> = {
    healthy: {
      engine_temp: 87.0,
      rpm: 2050,
      vibration: 1.7,
      battery_voltage: 13.9,
      engine_load: 45.0,
      fuel_consumption: 9.2,
      mileage: 65000.0,
      coolant_temp: 84.0,
      oil_condition: 92.0
    },
    early_degradation: {
      engine_temp: 96.0,
      rpm: 2300,
      vibration: 2.7,
      battery_voltage: 13.3,
      engine_load: 62.0,
      fuel_consumption: 11.0,
      mileage: 65000.0,
      coolant_temp: 92.0,
      oil_condition: 68.0
    },
    severe_overheating: {
      engine_temp: 116.0,
      rpm: 2700,
      vibration: 3.2,
      battery_voltage: 13.1,
      engine_load: 85.0,
      fuel_consumption: 15.2,
      mileage: 65000.0,
      coolant_temp: 112.0,
      oil_condition: 42.0
    },
    battery_deterioration: {
      engine_temp: 89.0,
      rpm: 1950,
      vibration: 1.8,
      battery_voltage: 11.4,
      engine_load: 48.0,
      fuel_consumption: 9.6,
      mileage: 65000.0,
      coolant_temp: 85.0,
      oil_condition: 88.0
    },
    excessive_vibration: {
      engine_temp: 93.0,
      rpm: 2900,
      vibration: 5.6,
      battery_voltage: 13.5,
      engine_load: 72.0,
      fuel_consumption: 12.4,
      mileage: 65000.0,
      coolant_temp: 89.0,
      oil_condition: 60.0
    },
    high_load_operation: {
      engine_temp: 104.0,
      rpm: 3200,
      vibration: 4.1,
      battery_voltage: 13.4,
      engine_load: 94.0,
      fuel_consumption: 16.8,
      mileage: 65000.0,
      coolant_temp: 101.0,
      oil_condition: 55.0
    }
  };

  const runInference = async (customParams = telemetry) => {
    try {
      setLoading(true);
      const res = await api.predictFailureRisk({
        ...customParams,
        vehicle_id: vehicleId
      });
      setPrediction(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runInference(telemetry);
  }, [vehicleId]);

  const applyPreset = (key: string) => {
    const presetData = PRESETS[key];
    if (presetData) {
      setTelemetry(presetData);
      runInference(presetData);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <span>Vehicle Digital Twin & What-If Simulator</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-cyanPrimary/10 border border-cyanPrimary/30 text-cyanPrimary">
              Physics & ML Simulation
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Interactively modulate multi-sensor telemetry to observe live backend ML risk inference and automated decision engine recommendations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => applyPreset('healthy')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-borderMuted text-xs text-slate-300 hover:text-white transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Baseline</span>
          </button>
          <button
            onClick={() => runInference(telemetry)}
            disabled={loading}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyanPrimary text-slate-950 text-xs font-bold hover:bg-cyanHover transition-all cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{loading ? 'Evaluating...' : 'Run Backend Inference'}</span>
          </button>
        </div>
      </div>

      {/* Preset Scenario Quick Selectors */}
      <div className="bg-surface border border-borderMuted rounded-xl p-4">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
          One-Click Fault Scenarios (For Hackathon Demonstration)
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {Object.keys(PRESETS).map((key) => (
            <button
              key={key}
              onClick={() => applyPreset(key)}
              className="px-3 py-2 rounded-lg bg-surfaceLight/50 border border-borderMuted hover:border-cyanPrimary/50 text-xs font-semibold text-slate-200 capitalize transition-all cursor-pointer text-center truncate"
            >
              {key.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Main Interactive Grid: Left Sliders + Right Real-time ML Output */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Telemetry Sliders Controls */}
        <div className="bg-surface border border-borderMuted rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyanPrimary" />
            <span>Adjust Telemetry Input Parameters</span>
          </h3>

          <div className="space-y-4 text-xs">
            {/* Engine Temp */}
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Engine Temperature:</span>
                <span className="font-mono font-bold text-cyanPrimary">{telemetry.engine_temp}°C</span>
              </div>
              <input
                type="range"
                min="65"
                max="130"
                step="0.5"
                value={telemetry.engine_temp}
                onChange={(e) => setTelemetry({ ...telemetry, engine_temp: Number(e.target.value) })}
                className="w-full accent-cyanPrimary cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                <span>Normal: 85°C</span>
                <span>Threshold: 105°C</span>
                <span>Critical: 125°C</span>
              </div>
            </div>

            {/* Driveline Vibration */}
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Chassis / Driveline Vibration:</span>
                <span className="font-mono font-bold text-amber-400">{telemetry.vibration} mm/s</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="8.0"
                step="0.1"
                value={telemetry.vibration}
                onChange={(e) => setTelemetry({ ...telemetry, vibration: Number(e.target.value) })}
                className="w-full accent-amber-400 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                <span>Baseline: 1.8 mm/s</span>
                <span>Warning: 3.5 mm/s</span>
                <span>Severe: 6.0 mm/s</span>
              </div>
            </div>

            {/* Battery Voltage */}
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Battery Voltage:</span>
                <span className="font-mono font-bold text-emerald-400">{telemetry.battery_voltage} V</span>
              </div>
              <input
                type="range"
                min="10.5"
                max="14.8"
                step="0.1"
                value={telemetry.battery_voltage}
                onChange={(e) => setTelemetry({ ...telemetry, battery_voltage: Number(e.target.value) })}
                className="w-full accent-emerald-400 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                <span>Critical Low: 11.5V</span>
                <span>Nominal: 13.8V</span>
              </div>
            </div>

            {/* Engine Load */}
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Engine Load:</span>
                <span className="font-mono font-bold text-purple-400">{telemetry.engine_load}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                step="1"
                value={telemetry.engine_load}
                onChange={(e) => setTelemetry({ ...telemetry, engine_load: Number(e.target.value) })}
                className="w-full accent-purple-400 cursor-pointer"
              />
            </div>

            {/* Oil Condition */}
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Lubricant Oil Condition:</span>
                <span className="font-mono font-bold text-slate-200">{telemetry.oil_condition}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                step="1"
                value={telemetry.oil_condition}
                onChange={(e) => setTelemetry({ ...telemetry, oil_condition: Number(e.target.value) })}
                className="w-full accent-cyanPrimary cursor-pointer"
              />
            </div>
          </div>

          <button
            onClick={() => runInference(telemetry)}
            className="w-full py-2.5 rounded-lg bg-cyanPrimary text-slate-950 text-xs font-bold hover:bg-cyanHover transition-all cursor-pointer mt-3"
          >
            Apply Telemetry & Query ML Engine
          </button>
        </div>

        {/* Right: Dynamic Model Prediction & Decision Engine Output */}
        <div className="bg-surface border border-borderMuted rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyanPrimary" />
              <span>Real-Time ML Pipeline Output</span>
            </span>
            {prediction && <StatusBadge status={prediction.risk_level} />}
          </h3>

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
              <RefreshCw className="w-6 h-6 animate-spin text-cyanPrimary" />
              <span>Running tree ensembles & isolation forest...</span>
            </div>
          ) : prediction ? (
            <div className="space-y-4">
              {/* Score Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="p-3 bg-background/60 border border-borderMuted rounded-lg">
                  <span className="text-[10px] text-slate-400 block">Failure Risk</span>
                  <span className={`text-lg font-mono font-bold ${prediction.failure_risk_score >= 0.6 ? 'text-rose-400' : prediction.failure_risk_score >= 0.3 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {(prediction.failure_risk_score * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="p-3 bg-background/60 border border-borderMuted rounded-lg">
                  <span className="text-[10px] text-slate-400 block">Health Index</span>
                  <span className="text-lg font-mono font-bold text-white">
                    {prediction.health_score}%
                  </span>
                </div>
                <div className="p-3 bg-background/60 border border-borderMuted rounded-lg">
                  <span className="text-[10px] text-slate-400 block">Anomaly Score</span>
                  <span className="text-lg font-mono font-bold text-amber-400">
                    {(prediction.anomaly_score * 100).toFixed(1)}
                  </span>
                </div>
                <div className="p-3 bg-background/60 border border-borderMuted rounded-lg">
                  <span className="text-[10px] text-slate-400 block">Debt Impact</span>
                  <span className="text-lg font-mono font-bold text-purple-400">
                    +{prediction.maintenance_debt_impact}
                  </span>
                </div>
              </div>

              {/* Algorithmic Decision Engine Card */}
              <div className="p-4 bg-surfaceLight/50 border border-cyanPrimary/30 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-cyanPrimary uppercase tracking-wider text-[11px]">
                    Prescriptive Decision Engine
                  </span>
                  <span className="px-2 py-0.5 rounded font-bold capitalize bg-cyanPrimary/10 text-cyanPrimary border border-cyanPrimary/20">
                    {prediction.recommended_decision.decision.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed font-medium">
                  {prediction.recommended_decision.reasoning}
                </p>
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-borderMuted">
                  <span>Est Repair: <strong>${prediction.recommended_decision.estimated_repair_cost}</strong></span>
                  <span>Expected Catastrophic Loss: <strong className="text-rose-400">${prediction.recommended_decision.expected_breakdown_loss}</strong></span>
                </div>
              </div>

              {/* Contributing Features */}
              {prediction.contributing_factors.length > 0 && (
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Offending Sensor Dimensions
                  </span>
                  <div className="space-y-1.5">
                    {prediction.contributing_factors.map((f, idx) => (
                      <div key={idx} className="p-2 bg-background/50 border border-borderMuted rounded text-xs flex justify-between">
                        <span className="font-semibold text-slate-300">{f.sensor}: {f.value}</span>
                        <span className="text-rose-400 font-medium">{f.impact}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Adaptive Survival Advisory */}
              {prediction.adaptive_advisory.length > 0 && (
                <div className="p-3 bg-background/40 border border-borderMuted rounded-lg text-xs space-y-1">
                  <span className="text-[10px] font-bold text-cyanPrimary uppercase">Operational Advisory:</span>
                  <p className="text-slate-300 text-[11px]">{prediction.adaptive_advisory[0]}</p>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
