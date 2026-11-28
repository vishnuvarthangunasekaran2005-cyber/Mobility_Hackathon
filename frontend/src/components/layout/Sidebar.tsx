import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Truck,
  Share2,
  Wrench,
  CheckCircle2,
  TrendingDown,
  Cpu,
  Bot,
  BarChart3,
  Bell,
  Sliders,
  FileCode2
} from 'lucide-react';

interface SidebarProps {
  alertCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ alertCount = 0 }) => {
  const navItems = [
    { name: 'Command Center', path: '/', icon: LayoutDashboard },
    { name: 'Fleet Explorer', path: '/fleet', icon: Truck },
    { name: 'Collective Intelligence', path: '/intelligence', icon: Share2 },
    { name: 'Maintenance Control', path: '/maintenance', icon: Wrench },
    { name: 'RepairProof AI', path: '/repairproof', icon: CheckCircle2, badge: 'Proprietary' },
    { name: 'Maintenance Debt', path: '/debt', icon: TrendingDown, badge: 'Risk Index' },
    { name: 'Digital Twin Lab', path: '/simulator', icon: Sliders },
    { name: 'AI Copilot', path: '/assistant', icon: Bot },
    { name: 'Model Evaluation', path: '/ml-eval', icon: Cpu },
    { name: 'Alerts Center', path: '/alerts', icon: Bell, count: alertCount },
    { name: 'Reports & Data', path: '/reports', icon: BarChart3 },
  ];

  return (
    <aside className="w-64 bg-surface border-r border-borderMuted flex flex-col h-screen fixed left-0 top-0 z-30 select-none">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-borderMuted">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-cyanPrimary/10 border border-cyanPrimary/30 flex items-center justify-center text-cyanPrimary font-bold shadow-sm shadow-cyan-500/10">
            <Cpu className="w-5 h-5 text-cyanPrimary" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-base tracking-tight text-white">AutoSage</span>
              <span className="px-1.5 py-0.2 text-[10px] font-bold bg-cyanPrimary/20 text-cyanPrimary rounded border border-cyanPrimary/30">AI</span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium leading-none mt-0.5">Vehicle Reliability Intel</p>
          </div>
        </div>
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Core Intelligence Modules
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-cyanPrimary/10 text-cyanPrimary border border-cyanPrimary/30 font-semibold shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-surfaceLight'
                }`
              }
            >
              <div className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.name}</span>
              </div>
              {item.badge && (
                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-cyanPrimary/15 text-cyanPrimary border border-cyanPrimary/20">
                  {item.badge}
                </span>
              )}
              {item.count !== undefined && item.count > 0 && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30">
                  {item.count}
                </span>
              )}
            </NavLink>
          );
        })}
      </div>

      {/* System Status Footer */}
      <div className="p-4 border-t border-borderMuted bg-background/50">
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="text-slate-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Backend Engine
          </span>
          <span className="text-[10px] text-emerald-400 font-mono font-semibold">ONLINE</span>
        </div>
        <p className="text-[10px] text-slate-400">ML Pipeline: v2.1.0-sim-trained</p>
      </div>
    </aside>
  );
};
