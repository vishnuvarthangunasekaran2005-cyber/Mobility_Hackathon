import React from 'react';

interface StatusBadgeProps {
  status: string;
  type?: 'health' | 'risk' | 'status' | 'verification';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, type = 'status' }) => {
  const getBadgeStyle = () => {
    const s = status.toLowerCase();
    if (s === 'healthy' || s === 'active' || s === 'improvement_verified' || s === 'completed' || s === 'resolved') {
      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    }
    if (s === 'moderate' || s === 'attention' || s === 'partial_improvement' || s === 'warning' || s === 'scheduled') {
      return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    }
    if (s === 'high' || s === 'critical' || s === 'issue_persists' || s === 'emergency') {
      return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
    }
    if (s === 'maintenance' || s === 'possible_recurrence' || s === 'deferred') {
      return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
    }
    return 'bg-slate-800 text-slate-300 border-slate-700';
  };

  const formatText = () => {
    return status.replace(/_/g, ' ').toUpperCase();
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getBadgeStyle()}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 opacity-80" />
      {formatText()}
    </span>
  );
};
