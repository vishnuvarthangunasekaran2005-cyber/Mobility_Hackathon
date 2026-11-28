import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from app.ml.feature_engineering import FEATURE_COLUMNS
from app.ml.anomaly_detector import anomaly_detector
from app.ml.failure_predictor import failure_predictor

def generate_training_dataset(n_samples: int = 3500, random_seed: int = 42):
    """Generates synthetic physics-grounded telemetry dataset for model training."""
    np.random.seed(random_seed)
    
    rows = []
    labels = [] # 0 = Normal, 1 = Failure/Critical Degraded

    for _ in range(n_samples):
        # 75% normal, 25% fault modes
        is_fault = np.random.rand() < 0.25
        
        if not is_fault:
            engine_temp = np.random.normal(88.0, 4.0)
            rpm = np.random.normal(2100.0, 300.0)
            vibration = np.random.normal(1.8, 0.4)
            battery_voltage = np.random.normal(13.8, 0.3)
            engine_load = np.random.uniform(20.0, 75.0)
            fuel_consumption = np.random.normal(9.2, 1.2)
            coolant_temp = engine_temp - np.random.uniform(2.0, 6.0)
            oil_condition = np.random.uniform(70.0, 100.0)
            label = 0
        else:
            fault_type = np.random.choice(["thermal", "vibration", "electrical", "oil"])
            if fault_type == "thermal":
                engine_temp = np.random.normal(112.0, 7.0)
                coolant_temp = engine_temp + np.random.uniform(2.0, 8.0)
                rpm = np.random.normal(2500.0, 400.0)
                vibration = np.random.normal(2.5, 0.6)
                battery_voltage = np.random.normal(13.4, 0.4)
                engine_load = np.random.uniform(65.0, 95.0)
                fuel_consumption = np.random.normal(14.0, 2.0)
                oil_condition = np.random.uniform(30.0, 60.0)
            elif fault_type == "vibration":
                engine_temp = np.random.normal(92.0, 5.0)
                coolant_temp = 87.0
                rpm = np.random.normal(2800.0, 500.0)
                vibration = np.random.normal(5.2, 1.2) # High vibration
                battery_voltage = np.random.normal(13.6, 0.3)
                engine_load = np.random.uniform(50.0, 85.0)
                fuel_consumption = np.random.normal(11.5, 1.5)
                oil_condition = np.random.uniform(50.0, 80.0)
            elif fault_type == "electrical":
                engine_temp = np.random.normal(89.0, 4.0)
                coolant_temp = 86.0
                rpm = np.random.normal(1800.0, 300.0)
                vibration = np.random.normal(2.0, 0.5)
                battery_voltage = np.random.normal(11.4, 0.6) # Low voltage
                engine_load = np.random.uniform(30.0, 60.0)
                fuel_consumption = np.random.normal(9.5, 1.0)
                oil_condition = np.random.uniform(70.0, 90.0)
            else: # oil degradation
                engine_temp = np.random.normal(104.0, 6.0)
                coolant_temp = 98.0
                rpm = np.random.normal(2200.0, 350.0)
                vibration = np.random.normal(3.8, 0.8)
                battery_voltage = np.random.normal(13.5, 0.3)
                engine_load = np.random.uniform(50.0, 80.0)
                fuel_consumption = np.random.normal(12.0, 1.8)
                oil_condition = np.random.uniform(10.0, 35.0) # Degraded oil
            label = 1

        # Engineered features
        temp_dev = engine_temp - 88.0
        vib_load = vibration / (max(engine_load, 10.0) / 50.0)
        thermal_stress = (engine_temp * 0.5) + (coolant_temp * 0.5) - 28.0
        volt_stab = abs(battery_voltage - 13.8)

        rows.append([
            engine_temp,
            rpm,
            vibration,
            battery_voltage,
            engine_load,
            fuel_consumption,
            coolant_temp,
            oil_condition,
            temp_dev,
            vib_load,
            thermal_stress,
            volt_stab
        ])
        labels.append(label)

    X = np.array(rows)
    y = np.array(labels)
    return X, y

def train_all_models():
    """Executes full training pipeline for unsupervised & supervised models."""
    print("Generating physics-grounded telemetry dataset...")
    X, y = generate_training_dataset(n_samples=3500)
    
    # Train Isolation Forest on normal subset for clean baseline boundary
    X_normal = X[y == 0]
    print(f"Fitting Isolation Forest on {len(X_normal)} normal samples...")
    anomaly_detector.train_and_save(X_normal)

    # Train Random Forest Classifier on stratified split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    print(f"Training Supervised Failure Risk Predictor (Train: {len(X_train)}, Test: {len(X_test)})...")
    failure_predictor.train_and_evaluate(X_train, y_train, X_test, y_test)
    print("Training complete and models serialized!")

if __name__ == "__main__":
    train_all_models()
