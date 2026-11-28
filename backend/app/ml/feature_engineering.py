import numpy as np
import pandas as pd
from typing import Dict, Any, List

FEATURE_COLUMNS = [
    "engine_temp",
    "rpm",
    "vibration",
    "battery_voltage",
    "engine_load",
    "fuel_consumption",
    "coolant_temp",
    "oil_condition",
    "temp_deviation",
    "vibration_load_ratio",
    "thermal_stress_index",
    "voltage_stability"
]

def extract_features_from_dict(telemetry: Dict[str, Any], baseline: Dict[str, Any] = None) -> np.ndarray:
    """Extract physics-based feature vector from single telemetry item and baseline."""
    if baseline is None:
        baseline = {
            "normal_temp": 88.0,
            "normal_rpm": 2100.0,
            "normal_vibration": 1.8,
            "normal_voltage": 13.8,
            "normal_oil": 95.0
        }

    engine_temp = float(telemetry.get("engine_temp", 88.0))
    rpm = float(telemetry.get("rpm", 2000.0))
    vibration = float(telemetry.get("vibration", 1.8))
    battery_voltage = float(telemetry.get("battery_voltage", 13.8))
    engine_load = float(telemetry.get("engine_load", 50.0))
    fuel_consumption = float(telemetry.get("fuel_consumption", 9.5))
    coolant_temp = float(telemetry.get("coolant_temp", 85.0))
    oil_condition = float(telemetry.get("oil_condition", 90.0))

    # Derived physics features
    temp_deviation = engine_temp - float(baseline.get("normal_temp", 88.0))
    vibration_load_ratio = vibration / (max(engine_load, 10.0) / 50.0)
    thermal_stress_index = (engine_temp * 0.5) + (coolant_temp * 0.5) - float(telemetry.get("ambient_temp", 28.0))
    voltage_stability = abs(battery_voltage - float(baseline.get("normal_voltage", 13.8)))

    return np.array([
        engine_temp,
        rpm,
        vibration,
        battery_voltage,
        engine_load,
        fuel_consumption,
        coolant_temp,
        oil_condition,
        temp_deviation,
        vibration_load_ratio,
        thermal_stress_index,
        voltage_stability
    ]).reshape(1, -1)

def build_feature_dataframe(records: List[Dict[str, Any]], baselines: Dict[int, Dict[str, Any]] = None) -> pd.DataFrame:
    """Batch convert list of telemetry records to engineered DataFrame."""
    rows = []
    for r in records:
        vid = r.get("vehicle_id", 0)
        base = baselines.get(vid, None) if baselines else None
        feat_vec = extract_features_from_dict(r, base)[0]
        rows.append(feat_vec)
    return pd.DataFrame(rows, columns=FEATURE_COLUMNS)
