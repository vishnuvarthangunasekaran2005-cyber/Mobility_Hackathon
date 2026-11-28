import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Sidebar } from './components/layout/Sidebar';
import { Navbar } from './components/layout/Navbar';
import { HackathonDemoModal } from './components/common/HackathonDemoModal';

// Pages
import { CommandCenter } from './pages/CommandCenter';
import { FleetExplorer } from './pages/FleetExplorer';
import { VehicleDetail } from './pages/VehicleDetail';
import { CollectiveIntelligence } from './pages/CollectiveIntelligence';
import { MaintenanceControl } from './pages/MaintenanceControl';
import { RepairProofCenter } from './pages/RepairProofCenter';
import { MaintenanceDebtCenter } from './pages/MaintenanceDebtCenter';
import { DigitalTwinLab } from './pages/DigitalTwinLab';
import { AICopilot } from './pages/AICopilot';
import { ModelEvaluation } from './pages/ModelEvaluation';
import { AlertsCenter } from './pages/AlertsCenter';
import { ReportsData } from './pages/ReportsData';

import { api } from './services/api';

export function App() {
  const [demoOpen, setDemoOpen] = useState(false);
  const [alertCount, setAlertCount] = useState(0);

  useEffect(() => {
    // Initial fetch of unread alerts count
    api.getAlerts()
      .then((alerts) => {
        const unread = alerts.filter((a) => !a.is_read).length;
        setAlertCount(unread);
      })
      .catch((err) => console.error("Initial alert check error:", err));
  }, []);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-background flex text-slate-100">
        {/* Fixed Sidebar */}
        <Sidebar alertCount={alertCount} />

        {/* Main Content Area */}
        <div className="flex-1 ml-64 flex flex-col min-h-screen">
          <Navbar onOpenDemo={() => setDemoOpen(true)} alertCount={alertCount} />

          <main className="flex-1 mt-16 p-8">
            <Routes>
              <Route path="/" element={<CommandCenter />} />
              <Route path="/fleet" element={<FleetExplorer />} />
              <Route path="/fleet/:id" element={<VehicleDetail />} />
              <Route path="/intelligence" element={<CollectiveIntelligence />} />
              <Route path="/maintenance" element={<MaintenanceControl />} />
              <Route path="/repairproof" element={<RepairProofCenter />} />
              <Route path="/debt" element={<MaintenanceDebtCenter />} />
              <Route path="/simulator" element={<DigitalTwinLab />} />
              <Route path="/assistant" element={<AICopilot />} />
              <Route path="/ml-eval" element={<ModelEvaluation />} />
              <Route path="/alerts" element={<AlertsCenter />} />
              <Route path="/reports" element={<ReportsData />} />
            </Routes>
          </main>
        </div>

        {/* 3-Minute Hackathon Demo Interactive Modal */}
        <HackathonDemoModal isOpen={demoOpen} onClose={() => setDemoOpen(false)} />
      </div>
    </BrowserRouter>
  );
}

export default App;
