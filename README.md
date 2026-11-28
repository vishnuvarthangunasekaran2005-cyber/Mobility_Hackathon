# AutoSage AI — Self-Learning Vehicle Reliability Intelligence System

AutoSage AI is an intelligent vehicle maintenance and reliability intelligence platform designed to move beyond conventional predictive maintenance. Rather than merely detecting faults or showing generic sensor gauges, AutoSage AI establishes a closed-loop reliability intelligence system that:

1. **Learns the normal operating behavior** of each vehicle individually.
2. **Detects gradual degradation trends** and isolates subtle multivariate drift before binary threshold alarms trigger.
3. **Applies Collective Fleet Intelligence** to identify shared sensor signatures across similar vehicles.
4. **Calculates a custom Maintenance Debt Index** reflecting accumulated operational risk from unresolved anomalies and deferred work orders.
5. **Drives an Explainable Decision Engine** that evaluates *Repair Now* vs. *Continue Monitoring* vs. *Schedule Later* using deterministic cost-benefit mathematics.
6. **Verifies Maintenance Outcomes via RepairProof AI**, comparing pre- and post-repair telemetry to confirm whether physical interventions actually resolved the root failure.
7. **Advises on Adaptive Vehicle Survival**, offering actionable operational stress-reduction directives without autonomous vehicle control.

---

## 1. System Architecture

```mermaid
flowchart TD
    subgraph Data Layer
        TEL[Vehicle Telemetry Stream / OBD-II] --> ENG[Physics-Based Feature Engineering]
        DB[(SQLite / PostgreSQL Database)]
    end

    subgraph Intelligence & ML Engine
        ENG --> IF[Model 1: Isolation Forest Multivariable Anomaly Detector]
        ENG --> RF[Model 2: Random Forest Failure Risk Predictor]
        ENG --> COS[Model 3: Cosine Vector Similarity Engine]
        RF --> DEC[Model 4: Cost-Benefit Decision Engine]
        DB --> DEBT[Model 5: Maintenance Debt Calculator]
        TEL --> RP[Model 6: RepairProof AI Outcome Verification]
        ENG --> SURV[Adaptive Vehicle Survival Intelligence]
    end

    subgraph API & Backend
        API[FastAPI REST API v1]
        COPILOT[AI Copilot - Groq / Deterministic Fallback]
    end

    subgraph Frontend Application
        UI[React 18 + Vite + TypeScript + Tailwind CSS]
        CMD[Command Center Dashboard]
        EXP[Fleet Explorer & Vehicle Detail]
        SIM[Digital Twin Lab & What-If Simulator]
        COLL[Collective Intelligence Center]
        MAINT[Maintenance Control & Queue]
        PROOF[RepairProof Center]
        DEBTP[Maintenance Debt Center]
        EVAL[Model Evaluation & Metrics]
    end

    IF --> API
    RF --> API
    COS --> API
    DEC --> API
    DEBT --> API
    RP --> API
    SURV --> API
    API --> UI
    UI --> CMD
    UI --> EXP
    UI --> SIM
    UI --> COLL
    UI --> MAINT
    UI --> PROOF
    UI --> DEBTP
    UI --> EVAL
    COPILOT <--> API
```

---

## 2. Differentiating Technical Innovations

### A. RepairProof AI — Maintenance Outcome Verification
Conventional fleet management software treats a signed work order as proof of repair. RepairProof AI eliminates subjective mechanic sign-offs by comparing pre-maintenance and post-maintenance telemetry distributions under comparable load envelopes. It outputs five distinct states:
- `improvement_verified` (>80% recovery with high statistical confidence)
- `partial_improvement` (40%–80% recovery)
- `issue_persists` (<40% recovery; anomaly remains active)
- `possible_recurrence` (post-service harmonic or thermal variance spikes)
- `insufficient_evidence` (<3 post-service operational cycles)

### B. Maintenance Debt Index
Represents custom accumulated operational fragility (0–100) calculated from:
$$\text{Debt} = \sum \text{Severity Weight} + (\text{Deferrals} \times 12) + (\text{Overdue Days} \times 1.5) + \text{Mileage Factor} + (\text{Degradation} \times 0.2)$$
When maintenance is recorded as completed, the associated anomalies resolve and the vehicle's Maintenance Debt drops dynamically.

### C. Collective Fleet Intelligence
Vehicle-to-vehicle similarity engine using scaled sensor vectors and Cosine Similarity:
$$\text{Sim}(u, v) = \frac{\vec{u} \cdot \vec{v}}{\|\vec{u}\| \|\vec{v}\|}$$
Detects shared failure patterns across vehicles of matching classes (e.g., driveline vibration clusters in heavy trucks) and triggers cross-fleet early warnings.

### D. Explainable Decision Engine
Does not rely on hallucinating LLMs for safety-critical maintenance choices. Instead, it deterministically computes:
$$E[\text{Loss}_{\text{monitor}}] = P(\text{failure}) \times \left(C_{\text{breakdown}} + T_{\text{downtime}} \times \text{Cost/hr}\right)$$
Comparing this with immediate repair costs and workshop capacity to recommend *Repair Now*, *Continue Monitoring*, or *Schedule Later*.

### E. AI Copilot with Deterministic Grounded Fallback
Backed by live SQLite queries against vehicles, anomalies, and work orders. If `GROQ_API_KEY` is provided, it passes grounded fleet context to Llama-3.1-70b; otherwise, it seamlessly runs an offline deterministic query-based intelligence engine without crashing or fabricating facts.

---

## 3. Tech Stack

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Lucide React, Recharts, Axios, React Router DOM.
- **Backend**: Python 3.12, FastAPI, SQLAlchemy ORM, Pydantic v2, Pydantic Settings, Uvicorn.
- **Database**: SQLite (default zero-config local development) / PostgreSQL compatible.
- **AI / Machine Learning**: Scikit-Learn (Isolation Forest & Random Forest Classifier), NumPy, Pandas, Joblib, SciPy.
- **Testing**: Pytest & FastAPI TestClient (Backend), Vite TypeScript Production Bundler (Frontend).

---

## 4. Database Schema

```mermaid
erDiagram
    VEHICLES ||--o{ TELEMETRY : records
    VEHICLES ||--o{ ANOMALIES : detects
    VEHICLES ||--o{ MAINTENANCE : schedules
    VEHICLES ||--o{ REPAIRPROOF : verifies
    VEHICLES ||--o{ ALERTS : triggers
    MAINTENANCE ||--o| REPAIRPROOF : validates

    VEHICLES {
        int id PK
        string vehicle_code
        string type
        string model
        int year
        float mileage
        float current_health
        float degradation_index
        float maintenance_debt
        string risk_status
        string status
    }

    TELEMETRY {
        int id PK
        int vehicle_id FK
        datetime timestamp
        float engine_temp
        float rpm
        float vibration
        float battery_voltage
        float engine_load
        float fuel_consumption
        float coolant_temp
        float oil_condition
    }

    ANOMALIES {
        int id PK
        int vehicle_id FK
        string type
        string severity
        datetime detection_time
        string status
        string sensor_evidence
    }

    MAINTENANCE {
        int id PK
        int vehicle_id FK
        string maintenance_type
        float estimated_cost
        float actual_cost
        string status
        string priority
        string deferral_reason
    }

    REPAIRPROOF {
        int id PK
        int maintenance_id FK
        int vehicle_id FK
        string verification_result
        float evidence_score
        string report_summary
    }
```

---

## 5. Quick Start & Setup Instructions

### Prerequisites
- Python 3.10+ (Tested on Python 3.12)
- Node.js v18+ and npm v9+

### 1. Start the Backend Server
```powershell
cd backend
# Set PYTHONPATH to current directory
$env:PYTHONPATH="."

# Install dependencies if not already installed
pip install -r requirements.txt

# Seed the database and train the ML models (pre-generated)
python seed_data.py
python -m app.ml.trainer

# Launch FastAPI on port 8000
uvicorn app.main:app --host 127.0.0.1 --port 8000
```
Backend will be live at `http://127.0.0.1:8000`
API documentation is accessible at `http://127.0.0.1:8000/docs`

### 2. Start the Frontend Application
```powershell
cd frontend

# Install dependencies if not already installed
npm install

# Start Vite dev server on port 5173
npx vite --port 5173 --host 127.0.0.1
```
Frontend will be live at `http://127.0.0.1:5173`

---

## 6. Running Tests

### Backend Unit & Integration Tests (13 Test Suites)
```powershell
cd backend
$env:PYTHONPATH="."
pytest tests/test_api.py -v
```

### Frontend Typecheck & Production Build
```powershell
cd frontend
npm run build
```

---

## 7. The 3-Minute Hackathon Demo Sequence for Judges

1. **Command Center (0:00 – 0:40)**:
   - Point out the 16 connected vehicles across Delivery Vans, Heavy Trucks, and Transit Buses.
   - Show the real-time Fleet Health Distribution and the live Maintenance Debt Average (32.8/100).
   - Click the top navbar button: **"Run Hackathon Demo"** to show the guided interactive tour.

2. **Vehicle Ageing & Silent Degradation (0:40 – 1:15)**:
   - Navigate to Fleet Explorer -> Filter by "Critical" -> Open **V-014 (Mercedes Sprinter)**.
   - Show the Engine Temp chart: note how temperatures crept up to 114.8°C against its vehicle-specific learned baseline of 86°C.
   - Highlight the **Adaptive Vehicle Survival Intelligence** directive instructing operators to throttle load below 65%.

3. **Collective Fleet Intelligence (1:15 – 1:50)**:
   - Open **Collective Intelligence**.
   - Show the detected Driveline Vibration cluster: V-003 and V-011 share a 94% harmonic match.
   - Explain how Cosine feature vectors propagate risk across similar fleet assets before highway driveshaft shear occurs.

4. **RepairProof AI Outcome Verification (1:50 – 2:30)**:
   - Open **RepairProof AI**.
   - Show the contrast between **Order #1 (V-001)**: `improvement_verified` (91.5% thermal recovery) vs. **Order #29 (V-015 Bus)**: `issue_persists` (temperature remained at 103.8°C despite the mechanic's signed ticket).
   - Point out how AutoSage AI automatically re-opened the work order with zero human bias.

5. **Digital Twin Lab & AI Copilot (2:30 – 3:00)**:
   - Open **Digital Twin Lab** -> Click the **"Severe Overheating"** preset -> Click **"Run Backend Inference"**.
   - Watch live failure risk jump to 88% and observe the Decision Engine prescribe an immediate repair based on expected loss ($3,200) vs repair cost ($650).
   - Open **AI Copilot** -> Click *"Which vehicle is most likely to need attention?"* to demonstrate grounded answers from the live database.
