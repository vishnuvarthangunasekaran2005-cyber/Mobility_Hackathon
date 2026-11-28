import React from 'react';
import { Search, PlayCircle, Bell, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface NavbarProps {
  onOpenDemo: () => void;
  alertCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenDemo, alertCount = 0 }) => {
  const navigate = useNavigate();

  return (
    <header className="h-16 bg-surface/80 backdrop-blur-md border-b border-borderMuted fixed top-0 right-0 left-64 z-20 px-8 flex items-center justify-between">
      {/* Search Input */}
      <div className="flex items-center gap-4 w-96">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search vehicle code, VIN, model, or anomaly..."
            className="w-full bg-background border border-borderMuted text-xs rounded-lg pl-9 pr-4 py-2 text-slate-200 placeholder-slate-400 focus:outline-none focus:border-cyanPrimary focus:ring-1 focus:ring-cyanPrimary transition-all"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                navigate(`/fleet?search=${(e.target as HTMLInputElement).value}`);
              }
            }}
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-3">
        {/* Hackathon Judge Demo CTA */}
        <button
          onClick={onOpenDemo}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-cyanPrimary/10 border border-cyanPrimary/40 text-cyanPrimary hover:bg-cyanPrimary/20 text-xs font-semibold transition-all shadow-sm shadow-cyan-500/10 cursor-pointer"
        >
          <PlayCircle className="w-4 h-4 text-cyanPrimary" />
          <span>Run Hackathon Demo</span>
        </button>

        {/* Alerts Pill */}
        <button
          onClick={() => navigate('/alerts')}
          className="relative p-2 rounded-lg bg-surface border border-borderMuted text-slate-400 hover:text-slate-100 hover:border-slate-600 transition-all cursor-pointer"
          title="View Alerts"
        >
          <Bell className="w-4 h-4" />
          {alertCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
              {alertCount}
            </span>
          )}
        </button>

        {/* User Identity / Evaluator tag */}
        <div className="flex items-center gap-2 pl-3 border-l border-borderMuted text-xs">
          <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 font-bold text-[11px]">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-200 leading-none">Evaluator Mode</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Mobility Hackathon</p>
          </div>
        </div>
      </div>
    </header>
  );
};
